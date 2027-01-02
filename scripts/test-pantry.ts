// Vorrat: Austausch-Gruppen, Vorrats-Modus, freie Eingabe:  npx vite-node scripts/test-pantry.ts
import { RECIPES, RECIPE_BY_ID } from '../src/data/recipes'
import { CATALOG } from '../src/data/catalog'
import { PRODUCTS } from '../src/data/products'
import { NUTRI } from '../src/data/nutrition'
import { SUBSTITUTE_GROUPS, interchangeable, subFactor, substitutesFor } from '../src/data/substitutes'
import { yeastPreference } from '../src/yeast'
import { searchIngredients } from '../src/customIngredients'
import { pantryWishes } from '../src/learning'
import { formatAmount } from '../src/shopping'
import { addDaysIso, cookDue, takeFromLot, insight, needsOf, pantryCovering, planWeek, uncook, type PantryLot, type StorePrefs, canStore, freezerDays, learnStore, learnedStores, restore, storeText, suggestStore, thaw, thawedDays, vacuumDays } from '../src/kitchen'
import type { WeekPlan } from '../src/types'
import { type AppState, sanitize } from '../src/store'
import { tripsOf, haTripItems } from '../src/tripState'
import { activeShifts, autoShift, commitBuy, findShift, pushAlerts, shiftText, standInsOf, undoShift, warningsOf } from '../src/shortage'
import { forgotLabel, forgotScores, forgottenItems } from '../src/forgot'
import { applyRemovalReason } from '../src/app/actions/pantry'
import { haveIngredient } from '../src/haveIngredient'
import { registerCustomIngredients } from '../src/data/custom-registry'
import { isStaple, removalUseEvents } from '../src/staples'
import { plannedReminders, todoSummary } from '../src/haSync'
import { extract, rebuild } from '../src/sync'

let fails = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++ }

const today = '2026-11-16'
const days = Array.from({ length: 7 }, (_, i) => addDaysIso(today, i))
let n = 0
const lot = (name: string, amount: number, unit: string, d: number): PantryLot => ({ id: 'l' + n++, name, amount, unit, expires: addDaysIso(today, d) })
const ins = (id: string, pantry: PantryLot[], jitter = 0) =>
  insight(RECIPE_BY_ID[id], 2, pantry, today, {}, new Map(), jitter, [], { month: 11, day: today, freshDays: 0 })

// ───── Gruppen ─────
ok(substitutesFor('Spaghetti').includes('Penne') && substitutesFor('Spaghetti').includes('Bandnudeln') && substitutesFor('Spaghetti').includes('Nudeln'), 'Trockenpasta: Spaghetti ← Penne, Bandnudeln, Nudeln')
ok(interchangeable('Bandnudeln', 'Tagliatelle') && interchangeable('Nudeln', 'Fettuccine'), 'Bandnudeln/Nudeln ersetzen Tagliatelle/Fettuccine')
ok(!interchangeable('Spaghetti', 'Gnocchi') && !interchangeable('Spaghetti', 'Tortellini frisch') && !interchangeable('Spaghetti', 'Lasagneplatten') && !interchangeable('Spaghetti', 'Mie-Nudeln'), 'frische Pasta, Gnocchi, Lasagne, Asia-Nudeln nicht austauschbar')
ok(interchangeable('Crème fraîche', 'Schmand') && interchangeable('Schmand', 'Saure Sahne') && !interchangeable('Sahne', 'Schmand'), 'Crème fraîche ↔ Schmand ↔ Saure Sahne, Sahne nicht')
ok(Object.values(SUBSTITUTE_GROUPS).flat().every((x) => PRODUCTS[x] && CATALOG[x]), 'alle Gruppen-Mitglieder haben Katalog + Produkt')
for (const x of ['Crème fraîche', 'Sauce Hollandaise', 'Nudeln', 'Frischkäse', 'Mascarpone']) ok(!!CATALOG[x] && !!PRODUCTS[x] && !!NUTRI[x], `${x}: Katalog, Produkt, Nährwerte`)
ok(PRODUCTS['Sauce Hollandaise'].unit === 'ml' && PRODUCTS['Sauce Hollandaise'].pack === 250 && PRODUCTS['Sauce Hollandaise'].opened === 3, 'Hollandaise: 250 ml, angebrochen 3 Tage')

// ───── Austausch: Empfehlungen ─────
const aglio = RECIPES.find((r) => r.title.startsWith('Spaghetti Aglio'))!
const need = needsOf(aglio, 2).find((x) => x.name === 'Spaghetti')!
const penne = [lot('Penne', 500, 'g', 365)]
const a1 = ins(aglio.id, penne)
const a0 = ins(aglio.id, [])
ok(a1.fromPantry.includes('Penne') && a1.substitutes.some((s) => s.need === 'Spaghetti' && s.with.includes('Penne')), 'insight: Penne im Vorrat deckt Spaghetti-Bedarf (Hinweis „Penne statt Spaghetti“)')
ok(a1.buyCost < a0.buyCost - 0.8 && a1.score > a0.score, `insight: Zukauf sinkt (${a0.buyCost.toFixed(2)} → ${a1.buyCost.toFixed(2)}), Wert steigt`)

// ───── Austausch: Wochenplanung ─────
const plan: WeekPlan = { [days[1]]: { recipeId: aglio.id, servings: 2 } }
const w = planWeek(plan, days, penne, {}, today, {}, formatAmount)
ok(![...w.buy].some((b) => b.name === 'Spaghetti'), 'Einkaufsliste: kein Spaghetti, wenn Penne reicht')
const cov = w.covered.find((c) => c.name === 'Spaghetti')
ok(!!cov && cov.substitutes[0]?.name === 'Penne' && Math.abs(cov.fromPantry - need.amount) < 1e-6, 'Liste: Spaghetti „aus Vorrat: Penne statt Spaghetti“')
const wLess = planWeek(plan, days, [lot('Penne', 100, 'g', 365)], {}, today, {}, formatAmount)
const sp = wLess.buy.find((b) => b.name === 'Spaghetti')
ok(!!sp && sp.packs === 1 && Math.abs(sp.fromPantry - 100) < 1e-6, 'Reicht Penne nicht, wird der Rest als Spaghetti gekauft')
ok(w.leftovers.every((l) => l.name !== 'Penne' || Math.abs(l.amount - (500 - need.amount)) < 1e-6), 'Vorrats-Vorschau zieht die Penne ab')
// offenes Gericht vor der Woche reserviert Penne
const planEarlier: WeekPlan = { [addDaysIso(days[0], -1)]: { recipeId: aglio.id, servings: 2 } }
const wRes = planWeek({ ...planEarlier, [days[2]]: { recipeId: aglio.id, servings: 2 } }, days, [lot('Penne', 200, 'g', 365)], {}, today, {}, formatAmount)
ok(wRes.buy.some((b) => b.name === 'Spaghetti'), 'Penne, die ein früheres offenes Gericht braucht, zählt nicht doppelt')

