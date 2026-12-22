# Gusto-Import-Dienst

Holt Rezepte aus Links (Instagram, TikTok, YouTube, Rezept-Webseiten) oder aus geteiltem Text und bringt sie in die feste Form, die Gusto versteht. Die KI läuft lokal: Ollama auf dem Mac (`http://192.168.0.48:11434`). Dieser Dienst läuft auf dem HP ProDesk (Proxmox) in einem eigenen Linux-Container (LXC) mit Docker und hört dort auf Port **8765**.

Ablauf: Gusto → Home Assistant → dieser Dienst → Ollama auf dem Mac. Gusto spricht den Dienst nie direkt an.

Was der Dienst der Reihe nach versucht (der erste Treffer gewinnt):

1. **Seite lesen:** Rezept-Webseiten haben meist ein maschinenlesbares Rezept (schema.org). Das wird genommen.
2. **Text unter dem Video lesen:** Bei Instagram, TikTok und YouTube liest der Dienst Beschreibung und Untertitel, ohne das Video herunterzuladen.
3. **Ton anhören:** Steht dort kein Rezept, lädt er nur die Tonspur und schreibt mit (Whisper, im Container auf dem ProDesk).
4. **Rezept ordnen:** Ollama macht aus dem Text ein Rezept auf Deutsch, mit g/ml/EL/TL.

Ein Auftrag nach dem anderen. Das schont ProDesk und Mac. Wie lange es dauert, ist egal: Gusto fragt regelmäßig nach.

---

## Einrichtung (einmalig)

Drei Teile: A) Container in Proxmox anlegen, B) Docker in den Container, C) Dienst starten.
Befehle in grauen Kästen tippst du einzeln ein und bestätigst jeden mit Enter. In der Proxmox-Konsole fügst du kopierten Text mit **Strg+Umschalt+V** ein (oder Rechtsklick → Einfügen).

Proxmox zeigt die Oberfläche je nach Einstellung auf Deutsch oder Englisch. Hier steht der deutsche Begriff, der englische in Klammern.

### A1: Vorlage für Debian 12 laden

1. Am MacBook im Browser `https://192.168.0.228:8006` öffnen. Die Warnung zum Zertifikat bestätigen („Erweitert“ → „Weiter zu …“) und mit deinem Proxmox-Benutzer anmelden (meist `root`, Bereich „Linux PAM“).
2. Links im Baum unter **pve** auf den Speicher **local (pve)** klicken.
3. In der mittleren Spalte **CT-Vorlagen** (CT Templates) wählen.
4. Oben auf **Vorlagen** (Templates) klicken.
5. In der Liste nach `debian-12` suchen, Eintrag **debian-12-standard** markieren, unten **Herunterladen** (Download). Warten, bis „TASK OK“ erscheint, Fenster schließen.

### A2: Container anlegen

Oben rechts auf **Erstelle CT** (Create CT) klicken. Der Assistent hat mehrere Reiter:

**Allgemein** (General)
- Knoten (Node): `pve`
- CT ID: vorgeschlagene Nummer lassen (z. B. `103`)
- Hostname: `gusto-import`
- Unprivilegierter Container (Unprivileged container): **Haken an**
- Nesting: **Haken an** (nötig für Docker)
- Passwort (Password) und Passwort bestätigen: ein Passwort ausdenken und notieren – damit meldest du dich gleich im Container an
- **Weiter** (Next)

**Vorlage** (Template)
- Speicher (Storage): `local`
- Vorlage (Template): `debian-12-standard_…`
- **Weiter**

**Festplatten** (Disks)
- Speicher (Storage): `local-lvm`
- Disk-Größe (Disk size) GiB: `10`
- **Weiter**

**CPU**
- Kerne (Cores): `2`
- **Weiter**

**Speicher** (Memory)
- Speicher (Memory) MiB: `2048`
- Swap MiB: `512`
- **Weiter**

**Netzwerk** (Network)
- Name: `eth0`
- Brücke (Bridge): `vmbr0`
- IPv4: **DHCP** (der Router vergibt die Adresse; fest einstellen siehe Tipp in C4)
- IPv6: **DHCP** oder **SLAAC** – egal
- **Weiter**

**DNS**
- Alles leer lassen, **Weiter**

**Bestätigen** (Confirm)
- „Nach Erstellen starten“ (Start after created): **noch keinen Haken**
- **Abschließen** (Finish). Warten auf „TASK OK“, Fenster schließen.

