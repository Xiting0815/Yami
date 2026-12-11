# Frühstück vorschlagen – Design + Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]`.

**Goal:** Ein Knopf „✨ Frühstück vorschlagen“ fragt „Worauf habt ihr Lust?“ (vorbelegte Chips) und schlägt für die Woche (Sa–Fr) 1–2 Meal-Prep-Frühstücke für Mo–Fr sowie je ein Wochenend-Frühstück für Sa und So vor; tauschen (🔄), weglassen (✕), „Übernehmen“ (ein Rückgängig).

**Vom Nutzer bestätigt (Chat 11.12.2026):** Chips Süß · Herzhaft · Warm · Kalt · Mit Ei · Aus dem Ofen · Morgens in 5 Min. Ein Tipp schlägt die Frühstückswoche vor: 1–2 Rezepte zum Vorbereiten (Anzahl gelernt aus bisheriger Wahl) + Sa/So je eins. 🔄 tauschen, ✕ weglassen, „Übernehmen“ trägt Auswahl, Vorbereitung, Einkaufsliste ein; Rückgängig mit einem Tipp. Abwechslung (nicht wie letzte Woche), Vorrat und übrige Frühstücks-Gläser berücksichtigen, „Esse ich nicht“ beachten. Lernen aus Chips (nur Abweichungen von der Vorbelegung), 🔄, Bewertung, „Hat es satt gemacht?“. Leinsamen/Chia bleiben (Sättigung gewollt).

**Architecture:** Reine Logik `src/breakfastSuggest.ts` analog `src/weekSuggest.ts`; UI-Sheet `src/components/BreakfastWishSheet.tsx` analog `WeekWishSheet.tsx`; Aktion in `src/app/actions/breakfast.ts`. Wiederverwenden statt neu bauen: `applyBreakfastPicks`/`setPicks` (Mo–Fr), `planWefr` (Sa/So, `src/weekendBreakfast.ts`), `wefrPicks` für Ranking Sa/So, bestehendes Frühstücks-Ranking (bInsights/bDeck in `src/app/useBreakfastPlan.ts`), `isAvoided`-Logik aus `src/avoid.ts`, Lernen `src/learning.ts` (wishDelta-Prinzip).

## Global Constraints
- Woche Sa–Fr; Arbeitstage Mo–Fr; Prep-Tag wie bisher (`resolvePrepDay`).
- Keine kcal in der Oberfläche; UI Deutsch, sachlich (unslop); Touch ≥ 44 px; 360–412 px ohne Querscrollen.
- Frühstücks-Arten im Datenmodell: `recipe.breakfast.type` (herzhaft/suess/warm …), `quick` (morgens in 5 Min.), Ofen über `usesOven`, Ei über Zutaten; Wochenend-Frühstücke `weekend`-Gruppe – Implementer bestimmt die exakten Felder per grep.
- Gemiedene Zutaten (Hauptsache) nie vorschlagen; Wiederholung: Arbeitsfrühstücke der Vorwoche und Wochenend-Frühstücke der letzten 21 Tage gesperrt (bei Mangel gelockert + Hinweis).
- Prep-Anzahl: 1 oder 2, gelernt aus den Picks der letzten Wochen (Standard 2, wenn keine Daten).
- Lernen: Chips nur als Abweichung von der Vorbelegung (wie `wishDelta`), 🔄 als schwaches Negativ-Signal; pro Person im `person:`-Dokument (neue Schlüssel z. B. `bwish:<week>`, `bswap:<day>|<id>`).
- Übernehmen schreibt nur Unbelegtes (bestehende Picks/Sa-So-Einträge nicht überschreiben, außer der Nutzer hat sie in der Vorschau ersetzt); ein Snapshot-Rückgängig.

## Review Focus
1. Keine passenden Frühstücke für eine Chip-Kombination → lockern + Hinweis, nie leer (außer ✕).
2. Woche hat schon Picks oder Sa/So geplant → nur Fehlendes vorschlagen; Knopf weg, wenn alles belegt.
3. Gemiedene Zutat (Lachs, Eier auf der Liste) → kein betroffenes Frühstück.
4. Später Einstieg (Prep-Tag schon vorbei, `prepLate`) → Prep heute, Texte passen.
5. Familie: Lisa wählt parallel → Übernehmen überschreibt nichts.

