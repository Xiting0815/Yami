# Gusto – Rezepte & Wochenplan

(früher „Yami“; Repo und Adresse heißen weiter /Yami/.) Abwechslungsreich und saisonal kochen, Vorrat aufbrauchen statt wegwerfen, günstig einkaufen – mit authentischen Original-Rezepten.

Plane deine Abendessen für die Woche, indem du durch Gerichte wischst, und bekomme am Ende eine sortierte Einkaufsliste.

- **Wischen:** rechts = nehmen, links = nächstes Gericht. Tippen öffnet das Rezept.
- **Filter:** Deutsch / Italienisch / Asiatisch / Griechisch / USA / Spanisch, Hauptgericht / Pasta / Eintopf / Suppe / Auflauf, vegetarisch, max. Zeit.
- **Woche:** Portionen pro Tag anpassen (Standard 2), Gerichte tauschen oder entfernen.
- **Einkaufsliste:** gleiche Zutaten werden zusammengerechnet und in Ladenreihenfolge sortiert:
  1. Gemüse, Obst & Kräuter → 2. Konserven & Trockenware → 3. Backwaren → 4. Käse, Nudeln & Molkerei → 5. Fleisch & Fisch → 6. Tiefkühl → 7. Vorrat prüfen (Salz, Öl, Gewürze, Brühe …)
  Abhaken im Laden, eigene Artikel ergänzen.
- **Rezepte:** über 300 Abendessen (deutsch, italienisch, asiatisch, spanisch, amerikanisch, griechisch) mit Zutaten und Zubereitung, durchsuchbar. Dazu Brot, Kuchen, Gebäck, Nachspeisen, BBQ, Tapas, Salate und Grundrezepte.
- **Eigene Rezepte:** selbst eintippen oder per „Teilen“ aus Instagram, TikTok, YouTube und von Webseiten importieren (eigener Dienst mit lokaler KI, `import-service/README.md`).
- **Backplan, Kochmodus und Geräte-Schritte:** Backen und Grundrezepte einplanen, Schritt für Schritt kochen, mit Einstellungen für die Geräte im Haushalt (`docs/geraete/`).

### Vorrat, Resteverwertung & Preise

- **Vorrat füllt sich automatisch:** Was du auf der Einkaufsliste abhakst, landet mit Menge und Haltbarkeit im Vorrat (Tab „Vorrat“). Dort kannst du auch selbst Zutaten eintragen, Mengen und Datum ändern.
- **Kochen zieht ab:** Am Tag nach einem geplanten Gericht werden dessen Zutaten automatisch abgezogen (FIFO, angebrochene Packungen bekommen die kürzere Haltbarkeit, z. B. Sahne 4 Tage). Mit „Nicht gekocht“ kommen sie zurück.
- **Einkaufsliste nach Packungen:** Vorhandenes wird abgezogen und auf übliche Packungsgrößen aufgerundet („1 Becher (200 ml)“). Jeder Artikel hat einen geschätzten Preis, oben steht die Summe. Was übrig bleibt, zeigt die Detailansicht ⓘ.
- **Smarte Reihenfolge beim Wischen:** Zuerst kommen Gerichte, die Vorrat und Reste verbrauchen (Verderbliches zählt stärker) und wenig Zukauf brauchen. Gerichte der letzten 3 Wochen, gleiche Gerichtart oder Küche in derselben Woche rutschen nach hinten. Vegetarische Gerichte machen nur ca. 15 % aus (≈ 1 pro Woche, Einstellung `VEG_SHARE` in `src/kitchen/insight.ts`).
- **Preise anpassen:** Die Preise sind grobe Discounter-Schätzungen (Stand 2026, `src/data/products.ts`). In der Einkaufsliste unter ⓘ → „anpassen“ kannst du Packungsgröße und Preis korrigieren. Filter „💶 Günstig“ zeigt Gerichte bis 2,50 € pro Portion.

### Frühstück & Meal-Prep

- **45 Meal-Prep-Frühstücke** (süß & kalt, herzhaft, warm aus der Mikrowelle), mit viel Eiweiß und Ballaststoffen – machen bis mittags satt. Mengen jeweils für 1 Portion (`src/data/breakfasts.ts`). Fürs Wochenende gibt es eigene Frühstücke (`breakfasts-we.ts`).
- **Wählen:** Unter „Wischen“ auf „☀️ Frühstück“ umschalten und 1–2 Frühstücke für Mo–Fr wählen. Beim zweiten kommen automatisch Kombinationen nach vorne, die die ganze Woche abdecken.
- **Haltbarkeit:** Das kürzer haltbare Frühstück kommt Mo–Mi, das länger haltbare Do–Fr. Was nicht so lange hält, aber einfrierbar ist, wird zum Einfrieren eingeplant (mit Hinweis, wann es in den Kühlschrank muss).
- **Prep-Liste für Sonntag:** Zutaten hochgerechnet, Ofengerichte zuerst, Schritte zum Abhaken und was morgens/auf der Arbeit zu tun ist.
- **Einkauf & Vorrat:** Frühstückszutaten landen auf derselben Einkaufsliste und werden wie Abendessen vom Vorrat abgezogen.
- **Lebensmittel sparen:** Beim Wischen kommen Frühstücke zuerst, die Vorrat und Reste (auch vom Abendessen) nutzen und deren Zukauf lange hält (Haferflocken, Chiasamen, TK-Obst). Würde ein verderblicher Rest übrig bleiben (z. B. halber Becher Quark), rutscht das Rezept nach hinten und die Karte zeigt „🗑️ Rest: …“. Filter „🧺 Nur mit Vorrat“ zeigt nur Gerichte mit max. 1,50 € Zukauf.
- **Frische nach Wochentag (Abendessen):** Für spätere Wochentage bevorzugt die App Gerichte, deren Zutaten dann noch frisch sind – Fisch und Hack eher Mo–Mi.
- **Nährwerte nur intern:** Jede Zutat hat Richtwerte pro 100 g (`src/data/nutrition.ts`); die App zeigt keine Kalorien, nutzt sie aber z. B., um bei „Frühstück macht nicht satt“ sättigendere Frühstücke vorzuschlagen.

