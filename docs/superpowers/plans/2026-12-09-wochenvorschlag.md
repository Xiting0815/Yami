# Wochenvorschlag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein Knopf „✨ Woche vorschlagen“ fragt „Worauf habt ihr Lust?“ (vorbelegte Chips) und füllt alle freien Abende der Woche mit einer abwechslungsreichen, vorratsfreundlichen Auswahl, die man tauschen und mit einem Tipp übernehmen kann.

**Architecture:** Reine Logik in `src/weekSuggest.ts` (Chips-Zuordnung, Vorbelegung, Greedy-Verteilung auf Basis des bestehenden `insight`-Rankings), Lernsignale in `src/learning.ts`, eine Sammel-Aktion in `src/app/actions/plan.ts`, Oberfläche als Sheet `src/components/WeekWishSheet.tsx`, eingehängt in `src/app/tabs/WeekTab.tsx`.

**Tech Stack:** Vite + React 18 + TypeScript, Tests mit `npx vite-node scripts/test-*.ts` (eigene `ok()`-Assertions wie in bestehenden Tests), E2E mit Playwright-Skripten `scripts/e2e-*.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-09-wochenvorschlag-design.md`

## Global Constraints

- Woche = Sa–Fr (`weekStartOf`, `weekKeyOf`, `weekLabel` in `src/store.ts`, `WEEK_START = 6`).
- Keine Kalorien/Nährwerte/„Leichter“-Texte in der Oberfläche.
- UI-Texte Deutsch, sachlich (unslop), Handy 360–412 px, Tippflächen ≥ 44 px, Eingaben ≥ 16 px.
- Interne Kennungen `yami…` nicht ändern.
- Chips Küche: de, it, as, gr, us, es (Labels aus `CUISINE_LABEL`). Chips Art: `fleisch`, `fisch`, `suppe` (suppe+eintopf), `pasta`, `auflauf`, `veggie`.
- Veggie nicht gewählt → höchstens 1 vegetarischer Tag; gewählt → mindestens 1; nur Veggie → alle.
- Wiederholungssperre: Plan-Einträge (geplant/gekocht, nicht `skipped`) der letzten 21 Tage; bei Mangel zur Strafe abschwächen.
- Lockerungsreihenfolge, wenn Wünsche unerfüllbar: Wiederholungssperre → Vorrat-Vorrang → Art-Chips → Küchen-Chips; je Lockerung eine Hinweiszeile. Kein Tag bleibt leer außer per ✕.
- Freie Tage = Tage der angezeigten Woche ≥ heute ohne Abendessen-Eintrag und ohne Tapas-/Grillabend (`eveningOn`).
- Vorschau lokal; erst „Übernehmen“ schreibt Plan-Einträge (ein Rückgängig für alles). Beim Übernehmen nur Tage schreiben, die IMMER NOCH frei sind.
- Vor jedem Commit die CLAUDE.md-Prüfliste; neue Testdatei `scripts/test-weekplan.ts` in die CLAUDE.md-Liste aufnehmen.

## Review Focus

1. Leerer Vorrat / neuer Nutzer ohne Lernsignale → trotzdem volle Woche mit gewählten Küchen, Vorbelegung zeigt mindestens 2 Küchen.
2. Mehr gewählte Küchen als freie Tage (z. B. 4 Küchen, 2 Tage) → 2 verschiedene gewählte Küchen, Hinweis „nicht alle Küchen untergebracht“.
3. Widersprüchliche Chips (nur „🐟 Fisch“ + „🌱 Veggie“) → Gusto mischt beides, kein Absturz, kein leerer Tag.
4. Woche komplett geplant oder nur Tapas-/Grillabende frei → Knopf nicht sichtbar bzw. Hinweis „Keine freien Abende“.
5. Während die Vorschau offen ist, plant Lisa einen Tag (Familien-Abgleich) → „Übernehmen“ überschreibt diesen Tag nicht.

---

