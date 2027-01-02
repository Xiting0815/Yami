# Gestaltung

Stil „Ruhig und hell“ (Nutzer-Entscheidung 01.01.2027, Vorbild war die App „Nachschub“, ohne deren Figur oder Logo zu übernehmen). Hell und dunkel gehören immer zusammen: Jede Änderung in beiden ansehen.

## Regeln

- Der Verlauf Rot → Lila (`--grad`) steht nur auf der wichtigsten Aktion einer Seite, auf dem heutigen Tag und im Logo. Auswahl ist `--accent-soft`, Nebenaktionen sind Lila oder Grau.
- Knöpfe: `.cta` Hauptaktion mit Verlauf, `.primary` Bestätigen in Fenstern, `.soft` Nebenaktion in Lila, `.ghost` Rest.
- Weiße Karten auf hellem Grund, große Radien, Schatten statt Rahmen (dunkel: Rahmen statt Schatten).
- Symbole kommen aus `Icon.tsx`. Keine Emojis in Überschriften, Knöpfen und Hinweisen; erlaubt bei Küchen, Arten und Bewertungen.
- Zutaten zeigt `IngredientImage` auf der Farbe ihrer Ladenabteilung (`.sec-<Abteilung>`). Neue Bilder: `docs/zutatenbilder.md`.
- Tippflächen mindestens 48 px, Kontrast nach WCAG AA. Farbe trägt nie allein die Bedeutung.
- Warnungen ruhig halten: graue Fläche, nur „Es fehlt“ farbig.

## Seiten

- **Woche:** Wochenleiste, Karte „Heute Abend“, darunter „Danach“. Vergangene Tage sind zugeklappt.
- **Einkauf:** Der Topf wandert den Laufweg entlang. Offen ist die Abteilung, in der man steht; „Alle öffnen“ zeigt alle und bleibt gemerkt (`gusto-liste-offen`). Tippen auf den Artikel zeigt Einzelheiten, nur der Haken rechts hakt ab.
- **Vorrat:** Ein Suchfeld für alles: erst, was im Vorrat ist (alle Lagerorte, Gewürze, Ähnliches), darunter „Neu eintragen“. Beim Eintragen fragt Gusto die Menge ab, bei Fleisch, Fisch, Obst und Gemüse auch frisch oder tiefgefroren; zuletzt Gewähltes ist vorausgefüllt (`pantrySearch.ts`, `PantryAddForm.tsx`). „Bald aufbrauchen“ oben, darunter Kacheln nach Abteilung. Tippen öffnet Menge und Datum.
- **Rezepte:** Reihen nach Saison und gelernten Vorlieben, Filter hinter einem Knopf.
- **Kochmodus:** ein Schritt je Seite mit Timer (Zeiten aus dem Text, `stepTimer.ts`); „Alle Schritte“ zeigt die ganze Liste.

## Dateien

- `src/styles.css`: Farben und Maße als Variablen (hell, dunkel), Grundregeln. `src/look.css`: der neue Stil, wird danach geladen und hat Vorrang.
- `src/theme.ts`, `index.html`, `vite.config.ts`: Farbe der Statusleiste, an allen drei Stellen gleich halten.
- Schriften Bricolage Grotesque (Titel) und Figtree (Text) liegen im Paket, offline verfügbar.
- App-Symbole: `public/icon.svg` ändern, dann `NODE_PATH=$(npm root -g) node scripts/icons.cjs`.