### A3: Docker-Funktionen und Autostart einschalten

1. Links im Baum den neuen Container **103 (gusto-import)** anklicken.
2. Mittlere Spalte: **Optionen** (Options).
3. Zeile **Funktionen** (Features) doppelt anklicken:
   - **keyctl**: Haken an
   - **Nesting**: Haken an (sollte schon gesetzt sein)
   - **OK**
4. Zeile **Beim Start starten** (Start at boot) doppelt anklicken → Haken an → **OK**. Dann startet der Container mit dem ProDesk.
5. Oben rechts **Start** klicken.

### B1: Im Container anmelden und aktualisieren

1. Beim Container in der mittleren Spalte **Konsole** (Console) öffnen.
2. Bei `gusto-import login:` eingeben: `root`, Enter, dann das Passwort aus A2 (beim Tippen ist nichts zu sehen), Enter.
3. System aktualisieren:
   ```
   apt update
   ```
   ```
   apt upgrade -y
   ```
4. Werkzeuge installieren:
   ```
   apt install -y curl git
   ```

### B2: Docker installieren

```
curl -fsSL https://get.docker.com | sh
```

Das dauert ein paar Minuten. Danach prüfen:

```
docker compose version
```

Es erscheint etwas wie `Docker Compose version v2.…`.

### B3: Prüfen, ob der Mac mit Ollama erreichbar ist

```
curl http://192.168.0.48:11434/api/tags
```

Erwartet: eine lange Zeile, in der u. a. `gemma4:26b` vorkommt.
Kommt „Connection refused“ oder nichts: Läuft der Mac und Ollama? Home Assistant nutzt dieselbe Adresse – funktioniert die KI dort, liegt es am Netz des Containers (in A2 Brücke `vmbr0` gewählt?).

### C1: Den Dienst holen

```
cd ~
```
```
git clone https://github.com/xiting0815/Yami.git
```
```
cd Yami/import-service
```

Prüfen, ob du im richtigen Ordner bist:

```
ls
```

Du solltest unter anderem `Dockerfile`, `docker-compose.yml` und `README.md` sehen.

### C2: Den Schlüssel festlegen

Der Schlüssel verhindert, dass jedes Gerät im Heimnetz Aufträge starten kann.

1. Einstellungsdatei aus der Vorlage anlegen:
   ```
   cp .env.example .env
   ```
2. Einen zufälligen Schlüssel erzeugen:
   ```
   openssl rand -hex 24
   ```
   Es erscheint eine lange Zeichenkette, z. B. `3f9a…`. Notieren (in der Konsole markieren und mit Strg+Umschalt+C kopieren).
3. Datei öffnen:
   ```
   nano .env
   ```
4. In der Zeile `GUSTO_KEY=…` alles hinter dem `=` durch deinen Schlüssel ersetzen.
5. Speichern mit **Strg+O**, Enter, schließen mit **Strg+X**.

Den Schlüssel brauchst du noch einmal für Home Assistant (`gusto_import_key` in `secrets.yaml`).

### C3: Starten

```
docker compose up -d --build
```

Beim ersten Mal dauert das einige Minuten. Danach läuft der Dienst im Hintergrund und startet nach einem Neustart des ProDesk von selbst.

### C4: Die IP-Adresse des Containers herausfinden

```
hostname -I
```

Die erste Zahl, die mit `192.168.` beginnt, ist die Adresse des Containers, z. B. `192.168.0.61`. Im Folgenden steht dafür **LXC-IP**. Sie ist nicht dieselbe wie die des ProDesk (192.168.0.228).

Tipp: Im Router dieser Adresse eine feste Zuordnung geben (Gerät „gusto-import“), sonst kann sie sich ändern und Home Assistant findet den Dienst nicht mehr.

### C5: Testen

Am Handy oder MacBook (im selben WLAN) im Browser öffnen:

```
http://LXC-IP:8765/health
```

Erwartet:

```
{"ok":true,"dienst":"Gusto-Import","schluessel_gesetzt":true,"ki_modell":"gemma4:26b","ki":"erreichbar"}
```

- `schluessel_gesetzt: false` → C2 wiederholen, dann `docker compose up -d`.
- `ki: "Die lokale KI (Ollama) ist nicht erreichbar."` → siehe B3.

Optional ein echter Test in der Konsole des Containers (Schlüssel und einen Rezept-Link aus dem Browser einsetzen):

