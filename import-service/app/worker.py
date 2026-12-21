"""Warteschlange: ein Auftrag nach dem anderen im Hintergrund."""
from __future__ import annotations

import logging
import threading
import time
from typing import Callable

from . import pipeline
from .llm import OllamaError
from .store import FEHLER, FERTIG, LAEUFT, JobStore

log = logging.getLogger("gusto-import")


def process_one(store: JobStore, deps: pipeline.Deps) -> bool:
    """Nächsten wartenden Auftrag erledigen. False = nichts zu tun."""
    job = store.next_waiting()
    if not job:
        return False
    job_id = job["id"]
    store.update(job_id, status=LAEUFT, schritt=pipeline.SCHRITT_SEITE if job.get("url") else pipeline.SCHRITT_ORDNEN)

    def step(name: str) -> None:
        store.update(job_id, schritt=name)

    try:
        recipe = pipeline.run(job.get("url"), job.get("text"), deps, step)
    except (pipeline.ImportFailed, OllamaError) as e:
        store.update(job_id, status=FEHLER, fehler=str(e))
    except Exception as e:  # noqa: BLE001 – jeder Fehler soll beim Nutzer als Text ankommen
        log.exception("Auftrag %s fehlgeschlagen", job_id)
        store.update(job_id, status=FEHLER, fehler=f"Unerwarteter Fehler im Import-Dienst ({type(e).__name__}).")
    else:
        store.update(job_id, status=FERTIG, schritt="Fertig", recipe=recipe, fehler=None)
    return True


class Worker:
    def __init__(self, store: JobStore, deps_factory: Callable[[], pipeline.Deps], keep_days: int):
        self.store = store
        self.deps_factory = deps_factory
        self.keep_days = keep_days
        self.wake = threading.Event()
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._loop, name="import-worker", daemon=True)

    def start(self) -> None:
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self.wake.set()

    def _loop(self) -> None:
        last_cleanup = 0.0
        while not self._stop.is_set():
            if time.time() - last_cleanup > 3600:
                removed = self.store.cleanup(self.keep_days)
                if removed:
                    log.info("%d alte Aufträge gelöscht", removed)
                last_cleanup = time.time()
            try:
                busy = process_one(self.store, self.deps_factory())
            except Exception:  # noqa: BLE001
                log.exception("Warteschlange")
                busy = False
            if not busy:
                self.wake.wait(timeout=30)
                self.wake.clear()
