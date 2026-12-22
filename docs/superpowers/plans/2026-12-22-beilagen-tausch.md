# Beilagen tauschen – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Schritte als Checkboxen.

**Goal:** Beilagen bei Klassikern tauschen oder weglassen, Salat (mit Dressing) dazunehmen, Beilagen beim Import erkennen – Gusto lernt aus der Wahl.

**Architecture:** Markierungen (`SideMark`) sagen, welche Zutaten und Schritte eines Rezepts zur Beilage gehören. `composeEntry` baut aus Plan-Eintrag und Bibliothek ein fertiges `Recipe`; `entryRecipe` ruft es zuerst auf, danach wirken „Esse ich nicht“ und `swap`. Alles Rechnende und Anzeigende bekommt den ganzen Eintrag.

**Tech Stack:** Vite, React, TypeScript; Import-Dienst FastAPI/pytest.

**Spec:** docs/superpowers/specs/2026-12-22-beilagen-tausch-design.md

## Global Constraints

- CLAUDE.md gilt: deutsch, sachlich (unslop), keine Kalorien in der UI, kein Lachs, keine chinesische Küche, interne yami-Schlüssel nicht umbenennen.
- Ohne Wahl (`sides`, `salad`, `dressing` fehlen) ist jedes Rezept genau wie heute (dieselbe Objekt-Referenz bzw. gleiche Werte).
- `steps` und `deviceSteps`/`classicSteps` bleiben nach dem Zusammenbau gleich lang.
- Nur vom Nutzer Angetipptes erzeugt ein Lernsignal, auch „Original“ und „Ohne“.
- Dressings nur selbstgemacht. Schmand-Dressing nur mit Kopfsalat und Zwiebeln; Gurkensalat mit Schmand als Vorgabe.
- Supermarkt-Zutaten; Mengen in der Bibliothek für 2 Portionen.
- Prüfung je Aufgabe: `npx tsc -b`, `npm run check-data`, alle `scripts/test-*.ts`, `npx vite build`; ab Aufgabe 5 auch die drei E2E.

## Review Focus

- Gericht im Plan wird gegen ein anderes ausgetauscht: alte `sides`/`salad` dürfen nicht am neuen hängen bleiben (Aufgabe 1/4).
- Nach dem Kochen „nicht gekocht“ antippen: genau die Zutaten der gewählten Beilage kommen zurück (Aufgabe 1).
- Kochfortschritt (`gusto-cook-steps`) nach Beilagen-Wechsel: Häkchen dürfen nicht auf falschen Schritten sitzen (Aufgabe 5).
- Gemiedene Zutat („Esse ich nicht“) steckt nur in der Beilage: nach dem Tausch kein Hinweis mehr; steckt sie in einer angebotenen Beilage, wird das gezeigt (Aufgabe 1/5).
- Eigene Beilage gelöscht oder Id unbekannt, während sie geplant ist: Original, kein Absturz (Aufgabe 1/6).

---

### Aufgabe 0: Stückgewichte (läuft getrennt, eigener Commit)

### Aufgabe 1: Typen und Zusammenbau

**Files:** Create `src/sides.ts`, `src/data/side-marks.ts`, `src/data/beilagen.ts`, `src/data/dressings.ts`, `scripts/test-beilagen.ts` · Modify `src/types.ts`, `src/kitchen/swap.ts`, `src/kitchen/{trips,storage,pantry}.ts`, `src/haSync.ts`, `src/store.ts` (`validEntry`), `scripts/check-data.ts`, `CLAUDE.md` (Testliste)

