# Zutatenbilder

Jede Zutat hat ein kleines gezeichnetes Bild (`public/img/zutaten/<Kürzel>.webp`, 160 × 160, durchsichtiger Grund). Ähnliche Zutaten teilen sich eins. Die Bilder sind selbst gezeichnet (Nutzer-Entscheidung 01.01.2027), keine Fotos, nichts aus fremden Apps.

- `scripts/zutatenbilder/`: Zeichnungen als SVG im Code, nach Warengruppen. `werkzeug.mjs` ist der Baukasten (Flasche, Glas, Dose, Becher, Tüte, Päckchen, Häufchen, Schälchen …).
- `src/data/ingredient-images.json`: Zutat → Kürzel, wird erzeugt, nicht von Hand ändern.
- `src/ingredientImage.ts`: `ingredientImage(name)` liefert den Bildpfad, für unbekannte Zutaten eine Einkaufstüte.

## Neue Zutat

1. `npx vite-node scripts/test-zutatenbilder.ts` nennt Zutaten ohne Bild (Katalog und Import-Korrekturen).
2. Passt ein vorhandenes Bild, den Namen dort in die Liste hinter der Zeichnung schreiben. Sonst in der passenden Datei ein neues Motiv anlegen, möglichst mit dem Baukasten: `kürzel: [zeichnung, 'Zutat']`. Keine Markennamen oder Logos zeichnen.
3. `NODE_PATH=$(npm root -g) node scripts/zutatenbilder/bauen.mjs --uebersicht=/tmp/neu.png` erzeugt nur fehlende Bilder. Ein geändertes Motiv mit seinem Kürzel dahinter neu erzeugen, `--alle` nur bei Änderungen am Baukasten.
4. Das Kontrollbild ansehen: erkennbar, nichts abgeschnitten, Stil wie die anderen.
5. Test aus Schritt 1 erneut, dann alle Prüfungen aus `CLAUDE.md`.