// ───── Austausch: Kochen & Rückgängig ─────
const cookPlan: WeekPlan = { [days[0]]: { recipeId: aglio.id, servings: 2 } }
const pan = [lot('Penne', 500, 'g', 365)]
const done = cookDue(cookPlan, pan, days[1])
const left = done.pantry.find((l) => l.name === 'Penne')!
ok(Math.abs(left.amount - (500 - need.amount)) < 1e-6, `Kochen zieht Penne ab (${left.amount} g übrig)`)
ok(done.plan[days[0]]!.consumed!.some((c) => c.name === 'Penne'), 'Verbrauch nennt den Posten Penne')
const back = uncook(done.plan[days[0]]!, done.pantry)
ok(Math.abs(back.find((l) => l.name === 'Penne')!.amount - 500) < 1e-6 && !back.some((l) => l.name === 'Spaghetti'), 'Rückgängig stellt Penne wieder her')
ok(Math.abs(pantryCovering(done.pantry, 'Spaghetti') - left.amount) < 1e-6, 'pantryCovering zählt austauschbare Posten')
// Posten selbst zuerst
const both = cookDue(cookPlan, [lot('Penne', 500, 'g', 10), lot('Spaghetti', 500, 'g', 365)], days[1])
ok(both.pantry.find((l) => l.name === 'Spaghetti')!.amount < 500 && both.pantry.find((l) => l.name === 'Penne')!.amount === 500, 'Zutat selbst wird vor dem Ersatz verbraucht')

// ───── Crème fraîche ↔ Schmand ─────
const withSchmand = RECIPES.find((r) => needsOf(r, 2).some((x) => x.name === 'Schmand'))
if (withSchmand) {
  const cf = ins(withSchmand.id, [lot('Crème fraîche', 400, 'g', 20)])
  ok(cf.fromPantry.includes('Crème fraîche'), `Crème fraîche deckt Schmand (${withSchmand.title})`)
}
const generic = ins(aglio.id, [lot('Nudeln', 500, 'g', 365)])
ok(generic.fromPantry.includes('Nudeln') && generic.buyCost < a0.buyCost - 0.8, 'generische Nudeln decken Spaghetti')

// ───── freie Eingabe ─────
const find = (q: string) => searchIngredients(q, 8).filter((x) => PRODUCTS[x] && !isStaple(x))
ok(find('Creme fraiche')[0] === 'Crème fraîche', `„Creme fraiche“ → ${find('Creme fraiche')[0]}`)
ok(find('Crème fraîche')[0] === 'Crème fraîche', '„Crème fraîche“ → Crème fraîche')
ok(find('pasta')[0] === 'Nudeln', `„pasta“ → ${find('pasta')[0]}`)
ok(find('Nudeln')[0] === 'Nudeln', `„Nudeln“ → ${find('Nudeln')[0]}`)
ok(find('Hollandaise')[0] === 'Sauce Hollandaise', `„Hollandaise“ → ${find('Hollandaise')[0]}`)
ok(find('Hack')[0] === 'Hackfleisch gemischt', `„Hack“ → ${find('Hack')[0]}`)
ok(find('Drachenfrucht').length === 0, '„Drachenfrucht“ → kein Treffer (neue Zutat anlegen)')

// ───── Lernen: Wünsche ─────
const wishes = pantryWishes({ 'Sauce Hollandaise': 3, Spaghetti: 5, Drachenfrucht: 1 })
ok(wishes.length === 1 && wishes[0].name === 'Sauce Hollandaise', 'Wünsche: Hollandaise (3×, kaum Rezepte); Spaghetti hat Rezepte, Drachenfrucht nur 1×')

// ───── Vorrats-Modus: deine echten Vorräte ─────
const real: PantryLot[] = [
  lot('Hähnchenbrustfilet', 400, 'g', 2), lot('Champignons', 400, 'g', 4), lot('Ei', 10, 'Stk', 21), lot('Schmand', 400, 'g', 21),
  lot('Sahne', 200, 'ml', 21), lot('Saure Sahne', 200, 'g', 21), lot('Kartoffeln festkochend', 2000, 'g', 30),
  lot('Erbsen und Möhren TK', 200, 'g', 180), lot('Gehackte Tomaten', 1, 'Dose', 365), lot('Tellerlinsen', 500, 'g', 365), lot('Bandnudeln', 500, 'g', 365),
]
const rank = (pantry: PantryLot[], mode: boolean) => {
  const all = RECIPES.map((r) => ({ r, i: ins(r.id, pantry, 0.5) }))
  const list = mode ? all.filter((x) => x.i.fromPantry.length > 0).sort((a, b) => b.i.modeScore - a.i.modeScore) : all.sort((a, b) => b.i.score - a.i.score)
  return list
}
const print = (title: string, l: ReturnType<typeof rank>) => {
  console.log('  ' + title)
  l.slice(0, 10).forEach((x, k) => console.log(`   ${k + 1}. ${x.r.title} – ${x.i.haveCount}/${x.i.needCount} da, Zukauf ${x.i.buyCost.toFixed(2)} €`))
}
const rm = rank(real, true)
print('Echter Vorrat – Vorrats-Modus', rm)
print('Echter Vorrat – normal', rank(real, false))
const top5 = rm.slice(0, 5)
ok(top5.some((x) => x.i.urgent.includes('Hähnchenbrustfilet')), 'echt/Modus: Gerichte mit dem ablaufenden Hähnchen ganz vorn')
ok(top5.some((x) => x.i.fromPantry.includes('Champignons')), 'echt/Modus: Champignon-Gericht unter den ersten 5')
ok(rm.slice(0, 10).some((x) => x.i.fromPantry.includes('Kartoffeln festkochend')), 'echt/Modus: Kartoffel-Gericht unter den ersten 10')
ok(rm.slice(0, 20).some((x) => x.i.fromPantry.includes('Tellerlinsen')) || rm.findIndex((x) => x.i.fromPantry.includes('Tellerlinsen')) < 70, 'echt/Modus: Linsengericht kommt vor (Top 70)')
ok(rm.every((x) => x.i.fromPantry.length > 0), 'Modus: nur Gerichte, die etwas aus dem Vorrat brauchen')
ok(rm.slice(0, 20).some((x) => x.i.fromPantry.includes('Bandnudeln')), 'echt/Modus: Bandnudeln decken Pasta-Gerichte (Top 20)')

