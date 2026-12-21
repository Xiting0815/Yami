"""Gesprochenes in Text verwandeln (faster-whisper, lokal auf der CPU)."""
from __future__ import annotations

import threading

_model = None
_lock = threading.Lock()


def transcribe(wav_path: str, model_name: str, models_dir: str, threads: int) -> str:
    global _model
    from faster_whisper import WhisperModel

    with _lock:
        if _model is None or getattr(_model, "_gusto_name", None) != model_name:
            _model = WhisperModel(model_name, device="cpu", compute_type="int8",
                                  cpu_threads=threads, download_root=models_dir)
            _model._gusto_name = model_name  # type: ignore[attr-defined]
        segments, _info = _model.transcribe(wav_path, beam_size=1, vad_filter=True)  # Sprache automatisch
        return " ".join(s.text.strip() for s in segments).strip()
