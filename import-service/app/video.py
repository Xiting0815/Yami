"""Video-Links (Instagram, TikTok, YouTube) über yt-dlp: Text ohne Video-Download, bei Bedarf nur den Ton."""
from __future__ import annotations

import glob
import logging
import os
import re
import subprocess
from dataclasses import dataclass
from typing import Any

import httpx

log = logging.getLogger("gusto-import")


class VideoError(RuntimeError):
    pass


@dataclass
class VideoText:
    title: str
    description: str
    subtitles: str
    thumbnail: str | None
    duration: float | None

    def combined(self) -> str:
        parts = [self.title, self.description]
        if self.subtitles:
            parts.append("Gesprochener Text (Untertitel):\n" + self.subtitles)
        return "\n\n".join(p for p in parts if p).strip()


def _error_text(e: Exception) -> str:
    log.warning("yt-dlp: %s", e)
    msg = str(e).lower()
    if any(k in msg for k in ("private", "login", "sign in", "log in", "authentication", "cookies")):
        return "Das Video ist privat oder nur mit Anmeldung sichtbar."
    if any(k in msg for k in ("not available", "unavailable", "removed", "404")):
        return "Das Video ist nicht (mehr) verfügbar."
    return "Das Video ließ sich nicht abrufen."


_VTT_SKIP = re.compile(r"^(WEBVTT|Kind:|Language:|NOTE|\d+$|\d\d:\d\d[:.\d]* -->)")


def vtt_to_text(vtt: str) -> str:
    """Untertitel (VTT/SRT) → Fließtext, doppelte Zeilen raus (automatische Untertitel wiederholen sich)."""
    out: list[str] = []
    for line in vtt.splitlines():
        line = re.sub(r"<[^>]+>", "", line).strip()
        if not line or _VTT_SKIP.match(line):
            continue
        if out and out[-1] == line:
            continue
        out.append(line)
    return " ".join(out)


def _pick_subtitle(info: dict[str, Any]) -> str | None:
    for key in ("subtitles", "automatic_captions"):
        subs = info.get(key) or {}
        langs = sorted(subs, key=lambda l: (not l.startswith("de"), not l.startswith("en"), l))
        for lang in langs:
            for f in subs[lang]:
                if f.get("ext") in ("vtt", "srt") and f.get("url"):
                    return f["url"]
    return None


def read_text(url: str) -> VideoText:
    import yt_dlp

    opts = {"quiet": True, "no_warnings": True, "skip_download": True, "noplaylist": True}
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except Exception as e:
        raise VideoError(_error_text(e)) from e
    subtitles = ""
    sub_url = _pick_subtitle(info)
    if sub_url:
        try:
            r = httpx.get(sub_url, timeout=30, follow_redirects=True)
            if r.status_code == 200:
                subtitles = vtt_to_text(r.text)
        except httpx.HTTPError:
            pass
    return VideoText(
        title=info.get("title") or "",
        description=info.get("description") or "",
        subtitles=subtitles,
        thumbnail=info.get("thumbnail"),
        duration=info.get("duration"),
    )


def _duration_filter(max_minutes: int):
    """Nur Videos bis max_minutes laden; ohne Längenangabe trotzdem laden (`<?`)."""
    import yt_dlp

    return yt_dlp.utils.match_filter_func(f"duration <? {max_minutes * 60}")


def download_audio(url: str, workdir: str, max_minutes: int) -> str:
    """Nur die Tonspur laden und als 16-kHz-Mono-WAV ablegen (für Whisper)."""
    import yt_dlp

    os.makedirs(workdir, exist_ok=True)
    opts = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "format": "bestaudio/best",
        "outtmpl": os.path.join(workdir, "ton.%(ext)s"),
        "match_filter": _duration_filter(max_minutes),
    }
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            ydl.download([url])
    except Exception as e:
        raise VideoError(_error_text(e)) from e
    files = [f for f in glob.glob(os.path.join(workdir, "ton.*")) if not f.endswith(".wav")]
    if not files:
        raise VideoError(f"Der Ton ließ sich nicht laden (Videos über {max_minutes} Minuten werden nicht angehört).")
    wav = os.path.join(workdir, "ton.wav")
    cmd = ["nice", "-n", "10", "ffmpeg", "-y", "-loglevel", "error", "-i", files[0], "-vn", "-ac", "1", "-ar", "16000", wav]
    try:
        subprocess.run(cmd, check=True, timeout=600)
    except (subprocess.SubprocessError, OSError) as e:
        raise VideoError("Der Ton ließ sich nicht umwandeln.") from e
    return wav