```
curl -s -X POST http://localhost:8765/jobs -H "X-Gusto-Key: DEIN-SCHLÜSSEL" -H "Content-Type: application/json" -d '{"url":"LINK-ZU-EINEM-REZEPT"}'
```

Antwort z. B. `{"id":"a1b2c3d4e5f6"}`. Stand abfragen:

```
curl -s http://localhost:8765/jobs/a1b2c3d4e5f6 -H "X-Gusto-Key: DEIN-SCHLÜSSEL"
```

Beim **ersten** Video ohne Rezept-Text lädt der Dienst einmalig das Sprachmodell für Whisper (ca. 500 MB). Das dauert, danach liegt es im Ordner `data/`.

---

## Alltag

| Was | Befehl (in der Konsole des Containers, im Ordner `~/Yami/import-service`) |
|---|---|
| Läuft er? | `docker compose ps` |
| Was passiert gerade? | `docker compose logs -f` (beenden mit Strg+C) |
| Neu starten | `docker compose restart` |
| Anhalten | `docker compose down` |
| Update | `git pull` und dann `docker compose up -d --build` |
| Instagram/TikTok klappt plötzlich nicht mehr | `docker compose build --pull --no-cache` und dann `docker compose up -d` (holt die neueste Version von yt-dlp) |

Aufträge werden nach 7 Tagen gelöscht. Gespeichert wird im Unterordner `data/` (Aufträge in `jobs.db`, Whisper-Modell in `models/`).

## Einstellungen (`.env`)

| Name | Standard | Bedeutung |
|---|---|---|
| `GUSTO_KEY` | – (Pflicht) | Schlüssel, muss zu `gusto_import_key` in Home Assistant passen |
| `OLLAMA_URL` | `http://192.168.0.48:11434` | Ollama auf dem Mac |
| `OLLAMA_MODEL` | `gemma4:26b` | KI-Modell. Fehlt es, nimmt der Dienst `qwen3:8b`, sonst ein gemma-Modell, sonst das erste installierte |
| `OLLAMA_NUM_CTX` | `16384` | wie viel Text die KI auf einmal liest |
| `WHISPER_MODEL` | `small` | Sprachmodell zum Mitschreiben (`base` schneller, `medium` genauer und langsamer) |
| `WHISPER_THREADS` | `2` | CPU-Kerne für Whisper |
| `MAX_AUDIO_MINUTES` | `20` | längere Videos werden nicht angehört |

Nach einer Änderung: `docker compose up -d`.

## Fehlermeldungen

| Meldung | Bedeutung |
|---|---|
| Das Video ist privat oder nur mit Anmeldung sichtbar. | Instagram/TikTok gibt das Video ohne Anmeldung nicht heraus. Bildunterschrift kopieren und als Text teilen. |
| Kein Rezept gefunden. | Weder Text noch Ton enthielten ein Rezept. |
| Die lokale KI (Ollama) ist nicht erreichbar. | Mac oder Ollama aus. |
| Die Seite ließ sich nicht laden. | Seite offline oder blockiert Abrufe. |

---

## Home Assistant

Die Dateien liegen in `homeassistant/`:

- `rest_command.yaml` – zwei Befehle (`gusto_import_start`, `gusto_import_status`), **LXC-IP** durch die Adresse aus C4 ersetzen.
- `scripts.yaml` – die Skripte `script.gusto_rezept_import` (Felder `url`, `text`) und `script.gusto_rezept_status` (Feld `id`), beide mit Antwort.
- In `secrets.yaml`: `gusto_import_key: <Schlüssel aus C2>`.

Antwort von `gusto_rezept_import`: `{"ok": true, "id": "…"}` oder `{"ok": false, "fehler": "…"}`.
Antwort von `gusto_rezept_status`: die Antwort von `GET /jobs/{id}` (siehe unten) plus `"ok": true`, oder `{"ok": false, "fehler": "…"}`.

---

## Schnittstelle (für Gusto)

Alle Aufrufe außer `/health` brauchen den Kopf `X-Gusto-Key: <GUSTO_KEY>` (sonst 401).