**Produces:**
```ts
// types.ts
export type SideSlot = 'saettigung' | 'gemuese'
export const SIDE_SLOT_LABEL: Record<SideSlot, string>   // „Sättigungsbeilage“, „Gemüsebeilage“
export interface SideMark { slot: SideSlot; is: string; label?: string; parts: { name: string; amount?: number }[]; steps: number[] }
// amount fehlt = ganze Zutat, sonst Teilmenge in der Einheit der Rezeptzeile
export interface SideRecipe { id: string; title: string; dativ: string; slot: SideSlot; icon: string; servings: number; lead: number; ingredients: Ingredient[]; steps: DeviceStep[]; season?: number[] }
export interface Dressing { id: string; title: string; servings: number; ingredients: Ingredient[]; steps: DeviceStep[] }
// PlanEntry: sides?: Partial<Record<SideSlot, string>>; salad?: string; dressing?: string   ('ohne' erlaubt bei sides/dressing)
// Recipe: sideMarks?: SideMark[]; dressingChoice?: { default: string }; blocks?: StepBlock[]
export interface StepBlock { title: string; lead?: number; from: number; to: number }   // steps.slice(from, to); nur eingesetzte Beilagen und Salat
export const SIDE_SLOTS: SideSlot[]
// Recipe (nur zusammengesetzt): composed?: { gone: string[]; added: string[] }  – für „Esse ich nicht“; sideMarks fehlt dort (Original nehmen)
// data
export const SIDES: SideRecipe[]; export const SIDE_BY_ID: Record<string, SideRecipe>
export const DRESSINGS: Dressing[]; export const DRESSING_BY_ID: Record<string, Dressing>
export const SIDE_MARKS: Record<string, SideMark[]>     // Rezept-Id → Markierungen
// sides.ts
export const NO_SIDE = 'ohne'
export type SideChoice = Pick<PlanEntry, 'sides' | 'salad' | 'dressing'>
export function composeEntry(r: Recipe, c: SideChoice): Recipe
export function sideChoiceOf(e: Partial<PlanEntry> | undefined): SideChoice          // zum Weiterreichen
export function sideText(r: Recipe, c: SideChoice): string                            // „mit Serviettenknödeln, ohne Rotkohl, dazu Kopfsalat“
export function cleanChoice(r: Recipe | undefined, c: unknown): SideChoice            // sanitize; Wahl = `is` der Markierung fällt weg (Original)
export function choiceKey(r: Recipe | undefined, c: SideChoice): string               // '' = Original; Kalender-Signatur, Kochfortschritt (Aufgabe 5)
export function markTitle(m: SideMark): string                                        // Name der ursprünglichen Beilage
export function sideAvoidTerms(x: { ingredients: Ingredient[] }, list?: string[]): string[]   // „Esse ich nicht“-Treffer in Beilage/Salat/Dressing
// kitchen/swap.ts
export type EntryMods = Pick<PlanEntry, 'swap' | 'sides' | 'salad' | 'dressing'>
export const entryMods = (e: EntryMods | undefined): EntryMods                        // zum Weiterreichen von Plan-Einträgen
// data/define.ts
export function blattsalat(id, title, { cuisine?, time, dressing }, ingredients, steps): RawRecipe   // Salat mit Dressing-Wahl, 2 Portionen, ohne yields
```
`entryRecipe(e: Pick<PlanEntry,'recipeId'|'swap'|'sides'|'salad'|'dressing'>)`. Reihenfolge: compose → `avoidApplied` → `swap`. Cache-Schlüssel enthält die Wahl.

- [ ] Tests zuerst (mit mindestens Gans, Rinderschmorbraten, Entenkeulen markiert und 4 Beilagen, 2 Salat-Grundlagen, 2 Dressings): Gans + `serviettenknoedel` → keine „Kartoffelklöße fertig“, dafür Brötchen/Ei/Milch; Mengen auf `servings` des Gerichts; Rotkohl bleibt; `steps.length === deviceSteps.length`; `ohne` entfernt; Rinderschmorbraten ohne Serviettenknödel behält 1 Zwiebel und 20 g Butter (die der Sauce; je 10 g gehören zu Knödelmasse und Knödelscheiben); Salat 6 Portionen → 2; Dressing kommt dazu, bei `ohne` nicht; leere Wahl = `r` selbst; unbekannte Id = Original; Einkauf, Einkäufe (trips), Auftauen, `cookDue`, `cookNow`, `uncook` und Kalender-Signatur rechnen mit der Wahl; `validEntry` behält Gültiges.
- [ ] Umsetzen; mischt ein Schritt Haupt- und Beilage, ihn in den Daten teilen (Text UND Geräte-Schritt).
- [ ] check-data: Marken-Indizes gültig und überschneidungsfrei, Zutaten im Rezept, Teilmenge ≤ Zeile, `is` existiert mit gleichem Slot, Bibliotheks-Zutaten mit Katalog/Produkt/Umrechnung.

