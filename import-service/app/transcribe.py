"""Gesprochenes in Text verwandeln (faster-whisper, lokal auf der CPU)."""
from __future__ import annotations

import threading
import wave

import numpy as np

_model = None
_lock = threading.Lock()


def load_wav(wav_path: str) -> np.ndarray:
    """16-bit-Mono-WAV (von ffmpeg) → float32-Werte für Whisper.

    Whisper bekommt die Tonwerte direkt, damit es die Datei nicht selbst über PyAV öffnet:
    faster-whisper 1.2.1 ruft av.open() mit einer Option auf, die neuere PyAV-Versionen nicht mehr kennen.
    """
    with wave.open(wav_path, "rb") as w:
        if w.getsampwidth() != 2 or w.getnchannels() != 1:
            raise ValueError("Erwartet 16-bit-Mono-WAV")
        frames = w.readframes(w.getnframes())
    return np.frombuffer(frames, dtype="<i2").astype(np.float32) / 32768.0


def transcribe(wav_path: str, model_name: str, models_dir: str, threads: int) -> str:
    global _model
    from faster_whisper import WhisperModel

    with _lock:
        if _model is None or getattr(_model, "_gusto_name", None) != model_name:
            _model = WhisperModel(model_name, device="cpu", compute_type="int8",
                                  cpu_threads=threads, download_root=models_dir)
            _model._gusto_name = model_name  # type: ignore[attr-defined]
        segments, _info = _model.transcribe(load_wav(wav_path), beam_size=1, vad_filter=True)  # Sprache automatisch
        return " ".join(s.text.strip() for s in segments).strip()
