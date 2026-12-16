// Logiktest „Esse ich nicht“:  npx vite-node scripts/test-avoid.ts
import { BASICS, RECIPES, RECIPE_BY_ID, WEEKEND_BREAKFASTS, registerCustom } from '../src/data/recipes'
import { addDaysIso, avoidApplied, avoidChanges, avoidText, cookDue, entryRecipe, insight, lastSeenMap, planWeek } from '../src/kitchen'
import { AVOID_DEFAULT, addAvoid, avoidHits, avoidLabel, avoidMatches, avoidTermOf, isAvoided, removeAvoid, setActiveAvoid, unionAvoid } from '../src/avoid'
import { avoidQuestion, type RejectEvent } from '../src/learning'
import { suggestWeek, type SuggestInput } from '../src/weekSuggest'
import { bbqIdeas } from '../src/bbq'
import { wefrPicks } from '../src/weekendBreakfast'
import { tapasIdeas } from '../src/tapas'
import { formatAmount } from '../src/shopping'
import { sanitize } from '../src/store'
import { extract, householdAvoid, personFrom } from '../src/sync'
import type { CustomRecipe, Recipe, WeekPlan } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── 1) Zuordnung über Namen ─────
ok(avoidMatches('Lachsfilet', 'Lachs') && avoidMatches('Räucherlachs', 'Lachs') && avoidMatches('Lachs (vakuumiert)', 'Lachs'), 'Lachs trifft Lachsfilet, Räucherlachs, „Lachs (vakuumiert)“')
ok(avoidMatches('Penne al Salmone', 'Lachs') && avoidMatches('Cedar Plank Salmon – Lachs vom Zedernholzbrett', 'Lachs'), 'Lachs trifft auch „Salmone“/„Salmon“ im Titel')
ok(!avoidMatches('Seelachsfilet', 'Lachs') && !avoidMatches('Seelachs auf Lauch-Möhren-Gemüsebett', 'Lachs') && !avoidMatches('Lachsschinken', 'Lachs'), 'Seelachs und Lachsschinken sind kein Lachs')
ok(avoidMatches('Frühlingszwiebeln', 'Zwiebel') && avoidMatches('Champignons braun', 'Pilze') && !avoidMatches('Brei', 'Ei'), 'generisch: Wortende/Synonyme, kurze Wörter nur am Anfang')
ok(avoidTermOf('Lachsfilet') === 'Lachs' && avoidTermOf('Scholle küchenfertig') === 'Scholle' && avoidTermOf('Rinderhackfleisch') === 'Rinderhackfleisch', 'Begriff aus Zutat: Lachsfilet → Lachs')
ok(addAvoid(['Lachs'], 'lachs').length === 1 && addAvoid(['Lachs'], 'Pilze').length === 2 && removeAvoid(['Lachs', 'Pilze'], 'LACHS').join() === 'Pilze', 'Liste: ohne Doppelte, Entfernen egal ob groß/klein')

// ───── 2) Lachs-Rezepte: Hauptsache vs. Nebenzutat ─────
const L = ['Lachs']
const all = Object.values(RECIPE_BY_ID)
const lachsMain = all.filter((r) => isAvoided(r, L))
const lachsSide = all.filter((r) => !isAvoided(r, L) && avoidHits(r, L).length)
console.log(`  Lachs als Hauptsache: ${lachsMain.map((r) => r.id).join(', ')}`)
console.log(`  Lachs als Nebenzutat: ${lachsSide.map((r) => r.id).join(', ') || '–'}`)
for (const id of ['smoked-salmon', 'cedar-plank-salmon']) ok(isAvoided(RECIPE_BY_ID[id], L), `${id}: Lachs ist die Hauptsache`)
const seelachs = all.filter((r) => r.ingredients.some((i) => i.name === 'Seelachsfilet'))
ok(seelachs.length >= 5 && seelachs.every((r) => !avoidHits(r, L).length), `Seelachs-Gerichte nicht betroffen (${seelachs.length})`)
ok(avoidLabel(RECIPE_BY_ID['cedar-plank-salmon'], L) === '🚫 enthält Lachs', 'Hinweis im Rezepte-Tab: „🚫 enthält Lachs“')