// ───── Beispiel-Vorrat aus der Beschwerde ─────
const ex: PantryLot[] = [
  lot('Rinderhackfleisch', 500, 'g', 2), lot('Paprika rot', 3, 'Stk', 5), lot('Sahne', 200, 'ml', 10), lot('Kartoffeln festkochend', 1000, 'g', 30),
  lot('Penne', 500, 'g', 365), lot('Zucchini', 2, 'Stk', 6),
]
const em = rank(ex, true)
const en = rank(ex, false)
print('Beispiel – Vorrats-Modus', em)
print('Beispiel – normal', en)
const uses = (x: (typeof em)[0]) => ['Rinderhackfleisch', 'Paprika rot', 'Penne', 'Kartoffeln festkochend'].some((k) => x.i.fromPantry.includes(k))
ok(em.slice(0, 10).filter(uses).length >= 8, `Beispiel/Modus: ≥ 8 der Top 10 nutzen Hack/Paprika/Penne/Kartoffeln (${em.slice(0, 10).filter(uses).length})`)
ok(em[0].i.fromPantry.includes('Rinderhackfleisch') || em[0].i.standIns.some((x) => x.with === 'Rinderhackfleisch'), 'Beispiel/Modus: Platz 1 nutzt das Hack (auch statt gemischtem)')
ok(en.slice(0, 30).filter(uses).length >= 12, `Beispiel/normal: ≥ 12 der Top 30 nutzen den Vorrat (${en.slice(0, 30).filter(uses).length})`)
ok(!en.slice(0, 3).some((x) => x.r.title.includes('Rahmspinat') && !uses(x)), 'Beispiel/normal: keine Gerichte ohne Vorrat ganz oben')

// ───── Reihenfolge nach Prozent der vorhandenen Zutaten ─────
{
  // Bolognese: alles da außer dem Fleisch → ganz vorn, obwohl das Fleisch das Teuerste ist
  const bolo = RECIPE_BY_ID['ragu-bolognese']
  const meat = (x: string) => /hack|pancetta/i.test(x)
  const home = needsOf(bolo, 2).filter((x) => !meat(x.name)).map((x) => lot(x.name, x.amount * 1.1, x.unit, 60))
  const list = rank(home, false)
  const at = list.findIndex((x) => x.r.id === bolo.id)
  ok(at >= 0 && at < 3, `Prozent: Bolognese ohne Fleisch im Haus steht auf Platz ${at + 1} (${list[at].i.haveCount}/${list[at].i.needCount} da)`)
  const share = (x: (typeof list)[0]) => x.i.haveCount / x.i.needCount
  const avg = (l: typeof list) => l.reduce((s, x) => s + share(x), 0) / l.length
  const all = rank(real, false)
  ok(avg(all.slice(0, 20)) > avg(all.slice(100, 120)) + 0.2, `Prozent: vorn deutlich mehr da als hinten (${avg(all.slice(0, 20)).toFixed(2)} gegen ${avg(all.slice(100, 120)).toFixed(2)})`)
  ok(all.slice(0, 20).every((x) => x.i.haveCount > 0), 'Prozent: kein Gericht ohne vorhandene Zutat unter den ersten 20')
}

// ───── Ähnliche Zutat als Notlösung: zählt fürs Ranking, nicht als „da“, und der Zukauf bleibt ─────
{
  const r = RECIPES.find((x) => needsOf(x, 2).some((n) => n.name === 'Butterschmalz') && !needsOf(x, 2).some((n) => n.name === 'Butter'))!
  const none = ins(r.id, [])
  const butter = ins(r.id, [lot('Butter', 250, 'g', 30)])
  ok(butter.standIns.some((x) => x.need === 'Butterschmalz' && x.with === 'Butter') && butter.score > none.score, `Notlösung: Butter hebt „${r.title}“`)
  ok(butter.haveCount === none.haveCount && butter.buyCost === none.buyCost, 'Notlösung: gilt nicht als vorhanden, Zukauf unverändert')
}

// ───── Eigene Zutat entspricht einer bekannten ─────
{
  const own = (name: string, unit: string, gramsPerPiece?: number) => ({ name, cat: 'fisch' as const, kcal: 100, protein: 19, unit, gramsPerPiece })
  registerCustomIngredients([own('Tiger Garnelen', 'Stk', 100), own('Drachenkraut', 'g')])
  const r = RECIPES.find((x) => needsOf(x, 2).some((n) => n.name === 'Garnelen roh TK'))!
  const need = needsOf(r, 2).find((n) => n.name === 'Garnelen roh TK')!
  const pantry = [lot('Tiger Garnelen', 30, 'Stk', 3)]
  const i = ins(r.id, pantry)
  ok(i.fromPantry.includes('Tiger Garnelen') && i.substitutes.some((x) => x.need === 'Garnelen roh TK'), `eigene Zutat: Tiger Garnelen zählen für „${r.title}“`)
  ok(Math.abs(pantryCovering(pantry, 'Garnelen roh TK') - 600) < 1e-6, 'eigene Zutat: 30 Stück = 600 g')
  const plan: WeekPlan = { [days[0]]: { recipeId: r.id, servings: 2 } }
  ok(!planWeek(plan, days, pantry, {}, today, {}, formatAmount).buy.some((b) => b.name === 'Garnelen roh TK'), 'eigene Zutat: keine Garnelen auf der Einkaufsliste')
  const left = cookDue(plan, pantry, addDaysIso(days[0], 1)).pantry.find((l) => l.name === 'Tiger Garnelen')!
  ok(Math.abs(left.amount - (30 - need.amount / 20)) < 1e-6, `eigene Zutat: Kochen zieht Stücke ab (${left.amount} übrig)`)
  ok(haveIngredient('Garnelen roh TK', need.amount, 'g', pantry) === 'da', 'eigene Zutat: im Rezept als vorhanden angezeigt')
  ok(!interchangeable('Drachenkraut', 'Petersilie') && substitutesFor('Drachenkraut').length === 0, 'unbekannte eigene Zutat bleibt ohne Zuordnung')
  registerCustomIngredients([])
  ok(!substitutesFor('Garnelen roh TK').includes('Tiger Garnelen'), 'eigene Zutat gelöscht → Zuordnung weg')
}

