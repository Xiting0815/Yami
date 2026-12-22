"""Lokale KI (Ollama): Text → Rezept als festes JSON."""
from __future__ import annotations

import json
from typing import Any

import httpx

from .normalize import CUISINES, KINDS, SIDE_SLOTS

MAX_INPUT_CHARS = 30000  # passt mit Anweisungen und Antwort in num_ctx 16384

RECIPE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "found": {"type": "boolean"},
        "title": {"type": "string"},
        "servings": {"type": ["integer", "null"]},
        "minutes": {"type": ["integer", "null"]},
        "cuisine": {"type": "string", "enum": list(CUISINES)},
        "kind": {"type": "string", "enum": list(KINDS)},
        "ingredients": {"type": "array", "items": {"type": "string"}},
        "steps": {"type": "array", "items": {"type": "string"}},
        # Nach den Listen: Die KI nennt die Zeilen im Wortlaut, normalize macht daraus Verweise (kleine Modelle verzählen sich)
        "sides": {
            "type": "array",
            "maxItems": 2,
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "slot": {"type": "string", "enum": list(SIDE_SLOTS)},
                    "ingredients": {"type": "array", "items": {"type": "string"}},
                    "steps": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["title", "slot", "ingredients", "steps"],
            },
        },
        "notes": {"type": "string"},
    },
    "required": ["found", "title", "servings", "minutes", "cuisine", "kind", "ingredients", "steps", "sides"],
}

SYSTEM_PROMPT = """Du überträgst Kochrezepte in eine feste deutsche Form für eine Rezept-App.

Regeln:
- Gib das Original-Rezept treu wieder. Erfinde nichts: keine Mengen, keine Zutaten, keine Schritte, die nicht im Text stehen oder gesagt werden.
- Fehlt bei einer Zutat die Menge, schreibe nur die Zutat (z. B. „Salz“).
- Stehen mehrere Rezepte im Text, nimm nur das erste bzw. das Hauptrezept.
- Alles auf Deutsch. Englische oder andere Sprachen übersetzen. Gerichtnamen, die im Deutschen üblich sind (z. B. Carbonara, Gyros), bleiben.
- Zutaten: eine Zutat pro Eintrag, Form „Menge Einheit Zutat“, z. B. „500 g Rinderhackfleisch“, „2 EL Olivenöl“, „1 Zwiebel“, „3 Zehe Knoblauch“.
  Einheiten nur: g, kg, ml, l, Stk, EL, TL, Prise, Bund, Zehe. Ganze Stücke ohne Einheit („2 Eier“).
  Umrechnen: 1 cup/Tasse = 240 ml (bei Mehl 120 g, Zucker 200 g, Butter 225 g), 1 oz = 28 g, 1 lb = 450 g, 1 tbsp = 1 EL, 1 tsp = 1 TL, Fahrenheit in °C.
  Zusätze wie „fein gehackt“ in Klammern dahinter, kein Komma: „1 Zwiebel (fein gewürfelt)“.
- Schritte: vollständig, in der Reihenfolge des Originals, je Schritt ein Arbeitsgang, sachlich, ohne Nummern, ohne Emojis, ohne Werbung oder Aufrufe zum Folgen/Liken.
- minutes: gesamte Zeit in Minuten, wenn genannt oder klar ableitbar, sonst null. servings: Portionen laut Rezept, sonst null.
- cuisine: de deutsch/österreichisch, it italienisch, as asiatisch, es spanisch, gr griechisch, us amerikanisch, fr französisch, tr türkisch, mx mexikanisch, in indisch, sonst other.
- kind: haupt, beilage, suppe, salat, dessert, fruehstueck, backen (Brot, Kuchen, Gebäck), snack.
- sides: nur Beilagen, die getrennt vom Hauptgericht zubereitet werden. Höchstens eine mit slot saettigung (Klöße, Kartoffeln, Reis, Brot) und eine mit slot gemuese (Rotkohl, Bohnen, Salat dazu). Bei Eintopf, Suppe, Pasta, Auflauf, Bowl und im Zweifel: sides leer.
  Die Zeilen der Beilage bleiben in ingredients und steps stehen. In sides wiederholst du ihre Zutatenzeilen wortgleich und von jedem ihrer Schritte die ersten fünf Wörter. Zutaten und Schritte, die auch zum Hauptgericht gehören, nennst du dort nicht. Beschreibt ein Satz im Original Hauptgericht und Beilage, mache daraus zwei Schritte.
  Beispiel (nur die Form) für Schnitzel mit Kartoffelsalat: "sides": [{"title": "Kartoffelsalat", "slot": "saettigung", "ingredients": ["800 g Kartoffeln (festkochend)", "150 ml Gemüsebrühe"], "steps": ["Kartoffeln kochen, pellen und in"]}]
- Keine Kalorien, keine Nährwerte.
- notes: nur kurze Hinweise aus dem Original (z. B. Variante, Aufbewahrung), sonst leer.
- Steht kein Rezept im Text: found=false und Listen leer."""


class OllamaError(RuntimeError):
    pass


FALLBACK_MODELS = ("qwen3:8b",)


def pick_model(tags: dict[str, Any], preferred: str = "") -> str:
    """OLLAMA_MODEL (Standard gemma4:26b), falls installiert; sonst qwen3:8b; sonst ein gemma-Modell; sonst das erste."""
    names = [m.get("name") or m.get("model") for m in tags.get("models", [])]
    names = [n for n in names if n]
    for want in (preferred, *FALLBACK_MODELS):
        if not want:
            continue
        for n in names:
            if n == want or n == f"{want}:latest":
                return n
    for n in names:
        if "gemma" in n.lower():
            return n
    if names:
        return names[0]
    raise OllamaError("Auf dem Rechner mit der KI ist kein Modell installiert.")


class Ollama:
    def __init__(self, base_url: str, model: str = "", num_ctx: int = 16384, timeout: int = 1800,
                 client: httpx.Client | None = None):
        self.base_url = base_url.rstrip("/")
        self.preferred = model
        self.num_ctx = num_ctx
        self.client = client or httpx.Client(timeout=httpx.Timeout(timeout, connect=10))

    def model(self) -> str:
        try:
            r = self.client.get(f"{self.base_url}/api/tags")
            r.raise_for_status()
        except httpx.HTTPError as e:
            raise OllamaError("Die lokale KI (Ollama) ist nicht erreichbar.") from e
        return pick_model(r.json(), self.preferred)

    def extract(self, text: str, hint: str = "") -> dict[str, Any]:
        content = text.strip()[:MAX_INPUT_CHARS]
        user = (f"Quelle: {hint}\n\n" if hint else "") + "Text:\n" + content
        body = {
            "model": self.model(),
            "stream": False,
            "think": False,  # ohne Denk-Modus: schneller, Antwort direkt als JSON
            "keep_alive": "10m",
            "format": RECIPE_SCHEMA,
            "options": {"temperature": 0.1, "num_ctx": self.num_ctx},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user},
            ],
        }
        try:
            r = self.client.post(f"{self.base_url}/api/chat", json=body)
            r.raise_for_status()
        except httpx.HTTPError as e:
            raise OllamaError("Die lokale KI (Ollama) ist nicht erreichbar.") from e
        msg = (r.json().get("message") or {}).get("content", "")
        try:
            data = json.loads(msg)
        except json.JSONDecodeError as e:
            raise OllamaError("Die KI hat keine lesbare Antwort geliefert.") from e
        if not isinstance(data, dict):
            raise OllamaError("Die KI hat keine lesbare Antwort geliefert.")
        return data
