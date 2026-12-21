"""Aufträge (Jobs) in SQLite. Ein Auftrag nach dem anderen, Aufbewahrung begrenzt."""
from __future__ import annotations

import json
import os
import sqlite3
import threading
import time
import uuid
from typing import Any

WARTET = "wartet"
LAEUFT = "läuft"
FERTIG = "fertig"
FEHLER = "fehler"

SCHRITT_WARTET = "In der Warteschlange"


class JobStore:
    def __init__(self, path: str):
        if path != ":memory:":
            os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        self._lock = threading.Lock()
        self._db = sqlite3.connect(path, check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        with self._lock:
            self._db.execute(
                """CREATE TABLE IF NOT EXISTS jobs (
                    id TEXT PRIMARY KEY,
                    created REAL NOT NULL,
                    updated REAL NOT NULL,
                    status TEXT NOT NULL,
                    schritt TEXT NOT NULL,
                    url TEXT,
                    text TEXT,
                    recipe TEXT,
                    fehler TEXT
                )"""
            )
            # nach einem Neustart: angefangene Aufträge neu einreihen
            self._db.execute("UPDATE jobs SET status=?, schritt=? WHERE status=?", (WARTET, SCHRITT_WARTET, LAEUFT))
            self._db.commit()

    def create(self, url: str | None, text: str | None) -> str:
        job_id = uuid.uuid4().hex[:12]
        now = time.time()
        with self._lock:
            self._db.execute(
                "INSERT INTO jobs (id, created, updated, status, schritt, url, text) VALUES (?,?,?,?,?,?,?)",
                (job_id, now, now, WARTET, SCHRITT_WARTET, url, text),
            )
            self._db.commit()
        return job_id

    def get(self, job_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._db.execute("SELECT * FROM jobs WHERE id=?", (job_id,)).fetchone()
        return self._row(row) if row else None

    def next_waiting(self) -> dict[str, Any] | None:
        with self._lock:
            row = self._db.execute(
                "SELECT * FROM jobs WHERE status=? ORDER BY created LIMIT 1", (WARTET,)
            ).fetchone()
        return self._row(row) if row else None

    def update(self, job_id: str, **fields: Any) -> None:
        if "recipe" in fields and fields["recipe"] is not None:
            fields["recipe"] = json.dumps(fields["recipe"], ensure_ascii=False)
        fields["updated"] = time.time()
        cols = ", ".join(f"{k}=?" for k in fields)
        with self._lock:
            self._db.execute(f"UPDATE jobs SET {cols} WHERE id=?", (*fields.values(), job_id))
            self._db.commit()

    def cleanup(self, keep_days: int) -> int:
        limit = time.time() - keep_days * 86400
        with self._lock:
            cur = self._db.execute("DELETE FROM jobs WHERE created < ?", (limit,))
            self._db.commit()
        return cur.rowcount

    def queue_position(self, job_id: str) -> int:
        """0 = läuft oder ist als nächstes dran."""
        with self._lock:
            row = self._db.execute("SELECT created FROM jobs WHERE id=?", (job_id,)).fetchone()
            if not row:
                return 0
            n = self._db.execute(
                "SELECT COUNT(*) FROM jobs WHERE status=? AND created < ?", (WARTET, row["created"])
            ).fetchone()[0]
        return int(n)

    @staticmethod
    def _row(row: sqlite3.Row) -> dict[str, Any]:
        d = dict(row)
        d["recipe"] = json.loads(d["recipe"]) if d.get("recipe") else None
        return d
