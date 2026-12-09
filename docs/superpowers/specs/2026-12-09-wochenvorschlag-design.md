# Wochenvorschlag mit „Worauf habt ihr Lust?“ – Design

Stand: 9.12.2026 · Status: Entwurf zur Freigabe durch den Nutzer

## Warum

Die einzelnen Vorschläge beim Wischen passen nicht zur Lust der Woche, die Auswahl (~330 Abendessen) ist riesig, und oft kommen dieselben Rezepte. Beispiel: In der letzten Woche kam nichts Amerikanisches. Der Nutzer möchte, dass Gusto die ganze Woche auf einmal vorschlägt; einzelne Tage tauscht er danach selbst. Muss einfach, schnell und intuitiv sein (Android-Handy, Gusto als PWA).

## Ziele

- In der Wochenansicht ein Knopf „✨ Woche vorschlagen“. Ein kleines Fenster fragt „Worauf habt ihr Lust?“ mit Chips für Küche und Art. Ein Tipp auf „Vorschlagen“ füllt alle freien Abendessen-Tage der aktuell angezeigten Woche (Sa–Fr).
- Gusto setzt die Chips vorab: aus gelernten Vorlieben UND Abwechslung (eine Küche, die länger nicht dran war, ist vorgewählt). Im Normalfall genügt ein Tipp.
- Der Vorschlag: jede gewählte Küche mindestens einmal (sofern Tage reichen), gewählte Arten verteilt, keine Wiederholung aus den letzten Wochen, Vorrat und bald Verderbliches zuerst, Aufwändiges eher am Wochenende (bestehendes Lernen), vegetarisch ≈15 % wie bisher, wenn „Veggie“ nicht gewählt ist.
- Ergebnis als Vorschau: Liste Sa–Fr mit Foto, Titel, kurzer Begründung (z. B. „🇺🇸 länger nicht dran“, „nutzt Hackfleisch aus dem Vorrat“), je Tag „🔄“ (anderes passendes Gericht) und „✕“ (Tag frei lassen). Unten „Übernehmen“. Erst dann landet der Plan im Wochenplan (→ Einkaufsliste, Kalender, Familien-Abgleich wie bei jedem geplanten Gericht).
- Mehr Abwechslung generell: Wiederholungsabstand und Küchen-Rotation fließen auch ins normale Wischen ein.
- Lernen: gesetzte/abgewählte Chips, getauschte (🔄) und behaltene Vorschläge sind Signale.

## Nicht-Ziele

- Kein Ersatz fürs Wischen; Wischen und „Einplanen für“ bleiben.
- Keine festen Mengen pro Küche („genau 2× Italienisch“) – Chips sind Wünsche, die Verteilung macht Gusto.
- Kein Planen von Frühstück, BBQ, Tapas, Backen über diesen Knopf (die haben eigene Wege). Bereits geplante Abende (auch Tapas-/Grillabende) und gekochte Tage bleiben unberührt.
- Keine Kalorien/Abnehm-Logik (siehe CLAUDE.md).

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch funktioniert)

- Der Vorschlag braucht mehr als 2 Tipps im Normalfall.
- Dieselben Gerichte wie letzte Woche oder eine Küche, die nie vorkommt.
- Der Vorschlag ignoriert den Vorrat und lässt Gekauftes verderben.
- Ein Tipp überschreibt ohne Rückfrage bereits geplante Tage.

## Ansätze (besprochen, Nutzer hat A gewählt)

- **A – „Worauf habt ihr Lust?“ + Wochenvorschlag (gewählt):** Chips (vorbelegt), dann ganze Woche als Vorschau, tauschbar. Trifft die Wochenlust und ist schnell.
- B – Ein Tipp ohne Fragen: schneller, aber die Wochenlust lässt sich nicht ausdrücken.
- C – Lust-Leiste beim Wischen: kleinste Änderung, plant aber weiter Tag für Tag.

## Vom Nutzer entschieden

- Ansatz A. Einfach, schnell, intuitiv; Anpassen einzelner Tage danach muss möglich sein.

## Bestehendes, auf dem aufgebaut wird

- Wochenansicht `src/app/tabs/WeekTab.tsx`, `src/components/WeekView.tsx`; Wische-Stapel und Ranking `src/kitchen/planWeek.ts`, `src/kitchen/insight.ts` (Vorrat, Preis, Saison, Festtage, gelernter Ruheabstand `rest`, süße Hauptgerichte, Wiederholungsstrafe `REPEAT_DAYS`/`REPEAT_PENALTY`).
- Filter-Modell `src/store.ts` `Filters` (cuisines, types, vegetarian, maxTime, cheap, pantryOnly) und `src/components/FilterBar.tsx`.
- Lernen `src/learning.ts` (Muster Küche/Art/Hauptzutat `mainProtein`/Zeit/Wochentag, Personen/Haushalt).
- Planen eines Tages: `act.take` / `setEntry` in `src/app/actions/plan.ts` (inkl. Rückgängig-Toast, Kalender, Einkauf).
- Küchen: de, it, as, gr, us, es (`CUISINE_LABEL`). Arten: haupt, pasta, eintopf, suppe, auflauf, brotzeit.

