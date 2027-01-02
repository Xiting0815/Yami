# Gusto – Hinweise für Claude

Die App heißt **Gusto** (früher „Yami“). Repo, URL (/Yami/) und interne Schlüssel (`yami-state-v1`, Sync-Präfix `yami:v1:`, HA-Entitäten wie `todo.yami_sync`, `todo.yami_fotos`, `calendar.yami_erinnerungen`, Markierung „Yami“ in Google Tasks, Kennung `app: 'yami'` in Sicherungen) heißen weiter so – nicht umbenennen, sonst brechen Daten und Abgleich.

## Was dem Nutzer wichtig ist

- **Lernfähigkeit hat immer Priorität.** Die App soll aus dem Verhalten des Nutzers lernen (was gewählt, weggewischt, gekocht, bewertet, gekauft wird) und Vorschläge daran anpassen. Bei jeder neuen Funktion prüfen: Was kann die App hier lernen, statt es fest einzustellen oder abzufragen?
- Erst alle relevanten Fragen stellen (bis ca. 90 % Klarheit), dann umsetzen.
- Gusto ist eine Rezept- und Planungs-App. Ziele: Abwechslung, Saisonalität, weniger Lebensmittel wegwerfen, günstig einkaufen, authentische Original-Rezepte. **Kein Abnehmen**: keine Kalorien/Nährwerte in der Oberfläche, kein Kalorienziel, kein Wiegen, keine „Leichter“-Tipps.
- Haushalt: 2 Personen, Hausmannskost, leicht zuzubereiten, deftig deutsch / italienisch, hier und da etwas Ausgefallenes (Geschmack zählt), fast nie vegetarisch (ca. 15 %). **Keine chinesische Küche** (vom Nutzer entfernt), Ausnahme seit 26.12.2026: Klassiker vom Asia-Imbiss (gebratene Eiernudeln, süß-sauer, Hoisin). Asiatisch sonst gern, vor allem Ramen und Suppen, nah am Original, MSG und Tipps erlaubt; nicht immer Kokosmilch + Erdnussbutter + Chiliöl (`src/data/recipes-as2.ts`). Der Nutzer isst **keinen Lachs** – in neuen Rezepten keinen Lachs verwenden.
- **Vorschläge nach Vorrat** (Wunsch vom 02.01.2027, mit die wichtigste Funktion): Reihenfolge danach, wie viel Prozent der Zutaten eines Gerichts schon da sind, im Stapel wie im Wochenvorschlag. Logik in `src/kitchen/insight.ts` (`PERCENT_WEIGHT`). Ähnliche Zutaten (Butter für Butterschmalz) zählen halb. Eigene Zutaten werden bekannten zugeordnet: `src/data/ingredient-links.ts`, neue Schreibweisen dort ergänzen.
- Alltag: Meal-Prep sonntags, Frühstück auf der Arbeit (Kühlschrank + Mikrowelle), Mittagessen wird nicht geplant. Portionen: Standard = Haushalt (2), lernend über „zu wenig/passt/zu viel“.
- Geräte: Android-Handy (Chrome, als PWA installiert), zweites Handy im Haushalt ist ein iPhone, MacBook, Home Assistant.
- Arbeitsweise (vom Nutzer gewünscht): Plugin **superpowers** nutzen (Brainstorming vor neuen Funktionen, systematische Fehlersuche, Agents parallel verteilen, Code-Review und Prüfen vor „fertig“); Texte in App und Rezepten mit **unslop** prüfen (keine KI-Floskeln, sachlich).
- Der Nutzer ist kein Entwickler: Terminal-Befehle einzeln und Schritt für Schritt erklären. Antworten auf Deutsch, UI-Texte auf Deutsch.

## Projekt

