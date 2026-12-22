# Beilagen tauschen, Salat dazu, Stückgewichte lernen – Entwurf

Stand 2026-12-22 · vom Nutzer gewählt: Variante A

## Warum

Der Nutzer will ein Gericht so kochen, wie der Haushalt es mag, ohne ein eigenes Rezept anzulegen: bei der
Weihnachtsgans Serviettenknödel statt Kartoffelklöße, oder einen Salat zum Hauptgericht. Einkaufsliste, Vorrat,
Kosten und Kochmodus müssen dabei stimmen. Gusto soll sich die Wahl merken (Lernfähigkeit hat Priorität).

Nebenbei beim Rezept-Import: „1 Stk Ingwer“ lässt sich nicht speichern, auch nicht mit von Hand gewählter Einheit,
weil Gusto kein Stückgewicht für Ingwer kennt (`unitWorks` in `src/customIngredients.ts`, Editor blockiert über
`rowOk` in `src/components/RecipeEditor.tsx`). Umrechenbare Einheiten wie g lassen sich speichern, „Stk“ nicht.

## Ziele

1. **Beilage tauschen** bei klassischen Hauptgerichten mit klar getrennter Beilage (Braten, Gans, Ente, Schnitzel,
   Gulasch, Rouladen, Fisch mit Kartoffeln …). Eintöpfe, Aufläufe, Pasta, Suppen bleiben ein Stück.
2. **Salat dazu** zu jedem geplanten Abendessen, ausgehend vom Hauptgericht, in der Menge des Abendessens (Nutzer:
   keine 4–8 Portionen für 2 Personen, keine Reste). Eine Beilage darf auch entfallen („Ohne“, „Salat stattdessen“).
3. **Wählen** an zwei Stellen: im geöffneten Rezept (RecipeSheet) und beim geplanten Abendessen in der Woche.
4. **Lernen:** gewählte Beilage je Gericht wird beim nächsten Mal vorausgewählt; gleiche Wahl bei ähnlichen Gerichten
   (gleiche Küche, Hauptzutat und Original-Beilage) überträgt sich als Vorschlag. Gusto lernt auch, welche Salate zu welchen Gerichten
   genommen werden, und schlägt sie unter „+ Salat dazu“ zuerst vor.
5. **Dressing wählen** bei Blattsalaten, nur selbstgemachte Dressings (Nutzer-Entscheidung) oder „Ohne“.
6. **Import:** Die KI erkennt Beilagen im importierten Rezept; sie sind danach tauschbar und auf Wunsch auch für andere
   Gerichte wählbar.
7. **Stückgewichte:** typische frische Zutaten bekommen Stückgewichte; fehlt eins, fragt der Editor einmal
   („Wie viel wiegt 1 Stk Ingwer ungefähr?“ mit Vorschlag) und merkt sich die Antwort für alle Rezepte.

## Nicht-Ziele

- Keine Varianten-Rezepte (Kopien je Beilage).
- Kein freier Tausch beliebiger Zutatengruppen; nur definierte Beilagen-Plätze.
- Mittagessen, Frühstück, Backen, BBQ/Tapas bleiben außen vor.
- Keine Kalorien/Nährwerte in der Oberfläche (Nährwerte intern bleiben stimmig).

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Einkaufsliste oder Vorrat rechnen mit der alten Beilage weiter.
- Kochmodus zeigt Schritte der alten Beilage oder Geräte-Schritte passen nicht mehr zu den Texten.
- Die Originalrezepte werden verfälscht (Original muss immer wählbar bleiben, „Original“ ist Standard ohne Lernsignal).
- Der Nutzer muss pro Gericht Einstellungen pflegen, statt dass Gusto lernt.

## Rahmen / Bestand

- Rezepte: `r(...)` in `src/data/define.ts`, Daten in `src/data/recipes-*.ts`; Zutaten als Text, Schritte als Liste;
  `deviceSteps` (gleiche Länge wie `steps`) in `src/data/device-steps/*`, `classicSteps`.
- Geplanter Eintrag: `PlanEntry` (`src/types.ts`) mit `swap` (Zutat → Ersatz). Zentrale Stelle für „Rezept wie
  geplant“: `entryRecipe(e)` in `src/kitchen/swap.ts` – Wochenplanung, Einkäufe, Abziehen, Kalender nutzen sie.