### Aufgabe 2: Bibliothek füllen (nach 1, parallel zu 3)

Anleitung jeweils im Kopf der Datendateien. Schritte ohne Gerätenamen (gelten auch für die klassische Fassung), Gerät in `settings`.

**Files:** `src/data/beilagen.ts`, `src/data/dressings.ts`, `src/data/extra/salate/blattsalate.ts` (seit Aufgabe 1 vorhanden und eingehängt), Zutaten-Dateien

- [ ] Sättigung: kloesse-fertig, kloesse-selbst, serviettenknoedel, semmelknoedel, salzkartoffeln, petersilienkartoffeln, kartoffelpueree, bratkartoffeln, kroketten, spaetzle, bandnudeln, reis, kartoffelgratin, pommes. Gemüse: apfelrotkohl-glas, rotkohl-selbst, rosenkohl, rahmwirsing, speckbohnen, moehrengemuese, erbsen-moehren, sauerkraut, brokkoli, blumenkohl, spargel (Saison).
- [ ] Dressings: essig-oel, senf-honig, joghurt-kraeuter, balsamico, caesar, zitrone-olivenoel, american, italienisch, schmand (Schmand, Milch, Essig, Zucker, Salz, Pfeffer).
- [ ] Blattsalate: Kopfsalat mit Zwiebeln (Vorgabe schmand; nur Kopfsalat und Zwiebel), Feldsalat (essig-oel), Rucola mit Tomaten (balsamico), gemischter Salat (essig-oel), Gurkensalat mit Zwiebeln (Vorgabe schmand). Test: Zutaten von Kopfsalat genau {Kopfsalat, Zwiebel}.

### Aufgabe 3: Klassiker markieren (nach 1, parallel zu 2)

**Files:** `src/data/side-marks.ts`, `src/data/recipes-*.ts`, `src/data/device-steps/*.ts` (nur Schritte teilen)

- Markierte Rezepte brauchen gleich viele klassische und Geräte-Schritte mit gleicher Bedeutung (check-data prüft es; 2026-12-22 wichen 55 von 169 „haupt“-Gerichten ab), der letzte Schritt (Anrichten) nennt die Beilage nicht.
- [ ] Alle Abendessen durchgehen; markieren, wo die Beilage klar getrennt ist. Nicht: Eintopf, Auflauf, Pasta, Suppe, Eingekochtes. `is` nur Ids aus Aufgabe 2. Bericht: markierte und bewusst ausgelassene Gerichte.
- [ ] Test: je markiertem Gericht `ohne` für jeden Slot → kein markierter Zutatenname mehr, Schritte ohne Verweis auf die Beilage.

### Aufgabe 4: Lernen, Zustand, Abgleich (nach 1)

**Files:** Create `src/sideLearning.ts` · Modify `src/store.ts`, `src/sync.ts`, `src/app/actions/plan.ts`, Wochenvorschlag

