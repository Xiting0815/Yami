# Rezept-Import per „Teilen“ – Design

## Ziel und Warum
Rezepte aus Instagram, TikTok, YouTube und Chrome-Webseiten mit „Teilen → Gusto“ übernehmen, ohne abzutippen. Das Rezept steht mal im Text unter dem Video, mal nur gesprochen. Dauer ist egal (Nutzer). Alles lokal: KI (Ollama, gemma4:26b) läuft auf dem Mac im Heimnetz (http://192.168.0.48:11434), der Abhol-Dienst mit Whisper als Docker-Container auf dem HP (Linux). Beide laufen immer.

## Nicht-Ziele / Anti-Ziele
- Keine native Android-App, keine Cloud-KI, kein API-Schlüssel nötig.
- Kein automatisches Speichern: der Nutzer prüft im Editor und speichert selbst.
- Keine Kalorien/Nährwerte anzeigen. Kein Login bei Instagram/TikTok.

## Ansätze
1. **Gewählt: Abhol-Dienst auf dem HP (Docker) + KI auf dem Mac + Home Assistant als Vermittler.** Dienst (Docker) holt Link-Inhalt (schema.org/Recipe, yt-dlp-Text, sonst Ton → Whisper), Ollama macht daraus ein Rezept. Gusto erreicht den Dienst über die vorhandene HA-WebSocket-Verbindung (Gusto läuft auf HTTPS im Internet und darf das Heimnetz nicht direkt ansprechen). Funktioniert auch unterwegs.
2. Cloud-KI (Claude-Schlüssel) direkt aus Gusto: verworfen, Nutzer will die lokale KI; Video-Ton ginge so nicht.
3. Nur Text einfügen ohne Dienst: verworfen, gesprochene Rezepte und Webseiten wären nicht abgedeckt.

## Ablauf
1. Android „Teilen → Gusto“ (Web Share Target im Manifest, GET mit title/text/url). Auch: „Rezept importieren“ in Gusto mit Link- oder Textfeld (MacBook), App-Verknüpfung „Rezept importieren“.
2. Gusto ruft HA-Skript `script.gusto_rezept_import` (start, return_response) → HA `rest_command` → Dienst `POST /jobs` {url, text} → Job-ID. Gusto fragt per `script.gusto_rezept_status` (→ `GET /jobs/{id}`) alle paar Sekunden; Job-IDs liegen lokal in Gusto, Import überlebt Schließen der App („Import läuft …“, Hinweis wenn fertig).
3. Dienst, in dieser Reihenfolge, erster Treffer gewinnt:
   a. Webseite: schema.org/Recipe (JSON-LD/Microdata, Bibliothek recipe-scrapers).
   b. Video-Link: yt-dlp holt Beschreibung/Untertitel/Vorschaubild ohne Download des Videos. Sieht der Text nach Rezept aus → Ollama.
   c. Sonst Ton laden (yt-dlp, ffmpeg) → faster-whisper (lokal, CPU) → Ollama.
   d. Webseite ohne schema.org: Seitentext → Ollama.
   Ollama-Ausgabe als festes JSON (format=json-Schema): Titel (deutsch), Portionen, Zeit (min), Küche (de/it/as/es/gr/us/…), Art (haupt/…), Zutaten als deutsche Zeilen „Menge Einheit Zutat“ in g/ml/Stk/EL/TL (Tassen/oz umgerechnet), Schritte (deutsch, sachlich), Quelle-URL, Foto (Vorschaubild als Daten-URL, verkleinert). Englische Rezepte werden übersetzt.
4. Gusto öffnet den vorhandenen Rezept-Editor ausgefüllt; Zutaten laufen durch die vorhandene Zuordnung (`parseIngredientText`), Unbekanntes wird markiert („Als neue Zutat anlegen“). Quelle wird beim Rezept gespeichert und angezeigt.

## Lernen (Priorität)
Ein importiertes und gespeichertes Rezept ist ein starkes Vorliebe-Signal (Küche, Hauptzutat, Zeit, Art) in `src/learning.ts`, stärker als ein Wisch nach rechts. Importierte Rezepte kommen wie eigene Rezepte in Wisch-Stapel/Wochenvorschlag. Abgebrochene Importe zählen nicht.

## Rahmen
- Dienst: Python, FastAPI, Docker Compose, Port 8765, Umgebungsvariablen OLLAMA_URL, OLLAMA_MODEL (Standard gemma4:26b, Ersatz qwen3:8b), WHISPER_MODEL (small). Kein Zugriff von außen nötig, nur aus dem Heimnetz (HA). Einfacher Schlüssel im Header (vom Nutzer gesetzt, in HA-secrets), damit nicht jedes Gerät im Netz Jobs starten kann.
- HA: `rest_command` (YAML, Zeitlimit großzügig) + zwei Skripte mit Antwort. Token bleibt lokal wie bisher.
- Fehler sprechend auf Deutsch: Dienst nicht erreichbar / kein Rezept gefunden / Video privat.
- Texte mit unslop prüfen.

## Dem Bauenden überlassen
Interne Struktur des Dienstes, Prompt-Wortlaut, Polling-Intervall, genaue Kachel-/Sheet-Gestaltung im bestehenden Gusto-Stil.
