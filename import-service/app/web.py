"""Webseiten lesen: schema.org/Recipe zuerst, sonst sichtbarer Seitentext."""
from __future__ import annotations

import re
from dataclasses import dataclass, field

import httpx
from bs4 import BeautifulSoup

UA = (
    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/130.0 Mobile Safari/537.36"
)


class FetchError(RuntimeError):
    pass


@dataclass
class PageRecipe:
    """Was aus schema.org gelesen wurde – als Text für die KI aufbereitet."""
    text: str
    image_url: str | None = None


@dataclass
class PageInfo:
    text: str = ""
    title: str = ""
    description: str = ""
    image_url: str | None = None
    extra: dict = field(default_factory=dict)


def fetch_html(url: str, client: httpx.Client | None = None) -> tuple[str, str]:
    """→ (html, endgültige URL)"""
    c = client or httpx.Client(timeout=30, follow_redirects=True, headers={"User-Agent": UA, "Accept-Language": "de,en;q=0.8"})
    try:
        r = c.get(url)
    except httpx.HTTPError as e:
        raise FetchError("Die Seite ließ sich nicht laden.") from e
    if r.status_code in (401, 403):
        raise FetchError("Die Seite ist nicht öffentlich oder blockiert den Abruf.")
    if r.status_code >= 400:
        raise FetchError(f"Die Seite ließ sich nicht laden (Fehler {r.status_code}).")
    return r.text, str(r.url)


def _safe(fn, default=None):
    try:
        v = fn()
    except Exception:  # recipe-scrapers wirft bei fehlenden Feldern verschiedene Fehler
        return default
    return v if v not in (None, "", []) else default


def schema_recipe(html: str, url: str) -> PageRecipe | None:
    """schema.org/Recipe (JSON-LD oder Microdata) über recipe-scrapers."""
    try:
        from recipe_scrapers import scrape_html

        s = scrape_html(html, url, supported_only=False)
    except Exception:
        return None
    ingredients = _safe(s.ingredients, [])
    steps = _safe(s.instructions_list, []) or [x for x in (_safe(s.instructions, "") or "").split("\n") if x.strip()]
    title = _safe(s.title, "")
    if not title or len(ingredients) < 2 or not steps:
        return None
    lines = [f"Titel: {title}"]
    for label, fn in (("Portionen", s.yields), ("Gesamtzeit (min)", s.total_time), ("Küche", s.cuisine),
                      ("Kategorie", s.category), ("Beschreibung", s.description)):
        v = _safe(fn)
        if v:
            lines.append(f"{label}: {v}")
    lines.append("Zutaten:")
    lines += [f"- {i}" for i in ingredients]
    lines.append("Zubereitung:")
    lines += [f"{n}. {st}" for n, st in enumerate(steps, 1)]
    return PageRecipe(text="\n".join(lines), image_url=_safe(s.image))


def page_info(html: str) -> PageInfo:
    soup = BeautifulSoup(html, "lxml")

    def meta(*names: str) -> str:
        for n in names:
            tag = soup.find("meta", attrs={"property": n}) or soup.find("meta", attrs={"name": n})
            if tag and tag.get("content"):
                return str(tag["content"]).strip()
        return ""

    info = PageInfo(
        title=meta("og:title", "twitter:title") or (soup.title.get_text(strip=True) if soup.title else ""),
        description=meta("og:description", "description", "twitter:description"),
        image_url=meta("og:image", "twitter:image") or None,
    )
    for tag in soup(["script", "style", "noscript", "nav", "footer", "header", "aside", "form", "svg", "iframe"]):
        tag.decompose()
    main = soup.find("article") or soup.find("main") or soup.body or soup
    text = main.get_text("\n", strip=True)
    info.text = re.sub(r"\n{2,}", "\n", text)
    return info
