"""Erkennen: Welche Art Link? Sieht ein Text nach Rezept aus?"""
from __future__ import annotations

import re
from urllib.parse import urlparse

URL_RE = re.compile(r"https?://[^\s<>\"']+", re.I)


def source_kind(url: str | None) -> str:
    if not url:
        return "text"
    host = (urlparse(url).hostname or "").lower()
    if host.endswith("instagram.com") or host == "instagr.am":
        return "instagram"
    if host.endswith("tiktok.com"):
        return "tiktok"
    if host.endswith("youtube.com") or host == "youtu.be":
        return "youtube"
    return "web"


def is_video_link(url: str | None) -> bool:
    return source_kind(url) in ("instagram", "tiktok", "youtube")


def find_url(text: str | None) -> str | None:
    """Erster Link in einem geteilten Text (Android teilt oft „Titel https://…“)."""
    if not text:
        return None
    m = URL_RE.search(text)
    return m.group(0).rstrip(").,;!?") if m else None


def strip_urls(text: str) -> str:
    return URL_RE.sub(" ", text).strip()


_UNIT = (
    r"(g|gr|kg|ml|l|cl|dl|el|tl|esslöffel|teelöffel|prise|prisen|bund|zehen?|stk|stück|dose|dosen|"
    r"packung|pck|becher|tasse|tassen|cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|"
    r"grams?|cloves?|pinch|can|cans)"
)
# Menge mit Einheit (auch mitten im Satz): „500 g Hack“, „2 EL Öl“, „1/2 cup flour“, „½ TL Salz“
_QTY_LINE = re.compile(
    r"(?:^|[\s,:;(•*▢·✓-])(\d+([.,/]\d+)?|[½¼¾⅓⅔⅛])(\s*[-–]\s*\d+)?\s*" + _UNIT + r"\b",
    re.I | re.M,
)
# Zeile mit Zahl am Anfang: „3 Eier“, „2 Zwiebeln“
_NUM_LINE = re.compile(r"^\s*[-•*▢·✓]?\s*(\d+|[½¼¾⅓⅔⅛])\s+\S", re.M)
_KEYWORDS = re.compile(
    r"\b(zutaten|zubereitung|rezept|anleitung|ingredients?|instructions|method|directions|recipe|"
    r"ingredienti|preparazione|ingredientes|preparación|backofen|ofen|vorheizen|preheat|anbraten|köcheln|"
    r"simmer|bake|backen|würzen|season)\b",
    re.I,
)


def recipe_score(text: str | None) -> int:
    if not text:
        return 0
    qty = len(_QTY_LINE.findall(text))
    num = len(_NUM_LINE.findall(text))
    kw = len(set(m.lower() for m in _KEYWORDS.findall(text)))
    return qty * 3 + min(num, 10) + kw * 2


def looks_like_recipe(text: str | None) -> bool:
    """Mindestens ein paar Mengenangaben oder deutliche Rezept-Wörter plus Mengen."""
    if not text or len(text.strip()) < 40:
        return False
    qty = len(_QTY_LINE.findall(text))
    kw = len(set(m.lower() for m in _KEYWORDS.findall(text)))
    if qty >= 3:
        return True
    return qty >= 2 and kw >= 1 or (kw >= 2 and len(_NUM_LINE.findall(text)) >= 3)