### Portionen

- **Standard = Haushalt** (2 Portionen, einstellbar je Gericht). Nach dem Essen fragt die App „zu wenig / passt / zu viel“ und lernt daraus, mit wie viel sie beim Einkaufen rechnet.

### Lernende Vorschläge

- Die App lernt aus dem, was du **wischst** (nehmen / wegwischen), was du **wirklich kochst** (oder als „nicht gekocht“ markierst) und aus der **Bewertung am Tag danach** (👍 Gut · 🔁 Bald wieder · 👎 Nicht so).
- Gelernt wird pro Gericht **und** pro Muster: Küche, Gerichtart, Hauptzutat (Rind, Schwein, Geflügel, Fisch, Hack, Wurst …), schnell/aufwendig an Werktagen bzw. am Wochenende, Frühstückstyp. So bekommen auch nie gesehene Gerichte einen passenden Platz.
- Ältere Signale verblassen (Halbwertszeit 60 Tage). Das Gelernte zählt „mittel“ – etwa so viel wie Vorrat und Preis; Abwechslung und Resteverwertung bleiben wichtig.
- Sichtbar auf den Karten („❤️ magst du“, „👍 Eintopf magst du“) und in den Einstellungen unter „Das habe ich gelernt“ (mit Zurücksetzen). Logik in `src/learning.ts`.

Die Daten liegen lokal im Browser (`docs/speicher.md`). Wer Home Assistant verbindet, gleicht darüber Einkaufsliste, Kalender und den Plan im Haushalt ab. Die App ist eine PWA und lässt sich auf den Homescreen legen und offline nutzen.

## Entwickeln

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # Produktions-Build nach dist/
npm run check-data   # prüft Rezeptdatenbank, Produkte & Einheiten
npx vite-node scripts/test-kitchen.ts   # ein Logiktest; alle: scripts/test-*.ts einzeln starten
```

## Veröffentlichen

Jeder Push auf `main` baut die App und veröffentlicht sie auf GitHub Pages: https://xiting0815.github.io/Yami/ (`.github/workflows/pages.yml`). Auf dem Handy die Adresse öffnen → „Zum Home-Bildschirm“ (iPhone: Teilen-Menü in Safari; Android: Menü in Chrome).

## Rezepte erweitern

Rezepte stehen in `src/data/recipes-*.ts` (je Küche eine Datei), Backen, BBQ, Tapas und Salate in `src/data/extra/`. Regeln dazu: `CLAUDE.md` und `docs/`. Abendessen jeweils für **2 Portionen**:

```ts
r('id', 'Titel', 'de' | 'it' | 'as' | 'gr' | 'us' | 'es', 'haupt' | 'pasta' | 'eintopf' | 'suppe' | 'auflauf', minuten,
  '400 g Kartoffeln festkochend | 2 Stk Zwiebel | Salz',
  ['Schritt 1', 'Schritt 2', 'Schritt 3'],
  'Suchbegriff für das Foto')
```

Erlaubte Einheiten: `g kg ml l Stk EL TL Prise Bund Zehe Dose Pck Scheibe Zweig Glas Becher Blatt`. Zutaten ohne Menge (z. B. `Salz`) gelten als „nach Bedarf“.
Neue Zutaten müssen in `src/data/catalog.ts` einer Einkaufslisten-Kategorie zugeordnet und (außer Gewürzen) in `src/data/products.ts` mit Packung, Preis und Haltbarkeit eingetragen werden. `npm run check-data` meldet fehlende Einträge.

## Fotos

Die Fotos stammen von **Wikimedia Commons** (freie Lizenzen: CC0, CC BY, CC BY-SA) oder sind mit Gemini erzeugt (in der App als „KI-generiert“ gekennzeichnet). Ablauf und fehlende Fotos: `docs/fotos.md`. Urheber und Lizenz stehen in der Rezeptansicht unter dem Rezept und in `src/data/images.json`.

```bash
npx vite-node scripts/dump-recipes.ts > /tmp/recipes.json
YAMI_UA='YamiRecipeApp/0.1 (deine@mail.de)' python3 scripts/fetch_images.py /tmp/recipes.json   # fehlende Fotos laden (Wikimedia verlangt Kontaktangabe)
python3 scripts/fetch_images.py /tmp/recipes.json --only lasagne --force   # einzelnes Foto neu suchen
```

Für ein bestimmtes Foto trägst du in `scripts/image-overrides.json` den Commons-Dateinamen ein, z. B. `{ "lasagne": "File:Lasagne - stonesoup.jpg" }`. Eigene Fotos legst du als `public/img/<id>.webp` (4:3) ab und trägst sie in `images.json` ein.
