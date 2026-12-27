# Speicher auf dem Handy

Entscheidung des Nutzers (27.12.2026): Fotos auslagern, auf dem Handy und beim Abgleich. Keine native App nötig.

## Ausgangslage

Alles lag in `localStorage`. Rund 90 % davon waren Fotos eigener Rezepte. Chrome erlaubt gut 5 Mio. Zeichen. Safari und alle Browser auf dem iPhone zählen 5 MB in Bytes, bei Gustos Texten 2 Byte je Zeichen, also passt dort nur die Hälfte.

Verworfen: Fotos nur stärker verkleinern (hilft nur eine Weile), native App (viel Aufwand, für den Speicher unnötig).

## Schritt 1: auf dem Handy

- `src/photoStore.ts`: Fotos liegen in IndexedDB (`gusto`/`fotos`), im gespeicherten Rezept steht nur der Verweis `photo`. In der laufenden App bleibt `image`; Abgleich, Sicherung und Rückgängig sind unverändert.
- Ein Foto verlässt `localStorage` erst, wenn es in IndexedDB geschrieben, zurückgelesen und verglichen ist.
- Fehlt ein Foto, bleibt der Verweis stehen, und der Abgleich holt es aus dem Haushalt. Geht das nicht sicher, ruht das Rezept im Abgleich, bis das Foto wieder da ist. Nie einen Stand ohne Foto hochladen, nur weil es hier fehlt (`syncRound`, `held`).
- **Nie auf eine Version vor diesem Umbau zurückgehen:** Sie kennt `photo` nicht und würde Rezepte ohne Foto an den Haushalt schicken.
- Tests: `scripts/test-fotospeicher.ts`, `scripts/test-sync.ts`, im Browser `scripts/e2e-fotospeicher.cjs`.

## Schritt 2: beim Abgleich (offen)

Fotos in eine eigene Home-Assistant-Liste, im Rezept nur der Verweis. Heute lädt jeder Abgleich alle Fotos (rund 2,6 MB). Erst umstellen, wenn beide Handys Schritt 1 haben, und so, dass ein älterer Stand keine Fotos löscht.