// ───── 3) aktive Liste: nie im Stapel / Wochenvorschlag / Ideen ─────
setActiveAvoid(AVOID_DEFAULT)
ok(RECIPES.every((r) => !isAvoided(r, L)), 'Abendessen: kein Gericht mit Lachs als Hauptsache')
ok(![...RECIPES, ...BASICS].filter((r) => !isAvoided(r)).some((r) => r.id === 'smoked-salmon' || r.id === 'cedar-plank-salmon'), 'aktive Liste filtert Lachs-Hauptgerichte heraus')
{
  const days = Array.from({ length: 7 }, (_, i) => addDaysIso('2026-12-12', i))
  const today = days[0]
  const seen = lastSeenMap({}, today)
  // Lachs ganz nach vorn bewerten – trotzdem nie vorgeschlagen
  const score = (r: Recipe, day: string, chosen: Recipe[]) => insight(r, 2, [], today, {}, seen, 0, chosen, { day }).score + (/lachs|salmone/i.test(r.id) ? 100 : 0)
  const inp: SuggestInput = { days, plan: {}, bakePlan: {}, today, wish: { cuisines: ['de', 'it'], kinds: ['fisch'] }, score }
  let any = false
  for (let i = 0; i < 5; i++) any ||= suggestWeek(inp).days.some((d) => isAvoided(RECIPE_BY_ID[d.recipeId]))
  ok(!any, 'Wochenvorschlag (Fisch-Wunsch, Lachs bevorzugt): nie ein Lachs-Hauptgericht')
  ok(suggestWeek(inp).days.some((d) => RECIPE_BY_ID[d.recipeId].ingredients.some((x) => x.name === 'Seelachsfilet')), 'Wochenvorschlag: Seelachs bleibt möglich')
}
{
  const bbq = bbqIdeas({ today: '2026-06-10', baked: [], bakeRatings: {}, bakePlan: {}, hints: [], pref: (r) => (/salmon/.test(r.id) ? 50 : 0) })
  ok(!!bbq && !bbq.recipes.some((r) => isAvoided(r)), 'BBQ-Karte: kein Lachs, auch wenn er gut bewertet wäre')
  setActiveAvoid([])
  const bbq2 = bbqIdeas({ today: '2026-06-10', baked: [], bakeRatings: {}, bakePlan: {}, hints: [], pref: (r) => (/salmon/.test(r.id) ? 50 : 0) })
  ok(!!bbq2 && bbq2.recipes.some((r) => /salmon/.test(r.id)), 'Gegenprobe ohne Liste: Lachs-BBQ wird vorgeschlagen')
  setActiveAvoid(AVOID_DEFAULT)
}
{
  // andere Zutaten: Ei (Wochenend-Frühstück), Garnelen (Tapas)
  const eiGericht = WEEKEND_BREAKFASTS.find((r) => isAvoided(r, ['Ei']))
  setActiveAvoid(['Lachs', 'Ei'])
  const picks = wefrPicks({ day: '2026-12-12', today: '2026-12-11', bakePlan: {}, leftovers: [], prices: {}, baked: [], pref: () => ({ score: 0 }) })
  ok(!!eiGericht && !picks.some((p) => isAvoided(p.recipe)), `Wochenend-Frühstück: Gerichte mit Ei als Hauptsache fehlen (z. B. ${eiGericht?.title})`)
  const tapasAvoid = BASICS.filter((r) => r.kind === 'tapas' && isAvoided(r, ['Garnelen']))
  setActiveAvoid(['Garnelen'])
  const ideas = tapasIdeas({ today: '2026-12-11', baked: [], bakeRatings: {}, bakePlan: {}, pantry: [], pref: () => 0 })
  ok(tapasAvoid.length > 0 && !ideas.some((i) => i.recipes.some((r) => isAvoided(r))), `Tapas-Ideen: Garnelen-Tapas fehlen (${tapasAvoid.length} betroffen)`)
  setActiveAvoid(AVOID_DEFAULT)
}