- „Dazu“: Salate werden heute über den Back-/Extra-Plan (`bakePlan`) auf einen Tag gelegt und in der Woche als
  „🥗 Dazu: …“ unter dem Abendessen gezeigt (`src/components/WeekView.tsx`). Salate sind Rezepte mit `salat`-Gruppe.
- Lernen: `src/learning.ts` (Signale/Merkmale), Abgleich zwischen Geräten über den Zustand (`src/store.ts` sanitize).
  Dieser Weg plant nur ganze Rezepte (`BakeEntry.amount` ganzzahlig, 4–8 Portionen) und taugt daher nicht für
  „Salat dazu“ in Abendessen-Menge.
- `swap` wird an mehreren Stellen einzeln kopiert: `src/kitchen/trips.ts` (Einkäufe), `src/kitchen/storage.ts`
  (Auftauen), `src/kitchen/pantry.ts` (`cookNow`), Änderungs-Signatur in `src/haSync.ts` (Kalender). Wochenansicht,
  Tages-Aktionen, Rezeptblatt und Kochmodus nehmen heute das Originalrezept.
- Interne yami-Schlüssel nicht umbenennen. Alte Stände ohne die neuen Felder müssen weiter laden.

## Lösungswege (betrachtet)

| | Weg | Bewertung |
|---|---|---|
| **A** | Beilagen-Bibliothek + im Rezept markierte Beilage; Tausch ersetzt Zutaten und Schritte | **gewählt** – ein Ort für Beilagen, alle Rechenwege über `entryRecipe` |
| B | Varianten-Rezepte je Beilage | Rezeptliste explodiert, jede neue Beilage = neue Kopien |
| C | Vorhandenen Zutaten-Tausch erweitern | tauscht nur einzelne Zutaten, keine Schritte; Serviettenknödel brauchen mehrere Zutaten und eigene Schritte |

## Entwurf (Variante A)

### Beilagen-Bibliothek

Neue Datei(en) mit Beilagen-Rezepten (`src/data/beilagen.ts`), je Beilage:
`id`, `title` („Serviettenknödel“), `slot` (s. u.), `servings`, Zutaten-Text, Schritte (mit Geräte-Schritten, wo
die Hauptrezepte sie haben), `lead` = wie viele Minuten vor dem Essen beginnen, `time` (aktive Zeit), Saison optional.

Zwei Plätze (`slot`) – Entscheidung des Entwurfs (Builder-Vorschlag, siehe offene Punkte):
- `saettigung`: Kartoffelklöße fertig, Kartoffelklöße selbstgemacht, Serviettenknödel, Semmelknödel, Salzkartoffeln,
  Petersilienkartoffeln, Kartoffelpüree, Bratkartoffeln, Kroketten, Spätzle, Bandnudeln, Reis, Kartoffelgratin, Pommes …
- `gemuese`: Apfelrotkohl (Glas), Rotkohl selbstgemacht, Rosenkohl, Rahmwirsing, Bohnen im Speckmantel, Möhrengemüse,
  Erbsen & Möhren, Sauerkraut …

Alle Zutaten brauchen Katalog/Produkt/Nährwerte wie jede Rezeptzutat (`check-data`). Bestehende Beilagen in
Rezepten (z. B. Serviettenknödel im Rinderschmorbraten) werden als Vorlage genutzt, damit Texte einheitlich sind.

### Markierung im Hauptrezept

Je Klassiker eine Angabe, welche Zutaten und Schritte zu welcher Beilage gehören, z. B.
`sides: [{ slot: 'saettigung', is: 'kloesse-fertig', ingredients: ['Kartoffelklöße fertig'], steps: [6] }, …]`.
- Teilmengen: Gehört eine Zutat nur zum Teil zur Beilage (Rinderschmorbraten: 1 von 2 Zwiebeln, 20 g von 40 g Butter),
  steht die Teilmenge in der Markierung; der Rest bleibt beim Hauptteil.
