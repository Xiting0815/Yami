"""Vorschaubild laden und als kleine JPEG-Daten-URL ablegen."""
from __future__ import annotations

import base64
import io

import httpx
from PIL import Image

MAX_BYTES = 150_000
MAX_SIDE = 900


def to_data_url(raw: bytes, max_bytes: int = MAX_BYTES) -> str | None:
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
    except Exception:
        return None
    img = img.convert("RGB")
    side = MAX_SIDE
    while side >= 200:
        im = img.copy()
        im.thumbnail((side, side))
        for q in (82, 72, 62, 52):
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
            if buf.tell() <= max_bytes:
                return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
        side = int(side * 0.75)
    return None


def fetch_image(url: str | list | None, client: httpx.Client | None = None) -> str | None:
    if isinstance(url, list):
        url = url[0] if url else None
    if not url or not isinstance(url, str) or not url.startswith("http"):
        return None
    c = client or httpx.Client(timeout=20, follow_redirects=True)
    try:
        r = c.get(url)
        if r.status_code != 200 or len(r.content) > 15_000_000:
            return None
    except httpx.HTTPError:
        return None
    return to_data_url(r.content)