---

### Task 1: Logik `src/breakfastSuggest.ts` + Lernen
**Files:** Create `src/breakfastSuggest.ts`; Modify `src/learning.ts`, `src/store.ts`, `src/sync.ts`/`src/syncLocal.ts`; Test `scripts/test-bfsuggest.ts` (in CLAUDE.md-Liste aufnehmen).
**Produces:**
- `export type BfWishKey = 'suess' | 'herzhaft' | 'warm' | 'kalt' | 'ei' | 'ofen' | 'schnell'`
- `export interface BfWish { keys: BfWishKey[] }`
- `export function bfWishKeysOf(r: Recipe): BfWishKey[]`
- `export interface BfSuggestInput { days: string[]; today: string; prepDay: string; currentPicks: string[]; weekendPlanned: Record<string, string | undefined>; wish: BfWish; prepCount: 1 | 2; scoreWork: (r: Recipe) => number; scoreWeekend: (r: Recipe, day: string) => number; blocked: Set<string>; avoid: (r: Recipe) => boolean }`
- `export interface BfSuggestion { work: { recipeId: string; reason: string }[]; weekend: { day: string; recipeId: string; reason: string }[]; notes: string[] }`
- `export function suggestBreakfast(inp: BfSuggestInput): BfSuggestion`, `export function swapBreakfast(inp, current, slot: 'work' | string /*day*/, index: number, tried: Set<string>): BfSuggestion`
- `export function defaultBfWish(inp: { affinity: Partial<Record<BfWishKey, number>> }): BfWish`, `export function learnedPrepCount(picks: Record<string, string[]>, today: string): 1 | 2`
- Store: `bfWishLog: { week: string; on: BfWishKey[]; off: BfWishKey[] }[]` (max 26), `bfSwaps: { day: string; id: string }[]` (max 60); `bfWishAffinity(...)` in learning.ts.
- [ ] Tests zuerst (Chips filtern; zwei Arbeitsfrühstücke unterschiedlich süß/herzhaft wenn keine Chips; Vorwoche gesperrt; Sa/So nicht gleiches Profil wenn Alternativen; gemiedene Zutat nie; Lockerung mit Hinweis; learnedPrepCount 1 bei überwiegend Einzel-Picks; unveränderte Vorbelegung ändert Affinität nicht; Sync im person-Dokument).
- [ ] Implementieren, Tests grün, gesamte CLAUDE.md-Liste grün, Commit.

### Task 2: Aktion + Sheet + E2E
**Files:** Create `src/components/BreakfastWishSheet.tsx`; Modify `src/app/actions/breakfast.ts` (Sammel-Aktion `applyBreakfastSuggestion` mit Snapshot-Rückgängig, nur Unbelegtes), `src/app/tabs/WeekTab.tsx` bzw. BreakfastCard/WeekendBreakfast (Knopf „✨ Frühstück vorschlagen“, nur wenn etwas fehlt), lazy laden, `src/styles.css` minimal, `scripts/e2e-scenario.cjs`.
**Consumes:** Task-1-Exporte; Scores aus bestehendem Ranking (`useBreakfastPlan` bInsights/Pantry, `wefrPicks`).
- [ ] Test (bfsuggest): Übernehmen überschreibt keine parallel gesetzten Picks/Sa-So.
- [ ] Sheet: Chips (vorbelegt) → „Vorschlagen“ → Vorschau „Mo–Fr vorbereiten (So): …“ + „Sa: …“ + „So: …“ mit 🔄/✕, Hinweiszeilen, „Übernehmen“ / „Zurück zu den Wünschen“.
- [ ] E2E: öffnen → vorschlagen → 🔄 → übernehmen → Picks + Sa/So gesetzt, Einkaufsliste enthält Zutaten, Rückgängig; 412 px ohne Querscrollen; keine Konsolenfehler.
- [ ] Gesamte CLAUDE.md-Liste + build + 3 E2E grün; Screenshot nach `/tmp/claude-0/-home-user-Yami/be85a031-66e4-56ee-a14d-74f4f0e6e065/scratchpad/fruehstueck-vorschlag.png`; Commit.
