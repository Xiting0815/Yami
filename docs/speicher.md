# Speicher auf dem Handy

Entscheidung des Nutzers (27.12.2026): Fotos auslagern, auf dem Handy und beim Abgleich. Keine native App nötig.

## Ausgangslage

Alles lag in `localStorage`. Rund 90 % davon waren Fotos eigener Rezepte. Chrome erlaubt gut 5 Mio. Zeichen. Safari und alle Browser auf dem iPhone zählen 5 MB in Bytes, bei Gustos Texten 2 Byte je Zeichen, also passt dort nur die Hälfte.

Verworfen: Fotos nur stärker verkleinern (hilft nur eine Weile), native App (viel Aufwand, für den Speicher unnötig).

## Schritt 1: auf dem Handy

- `src/photoStore.ts`: Fotos liegen in IndexedDB (`gusto`/`fotos`), im gespeicherten Rezept steht nur der Verweis `photo`. In der laufenden App bleibt `image`; Abgleich, Sicherung und Rückgängig sind unverändert.
- Ein Foto verlässt `localStorage` erst, wenn es in IndexedDB geschrieben, zurückgelesen und verglichen ist.
- Fehlt ein Foto, bleibt der Verweis stehen, und der Abgleich holt es aus dem Haushalt. Nie einen Stand ohne Foto hochladen, nur weil es hier fehlt.
- Tests: `scripts/test-fotospeicher.ts`, `scripts/test-sync.ts`, im Browser `scripts/e2e-fotospeicher.cjs`.

## Schritt 2: beim Abgleich

- Rezepte stehen in `todo.yami_sync` als `rezept:<Id>` mit dem Verweis `photo` (Prüfsumme). Die Fotos stehen in `todo.yami_fotos` als `yami:v1:foto:<Prüfsumme>` (`src/photoSync.ts`). Gemessen am 28.12.2026: 0,22 statt 2,6 Mio. Zeichen je Abgleich, die alten Dokumente sind weg.
- Die Fotoliste wird nur gelesen, wenn auf dem Gerät ein Foto fehlt, wenn viele hochzuladen sind und einmal in der Woche zur Kontrolle.
- **`todo.yami_fotos` in Home Assistant nicht löschen oder umbenennen.** Fehlt sie, laufen Plan, Vorrat und Rezepttexte weiter, die App zeigt einen Fehler. Wird sie neu angelegt (Lokale To-do-Liste „Yami Fotos“), laden die Handys ihre Fotos wieder hoch.
- Fotos gelöschter Rezepte bleiben in der Liste. Falls sie einmal zu groß wird: Einträge entfernen, deren Prüfsumme in keinem Rezept als `photo` steht.
- Umstieg: Geräte mit älterer Version schreiben noch `recipe:<Id>` samt Foto. Das wird weiter gelesen und einen Tag nach dem Umzug entfernt, wenn Rezept und Foto sicher in der neuen Form liegen. Ein Gerät mit alter Version sieht Rezept-Änderungen der anderen erst nach dem Aktualisieren.
- **Nie auf eine Version vor diesem Umbau zurückgehen** (vor 27.12.2026): Sie findet die Rezepte im Haushalt nicht und kennt `photo` nicht.
