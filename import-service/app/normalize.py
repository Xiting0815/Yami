"""Nachbearbeitung der KI-Antwort: feste Form, deutsche Einheiten, keine Lücken."""
from __future__ import annotations

import re
from typing import Any, Callable

CUISINES = ("de", "it", "as", "es", "gr", "us", "fr", "tr", "mx", "in", "other")
KINDS = ("haupt", "beilage", "suppe", "salat", "dessert", "fruehstueck", "backen", "snack")
SIDE_SLOTS = ("saettigung", "gemuese")
SOURCE_KINDS = ("web", "instagram", "tiktok", "youtube", "text")

_FRAC = {"½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125}

# Zielmaß je Quelleinheit: (Faktor, Zieleinheit)
_CONVERT: dict[str, tuple[float, str]] = {
    "cup": (240, "ml"), "cups": (240, "ml"), "c": (240, "ml"),
    "tasse": (240, "ml"), "tassen": (240, "ml"),
    "oz": (28.35, "g"), "ounce": (28.35, "g"), "ounces": (28.35, "g"),
    "lb": (453.6, "g"), "lbs": (453.6, "g"), "pound": (453.6, "g"), "pounds": (453.6, "g"),
    "fl oz": (29.57, "ml"), "pint": (473, "ml"), "pints": (473, "ml"), "quart": (946, "ml"), "quarts": (946, "ml"),
    "stick": (113, "g"), "sticks": (113, "g"),  # Butter
}
# reine Umbenennung
_RENAME: dict[str, str] = {
    "tbsp": "EL", "tbs": "EL", "tablespoon": "EL", "tablespoons": "EL", "esslöffel": "EL", "el": "EL",
    "tsp": "TL", "teaspoon": "TL", "teaspoons": "TL", "teelöffel": "TL", "tl": "TL",
    "gramm": "g", "gr": "g", "grams": "g", "gram": "g", "g": "g",
    "kilogramm": "kg", "kg": "kg",
    "milliliter": "ml", "ml": "ml", "liter": "l", "l": "l",
    "stück": "Stk", "stk": "Stk", "st": "Stk",
    "prise": "Prise", "prisen": "Prise", "pinch": "Prise",
    "bund": "Bund", "zehe": "Zehe", "zehen": "Zehe", "clove": "Zehe", "cloves": "Zehe",
}
_UNIT_WORDS = sorted(set(_CONVERT) | set(_RENAME), key=len, reverse=True)
_AMOUNT = r"(?P<amount>\d+\s+\d+/\d+|\d+\s*[½¼¾⅓⅔⅛]|\d+/\d+|\d+(?:[.,]\d+)?|[½¼¾⅓⅔⅛])"
_LINE_RE = re.compile(
    r"^" + _AMOUNT + r"\s*(?P<unit>" + "|".join(re.escape(u) for u in _UNIT_WORDS) + r")\.?(?=\s|$)\s*(?P<rest>.*)$",
    re.I,
)


def parse_amount(s: str) -> float | None:
    s = s.strip()
    m = re.fullmatch(r"(\d+)\s+(\d+)/(\d+)", s)
    if m and int(m.group(3)):
        return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.fullmatch(r"(\d+)\s*([½¼¾⅓⅔⅛])", s)
    if m:
        return int(m.group(1)) + _FRAC[m.group(2)]
    m = re.fullmatch(r"(\d+)/(\d+)", s)
    if m and int(m.group(2)):
        return int(m.group(1)) / int(m.group(2))
    if s in _FRAC:
        return _FRAC[s]
    try:
        return float(s.replace(",", "."))
    except ValueError:
        return None


def fmt_amount(x: float) -> str:
    if abs(x - round(x)) < 0.01:
        return str(int(round(x)))
    return f"{x:.2f}".rstrip("0").rstrip(".").replace(".", ",")


def _round_metric(x: float, unit: str) -> float:
    """Umgerechnete Mengen glatt runden: 907 g → 900 g, 227 g → 225 g, 480 ml bleibt."""
    if unit == "ml":
        step = 50 if x >= 1000 else 10 if x >= 100 else 5
    else:
        step = 50 if x >= 500 else 25 if x >= 100 else 5 if x >= 20 else 1
    return round(x / step) * step


def convert_line(line: str) -> str:
    """Eine Zutatenzeile in deutsche Einheiten bringen. Zeilen ohne Menge bleiben unverändert."""
    s = re.sub(r"\s+", " ", line.strip().lstrip("-•*▢·✓ ").strip())
    m = _LINE_RE.match(s)
    if not m:
        return s
    amount = parse_amount(m.group("amount"))
    unit_raw = m.group("unit").lower()
    rest = m.group("rest").strip()
    if amount is None:
        return s
    # „of“ / „von“ nach Einheit: „1 cup of flour“
    rest = re.sub(r"^(of|von)\s+", "", rest, flags=re.I)
    if unit_raw in _CONVERT:
        factor, unit = _CONVERT[unit_raw]
        value = _round_metric(amount * factor, unit)
        if unit == "g" and value >= 1000 and value % 50 == 0:
            return f"{fmt_amount(value / 1000)} kg {rest}".strip()
        return f"{fmt_amount(value)} {unit} {rest}".strip()
    unit = _RENAME.get(unit_raw, m.group("unit"))
    return f"{fmt_amount(amount)} {unit} {rest}".strip()


_DESCRIPTOR = re.compile(
    r",\s*((fein|grob|in|gewürfelt|gehackt|geschnitten|geschält|gerieben|gepresst|zerdrückt|frisch|gemahlen|"
    r"klein|groß|zimmerwarm|weich|kalt|optional|nach Belieben|nach Geschmack)\b.*)$",
    re.I,
)


def tidy_ingredient(line: str) -> str:
    """Zusätze hinter Komma in Klammern setzen (Gusto teilt Zeilen sonst am Komma)."""
    s = convert_line(line)
    m = _DESCRIPTOR.search(s)
    if m:
        s = s[: m.start()].rstrip() + f" ({m.group(1).strip()})"
    # übrige Kommas zwischen Wörtern (nicht in Zahlen) entschärfen
    s = re.sub(r"(?<!\d),(?!\d)\s*", " / ", s)
    return s.strip()


def fahrenheit_to_celsius(text: str) -> str:
    def repl(m: re.Match[str]) -> str:
        f = float(m.group(1))
        c = round((f - 32) * 5 / 9 / 5) * 5
        return f"{c} °C"

    return re.sub(r"(\d{3})\s*°?\s*(?:F\b|Fahrenheit|degrees F)", repl, text)


_KCAL = re.compile(r"(kcal|kalorien|calories|kj\b|nährwert|nutrition|protein|eiweiß)", re.I)


def _str(v: Any) -> str:
    return v.strip() if isinstance(v, str) else ""


def _pos_int(v: Any, lo: int, hi: int) -> int | None:
    try:
        n = int(round(float(v)))
    except (TypeError, ValueError):
        return None
    return n if lo <= n <= hi else None


def _clean_step(text: str) -> str:
    return fahrenheit_to_celsius(re.sub(r"^\s*(\d+[.)]|schritt\s*\d+:?)\s*", "", text.strip(), flags=re.I))


def _clean_rows(raw: Any, clean: Callable[[str], str]) -> tuple[list[str], list[tuple[str, int | None]]]:
    """→ (Ausgabezeilen, alle gelesenen Zeilen mit ihrer Stelle in der Ausgabe; None = herausgefiltert)."""
    out: list[str] = []
    rows: list[tuple[str, int | None]] = []
    for x in raw or []:
        line = clean(x) if isinstance(x, str) else ""
        if not line:
            continue
        if _KCAL.search(line):
            rows.append((line, None))
        else:
            rows.append((line, len(out)))
            out.append(line)
    return out, rows


def _key(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip(" .…").casefold()


def _ingredient_name(line: str) -> str:
    """„800 g Kartoffeln (mehlig)“ → „kartoffeln“"""
    m = _LINE_RE.match(line)
    rest = m.group("rest") if m else re.sub(r"^" + _AMOUNT + r"\s+", "", line)
    return _key(re.sub(r"\([^)]*\)", " ", rest))


def _find_ingredient(text: str, rows: list[tuple[str, int | None]], taken: set[int]) -> int | None:
    """Zeile im Wortlaut, sonst über den Namen, wenn er nur einmal vorkommt. Wirft LookupError, wenn unklar."""
    line = tidy_ingredient(text)
    same = [i for row, i in rows if _key(row) == _key(line)]
    if same:
        # Gleichlautende Zeilen („1 TL Salz“ mehrfach): die letzte, die noch keine Beilage nutzt
        return next((i for i in reversed(same) if i is not None and i not in taken), same[-1])
    named = [i for row, i in rows if _ingredient_name(row) == _ingredient_name(line)]
    if len(named) != 1 or not _ingredient_name(line):
        raise LookupError(text)
    return named[0]


def _find_step(text: str, rows: list[tuple[str, int | None]]) -> int | None:
    """Schritt über seine ersten Wörter; None, wenn keiner oder mehrere passen."""
    start = _key(_clean_step(text))
    same = [i for row, i in rows if _key(row) == start]
    if not same and " " in start:
        same = [i for row, i in rows if re.match(re.escape(start) + r"(?!\w)", _key(row))]
    return same[0] if len(same) == 1 else None


def _resolve_side(side: Any, ing_rows: list[tuple[str, int | None]], step_rows: list[tuple[str, int | None]],
                  taken: set[int]) -> dict[str, Any] | None:
    """Eine Beilage der KI → Verweise auf die Ausgabelisten; None, wenn sie nicht sauber zuzuordnen ist."""
    if not isinstance(side, dict):
        return None
    title = _str(side.get("title"))
    slot = _str(side.get("slot")).lower().replace("ä", "ae").replace("ü", "ue")
    names, starts = side.get("ingredients"), side.get("steps") or []
    if not title or slot not in SIDE_SLOTS or not isinstance(names, list) or not isinstance(starts, list):
        return None
    if not all(isinstance(x, str) for x in [*names, *starts]):
        return None
    ingredients: set[int] = set()
    for name in names:
        try:
            i = _find_ingredient(name, ing_rows, taken | ingredients)
        except LookupError:
            return None  # halbe Beilage wäre schlimmer als keine: beim Tauschen bliebe ein Rest stehen
        if i is not None:
            ingredients.add(i)
    if not ingredients:
        return None
    steps = {i for i in (_find_step(x, step_rows) for x in starts) if i is not None}
    return {"title": title[:80], "slot": slot, "ingredients": sorted(ingredients), "steps": sorted(steps)}


def _resolve_sides(raw: Any, ing_rows: list[tuple[str, int | None]], step_rows: list[tuple[str, int | None]],
                   n_ingredients: int, n_steps: int) -> list[dict[str, Any]]:
    """Höchstens eine Beilage je Platz. Was nicht eindeutig ist, fällt weg – das Rezept bleibt davon unberührt."""
    def leaves_main(sides: list[dict[str, Any]]) -> bool:
        return (len({i for s in sides for i in s["ingredients"]}) < n_ingredients
                and len({i for s in sides for i in s["steps"]}) < n_steps)

    out: list[dict[str, Any]] = []
    for entry in raw if isinstance(raw, list) else []:
        side = _resolve_side(entry, ing_rows, step_rows, {i for s in out for i in s["ingredients"]})
        if side and leaves_main([side]) and all(s["slot"] != side["slot"] for s in out):
            out.append(side)
    if len(out) == 2:
        a, b = out
        overlap = any(set(a[k]) & set(b[k]) for k in ("ingredients", "steps"))
        if overlap or not leaves_main(out):
            return []
    return out


def normalize_recipe(raw: dict[str, Any], *, source_url: str | None, source_kind: str, image: str | None) -> dict[str, Any]:
    """KI-Antwort → feste Ausgabe-Form. Wirft ValueError, wenn kein Rezept darin steckt."""
    title = _str(raw.get("title"))
    ingredients, ing_rows = _clean_rows(raw.get("ingredients"), tidy_ingredient)
    steps, step_rows = _clean_rows(raw.get("steps"), _clean_step)
    if raw.get("found") is False or not title or len(ingredients) < 2 or not steps:
        raise ValueError("kein Rezept")
    cuisine = _str(raw.get("cuisine")).lower()
    kind = _str(raw.get("kind")).lower().replace("ü", "ue")
    notes = _str(raw.get("notes"))
    out: dict[str, Any] = {
        "title": title[:120],
        "servings": _pos_int(raw.get("servings"), 1, 50),
        "minutes": _pos_int(raw.get("minutes"), 1, 72 * 60),
        "cuisine": cuisine if cuisine in CUISINES else "other",
        "kind": kind if kind in KINDS else "haupt",
        "ingredients": ingredients,
        "steps": steps,
        "source_url": source_url,
        "source_kind": source_kind if source_kind in SOURCE_KINDS else "web",
        "image": image,
    }
    if notes and not _KCAL.search(notes):
        out["notes"] = notes[:600]
    sides = _resolve_sides(raw.get("sides"), ing_rows, step_rows, len(ingredients), len(steps))
    if sides:
        out["sides"] = sides
    return out
