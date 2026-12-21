"""HTTP-Schnittstelle des Import-Dienstes."""
from __future__ import annotations

import hmac
import logging
import os
from contextlib import asynccontextmanager
from typing import Any

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel

from . import config, pipeline, transcribe, video
from .llm import Ollama, OllamaError
from .store import FEHLER, FERTIG, WARTET, JobStore
from .worker import Worker

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

MAX_TEXT = 20000


class JobIn(BaseModel):
    url: str | None = None
    text: str | None = None


def make_deps(s: config.Settings) -> pipeline.Deps:
    llm = Ollama(s.ollama_url, s.ollama_model, s.ollama_num_ctx, s.ollama_timeout)
    return pipeline.Deps(
        extract=llm.extract,
        download_audio=lambda url, work: video.download_audio(url, work, s.max_audio_minutes),
        transcribe=lambda wav: transcribe.transcribe(wav, s.whisper_model, s.models_dir, s.whisper_threads),
        tmp_dir=s.tmp_dir,
    )


def create_app(settings: config.Settings | None = None, store: JobStore | None = None,
               start_worker: bool = True) -> FastAPI:
    s = settings or config.load()
    os.makedirs(s.tmp_dir, exist_ok=True)
    st = store or JobStore(s.db_path)
    worker = Worker(st, lambda: make_deps(s), s.keep_days)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if start_worker:
            worker.start()
        yield
        worker.stop()

    app = FastAPI(title="Gusto-Import", lifespan=lifespan)
    app.state.store = st
    app.state.worker = worker

    def check_key(x_gusto_key: str | None = Header(default=None)) -> None:
        if not s.gusto_key:
            raise HTTPException(503, "GUSTO_KEY ist im Dienst nicht gesetzt.")
        if not x_gusto_key or not hmac.compare_digest(x_gusto_key, s.gusto_key):
            raise HTTPException(401, "Falscher oder fehlender Schlüssel (X-Gusto-Key).")

    @app.get("/health")
    def health() -> dict[str, Any]:
        out: dict[str, Any] = {"ok": True, "dienst": "Gusto-Import", "schluessel_gesetzt": bool(s.gusto_key)}
        try:
            out["ki_modell"] = Ollama(s.ollama_url, s.ollama_model, client=httpx.Client(timeout=5)).model()
            out["ki"] = "erreichbar"
        except OllamaError as e:
            out["ki"] = str(e)
        return out

    @app.post("/jobs", dependencies=[Depends(check_key)])
    def create_job(body: JobIn) -> dict[str, str]:
        url = (body.url or "").strip() or None
        text = (body.text or "").strip()[:MAX_TEXT] or None
        if not url and not text:
            raise HTTPException(422, "Bitte Link oder Text mitschicken.")
        if url and not url.lower().startswith(("http://", "https://")):
            raise HTTPException(422, "Der Link muss mit http:// oder https:// beginnen.")
        job_id = st.create(url, text)
        worker.wake.set()
        return {"id": job_id}

    @app.get("/jobs/{job_id}", dependencies=[Depends(check_key)])
    def get_job(job_id: str) -> dict[str, Any]:
        job = st.get(job_id)
        if not job:
            raise HTTPException(404, "Auftrag nicht gefunden (älter als 7 Tage oder falsche Nummer).")
        out: dict[str, Any] = {"id": job["id"], "status": job["status"], "schritt": job["schritt"]}
        if job["status"] == WARTET:
            out["vor_dir"] = st.queue_position(job_id)
        if job["status"] == FERTIG:
            out["recipe"] = job["recipe"]
        if job["status"] == FEHLER:
            out["fehler"] = job["fehler"]
        return out

    return app