- Vite + React + TypeScript, kein UI-Framework, Styles in `src/styles.css` (Variablen, Grundregeln) und `src/look.css` (Stil), Gestaltungsregeln in `docs/design.md`, Zustand lokal in `localStorage` (`src/store.ts`), Fotos eigener Rezepte in IndexedDB (`src/photoStore.ts`, `docs/speicher.md`).
- Vor jedem Commit: `npx tsc -b`, `npm run check-data`, alle `scripts/test-*.ts` einzeln mit `npx vite-node`, `npx vite build`.
- Lernen: `src/learning.ts` (Signale: Wischen, gekocht, Bewertung; Muster nach Küche/Art/Hauptzutat/Zeit). Neue Funktionen dort anbinden, wenn sie etwas über Vorlieben verraten.
- Ein Push auf `main` veröffentlicht automatisch auf GitHub Pages (https://xiting0815.github.io/Yami/) – nur geprüften Stand pushen. Kein Force-Push, Pull Request nur auf Wunsch.
- Das Repo ist öffentlich: keine Namen, Zugangsdaten oder persönlichen Daten hineinschreiben.
- Rezepte/Zutaten: jede Zutat braucht Kategorie (`catalog.ts`), Produkt mit Packung/Preis/Haltbarkeit (`products.ts`) und Nährwerte (`nutrition.ts` – nur intern, z. B. Frühstücks-Sättigung; nie anzeigen).
- Rezeptschritte müssen ohne Rückfrage kochbar sein (Wunsch 02.01.2027): Flüssigkeit mit Menge und Dauer nennen (z. B. Brötchen einweichen), Zutaten so nennen, wie sie in der Liste stehen („Paprikapulver“, nicht „Paprika“), sonst fehlen sie im Kochmodus beim Schritt. Salz und Pfeffer beim passenden Schritt nennen, Auftau- und Garzeiten angeben, auch in der Fassung ohne Geräte (`scripts/test-cook.ts` prüft das).
- Importierte Rezepte nachbearbeiten (Mengen, Schritte, Geräte): `src/data/recipe-fixes.ts` + `recipe-fixes-devices.ts`, Ablauf in `docs/importe.md`.
- Fotos: `docs/fotos.md`. Neues festes Rezept → Fototext in `scripts/gemini-pakete.md`, prüfen mit `npx vite-node scripts/fotos-offen.ts`.
- Zutatenbilder: selbst gezeichnet, `docs/zutatenbilder.md`. Neue Zutat → Bild, `scripts/test-zutatenbilder.ts` meldet fehlende. Neue Zutaten aus Importen ergänzt die tägliche Aufgabe.
- Nachspeisen: eigene/importierte Rezepte mit `meal: 'dessert'` werden wie die eingebauten (`kind: 'dessert'`, `BASICS`) gebaut – nie Abendessen, Planung über den Backplan. Einkaufsabschnitte „Backzutaten“ (`backen`) und „Süßes & Aufstriche“ (`suesses`).
- Haushalts-Abgleich (`src/sync.ts`): ein Dokument je eigenem Rezept (`rezept:<Id>`, Foto nur als Verweis), eigene Zutaten in `zutaten`. Fotos in eigener Liste `todo.yami_fotos` (`src/photoSync.ts`, `docs/speicher.md`). Gelesenes wird vor dem Schreiben gespeichert – Uploads reißen auf dem Handy ab.
- Vorrat eintragen (Wunsch 02.01.2027): nie still eine Packungsgröße annehmen, sondern Menge und frisch/tiefgefroren abfragen; Gelerntes vorausfüllen. Gemüse darf `store: 'frozen'` tragen (`storesFor`), beim Einkauf gilt es weiter als frisch (`canStore`).
- Logo: `src/components/Logo.tsx` = `public/icon.svg` (weißer Topf auf Verlauf Rot → Lila); PNG-Icons daraus mit `scripts/icons.cjs`.

## Wo was steht

- `docs/offen.md`: offene Aufgaben. Zu Beginn lesen.
- `docs/importe.md`, `docs/fotos.md`: Abläufe für Importe (auch die tägliche Aufgabe um 21:40 Uhr) und Fotos.
- `docs/design.md`: Gestaltung (Farben, Knöpfe, Aufbau der Seiten). Vor jeder Änderung an der Oberfläche lesen, hell und dunkel prüfen.
- `docs/speicher.md`: Speicher auf dem Handy, Umzug der Fotos.
- `docs/geraete/regeln.md`: Regeln für Geräte-Schritte; je Gerät eine eigene Datei daneben (V-ZUG CombiSteamer und Combair, BORA und Airfryer, Famag, Witt, Traeger, Grill und Dutch Oven, Paella und Plancha).
- `docs/backen-regeln.md`, `docs/bbq-regeln.md`, `docs/spanien-regeln.md`: Regeln für neue Rezepte dieser Gruppen. `docs/haltbarkeit.md`: Haltbarkeit frischer Produkte.
- `docs/superpowers/`: Entwürfe und Pläne (Wochenvorschlag, Frühstück vorschlagen, Rezept-Import, Beilagen-Tausch) mit den Entscheidungen des Nutzers.
- `import-service/README.md`: Import-Dienst (Gusto → Home Assistant → Dienst auf dem HP → lokale KI auf dem Mac), Einrichtung und Fehlerhilfe.
- Kopfkommentare der Dateien in `src/` erklären die Logik, z. B. `sideLearning.ts` (Beilagen), `weekSuggest.ts`, `avoid.ts` („Esse ich nicht“).

## Wissen aktuell halten (vom Nutzer gewünscht)

Jeder Chat soll mit aktuellem und vollständigem Wissen starten. Vor dem Abschluss einer Arbeit:

- Neue Wünsche und Entscheidungen des Nutzers, geänderte Abläufe und Stolperfallen hier eintragen, im selben Commit wie die Arbeit. Überholtes ersetzen, nicht danebenstellen.
- Diese Datei knapp halten. Einzelheiten gehören nach `docs/`, hier steht der Verweis.
- `docs/offen.md` anpassen: Erledigtes raus, Angefangenes rein.
- Nichts eintragen, was im Code oder in Git nachzulesen ist (Testlisten, Anzahlen).

## Stand der Funktionen (vom Nutzer bestätigt)

Erledigt: lernende Vorschläge (ohne Favoriten/„nie wieder“ – vom Nutzer so gewählt) · Saison · eigene Rezepte · Wochenrückblick · Kochmodus · Datensicherung · Wochenvorschlag und Frühstück vorschlagen · „Esse ich nicht“ · Backplan · Haushalts-Abgleich · Rezept-Import per Teilen · Beilagen tauschen, Salat und Dressing · Home Assistant (Einkaufsliste Google Tasks todo.einkaufen, Abendessen im Google-Kalender calendar.familie 18:30–19:30, Erinnerungen calendar.yami_erinnerungen + Automation „Yami: Erinnerung aufs Handy“; nur WebSocket-API, Token bleibt lokal). Entfernt (Nutzer-Entscheidung „Gusto“): Kalorienziel/Profil, Tagesbilanz, Eiweißziel, Wiegen & Fortschritt, Wiege-Erinnerung.
