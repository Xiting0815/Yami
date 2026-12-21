"""Ablauf eines Imports: erster Treffer gewinnt (schema.org → Text unter dem Video → Ton → Seitentext)."""
from __future__ import annotations

import shutil
import tempfile
from dataclasses import dataclass
from typing import Any, Callable

from . import detect, image, video, web
from .normalize import normalize_recipe

SCHRITT_SEITE = "Seite lesen"
SCHRITT_VIDEO_TEXT = "Text unter dem Video lesen"
SCHRITT_TON = "Ton anhören"
SCHRITT_ORDNEN = "Rezept ordnen"

KEIN_REZEPT = "Kein Rezept gefunden."
# Video zeigt die Zubereitung nur im Bild: Zutaten übernehmen, Schritt verweist aufs Original (nichts erfinden)
HINWEIS_VIDEO = "Die Zubereitung steht nicht im Text – siehe Original-Video."


class ImportFailed(RuntimeError):
    """Fehler mit deutschem Klartext für den Nutzer."""


@dataclass
class Deps:
    """Austauschbare Bausteine (in Tests ersetzt)."""
    extract: Callable[[str, str], dict[str, Any]]           # (text, quelle) → KI-Antwort
    fetch_html: Callable[[str], tuple[str, str]] = web.fetch_html
    read_video: Callable[[str], video.VideoText] = video.read_text
    download_audio: Callable[[str, str], str] | None = None  # (url, ordner) → wav
    transcribe: Callable[[str], str] | None = None           # wav → Text
    fetch_image: Callable[[Any], str | None] = image.fetch_image
    tmp_dir: str | None = None


def _order(deps: Deps, step: Callable[[str], None], text: str, *, url: str | None, kind: str,
           image_url: Any = None, allow_no_steps: bool = False) -> dict[str, Any]:
    step(SCHRITT_ORDNEN)
    raw = deps.extract(text, url or "geteilter Text")
    if allow_no_steps and raw.get("found") is not False and not raw.get("steps"):
        raw = {**raw, "steps": [HINWEIS_VIDEO]}
    pic = deps.fetch_image(image_url) if image_url else None
    try:
        return normalize_recipe(raw, source_url=url, source_kind=kind, image=pic)
    except ValueError as e:
        raise ImportFailed(KEIN_REZEPT) from e


def _from_video(deps: Deps, step: Callable[[str], None], url: str, kind: str, shared: str) -> dict[str, Any]:
    step(SCHRITT_VIDEO_TEXT)
    try:
        vt = deps.read_video(url)
    except video.VideoError as e:
        # Geteilte Bildunterschrift reicht notfalls (Zutaten, Schritte ggf. nur im Video)
        if detect.looks_like_recipe(shared):
            return _order(deps, step, shared, url=url, kind=kind, allow_no_steps=True)
        # Instagram gibt ohne Anmeldung oft nichts über yt-dlp her – die Seite selbst nennt die Bildunterschrift manchmal
        fallback = _page_caption(deps, url)
        if fallback and detect.looks_like_recipe(fallback.description):
            return _order(deps, step, fallback.description, url=url, kind=kind, image_url=fallback.image_url,
                          allow_no_steps=True)
        raise ImportFailed(str(e)) from e
    text = "\n\n".join(x for x in (shared, vt.combined()) if x)
    caption_ok = detect.looks_like_recipe(text)
    can_listen = bool(deps.download_audio and deps.transcribe)
    if caption_ok:
        try:
            return _order(deps, step, text, url=url, kind=kind, image_url=vt.thumbnail)
        except ImportFailed:
            # Oft stehen nur die Zutaten unter dem Video, die Zubereitung wird gesprochen → Ton anhören
            if not can_listen:
                return _order(deps, step, text, url=url, kind=kind, image_url=vt.thumbnail, allow_no_steps=True)
    elif not can_listen:
        raise ImportFailed(KEIN_REZEPT)
    step(SCHRITT_TON)
    work = tempfile.mkdtemp(prefix="ton-", dir=deps.tmp_dir)
    try:
        try:
            wav = deps.download_audio(url, work)  # type: ignore[misc]
            spoken = deps.transcribe(wav)  # type: ignore[misc]
        except video.VideoError as e:
            if caption_ok:
                return _order(deps, step, text, url=url, kind=kind, image_url=vt.thumbnail, allow_no_steps=True)
            raise ImportFailed(str(e)) from e
    finally:
        shutil.rmtree(work, ignore_errors=True)
    if not spoken.strip() and not text.strip():
        raise ImportFailed(KEIN_REZEPT)
    full = text + ("\n\nGesprochener Text:\n" + spoken if spoken.strip() else "")
    return _order(deps, step, full, url=url, kind=kind, image_url=vt.thumbnail, allow_no_steps=True)


def _page_caption(deps: Deps, url: str) -> web.PageInfo | None:
    try:
        html, _ = deps.fetch_html(url)
    except web.FetchError:
        return None
    return web.page_info(html)


def _from_web(deps: Deps, step: Callable[[str], None], url: str, shared: str) -> dict[str, Any]:
    step(SCHRITT_SEITE)
    try:
        html, final_url = deps.fetch_html(url)
    except web.FetchError as e:
        raise ImportFailed(str(e)) from e
    found = web.schema_recipe(html, final_url)
    if found:
        return _order(deps, step, found.text, url=url, kind="web", image_url=found.image_url)
    info = web.page_info(html)
    text = "\n\n".join(x for x in (shared, info.title, info.description, info.text) if x)
    if detect.recipe_score(text) < 3:
        raise ImportFailed(KEIN_REZEPT)
    return _order(deps, step, text, url=url, kind="web", image_url=info.image_url)


def run(url: str | None, text: str | None, deps: Deps, step: Callable[[str], None]) -> dict[str, Any]:
    text = (text or "").strip()
    url = (url or "").strip() or detect.find_url(text)
    shared = detect.strip_urls(text) if text else ""
    kind = detect.source_kind(url)

    # Geteilter Text ist schon ein Rezept (z. B. kopierte Bildunterschrift) → direkt zur KI
    if shared and (not url or detect.looks_like_recipe(shared)):
        if url and detect.is_video_link(url):
            return _from_video(deps, step, url, kind, shared)
        return _order(deps, step, shared, url=url, kind=kind)
    if not url:
        raise ImportFailed("Weder Link noch Text erhalten.")
    if detect.is_video_link(url):
        return _from_video(deps, step, url, kind, shared)
    return _from_web(deps, step, url, shared)
