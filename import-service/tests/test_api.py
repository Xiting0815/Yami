import time

import pytest
from fastapi.testclient import TestClient

from app import config, pipeline
from app.main import create_app
from app.store import JobStore
from app.worker import process_one
from tests.conftest import good_answer


@pytest.fixture
def setup(tmp_path, monkeypatch):
    monkeypatch.setenv("GUSTO_KEY", "geheim")
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    monkeypatch.setenv("OLLAMA_URL", "http://127.0.0.1:9")  # absichtlich nicht erreichbar
    s = config.load()
    store = JobStore(s.db_path)
    app = create_app(s, store, start_worker=False)
    return TestClient(app), store


H = {"X-Gusto-Key": "geheim"}


def test_key_required(setup):
    client, _ = setup
    assert client.post("/jobs", json={"text": "x"}).status_code == 401
    assert client.post("/jobs", json={"text": "x"}, headers={"X-Gusto-Key": "falsch"}).status_code == 401
    assert client.get("/jobs/abc").status_code == 401


def test_health_without_key(setup):
    client, _ = setup
    r = client.get("/health").json()
    assert r["ok"] is True and r["schluessel_gesetzt"] is True
    assert "nicht erreichbar" in r["ki"]


def test_job_lifecycle(setup, fixture):
    client, store = setup
    assert client.post("/jobs", json={}, headers=H).status_code == 422
    assert client.post("/jobs", json={"url": "ftp://x"}, headers=H).status_code == 422
    job_id = client.post("/jobs", json={"text": fixture("instagram_caption.txt")}, headers=H).json()["id"]
    second = client.post("/jobs", json={"url": "https://x.de/a"}, headers=H).json()["id"]
    r = client.get(f"/jobs/{job_id}", headers=H).json()
    assert r == {"id": job_id, "status": "wartet", "schritt": "In der Warteschlange", "vor_dir": 0}
    assert client.get(f"/jobs/{second}", headers=H).json()["vor_dir"] == 1

    deps = pipeline.Deps(extract=lambda t, h: good_answer(), fetch_image=lambda u: None)
    assert process_one(store, deps) is True
    r = client.get(f"/jobs/{job_id}", headers=H).json()
    assert r["status"] == "fertig"
    assert r["recipe"]["title"] == "Spaghetti Carbonara"
    assert r["recipe"]["ingredients"][0] == "200 g Spaghetti"

    def no_page(url):
        from app.web import FetchError
        raise FetchError("Die Seite ließ sich nicht laden.")

    assert process_one(store, pipeline.Deps(extract=lambda t, h: good_answer(), fetch_html=no_page)) is True
    r = client.get(f"/jobs/{second}", headers=H).json()
    assert r["status"] == "fehler" and r["fehler"] == "Die Seite ließ sich nicht laden."
    assert process_one(store, deps) is False


def test_unknown_job(setup):
    client, _ = setup
    assert client.get("/jobs/gibtsnicht", headers=H).status_code == 404


def test_cleanup_and_restart(tmp_path):
    path = str(tmp_path / "jobs.db")
    store = JobStore(path)
    old = store.create(None, "alt")
    running = store.create(None, "läuft")
    store._db.execute("UPDATE jobs SET created=? WHERE id=?", (time.time() - 8 * 86400, old))
    store._db.commit()
    store.update(running, status="läuft", schritt="Ton anhören")
    assert store.cleanup(7) == 1 and store.get(old) is None
    # Neustart: angefangener Auftrag wird neu eingereiht
    again = JobStore(path)
    assert again.get(running)["status"] == "wartet"