// ───── 4) Nebenzutat: Ersatz in Rezept, Einkaufsliste, Vorrat ─────
const stew: CustomRecipe = {
  id: 'my-fischtopf', title: 'Fischtopf mit dreierlei Fisch', meal: 'dinner', cuisine: 'de', type: 'eintopf', time: 45, servings: 2, created: '2026-12-01',
  ingredients: [
    { name: 'Kabeljaufilet', amount: 300, unit: 'g' },
    { name: 'Seelachsfilet', amount: 200, unit: 'g' },
    { name: 'Lachsfilet', amount: 120, unit: 'g' },
    { name: 'Kartoffeln festkochend', amount: 500, unit: 'g' },
    { name: 'Zwiebel', amount: 1, unit: 'Stk' },
  ],
  steps: ['Kochen'],
}
registerCustom([], [stew])
{
  const r = RECIPE_BY_ID['my-fischtopf']
  ok(!isAvoided(r) && avoidHits(r).length === 1, 'Fischtopf: Lachs nur Nebenzutat → wird vorgeschlagen')
  const ch = avoidChanges(r)
  ok(ch.length === 1 && ch[0].from === 'Lachsfilet' && ch[0].to === 'Kabeljaufilet', `Ersatz: ${avoidText(ch)}`)
  const a = avoidApplied(r)
  ok(!a.ingredients.some((i) => i.name === 'Lachsfilet') && a.ingredients.filter((i) => i.name === 'Kabeljaufilet').reduce((s, i) => s + (i.amount ?? 0), 0) === 420, 'Rezept mit Ersatz: 300 g + 120 g Kabeljau, kein Lachs')
  ok(entryRecipe({ recipeId: r.id }).ingredients.every((i) => i.name !== 'Lachsfilet'), 'Plan-Eintrag rechnet mit dem Ersatz')
  const days = Array.from({ length: 7 }, (_, i) => addDaysIso('2026-12-12', i))
  const plan: WeekPlan = { [days[2]]: { recipeId: r.id, servings: 2 } }
  const w = planWeek(plan, days, [], {}, days[0], {}, formatAmount)
  const names = w.buy.map((b) => b.name)
  ok(!names.includes('Lachsfilet') && names.includes('Kabeljaufilet') && names.includes('Seelachsfilet'), `Einkaufsliste: Kabeljau statt Lachs (${names.filter((n) => /filet/.test(n)).join(', ')})`)
  const pantry = [
    { id: 'k', name: 'Kabeljaufilet', amount: 800, unit: 'g', expires: '2026-12-20' },
    { id: 'l', name: 'Lachsfilet', amount: 250, unit: 'g', expires: '2026-12-20' },
  ]
  const cooked = cookDue(plan, pantry, days[3])
  ok(cooked.pantry.find((l) => l.id === 'k')?.amount === 380 && cooked.pantry.find((l) => l.id === 'l')?.amount === 250, 'Vorrat-Abzug: 420 g Kabeljau, Lachs bleibt liegen')
  setActiveAvoid([])
  ok(entryRecipe({ recipeId: r.id }).ingredients.some((i) => i.name === 'Lachsfilet'), 'ohne Liste: Originalrezept')
  setActiveAvoid(AVOID_DEFAULT)
}
// Lachs steht als Hauptsache: kein Ersatz (bleibt im Rezepte-Tab, wie es ist)
ok(avoidChanges(RECIPE_BY_ID['cedar-plank-salmon']).length === 0, 'Hauptgericht mit Lachs wird nicht umgebaut, nur nicht vorgeschlagen')
registerCustom([], [])