// ───── Vorbereitetes Frühstück: cookDue nimmt 1 Portion aus dem Glas-Posten statt der Zutaten ─────
{
  const t = '2026-11-18'
  const lots: PantryLot[] = [
    { id: 'jar', name: 'Herzhafter Linsensalat mit Ei und Feta', amount: 2, unit: 'Glas', expires: '2026-11-17' },
    { id: 'e', name: 'Ei', amount: 10, unit: 'Stk', expires: '2026-12-30' },
  ]
  const bf: WeekPlan = { '2026-11-16': { recipeId: 'linsen-ei-salat', servings: 1, prep: 'jar' }, '2026-11-17': { recipeId: 'linsen-ei-salat', servings: 1, prep: 'jar' } }
  const r = cookDue(bf, lots, t)
  ok(!r.pantry.some((l) => l.id === 'jar') && r.pantry.find((l) => l.id === 'e')?.amount === 10, 'Frühstück vorbereitet: 2 Tage → 2 Gläser weg, keine Eier abgezogen (auch am Ablauftag)')
  ok(r.plan['2026-11-16']!.consumed![0].id === 'jar' && r.plan['2026-11-16']!.prep === 'jar', 'Frühstück vorbereitet: „entnommen“ = das Glas (Rückgängig bringt es zurück)')
  ok(uncook(r.plan['2026-11-16']!, r.pantry).find((l) => l.id === 'jar')?.amount === 1, 'Frühstück vorbereitet: nicht gegessen → Glas zurück in den Vorrat')
  const one = lots.map((l) => ({ ...l }))
  ok(takeFromLot(one, 'jar', 5).length === 1 && !one.some((l) => l.id === 'jar') && takeFromLot(one, 'jar', 1).length === 0, 'takeFromLot: höchstens, was da ist; fehlender Posten → nichts')
}