## Festlegungen des Koordinators (vom Nutzer korrigierbar)

- **Chip-Gruppen:** Küche (6 Küchen) und Art als nutzernahe Gruppen: „🥩 Fleisch“ (Hauptzutat Rind/Schwein/Geflügel/Lamm/Wurst/Hack), „🐟 Fisch“, „🍲 Suppe & Eintopf“ (types suppe/eintopf), „🍝 Pasta“, „🧀 Auflauf“, „🌱 Veggie“. Mehrfachauswahl; keine Auswahl in einer Gruppe = egal.
- **Vorbelegung:** Küchen mit hoher gelernter Vorliebe + mindestens eine Küche, die seit ≥ 2 Wochen nicht geplant war (Rotation); Art-Chips nur vorbelegt, wenn ein deutliches gelerntes Muster besteht. Letzte Auswahl wird nicht stur übernommen, fließt aber ins Lernen ein.
- **Verteilung:** Greedy über die freien Tage: für jeden Tag das beste Gericht nach bestehendem Ranking, plus Bonus für noch nicht abgedeckte gewählte Küchen/Arten, Malus für doppelte Küche in Folge/zweimal dieselbe Hauptzutat hintereinander, harte Sperre für Gerichte der letzten 3 Wochen (sofern genug Alternativen). Vorrat-Logik der bestehenden Planung (Verbrauch über die Woche, Verderbliches früh) wird wiederverwendet.
- **Tauschen (🔄):** nächstbestes passendes Gericht für diesen Tag, das die Wochenmischung nicht verschlechtert; zählt als leichtes „passt nicht“-Signal (schwächer als Wegwischen).
- **Übernehmen:** schreibt alle Vorschläge als Plan-Einträge (ein Rückgängig für alles). Vorschau bleibt bis „Übernehmen“ nur lokal.
- **Ort:** Knopf oben in der Wochenansicht, sichtbar wenn die angezeigte Woche freie Abendessen-Tage hat; außerdem als Karte, wenn eine neue Woche (Samstag) startet und noch leer ist.
- **Familie:** Vorschlag/Chips sind lokal; erst „Übernehmen“ schreibt geteilte Plan-Einträge (bestehender Abgleich). Chip-Lernen pro Person.
- **Mehr Abwechslung im Wischen:** dieselbe Küchen-Rotation als kleiner Bonus im Stapel.

## Nach Builder-Check geklärt (Festlegungen des Koordinators)

- **Fleisch/Fisch-Chips:** Keine neue Datenpflege. Die Hauptzutat wird wie heute in `src/learning.ts` (`mainProtein`) aus den Zutaten abgeleitet; Fisch = mainProtein 'Fisch' (inkl. Meeresfrüchte), Fleisch = alle Fleisch-/Wurst-Hauptzutaten. Wo die Ableitung schwach ist, ein kleiner Datentest in check-data (z. B. „Rezept ohne erkennbare Hauptzutat“ als Warnung).
- **Teilweise geplante Wochen:** Freie Tage = Tage der angezeigten Woche ohne Abendessen-Eintrag und ohne Tapas-/Grillabend, nicht vergangen. Bereits geplante/gekochte Gerichte der Woche zählen für die Abdeckung (Italienisch am Di geplant → Italienisch gilt als abgedeckt) und für die Nachbar-Mali.
- **Wiederholungssperre:** Quelle sind die gespeicherten Plan-Einträge (geplant oder gekocht, nicht „ausgelassen“) der letzten 21 Tage; dazu wirkt der bestehende gelernte Ruheabstand. Reicht die Auswahl nicht, wird die Sperre zur Strafe abgeschwächt.
- **Wenn Wünsche nicht erfüllbar sind:** Gusto lockert still in dieser Reihenfolge – Wiederholungssperre → Vorrat-Vorrang → Art-Chips → Küchen-Chips – und zeigt im Vorschau-Kopf eine kurze Zeile, was nicht ging (z. B. „Kein spanisches Gericht mit eurem Vorrat – dafür italienisch“). Kein Tag bleibt leer, außer der Nutzer wählt ✕.
- **Veggie:** Chip nicht gewählt → höchstens 1 vegetarischer Tag pro Woche (≈15 %), nicht erzwungen. Chip gewählt (zusätzlich zu anderen) → mindestens 1, bei „nur Veggie“ alle Tage.
- **Lernen/Familie:** Chip-Auswahl und 🔄-Tausch als Lernsignale pro Person im bestehenden Personen-Dokument (`person:<Name>`) wie andere persönliche Signale; Vorschau selbst bleibt lokal.
- **Rückgängig:** „Übernehmen“ ist ein einziger Zustandswechsel mit einem Rückgängig-Toast (Snapshot wie bestehende Aktionen); falls `act.take` nur Einzeltage kann, eine Sammel-Aktion ergänzen.

## Dem Builder überlassen

- Genaue Gewichte/Boni, Komponenten-Aufteilung, Animation, Texte im Stil der App (unslop-geprüft).
- Tests (Unit + E2E) nach CLAUDE.md-Liste; neue Testdatei z. B. `scripts/test-weekplan.ts`.