**Produces:**
```ts
export type SideKind = SideSlot | 'salad' | 'dressing'
export interface SideLogEntry { day: string; recipeId: string; kind: SideKind; pick: string; t?: number }  // day = Tag des Abendessens, t = angetippt (ms); dressing: recipeId = Salat-Id; pick auch 'ohne'/'original'
export interface PickedSides { choice: SideChoice; tapped?: SideKind[] }                  // Wahl aus dem Rezeptblatt beim Einplanen
export function preferredChoice(r: Recipe, log: SideLogEntry[], day: string): SideChoice  // day: Saison
export function rankedSides(r: Recipe, slot: SideSlot, log: SideLogEntry[], day: string): SideRecipe[]   // ohne die Original-Beilage
export function rankedSalads(r: Recipe, log: SideLogEntry[], day: string): Recipe[]
export function preferredDressing(saladId: string, log: SideLogEntry[]): string           // Dressing-Id oder 'ohne'
// Aktionen (useAppModel().act)
setSides(day: string, choice: SideChoice, tapped?: SideKind[]): void   // ganze neue Wahl; schreibt Plan + sideLog, mit Rückgängig; gekocht: Vorrat umgebucht
take(recipe, day, servings?, picked?: PickedSides); planOn(recipe, day, picked?: PickedSides); finishCooking(recipe, servings, ctxDay?, replace?, picked?: PickedSides)
// weekSuggest: SuggestedDay.choice?: SideChoice; SuggestInput.sideLog; WeekWishSheet bekommt `sideLog`
```
- [ ] Tests: letzte Wahl gewinnt, eine genügt; „Original“ hebt auf; ähnliche Gerichte (gleiche Küche und Hauptzutat, sonst gleiche Küche und Art) erst ab 2, „ohne“ erst ab 3 bei zwei Gerichten, Salate gar nicht (nur Reihenfolge); Vorauswahl schreibt nichts ins Log; Log höchstens 300; Gerichtswechsel übernimmt keine alte Wahl; Verschieben/Tauschen von Tagen nimmt sie mit; Abgleich, Sicherung, sanitize.

### Aufgabe 5: Oberfläche (nach 2–4)

**Files:** Create `src/components/SidePicker.tsx` · Modify `RecipeSheet.tsx`, `WeekView.tsx`, Kochmodus, `src/app/Sheets.tsx`, `src/app/tabs/WeekTab.tsx`, `src/styles.css`, `scripts/e2e-scenario.cjs`

- [ ] Rezeptblatt und Tages-Aktionen: Zeile je Slot mit „ändern“, Zeile „+ Salat dazu“. Auswahl: Original, Gelerntes, Rest, „Ohne“, „Salat stattdessen“. Blattsalat → Schritt „Dressing“ mit „Ohne“. Gewählter Salat entfernbar.
- [ ] Planen aus dem Blatt übernimmt die Wahl; geplantes Gericht öffnet mit seiner Wahl; Woche, Preis, Zeit, Kochmodus aus `entryRecipe`; Kochmodus zeigt `blocks` als Abschnitt mit Vorlauf.
- [ ] E2E: Gans planen → Serviettenknödel → Liste hat Brötchen, keine Klöße → „Ohne“ → keins von beiden → Kopfsalat mit Schmand → Schmand auf der Liste.

### Aufgabe 6: Import erkennt Beilagen (nach 5)

**Files:** `import-service/app/{llm,normalize}.py` + Tests, `src/recipeImport.ts`, `src/components/RecipeEditor.tsx`, `src/types.ts` (`CustomRecipe.sideMarks`, `customSides`), `src/data/custom-registry.ts`, `src/store.ts`, `src/sync.ts`, `scripts/test-import.ts`

**Produces (JSON):** `sides?: [{ title: string, slot: 'saettigung'|'gemuese', ingredients: number[], steps: number[] }]`, höchstens eine je Slot, 0-basierte Verweise auf die Ausgabelisten.
- [ ] pytest: gültig; Index außerhalb, doppelt, alle Zutaten → `sides` weg, Rezept bleibt; herausgefilterte Zeilen verschieben Verweise richtig; fehlend → wie heute.
- [ ] Editor: Einteilung sichtbar und je Zeile umschaltbar, Verweise wandern beim Löschen/Einfügen mit; Haken „auch für andere Gerichte anbieten“ (Standard aus) → `customSides`; löschbar in der Auswahl.

### Abschluss

- [ ] Code-Review über den ganzen Stand, Befunde beheben, alle Prüfungen, Screenshots ansehen, veröffentlichen.