### Task 1: Logik `src/weekSuggest.ts`

**Files:**
- Create: `src/weekSuggest.ts`
- Test: `scripts/test-weekplan.ts` (neu), CLAUDE.md Testliste um `weekplan` ergänzen

**Interfaces:**
- Consumes: `RECIPES`, `RECIPE_BY_ID` (`src/data/recipes`), `insight(...)`, `lastSeenMap(plan, before)` (`src/kitchen/insight.ts`), `mainProtein(r)` (`src/learning.ts`), `eveningOn(bakePlan, day)` (wo heute definiert; per grep finden), `weekStartOf`, Typen `Recipe`, `Cuisine`, `WeekPlan`, `PantryLot`, `BakePlan`.
- Produces:
  - `export type WishKind = 'fleisch' | 'fisch' | 'suppe' | 'pasta' | 'auflauf' | 'veggie'`
  - `export interface WeekWish { cuisines: Cuisine[]; kinds: WishKind[] }`
  - `export function wishKindsOf(r: Recipe): WishKind[]` – veggie wenn `r.vegetarian`; fisch wenn `mainProtein(r)==='Fisch'`; fleisch wenn mainProtein weder 'Fisch' noch 'vegetarisch'; suppe bei type suppe|eintopf; pasta/auflauf nach type.
  - `export function freeDays(plan: WeekPlan, bakePlan: BakePlan, days: string[], today: string): string[]`
  - `export interface SuggestInput { days: string[]; plan: WeekPlan; bakePlan: BakePlan; today: string; wish: WeekWish; score: (r: Recipe, day: string, chosen: Recipe[]) => number; exclude?: Set<string> }` – `score` kapselt das bestehende Ranking (Vorrat, Preis, Saison, gelernte Vorliebe, Ruheabstand); der Aufrufer baut es aus `insight` + `householdPreference`.
  - `export interface SuggestedDay { day: string; recipeId: string; reason: string }`
  - `export interface Suggestion { days: SuggestedDay[]; notes: string[] }`
  - `export function suggestWeek(inp: SuggestInput): Suggestion`
  - `export function swapDay(inp: SuggestInput, current: Suggestion, day: string, tried: Set<string>): Suggestion`
  - `export interface WishDefaultsInput { plan: WeekPlan; today: string; cuisineAffinity: Partial<Record<Cuisine, number>>; kindAffinity: Partial<Record<WishKind, number>> }`
  - `export function defaultWish(inp: WishDefaultsInput): WeekWish`

- [ ] **Step 1: Failing tests schreiben** (`scripts/test-weekplan.ts`, Stil wie `scripts/test-kitchen.ts`):
  - `wishKindsOf`: Fischrezept (z. B. `merluza-en-salsa-verde`) enthält `'fisch'`; `rinderrouladen` enthält `'fleisch'`; ein `eintopf` enthält `'suppe'`; vegetarisches Rezept enthält `'veggie'`.
  - `freeDays`: Tag mit Eintrag, Tag mit Tapas-Abend und vergangener Tag fehlen.
  - `suggestWeek` mit wish `{cuisines:['it','us'], kinds:['fleisch']}`, 7 freie Tage, leerem Plan: genau 7 Tage, jede Küche ≥ 1×, keine Rezept-ID doppelt, keine zwei gleichen Küchen hintereinander, höchstens 1 vegetarisch, alle `fleisch` außer höchstens 1.
  - Wiederholungssperre: Rezept im Plan vor 10 Tagen kommt nicht vor (bei ausreichender Auswahl).
  - Abdeckung durch Geplantes: Plan hat am Di ein `it`-Gericht, wish `['it','us']`, 2 freie Tage → beide freie Tage `us` oder anders, aber `us` ≥ 1.
  - Review Focus 2: wish 4 Küchen, 2 freie Tage → 2 verschiedene Küchen aus der Wahl, `notes` enthält Hinweis mit „nicht alle“.
  - Review Focus 3: wish kinds `['fisch','veggie']` → 7 Tage gefüllt, mindestens 1 veggie, mindestens 1 fisch.
  - Lockerung: wish `{cuisines:['es'], kinds:['pasta']}` (kaum Treffer) → 7 Tage gefüllt, `notes.length ≥ 1`.
  - `swapDay`: liefert für den Tag ein anderes Rezept, nicht aus `tried`, übrige Tage unverändert.
  - `defaultWish`: leerer Plan + leere Affinitäten → ≥ 2 Küchen; Küche, die 3 Wochen nicht im Plan war, ist enthalten.