- `GET /health` → `{ok, dienst, schluessel_gesetzt, ki, ki_modell?}`
- `POST /jobs` mit `{"url": "…", "text": "…"}` (mindestens eins) → `{"id": "a1b2c3d4e5f6"}`
  - Steht im Text ein Link und kein `url`, wird der Link aus dem Text genommen (Android teilt oft „Titel https://…“).
  - Sieht der geteilte Text selbst nach Rezept aus (kopierte Bildunterschrift), geht er direkt an die KI.
- `GET /jobs/{id}` →
  ```
  {"id": "…", "status": "wartet", "schritt": "In der Warteschlange", "vor_dir": 0}
  {"id": "…", "status": "läuft",  "schritt": "Ton anhören"}
  {"id": "…", "status": "fertig", "schritt": "Fertig", "recipe": { … }}
  {"id": "…", "status": "fehler", "schritt": "Seite lesen", "fehler": "Das Video ist privat …"}
  ```
  `schritt` während „läuft“: `Seite lesen` · `Text unter dem Video lesen` · `Ton anhören` · `Rezept ordnen`. `vor_dir` = Anzahl Aufträge davor. 404, wenn unbekannt oder älter als 7 Tage.

### Form von `recipe` (fest)

```json
{
  "title": "Spaghetti Carbonara",
  "servings": 2,
  "minutes": 25,
  "cuisine": "it",
  "kind": "haupt",
  "ingredients": ["200 g Spaghetti", "100 g Guanciale (in Streifen)", "3 Eier", "50 g Pecorino Romano", "Pfeffer"],
  "steps": ["Guanciale in Streifen schneiden und knusprig auslassen.", "…"],
  "source_url": "https://www.instagram.com/reel/…/",
  "source_kind": "instagram",
  "image": "data:image/jpeg;base64,…",
  "notes": "Hält sich gekühlt 2 Tage."
}
```

Bei einem Hauptgericht mit getrennter Beilage kommt `sides` dazu, z. B. Schweinebraten mit Klößen:

```json
"sides": [{"title": "Klöße", "slot": "saettigung", "ingredients": [2, 3], "steps": [1, 2]}]
```

| Feld | Typ | Werte |
|---|---|---|
| `title` | Text | deutsch, max. 120 Zeichen |
| `servings` | Zahl oder `null` | Portionen laut Original (1–50); `null`, wenn nicht angegeben |
| `minutes` | Zahl oder `null` | Gesamtzeit; `null`, wenn nicht angegeben |
| `cuisine` | Text | `de` `it` `as` `es` `gr` `us` `fr` `tr` `mx` `in` `other` |
| `kind` | Text | `haupt` `beilage` `suppe` `salat` `dessert` `fruehstueck` `backen` `snack` |
| `ingredients` | Liste Text (≥ 2) | je Zeile „Menge Einheit Zutat“; Einheiten `g kg ml l Stk EL TL Prise Bund Zehe` oder keine; Tassen/oz/lb sind umgerechnet; Zusätze in Klammern, keine Kommas; ohne Menge nur die Zutat |
| `steps` | Liste Text (≥ 1) | deutsch, ein Arbeitsgang je Eintrag, ohne Nummern; °F in °C |
| `source_url` | Text oder `null` | `null` bei reinem Text |
| `source_kind` | Text | `web` `instagram` `tiktok` `youtube` `text` |
| `image` | Text oder `null` | JPEG als Daten-URL, höchstens 150 KB, längste Seite ≤ 900 px |
| `notes` | Text, optional | fehlt, wenn leer |
| `sides` | Liste, optional | erkannte Beilagen, höchstens eine je `slot` (`saettigung`, `gemuese`); fehlt, wenn keine erkannt wurde. `title`: max. 80 Zeichen. `ingredients` (≥ 1) und `steps` (auch leer): Stellen in den Listen oben, ab 0 gezählt, aufsteigend, keine Stelle in zwei Beilagen |

Zu `sides`: Die Zeilen der Beilage stehen weiter in `ingredients` und `steps`. Die KI zählt nicht selbst, sondern wiederholt die Zutatenzeilen und die ersten Wörter der Schritte; der Dienst sucht sie in den fertigen Listen. Findet er eine Zutat nicht eindeutig, fällt die Beilage weg und das Rezept bleibt, wie es ist. Ein nicht gefundener Schritt wird nur ausgelassen.

Keine Kalorien oder Nährwerte: Zeilen damit werden entfernt.

---

## Für Entwickler

```
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m pytest -q
```

Die Tests laufen ohne Netz (Ollama, Webseiten, yt-dlp und Whisper sind ersetzt). Lokal starten: `GUSTO_KEY=test DATA_DIR=./data .venv/bin/uvicorn --factory app.main:create_app --port 8765`.