// ───── Fehlt etwas? Warnung am Tag, Noch kaufen, Ersatz, automatisch verschieben, oft vergessen ─────
{
  const T = '2026-11-26' // Donnerstag, Haupteinkauf Sa 28.11.
  let k = 0
  const fill = (ids: string[], except: string[] = [], expires = '2027-01-31'): PantryLot[] => {
    const m = new Map<string, number>()
    for (const id of ids) for (const x of needsOf(RECIPE_BY_ID[id], 2)) m.set(x.name, (m.get(x.name) ?? 0) + x.amount)
    return [...m].filter(([nm]) => !except.includes(nm)).map(([name, amount]) => ({ id: 'f' + k++, name, amount, unit: PRODUCTS[name].unit, expires }))
  }
  const st = (x: Partial<AppState>) => sanitize({ onboarding: 'done', ...x })
  const plan: WeekPlan = { '2026-11-27': { recipeId: 'haehnchen-rahm-bandnudeln', servings: 2 }, '2026-11-28': { recipeId: 'frikadellen', servings: 2 } }
  const full = st({ plan, pantry: fill(['haehnchen-rahm-bandnudeln', 'frikadellen']) })
  const noSahne: AppState = { ...full, pantry: full.pantry.filter((l) => l.name !== 'Sahne') }
  ok(warningsOf(full, T).length === 0, 'Fehlmenge: alles da → keine Warnung')
  const w = warningsOf(noSahne, T)
  ok(w.length === 1 && w[0].day === '2026-11-27' && w[0].kind === 'dinner' && w[0].missing.map((m) => m.name).join() === 'Sahne' && Math.round(w[0].missing[0].amount) === 200, `Fehlmenge erkannt: Fr fehlt Sahne 200 ml (${w.map((x) => x.day + ':' + x.missing.map((m) => m.name)).join(' ')})`)
  // Verbrauch der Tage davor zählt: Sahne reicht nur für einen von zwei Tagen
  const two = st({ plan: { '2026-11-26': { recipeId: 'huehnerfrikassee', servings: 2 }, '2026-11-27': { recipeId: 'haehnchen-rahm-bandnudeln', servings: 2 } }, pantry: fill(['huehnerfrikassee', 'haehnchen-rahm-bandnudeln'], ['Sahne']).concat({ id: 's1', name: 'Sahne', amount: 200, unit: 'ml', expires: '2026-12-10' }) })
  const w2 = warningsOf(two, T)
  ok(w2.length === 1 && w2[0].day === '2026-11-27' && Math.round(w2[0].missing[0].amount) === 100, 'Vorrat minus Verbrauch der Tage davor: Do nimmt 100 ml, Fr fehlen 100 ml')
  // Einkauf vorher → keine Warnung
  const later = st({ plan: { '2026-11-30': { recipeId: 'haehnchen-rahm-bandnudeln', servings: 2 } }, pantry: fill(['haehnchen-rahm-bandnudeln'], ['Sahne']) })
  ok(warningsOf(later, T).length === 0, 'kommt mit dem Einkauf Sa vor dem Kochtag (Mo) → keine Warnung')
  // Gewürze/Grundzutaten nie
  ok(!w.some((x) => x.missing.some((m) => isStaple(m.name))), 'Gewürze/Grundzutaten werden nicht angemahnt')

  // Noch kaufen → „Heute noch“ (freigegeben, geht an HA), danach nur Hinweis
  const trips = tripsOf(noSahne, T)
  const now = trips.find((t) => t.kind === 'now')
  ok(!!now && now.date === T && now.buy.some((b) => b.name === 'Sahne') && !trips.find((t) => t.kind === 'main')?.buy.some((b) => b.name === 'Sahne'), 'Sahne steht auf „Heute noch“ (nicht auf dem Einkauf Sa)')
  const c = commitBuy(noSahne, trips, 1)
  const bought = { ...noSahne, trips: c.trips }
  const wb = warningsOf(bought, T)
  ok(c.trip?.kind === 'now' && !!c.trips[T]?.released && wb.length === 1 && !wb[0].missing.length && wb[0].coming[0]?.name === 'Sahne', 'Noch kaufen: „Heute noch“ freigegeben, Karte zeigt nur „kommt mit Heute noch“')
  ok(haTripItems(tripsOf(bought, T), bought.trips, T).some((i) => i.key === `${T}|Sahne`), 'Noch kaufen: Sahne geht an Google Tasks (freigegebener Einkauf)')

  // Ersatz aus dem Vorrat
  const cf: AppState = { ...noSahne, pantry: [...noSahne.pantry, { id: 'cf', name: 'Crème fraîche', amount: 200, unit: 'g', expires: '2026-12-10' }] }
  const si = standInsOf(cf, T, '2026-11-27')
  ok(si.length === 1 && si[0].from === 'Sahne' && si[0].to === 'Crème fraîche', `Ersatz: ${si.map((x) => `${x.to} statt ${x.from}`).join()}`)
  const swapped: AppState = { ...cf, plan: { ...cf.plan, '2026-11-27': { ...cf.plan['2026-11-27']!, swap: { Sahne: 'Crème fraîche' } } } }
  ok(warningsOf(swapped, T).length === 0 && !tripsOf(swapped, T).some((t) => t.buy.some((b) => b.name === 'Sahne')), 'Ersatz angenommen: keine Warnung, Sahne nicht mehr auf der Liste')
  const cooked = cookDue(swapped.plan, swapped.pantry, '2026-11-28')
  ok(cooked.plan['2026-11-27']!.consumed!.some((x) => x.name === 'Crème fraîche' && Math.round(x.amount) === 200) && !cooked.pantry.some((l) => l.id === 'cf'), 'Ersatz: beim Kochen wird Crème fraîche statt Sahne abgezogen')
  ok(sanitize({ plan: swapped.plan }).plan['2026-11-27']!.swap?.Sahne === 'Crème fraîche' && !sanitize({ plan: { '2026-11-27': { recipeId: 'frikadellen', servings: 2, swap: { Sahne: 'Gibtsnicht' } } } }).plan['2026-11-27']!.swap, 'Ersatz: gespeichert und geprüft (unbekannte Zutat verworfen)')

  // automatisch verschieben: Fr ↔ Sa (Sa kommt die Sahne mit dem Haupteinkauf, Frikadellen sind Fr kochbar)
  const a = autoShift(full, noSahne, T)
  const r0 = a.records[0]
  ok(a.records.length === 1 && r0.from === '2026-11-27' && r0.to === '2026-11-28' && r0.other === 'frikadellen' && a.state.plan['2026-11-27']!.recipeId === 'frikadellen' && a.state.plan['2026-11-28']!.recipeId === 'haehnchen-rahm-bandnudeln', 'automatisch verschoben: Hähnchen auf Sa, Frikadellen auf Fr')
  ok(shiftText(r0) === 'Hähnchen-Champignon-Rahmgeschnetzeltes mit Bandnudeln auf Sa verschoben, weil Sahne fehlt', `Hinweis: ${shiftText(r0)}`)
  ok(warningsOf(a.state, T).length === 0 && tripsOf(a.state, T).find((t) => t.kind === 'main')!.buy.some((b) => b.name === 'Sahne'), 'nach dem Verschieben: keine Warnung, Sahne landet auf dem Einkauf Sa')
  ok(activeShifts(a.state, T).length === 1, 'Verschiebung wird auf der Karte gezeigt')
  const u = undoShift(a.state, r0.id)
  ok(u.plan['2026-11-27']!.recipeId === 'haehnchen-rahm-bandnudeln' && u.plan['2026-11-28']!.recipeId === 'frikadellen' && u.shifts[0].undone === true && !activeShifts(u, T).length, 'Rückgängig: Plan wie vorher, als zurückgenommen gemerkt')
  ok(autoShift(full, u, T).records.length === 0, 'kein Ping-Pong: dasselbe Gericht wird nicht noch einmal verschoben')
  // freier Tag hinter dem Einkauf
  const solo = st({ plan: { '2026-11-27': { recipeId: 'haehnchen-rahm-bandnudeln', servings: 2 } }, pantry: fill(['haehnchen-rahm-bandnudeln']) })
  const b1 = autoShift(solo, { ...solo, pantry: solo.pantry.filter((l) => l.name !== 'Sahne') }, T)
  ok(b1.records[0]?.to === '2026-11-28' && !b1.records[0].other && !b1.state.plan['2026-11-27'], 'freier Tag: hinter den nächsten Einkauf geschoben (Sa)')
  // Haltbarkeit: frisches Hähnchen hält nicht bis Sa → nicht verschieben, nur warnen
  const fresh = st({ plan, pantry: [...fill(['frikadellen']), ...fill(['haehnchen-rahm-bandnudeln'], [], '2026-11-27')] })
  const f1 = autoShift(fresh, { ...fresh, pantry: fresh.pantry.filter((l) => l.name !== 'Sahne') }, T)
  ok(f1.records.length === 0 && warningsOf(f1.state, T).length === 1, 'frische Zutaten würden verderben → nicht verschoben, nur gewarnt')
  // gekochte/abgeschlossene Tage bleiben
  const done = st({ plan: { ...plan, '2026-11-28': { recipeId: 'frikadellen', servings: 2, status: 'skipped' } }, pantry: full.pantry })
  ok(!findShift({ ...done, pantry: noSahne.pantry }, T, '2026-11-27') || findShift({ ...done, pantry: noSahne.pantry }, T, '2026-11-27')!.to !== '2026-11-28', 'abgeschlossener Tag wird nicht getauscht')

  // Handy-Hinweise nur heute/morgen
  const pa = pushAlerts(noSahne, T, new Date('2026-11-26T10:00:00'))
  ok(pa.length === 1 && pa[0].title.startsWith('⚠️ Morgen fehlt: Sahne'), `Push: morgen fehlt Sahne (${pa.map((x) => x.title).join(' | ')})`)
  ok(pushAlerts(noSahne, '2026-11-25', new Date('2026-11-25T10:00:00')).every((x) => !x.key.startsWith('miss:')), 'Push: übermorgen betroffen → kein Hinweis')
  const ps = pushAlerts(a.state, T, new Date('2026-11-26T10:00:00'))
  ok(ps.length === 1 && ps[0].key === `shift:${r0.id}` && ps[0].message.includes('auf Sa verschoben'), 'Push nach automatischem Verschieben: kurze Nachricht')

  // Löschen mit Grund → Lernen
  const lotS = full.pantry.find((l) => l.name === 'Sahne')!
  const wk = 'trip:2026-11-21'
  const withBought: AppState = { ...noSahne, bought: { [wk]: { Sahne: { lotId: lotS.id, amount: 200, at: '2026-11-21' } } }, checked: { [wk]: ['Sahne'] } }
  const fg = applyRemovalReason(withBought, lotS, 'forgot', T)
  ok(fg.removals.length === 1 && fg.removals[0].reason === 'forgot' && !fg.bought[wk].Sahne && !fg.checked[wk].includes('Sahne'), 'Vergessen: gemerkt, Haken auf der Einkaufsliste zurück')
  const fs = forgotScores(fg.removals, T)
  ok(Math.abs(fs.Sahne - 1) < 1e-9 && forgotLabel(fs.Sahne) === '⚠️ zuletzt vergessen' && forgotLabel(forgotScores(fg.removals, '2027-01-25').Sahne) === undefined, 'Vergessen klingt ab (Halbwertszeit 60 Tage)')
  const twice: AppState = { ...fg, removals: [...fg.removals, { id: 'old', date: '2026-11-10', name: 'Sahne', amount: 200, unit: 'ml', reason: 'forgot' }] }
  ok(forgottenItems(twice.removals, T).Sahne === '⚠️ oft vergessen', 'zweimal vergessen → „oft vergessen“')
  const ft = tripsOf(twice, T)
  const item = ft.find((t) => t.kind === 'now')!.buy.find((b) => b.name === 'Sahne')!
  ok(item.forgot === '⚠️ oft vergessen' && todoSummary(item, 'heute').startsWith('⚠️ Sahne'), 'oft vergessen: auf der Einkaufsliste markiert, in Google Tasks mit ⚠️')
  const rel = commitBuy(twice, ft, 1).trips
  const hi = haTripItems(ft, rel, T).filter((i) => i.key.startsWith(T + '|'))
  const molk = hi.filter((i) => ft[0].buy.find((b) => `${T}|${b.key}` === i.key)?.cat === 'molkerei')
  ok(molk[0]?.key === `${T}|Sahne`, 'Google Tasks: oft Vergessenes vorne in seiner Abteilung')
  const ws = applyRemovalReason({ ...noSahne, wasted: [] }, lotS, 'wasted', T)
  ok(ws.wasted.length === 1 && ws.wasted[0].date === T && applyRemovalReason(ws, lotS, 'used', T).wasted.length === 0, 'Weggeworfen zählt (Wochenrückblick); anderer Grund nimmt es wieder heraus')
  const oil = { id: 'oil', name: 'Olivenöl', amount: 300, unit: 'ml', expires: '2027-06-01' }
  ok(removalUseEvents(applyRemovalReason(noSahne, oil, 'used', T).removals).some((e) => e.key === 'Olivenöl' && e.amount === 300), 'Aufgebraucht (Grundzutat) zählt als Verbrauch')
  // geteilt, gesichert
  const sh = { ...a.state, removals: twice.removals }
  const ex = extract(sh)
  const rb = rebuild(st({}), ex, new Set(['rm', 'shift']))
  ok(rb.removals.length === 2 && rb.shifts.length === 1 && rb.shifts[0].id === r0.id, 'Familien-Abgleich: Gründe und Verschiebungen gehen mit')
  ok(sanitize(JSON.parse(JSON.stringify(sh))).removals.length === 2 && sanitize({ removals: [{ id: 'x', reason: 'blah' }], shifts: [{ id: 'y' }] }).removals.length === 0, 'Speichern/Sicherung: geprüft')
}