- [ ] **Step 2:** `npx vite-node scripts/test-weekplan.ts` → FAIL (Modul fehlt).
- [ ] **Step 3: Implementieren.** Greedy über `freeDays` in Datumsreihenfolge: Kandidaten = Abendessen-`RECIPES` ohne `exclude`, ohne IDs aus Sperre/bereits gewählt; Punktzahl = `score(r, day, chosen)` + Bonus 6 für eine gewählte, noch nicht abgedeckte Küche + Bonus 4 für eine noch nicht abgedeckte gewählte Art − 5 wenn gleiche Küche wie Vortag − 4 wenn gleiche `mainProtein` wie Vortag − 3 wenn Rezept keine gewählte Küche/Art trifft (bei leerer Gruppe 0). Veggie-Regel als harte Grenze. Findet sich kein Kandidat: Lockerungsreihenfolge aus Global Constraints, je Stufe Hinweis in `notes`. `reason`: kurze Begründung (z. B. „🇺🇸 länger nicht dran“, „nutzt Hackfleisch aus dem Vorrat“) aus Abdeckung bzw. Vorrats-Treffer.
- [ ] **Step 4:** Test → „Alle Tests OK“. Dazu `npx tsc -b`.
- [ ] **Step 5: Commit** `feat: Wochenvorschlag-Logik (weekSuggest)`.

### Task 2: Lernen und Abwechslung

**Files:**
- Modify: `src/learning.ts` (Signale + Affinitäten), `src/store.ts` (Felder `wishLog`, `swaps`, Default/sanitize/Backup), `src/sync.ts` (Personen-Dokument-Schlüssel), `src/kitchen/insight.ts` (Rotationsbonus), `src/app/usePlanning.ts` (Bonus an Stapel geben)
- Test: `scripts/test-learning.ts`, `scripts/test-sync.ts`, `scripts/test-backup.ts`

**Interfaces:**
- Consumes: `WeekWish`, `WishKind`, `wishKindsOf` aus Task 1.
- Produces:
  - Store: `wishLog: { week: string; wish: WeekWish }[]` (max 26), `swaps: { day: string; id: string }[]` (max 60) – persönlich, synchron über `person:<Name>` mit Schlüsseln `wish:<week>` und `swap:<day>|<id>`.
  - `export function wishAffinity(m: TasteModel, log: AppState['wishLog']): { cuisine: Partial<Record<Cuisine, number>>; kind: Partial<Record<WishKind, number>> }` in `src/learning.ts` (aus gelernten Küche-/Hauptzutat-Mustern + gewählten Chips, abklingend).
  - In `buildModel`: ein Swap zählt als Signal −0,3 auf Rezept (schwächer als Wegwischen), Chip-Wahl +0,2 auf Feature `cuisine:<c>` bzw. passende Muster.
  - `export function cuisineRotation(plan: WeekPlan, today: string): Partial<Record<Cuisine, number>>` – Tage seit letzter Planung je Küche → Bonus 0…3 (≥ 14 Tage = 3); in `insight` über neue Option `opts.rotation` als kleiner Score-Bonus im Stapel.