- `is` verweist auf die Bibliotheks-Beilage, die dem Original entspricht → „Original“ ist immer wählbar.
- Ein Schritt, der Haupt- und Beilagenarbeit mischt (z. B. „Während die Gans bräunt, Rotkohl erhitzen. Klöße …“), wird
  in der Datenpflege aufgeteilt, sodass Beilagen-Schritte eigene Schritte sind (Geräte-Schritte entsprechend).
- `check-data` prüft: Indizes gültig, Zutaten existieren im Rezept, `is` existiert, Platz passt.
- Umfang: alle Klassiker mit klar getrennter Beilage (Agents gehen die Abendessen durch; Liste der markierten
  Gerichte wird im Bericht festgehalten). Rezepte ohne Markierung zeigen keinen Tausch.

### Geräte und Ofen

- Braucht ein verbleibender Teil des Gerichts CombiSteamer, Combair oder Airfryer zur selben Zeit, bekommt die neue Beilage eine
  andere, in der Bibliothek gepflegte Fassung (`alt`): Dämpfen → Topf auf dem Kochfeld, Combair → Airfryer oder CombiSteamer.
- Nacheinander laufende Schritte desselben Teils sind kein Konflikt. Gemeinsam nutzbar ist ein Gerät nur beim Dämpfen.
- Ist alles belegt oder kollidiert die klassische Fassung (ein Ofen), steht ein Hinweis im Beilagen-Abschnitt (`StepBlock.hint`).
  Einen Vorschlag wie „abgedeckt ruhen lassen“ gibt es nur für Gerichte, denen das nicht schadet (`src/data/side-rest.ts`).
- Umsetzung: `src/sideOven.ts`.

### Geplante Wahl

`PlanEntry.sides?: Partial<Record<Slot, string>>` (Beilagen-Id je Platz; `'ohne'` = entfällt; fehlt = Original) und
`PlanEntry.salad?: string` (Salat-Rezept-Id). Der Salat gehört damit zum Abendessen: Er wird auf dessen Portionen
heruntergerechnet, wandert beim Verschieben mit und legt keine Reste in den Vorrat. „Salat stattdessen“ setzt den
Platz auf `'ohne'` und öffnet die Salat-Auswahl.
`entryRecipe(e)` baut daraus das Rezept: markierte Zutaten/Schritte der Original-Beilage raus, Zutaten der neuen
Beilage (auf die Portionen des Gerichts skaliert) rein, Schritte der neuen Beilage als eigener Block
„Beilage: Serviettenknödel – ca. 45 Min. vor dem Essen beginnen“ am Ende bzw. an der Stelle der alten Beilage.
`steps`, `deviceSteps`, `classicSteps` bleiben gleich lang. Titel: Originaltitel bleibt, darunter/daneben
„mit Serviettenknödeln“ (kein automatisches Umschreiben langer Titel). `time` = max(Hauptzeit, Beilagen-Vorlauf).
Zutaten-Tausch (`swap`) und „Esse ich nicht“ wirken danach wie bisher auf das zusammengesetzte Rezept.
Alle Stellen, die heute nur `swap` weiterreichen (siehe Bestand), reichen den ganzen Eintrag weiter; Wochenansicht,
Tages-Aktionen, Rezeptblatt und Kochmodus eines geplanten Gerichts nutzen ebenfalls `entryRecipe`.
Sanitize: unbekannte Ids verwerfen. Abgleich: Ein Gerät mit alter App-Version entfernt die neuen Felder und gibt das
weiter. Das betrifft nur die kurze Zeit bis zum Update und wird hingenommen (Entscheidung des Entwurfs).

### Blattsalate und Dressings

- Bestand: 18 Salate, alle mit fest eingebautem Dressing, kein einfacher Blattsalat.
- Neu: Blattsalate als Salat-Grundlage (Kopfsalat, Feldsalat, Rucola, gemischter Salat …), kleine Zutatenmenge je
  Portion, Kennzeichen `dressing: true` = Dressing wird gewählt.
- Neu: Dressings `src/data/dressings.ts`, nur selbstgemacht: Essig-Öl, Senf-Honig, Joghurt-Kräuter, Balsamico, Caesar,
  Zitrone-Olivenöl, American Dressing, italienisches Dressing, Schmand-Dressing „wie bei Oma“ (Nutzer-Wunsch).
  Zutaten je Portion, ein bis zwei Schritte. Kein Flaschendressing.