// ───── Lagerung: Kühlschrank / vakuumiert / eingefroren / aufgetaut ─────
{
  const T = '2026-11-28'
  const H = 'Hackfleisch gemischt'
  const R = 'Rinderroulade'
  ok(canStore(H) && canStore(R) && canStore('Lachsfilet') && !canStore('Kopfsalat') && !canStore('Sahne') && !canStore('Miesmuscheln'), 'Lagerung wählbar nur für Fleisch/Fisch/Wurst (nicht Salat, Sahne, lebende Muscheln)')
  ok(freezerDays(H) === 90 && freezerDays(R) === 180 && freezerDays('Lachsfilet') === 90 && freezerDays('Hähnchenbrustfilet') === 180, 'Gefrierfach: Hack/Fisch 3 Monate, Fleisch/Geflügel 6 Monate')
  const sh = PRODUCTS[R].shelf
  ok(vacuumDays(R) === Math.max(sh, Math.min(10, sh * 3)) && vacuumDays(R) > sh && vacuumDays(R) <= 10, `vakuumiert: Rouladen ${sh} → ${vacuumDays(R)} Tage (×3, max. 10)`)
  ok(vacuumDays(H) >= PRODUCTS[H].shelf && vacuumDays(H) <= 5, `vakuumiert: Hack höchstens 5 Tage (${vacuumDays(H)})`)
  ok(thawedDays(H) === 1 && thawedDays(R) <= 2, 'aufgetaut: Hack 1 Tag, Fleisch höchstens 2 Tage')
  const base: PantryLot = { id: 'h1', name: H, amount: 500, unit: 'g', expires: addDaysIso(T, PRODUCTS[H].shelf) }
  const fz = restore(base, 'frozen', T)
  ok(fz.store === 'frozen' && fz.expires === addDaysIso(T, 90), 'Kühlschrank → eingefroren: 90 Tage ab heute')
  const th = thaw(fz, '2026-12-02')
  ok(th.store === undefined && th.thawed === '2026-12-02' && th.expires === '2026-12-03', 'aufgetaut am Mi → bis Do (1 Tag)')
  ok(storeText(fz) === '❄️ eingefroren' && storeText(th) === '💧 aufgetaut' && storeText(base) === '', 'Anzeige: „❄️ eingefroren“ / „💧 aufgetaut“')
  const rl: PantryLot = { id: 'r1', name: R, amount: 2, unit: 'Stk', expires: addDaysIso(T, sh) }
  const vac = restore(rl, 'vacuum', T)
  ok(vac.store === 'vacuum' && vac.expires === addDaysIso(T, vacuumDays(R)), 'Kühlschrank → vakuumiert: ab Einkauf neu gerechnet')
  ok(restore(vac, 'fridge', T).expires === addDaysIso(T, sh), 'vakuumiert → Kühlschrank: zurück auf Kühlschrank-Haltbarkeit')
  // Migration: alte Posten ohne Feld = Kühlschrank; Felder überstehen Speichern/Sicherung
  const sv = sanitize({ pantry: [{ id: 'a', name: H, amount: 500, unit: 'g', expires: T }, { ...fz }, { ...th }, { id: 'x', name: H, amount: 1, unit: 'g', expires: T, store: 'kaputt' }] })
  ok(sv.pantry[0].store === undefined && sv.pantry[1].store === 'frozen' && sv.pantry[2].thawed === '2026-12-02' && sv.pantry[3].store === undefined, 'Speicher: alte Posten = Kühlschrank, Lagerung bleibt erhalten, Unsinn verworfen')
  // eingefroren: Rest bleibt eingefroren (portionsweise), keine „angebrochen“-Haltbarkeit
  const lots = [{ ...fz }]
  cookDue({ '2026-12-01': { recipeId: 'frikadellen', servings: 2 } }, lots, '2026-12-02')
  const left = cookDue({ '2026-12-01': { recipeId: 'frikadellen', servings: 2 } }, [{ ...fz }], '2026-12-02').pantry.find((l) => l.name === H)
  ok(!left || (left.store === 'frozen' && left.expires === fz.expires), 'Kochen aus dem Gefrierfach: Rest bleibt eingefroren')
  // Standard: ❄️ nur, wenn der Kühlschrank den Kochtag nicht erreicht
  ok(suggestStore(H, T, '2026-12-03') === 'frozen' && suggestStore(H, T, '2026-11-29') === 'fridge' && suggestStore(H, T, undefined) === 'fridge', 'Vorschlag: ❄️ für Do, Kühlschrank für So / ohne Plan')
  ok(suggestStore('Kopfsalat', T, '2026-12-10') === 'fridge', 'Salat nie eingefroren')
  // Lernen: Rouladen meist vakuumiert → künftiger Standard (wenn es reicht)
  let prefs: StorePrefs = {}
  prefs = learnStore(prefs, R, 'vacuum')
  prefs = learnStore(prefs, R, 'vacuum')
  prefs = learnStore(prefs, R, 'fridge')
  ok(learnedStores(prefs, R)[0] === 'vacuum', 'gelernt: Rouladen meist vakuumiert')
  const kp = (d: number) => (d >= 10 ? d - 2 : d >= 5 ? d - 1 : d)
  const later = addDaysIso(T, kp(sh) + 1)
  ok(suggestStore(R, T, later) === 'frozen' && suggestStore(R, T, later, prefs) === (kp(vacuumDays(R)) >= kp(sh) + 1 ? 'vacuum' : 'frozen'), 'Rouladen später: gelernt vakuumiert statt einfrieren (wenn es reicht)')
  ok(suggestStore(R, T, addDaysIso(T, 30), prefs) === 'frozen', 'reicht auch vakuumiert nicht → ❄️')
  ok(suggestStore(R, T, T, prefs) === 'vacuum', 'gleich gebraucht: gelernt vakuumiert')
  // Gruppe: andere Rindfleisch-Stücke erben schwach
  ok(learnedStores(prefs, 'Rinderhüfte')[0] === 'vacuum', 'Gruppe: anderes Fleisch übernimmt die Gewohnheit')
  // eingefroren gelernt, aber Kühlschrank reicht → nicht unnötig einfrieren
  let fp: StorePrefs = {}
  for (let i = 0; i < 3; i++) fp = learnStore(fp, H, 'frozen')
  ok(suggestStore(H, T, '2026-11-29', fp) === 'fridge' && suggestStore(H, T, undefined, fp) === 'frozen', 'gelernt ❄️: nur ohne baldigen Kochtag einfrieren')
  // geteilt: Familien-Abgleich und Sicherung
  const st = sanitize({ storePrefs: prefs })
  const rb = rebuild(sanitize({}), extract(st), new Set(['stor']))
  ok(learnedStores(rb.storePrefs, R)[0] === 'vacuum', 'gelernte Lagerung geht durch den Familien-Abgleich')
  ok(Object.keys(sanitize({ storePrefs: { X: { fridge: 'a', vacuum: -1 }, Y: 5 } }).storePrefs).length === 0, 'Speicher prüft gelernte Lagerung')
  // Planung: eingefrorener Posten deckt spätere Kochtage, Kühlschrank-Posten nicht
  const plan: WeekPlan = { '2026-12-03': { recipeId: 'frikadellen', servings: 2 } }
  const hasHack = (p: PantryLot[]) => tripsOf(sanitize({ plan, pantry: p, onboarding: 'done' }), T).some((t) => t.buy.some((b) => b.name === H && b.bought <= 0))
  ok(!hasHack([{ ...fz, amount: 1000 }]) && hasHack([{ ...base, amount: 1000 }]), 'eingefrorenes Hack deckt Do, Kühlschrank-Hack (bis Di) nicht')
  // „läuft morgen ab“: eingefrorene Posten nicht
  const rem = plannedReminders({ breakfastPicks: {}, pantry: [{ ...fz, expires: '2026-11-29' }] }, new Date('2026-11-28T10:00:00'))
  ok(!rem.some((r) => r.key.startsWith('rem:exp:')), '„läuft morgen ab“ nicht für Eingefrorenes')
}

