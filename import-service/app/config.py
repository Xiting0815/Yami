"""Einstellungen aus Umgebungsvariablen."""
from __future__ import annotations

import os
from dataclasses import dataclass


def _int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    gusto_key: str
    ollama_url: str
    ollama_model: str
    ollama_num_ctx: int
    ollama_timeout: int
    whisper_model: str
    whisper_threads: int
    data_dir: str
    keep_days: int
    max_audio_minutes: int

    @property
    def db_path(self) -> str:
        return os.path.join(self.data_dir, "jobs.db")

    @property
    def models_dir(self) -> str:
        return os.path.join(self.data_dir, "models")

    @property
    def tmp_dir(self) -> str:
        return os.path.join(self.data_dir, "tmp")


def load() -> Settings:
    return Settings(
        gusto_key=os.environ.get("GUSTO_KEY", ""),
        ollama_url=os.environ.get("OLLAMA_URL", "http://192.168.0.48:11434").rstrip("/"),
        ollama_model=os.environ.get("OLLAMA_MODEL", "") or "gemma4:26b",
        ollama_num_ctx=_int("OLLAMA_NUM_CTX", 16384),
        ollama_timeout=_int("OLLAMA_TIMEOUT", 1800),
        whisper_model=os.environ.get("WHISPER_MODEL", "small"),
        whisper_threads=_int("WHISPER_THREADS", 2),
        data_dir=os.environ.get("DATA_DIR", "/data"),
        keep_days=_int("KEEP_DAYS", 7),
        max_audio_minutes=_int("MAX_AUDIO_MINUTES", 20),
    )
