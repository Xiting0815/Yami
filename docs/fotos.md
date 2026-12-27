# Rezeptfotos

Jedes feste Rezept bekommt ein Foto im Format 4:3 unter `public/img/<Rezept-ID>.webp` mit einem Eintrag in `src/data/images.json` (Urheber, Lizenz, Quelle). Ohne Eintrag zeigt die App eine Farbfläche mit Symbol. Fotos importierter Rezepte kommen vom Import und liegen nicht im Repo.

## Was fehlt

`npx vite-node scripts/fotos-offen.ts` listet Rezepte ohne Foto und meldet, wenn `scripts/gemini-pakete.md` nicht dazu passt. Nur diese Datei führt die offenen Fototexte. Keine zweite Liste anlegen.

## Neues Rezept

Bildbeschreibung in `scripts/gemini-pakete.md` ergänzen: Pakete zu 4 Gerichten, je Zeile `1. **rezept-id** – Beschreibung`. Die Beschreibung nennt nur, was laut Rezept auf dem Teller liegt. Nummern offener Pakete nicht ändern, neue Pakete hinten anhängen.

## Gemini-Fotos einbauen

1. Der Nutzer erzeugt die Bilder und speichert sie als `<Rezept-ID>.png` (auch jpg, jpeg, webp) im Ordner `yami-ki` auf dem Schreibtisch des Macs oder lädt sie im Chat hoch.
2. Die Bilder in einen eigenen Ordner kopieren und dort nach den Rezept-IDs benennen. Die Originale heißen oft anders („Arme Ritter.jpeg“, Großbuchstaben, Umlaute). Nur fehlende Fotos übernehmen: Das Skript prüft die Namen nicht und ersetzt vorhandene.
3. `python3 scripts/add_ai_images.py <Ordner>` schneidet auf 480 × 360 zu und trägt `license: "KI"` ein. Es braucht Python mit Pillow.
4. Jedes Foto ansehen: richtiges Gericht, passend zu den Zutaten, keine Schrift, nichts Wichtiges abgeschnitten.
5. Erledigte Zeilen aus `scripts/gemini-pakete.md` entfernen, Zahl der offenen Fotos oben anpassen, `fotos-offen.ts` erneut laufen lassen.
6. Alle Prüfungen aus `CLAUDE.md`, erst dann veröffentlichen.

## Freie Fotos

`scripts/fetch_images.py` sucht bei Wikimedia Commons (Aufruf in `README.md`). Urheber, Lizenz und Quelle müssen in `images.json` stehen, die App zeigt sie unter dem Rezept.

## Alte Dateien

- `scripts/gemini-prompts-*.md`: Texte früherer Fotos, brauchbar, wenn ein Bild neu erzeugt werden soll. Enthält auch Rezepte, die es nicht mehr gibt.
- Zweig `fruehstueck-fotos` (November 2026): andere Git-Historie, nicht zusammenführen. Er enthält Fotos entfernter Rezepte.
- Zweig `gemini-fotos`: vollständig in `main`.