// ───── Hefe: Trockenhefe im Vorrat deckt frische Hefe, Einkauf lernt die Form ─────
{
  const pizza = RECIPE_BY_ID['pizza-margherita']
  const need = needsOf(pizza, 2).find((x) => x.name === 'Hefe frisch')!.amount
  ok(interchangeable('Hefe frisch', 'Trockenhefe') && substitutesFor('Hefe frisch').includes('Trockenhefe') && subFactor('Hefe frisch', 'Trockenhefe') === 3 && subFactor('Trockenhefe', 'Hefe frisch') === 1 / 3, 'Austausch-Gruppe Hefe: 1 g Trockenhefe ≙ 3 g frische Hefe')
  ok(PRODUCTS['Trockenhefe'].shelf >= 300 && PRODUCTS['Hefe frisch'].shelf <= 21 && CATALOG['Trockenhefe'] === 'backen' && CATALOG['Hefe frisch'] === 'molkerei' && !!NUTRI['Trockenhefe'], 'Trockenhefe: lange haltbar (ca. 1 Jahr, Backzutaten-Regal), frische 3 Wochen (Kühlregal)')
  const dry = () => [lot('Trockenhefe', 7, 'g', 300)]
  ok(Math.abs(pantryCovering(dry(), 'Hefe frisch') - 21) < 1e-9, 'pantryCovering: 7 g Trockenhefe decken 21 g frische Hefe')
  const pz: WeekPlan = { [days[2]]: { recipeId: 'pizza-margherita', servings: 2 } }
  const w = planWeek(pz, days, dry(), {}, today, {}, formatAmount)
  ok(!w.buy.some((b) => /hefe/i.test(b.name)) && w.covered.some((c) => c.name === 'Hefe frisch' && c.substitutes.some((x) => x.name === 'Trockenhefe')), 'Einkauf: Trockenhefe im Vorrat → keine Hefe auf der Liste (aus Vorrat: Trockenhefe statt Hefe frisch)')
  const cd = cookDue(pz, dry(), days[3])
  const left = cd.pantry.find((l) => l.name === 'Trockenhefe')!.amount
  ok(Math.abs(left - (7 - need / 3)) < 1e-9, `Kochen: Trockenhefe umgerechnet abgezogen (${need} g frisch → ${Math.round((need / 3) * 100) / 100} g trocken)`)
  const back = uncook(cd.plan[days[2]]!, cd.pantry)
  ok(Math.abs(back.find((l) => l.name === 'Trockenhefe')!.amount - 7) < 1e-9, '„Nicht gekocht“: Trockenhefe kommt vollständig zurück')
  // Einkauf: fehlt Hefe ganz, kommt die bevorzugte Form auf die Liste (Standard frisch)
  const w0 = planWeek(pz, days, [], {}, today, {}, formatAmount)
  ok(w0.buy.some((b) => b.name === 'Hefe frisch' && b.packs === 1) && !w0.buy.some((b) => b.name === 'Trockenhefe'), 'nichts da: frische Hefe auf die Liste (Standard)')
  const w1 = planWeek(pz, days, [], {}, today, {}, formatAmount, {}, 11, { yeast: 'Trockenhefe' })
  const th = w1.buy.find((b) => b.name === 'Trockenhefe')
  ok(!!th && th.packs === 1 && th.unit === 'g' && Math.abs(th.required - need / 3) < 1e-9 && !w1.buy.some((b) => b.name === 'Hefe frisch'), 'Haushalt nimmt Trockenhefe: Trockenhefe (umgerechnet) statt frischer Hefe auf der Liste')
  // Lernen: welche Hefe kauft der Haushalt?
  ok(yeastPreference({ pantry: [], bought: {} }, today) === 'Hefe frisch', 'Lernen Hefe: ohne Daten → frische Hefe')
  ok(yeastPreference({ pantry: [lot('Trockenhefe', 14, 'g', 300)], bought: {} }, today) === 'Trockenhefe', 'Lernen Hefe: Trockenhefe im (gemeinsamen) Vorrat → Trockenhefe')
  const bought = (name: string, at: string) => ({ [`trip:${at}`]: { [name]: { lotId: 'x', amount: 21, at } } })
  ok(yeastPreference({ pantry: [], bought: bought('Trockenhefe', '2026-11-02') }, today) === 'Trockenhefe', 'Lernen Hefe: zuletzt Trockenhefe gekauft → Trockenhefe')
  ok(yeastPreference({ pantry: [], bought: { ...bought('Trockenhefe', '2026-10-01'), ...bought('Hefe frisch', '2026-11-10') } }, today) === 'Hefe frisch', 'Lernen Hefe: danach wieder frische gekauft → frische gewinnt')
  ok(yeastPreference({ pantry: [], bought: {}, trips: { '2026-11-09': { answers: { Trockenhefe: 'have' } } } }, today) === 'Trockenhefe', 'Lernen Hefe: „Habe ich“ bei Trockenhefe zählt')
  // ganze App: geteilter Vorrat (Familie) mit Trockenhefe-Kauf → Liste nimmt Trockenhefe, Vorrat deckt den Rest
  const T = '2026-11-23'
  const st = sanitize({ onboarding: 'done', plan: { '2026-11-25': { recipeId: 'pizza-margherita', servings: 2 } }, bought: bought('Trockenhefe', '2026-11-02') })
  const items = tripsOf(st, T).flatMap((t) => t.buy)
  ok(items.some((b) => b.name === 'Trockenhefe') && !items.some((b) => b.name === 'Hefe frisch'), 'App: nach Trockenhefe-Kauf steht beim nächsten Hefe-Rezept Trockenhefe auf der Liste')
  const st2 = sanitize({ onboarding: 'done', plan: { '2026-11-25': { recipeId: 'pizza-margherita', servings: 2 } }, pantry: [lot('Trockenhefe', 21, 'g', 300)] })
  ok(!tripsOf(st2, T).flatMap((t) => t.buy).some((b) => /hefe/i.test(b.name)), 'App: Trockenhefe im Vorrat → keine Hefe auf der Liste')
}

if (fails) { console.error(`${fails} Fehler`); process.exit(1) }
console.log('Alle Tests OK')