- Schmand-Dressing (Nutzer-Vorgabe): dazu nur Kopfsalat und Zwiebeln, sonst nichts. Es gibt also „Kopfsalat mit
  Zwiebeln“ als Grundlage; Schmand ist dort vorausgewählt, solange nichts gelernt ist. Klassisch angerührt: Schmand,
  Essig oder Zitrone, Zucker, Salz, Pfeffer, etwas Milch.
- Gurkensalat bekommt ebenfalls Dressing-Wahl, Schmand vorausgewählt. Der vorhandene Gurkensalat mit Dill und
  Joghurt-Dressing bleibt im Reiter „Salate“ unverändert.
- `PlanEntry.dressing?: string` (Id oder `'ohne'`), nur wirksam bei Salaten mit Dressing-Wahl. `entryRecipe` nimmt
  Zutaten und Schritte des Dressings mit auf, auf die Portionen gerechnet.
- Ablauf: Salat wählen → bei Blattsalaten zweiter Schritt „Dressing“ (zuletzt gewähltes zu diesem Salat vorausgewählt,
  sonst die Vorgabe des Salats, sonst Essig-Öl). Salate mit eigenem Dressing fragen nicht nach.
- Lernen wie bei Beilagen: nur eigene Auswahl zählt, die letzte Wahl je Salat wird vorausgewählt.

### Beilagen beim Import

- Import-Dienst: KI-Antwort bekommt `sides` (höchstens je eine Beilage pro Platz): `title`, `slot`, Zutaten und Schritte
  der Beilage als Verweise (Index) auf `ingredients`/`steps`. Die KI trennt gemischte Schritte in Haupt- und
  Beilagen-Schritt, erfindet nichts. Ungültige oder überlappende Verweise verwirft `normalize`, das Rezept bleibt
  dann ohne Beilage gültig. Fehlt `sides` (alter Dienst), verhält sich die App wie bisher.
- RecipeEditor: Abschnitt „Beilage“ zeigt die erkannte Einteilung vor dem Speichern; je Zutat und Schritt umschaltbar
  (Hauptgericht/Beilage), Beilage entfernbar. Auch für selbst getippte Rezepte nutzbar.
- Haken „auch für andere Gerichte anbieten“ (Standard aus): legt die Beilage als eigene Beilage in die Auswahl
  (`customSides` im Zustand; Abgleich, Sicherung, sanitize). Eigene Beilagen lassen sich in der Auswahl löschen;
  geplante Gerichte mit gelöschter Beilage fallen auf das Original zurück.
- `CustomRecipe` speichert die Markierung im selben Format wie die eingebauten Rezepte. Beim Umsortieren oder Löschen von
  Zeilen im Editor wandern die Verweise mit.

### Oberfläche

- **RecipeSheet** (Rezept offen, auch vor dem Planen): bei markierten Gerichten Bereich „Beilage“ mit je Platz einer
  Zeile „🥔 Kartoffelklöße · ändern“ → Auswahl-Blatt (Original oben, dann gelernte Vorschläge, dann Rest nach Platz).
  Zutatenliste und Schritte im Blatt zeigen sofort die gewählte Beilage. Planen aus dem Blatt übernimmt die Wahl.
- **Woche**: Aktionen des geplanten Abendessens bekommen „Beilage ändern“ und „+ Salat dazu“.
- **+ Salat dazu**: Auswahl aus den vorhandenen Salaten (gelernte Lieblings-Salate zu diesem Gericht/dieser Art
  zuerst), gespeichert in `PlanEntry.salad`. Anzeige in der Woche wie bisher „🥗 Dazu: …“. Ganze Schüsseln lassen
  sich weiter über den Reiter „Salate“ planen.
- **Kochmodus**: Beilagen-Block als eigener Abschnitt mit Vorlauf-Hinweis.
- Texte sachlich (unslop), 48-px-Tippflächen, Sheet-Komponente wie im Rest der App.

### Lernen