// ───── 5) Speicher, Sicherung, Familie ─────
{
  const old = sanitize({ plan: {}, rejects: [] })
  ok(old.avoid.join() === 'Lachs', 'älterer Stand ohne Feld: Startwert „Lachs“')
  ok(sanitize({ avoid: [] }).avoid.length === 0, 'leere Liste bleibt leer (einmalige Migration)')
  ok(sanitize({ avoid: ['Pilze', 'pilze', 3, ' Koriander '] }).avoid.join() === 'Pilze,Koriander', 'sanitize: ohne Doppelte, nur Text')
  ok(sanitize(JSON.parse(JSON.stringify({ ...old, avoid: ['Lachs', 'Pilze'], avoidAsked: ['Scholle'] }))).avoidAsked.join() === 'Scholle', 'Sicherung: Liste und Fragen bleiben erhalten')
  const ex = extract({ ...old, avoid: ['Lachs', 'Pilze'], avoidAsked: ['Scholle'] })
  ok(ex['avoid:Lachs'] === 1 && ex['avoid:Pilze'] === 1 && ex['avoidno:Scholle'] === 1, 'Personen-Dokument: avoid:<Zutat>, avoidno:<Zutat>')
  const p = personFrom({ 'avoid:Pilze': 1, 'avoid:Lachs': 1, 'avoidno:Scholle': 1, 'rating:2026-12-01:gulasch': 'up' })
  ok(p.avoid.join() === 'Pilze,Lachs' && p.avoidAsked.join() === 'Scholle', 'Personen-Dokument lesen')
  const ha = { url: 'http://ha', token: 't', enabled: true, share: true, me: 'Marc' } as never
  const lisa = { ...personFrom({ 'avoid:Garnelen': 1 }) }
  const union = householdAvoid({ avoid: ['Lachs'], ha, sync: { base: {}, household: { Lisa: lisa }, notices: [], peers: {} } })
  ok(union.join() === 'Lachs,Garnelen', `Familie: Vereinigung der Listen (${union.join(', ')})`)
  ok(householdAvoid({ avoid: ['Lachs'], ha: undefined, sync: { base: {}, household: { Lisa: lisa }, notices: [], peers: {} } }).join() === 'Lachs', 'ohne Familien-Abgleich: nur die eigene Liste')
  ok(unionAvoid(['Lachs'], [['lachs'], undefined]).length === 1, 'Vereinigung ohne Doppelte')
  setActiveAvoid(union)
  const kor = RECIPES.find((r) => isAvoided(r, ['Garnelen']))
  ok(!!kor && isAvoided(kor), `Haushalt: Lisas Zutat gilt beim Planen (${kor?.title})`)
  setActiveAvoid(AVOID_DEFAULT)
}

// ───── 6) Lernen: oft weggewischt → einmal fragen ─────
{
  const today = '2026-12-11'
  const fishMain = (term: string) => RECIPES.filter((r) => { const m = r.ingredients.find((i) => i.name === term); return !!m && !isAvoided(r, ['Lachs']) && avoidHits(r, [avoidTermOf(term)]).some((h) => h.main) })
  const sl = fishMain('Seelachsfilet')
  ok(sl.length >= 3, `Seelachs-Hauptgerichte für den Test: ${sl.length}`)
  const rej = (n: number, ids: string[]): RejectEvent[] => Array.from({ length: n }, (_, i) => ({ id: ids[i % ids.length], date: addDaysIso(today, -3 * i - 1) }))
  const base = { plan: {}, ratings: {}, avoid: ['Lachs'], asked: [], today }
  ok(!avoidQuestion({ ...base, rejects: rej(3, sl.map((r) => r.id)) }), '3× weggewischt: noch keine Frage')
  const q = avoidQuestion({ ...base, rejects: rej(4, sl.map((r) => r.id)) })
  ok(q?.term === 'Seelachs' && q.count === 4, `4× weggewischt (verschiedene Gerichte): Frage „${q?.term}“`)
  ok(!avoidQuestion({ ...base, rejects: rej(5, [sl[0].id]) }), 'immer dasselbe Gericht: keine Frage (das Gericht, nicht die Zutat)')
  ok(!avoidQuestion({ ...base, asked: ['Seelachs'], rejects: rej(6, sl.map((r) => r.id)) }), 'Nein gemerkt: nicht wieder fragen')
  ok(!avoidQuestion({ ...base, avoid: ['Lachs', 'Seelachs'], rejects: rej(6, sl.map((r) => r.id)) }), 'schon auf der Liste: keine Frage')
  ok(!avoidQuestion({ ...base, rejects: rej(4, sl.map((r) => r.id)).map((r, i) => (i < 3 ? r : { ...r, date: '2026-09-01' })) }), 'älter als 60 Tage zählt nicht')
  const cooked: WeekPlan = { [addDaysIso(today, -5)]: { recipeId: sl[1].id, servings: 2, status: 'cooked' } }
  ok(!avoidQuestion({ ...base, plan: cooked, rejects: rej(6, sl.map((r) => r.id)) }), 'Seelachs-Gericht gekocht: keine Frage')
  ok(!avoidQuestion({ ...base, ratings: { [`${addDaysIso(today, -9)}:${sl[2].id}`]: 'up' }, rejects: rej(6, sl.map((r) => r.id)) }), 'Seelachs-Gericht gut bewertet: keine Frage')
}

console.log(fails ? `\n${fails} Fehler` : '\nAlle Tests OK')
if (fails) process.exit(1)