- [ ] **Step 1: Failing tests:** test-learning: Swap senkt Vorliebe leicht (weniger als Wegwischen); `wishAffinity` steigt für mehrfach gewählte Küche; `cuisineRotation` gibt `us` Bonus 3, wenn 3 Wochen nicht geplant. test-sync: `wish:`/`swap:` landen im Personen-Dokument, nicht in `kitchen`. test-backup: alte Sicherung ohne Felder lädt mit Defaults.
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3:** Implementieren (Felder, Migration, Sync-Schlüssel, Lernen, Rotation-Bonus im Stapel).
- [ ] **Step 4:** Tests + gesamte CLAUDE.md-Liste grün.
- [ ] **Step 5: Commit** `feat: Wochenvorschlag lernt Wünsche, Küchen-Rotation`.

### Task 3: Aktion, Oberfläche, E2E

**Files:**
- Create: `src/components/WeekWishSheet.tsx`
- Modify: `src/app/actions/plan.ts` (Sammel-Aktion), `src/app/tabs/WeekTab.tsx` (Knopf + Karte bei neuer leerer Woche), `src/app/Sheets.tsx` oder `src/app/lazy.tsx` (lazy laden), `src/styles.css` (minimal), `scripts/e2e-scenario.cjs` (Ablauf)
- Test: `scripts/test-weekplan.ts` (Aktion), `scripts/e2e-scenario.cjs`

**Interfaces:**
- Consumes: `suggestWeek`, `swapDay`, `defaultWish`, `freeDays` (Task 1); `wishAffinity`, `cuisineRotation`, Store-Felder (Task 2); bestehendes `insight`/`householdPreference` für `score`.
- Produces:
  - `export function applySuggestion(state: AppState, s: Suggestion, servings: number, bakePlan: BakePlan, today: string): { plan: WeekPlan; written: string[] }` (rein, in `src/app/actions/plan.ts`) – schreibt nur noch freie Tage.
  - Aktion `act.applyWeekSuggestion(s: Suggestion, wish: WeekWish)` – ein `setState`, Snapshot-Rückgängig-Toast „Woche geplant (5 Abende) · Rückgängig“, Eintrag in `wishLog`.
  - Aktion `act.logSwap(day: string, id: string)`.
- [ ] **Step 1: Failing test** (test-weekplan): `applySuggestion` überschreibt keinen Tag, der inzwischen belegt ist (Review Focus 5), und gibt `written` korrekt zurück.
- [ ] **Step 2:** Test → FAIL; implementieren; Test → PASS.
- [ ] **Step 3: Sheet bauen:** Kopf „Worauf habt ihr Lust?“, Chip-Reihen Küche/Art (vorbelegt via `defaultWish` mit `wishAffinity` + Rotation), Knopf „Vorschlagen“; danach Vorschau-Liste Sa–Fr nur für freie Tage: Foto, Titel, `reason`, Knöpfe „🔄“ (`swapDay`, `act.logSwap`) und „✕“ (Tag entfernen), Hinweiszeilen `notes`, unten „Übernehmen“ und „Zurück zu den Wünschen“. Gesamte Bedienung ≤ 2 Tipps im Normalfall.
- [ ] **Step 4: Einbinden:** Knopf „✨ Woche vorschlagen“ oben in der Wochenansicht, nur wenn `freeDays(...)` nicht leer (Review Focus 4: sonst ausgeblendet); Karte „Neue Woche – vorschlagen lassen?“ samstags, wenn ≥ 4 freie Tage.
- [ ] **Step 5: E2E** in `scripts/e2e-scenario.cjs`: Woche öffnen → „✨ Woche vorschlagen“ → „Vorschlagen“ → mindestens 1 Tag „🔄“ → „Übernehmen“ → Tage in der Woche belegt, Einkaufsliste nicht leer, Rückgängig stellt leeren Zustand her; 412 px ohne seitliches Scrollen, keine Konsolenfehler.
- [ ] **Step 6:** Gesamte CLAUDE.md-Liste + `npx vite build` + alle drei E2E grün.
- [ ] **Step 7: Commit** `feat: Wochenvorschlag in der Wochenansicht`.