- Es zählt nur, was der Nutzer selbst antippt, auch „Original“ und „Ohne“. Von Gusto vorausgewählte Beilagen zählen
  nicht, sonst verstärkt sich eine einzige Wahl von allein (gleiche Regel wie `noTakes` in `src/learning.ts`).
  Dafür ein eigenes, begrenztes Protokoll im Zustand (`sideLog`: Datum, Gericht, Platz, Wahl; Salate ebenso) mit
  Abgleich, Sicherung und sanitize.
- Vorauswahl: die letzte Wahl bei genau diesem Gericht, eine genügt. Ohne Wahl zum Gericht die Beilage
  ähnlicher Gerichte: gleiche Küche, gleiche Hauptzutat und gleiche Original-Beilage am selben Platz. Jedes Gericht hat eine
  Stimme (seine letzte Wahl). Nötig sind mindestens 2 verschiedene Gerichte; jedes ähnliche Gericht mit
  „Original“ hebt eine Stimme auf. „Ohne“ braucht zusätzlich 3 Wahlen. Sonst Original. Weiter gefasste Ähnlichkeit (gleiche Hauptzutat oder Art)
  wirkt nur auf die Reihenfolge in der Auswahl: Zwei Wahlen „Pommes zum Schnitzel“ stellten sonst 64 von 96 Gerichten um.
- Wochenvorschlag übernimmt die Vorauswahl in den Plan (sichtbar, änderbar).
- Salat: Zähler (Gericht/Hauptzutat/Art → Salat), sortiert „+ Salat dazu“. Gegessene Salate fließen wie bisher ins
  Geschmacks-Lernen.
- Die Beilage beeinflusst die Gericht-Bewertung nicht (Bewertung bleibt beim Gericht).

### Stückgewichte (unabhängig, zuerst umsetzbar)

- Stückgewichte für typische frische Zutaten ergänzen (Ingwer, Knoblauch-Zehe, Chili, Zitrone/Limette, Frühlingszwiebel,
  Schalotte, Paprika, Tomate … – nur wo fehlend), sodass „1 Stk Ingwer“ umrechenbar ist.
- Fehlt trotzdem eins: im RecipeEditor statt Blockade die Frage „Wie viel wiegt 1 Stk Ingwer ungefähr?“ mit
  Vorschlag; Antwort wird im Zustand gespeichert (`learnedPieceGrams`, synchronisiert, in Sicherung) und von
  `unitWorks`/Umrechnung überall genutzt: Gramm (`gramsOf`) und Packungseinheit (`toBase`), sonst fehlt die Zutat im
  Einkauf. Gleiches für andere nicht umrechenbare Einheiten (Bund, Zehe, Pck …).

## Tests

- Neuer Test `scripts/test-beilagen.ts` (in CLAUDE.md eintragen): Tausch Gans → Serviettenknödel ändert Zutaten,
  Einkauf, Abziehen, Schritte/Geräte-Schritte gleich lang; Original ohne Wahl unverändert; Kombination mit `swap`
  und „Esse ich nicht“; Lernen (Vorauswahl je Gericht, Übertragung nach 2 Wahlen); Salat-Vorschlagsreihenfolge;
  sanitize mit unbekannter Id; „Ohne“; Salat auf 2 Portionen gerechnet; Einkäufe, Auftauen, Kochen und Kalender
  rechnen mit der neuen Beilage; Vorauswahl erzeugt kein Lernsignal; Blattsalat mit Dressing und mit „Ohne“.
- Import: pytest für `sides` in `normalize` (gültig, ungültig, überlappend, fehlend); App-Test für Vorbefüllung,
  Umschalten, eigene Beilage anbieten und löschen.
- Stückgewicht: Test für Ingwer „1 Stk“ speicherbar; gelerntes Gewicht wirkt in `unitWorks` und Einkauf.
- `check-data`-Prüfungen für Markierungen und Bibliothek.
- E2E: Szenario „Gans planen → Beilage ändern → Einkaufsliste enthält Brötchen statt Klöße“.

## Offene Punkte / dem Builder überlassen

- Genaue Liste der Bibliotheks-Beilagen und welche Gerichte markiert werden (Agents, im Bericht auflisten).
- Platzierung des Beilagen-Blocks in den Schritten (an alter Stelle vs. Ende) – lesbar halten.
- Darstellung des Titels mit getauschter Beilage im Wochenplan und Kalender.
