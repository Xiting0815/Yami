// Tests: Wochenend-Frühstück (Sa/So frisch zu Hause) – nicht in der Mo–Fr-Auswahl, Einplanen → Einkauf (Haupteinkauf Sa
// deckt Sa + So), „Fertig“ zieht ab, Lernen ändert die Reihenfolge, Woche zeigt „☕ …“, Rezepte-Tab und Suche.
//   npx vite-node scripts/test-wefruehstueck.ts
import { BASICS, BREAKFASTS, RECIPE_BY_ID, RECIPES, WEEKEND_BREAKFASTS } from '../src/data/recipes'
import { PRODUCTS } from '../src/data/products'
import { DEVICE_STEPS } from '../src/data/device-steps'
import { isWefr, finishable, isBake } from '../src/types'
import { type PantryLot, uid } from '../src/kitchen'
import { bakeEntriesOf, bakeLine, settleBaked, skipBakes } from '../src/bakePlan'
import { buildModel, featureLabel, features, preference, type TasteInput } from '../src/learning'
import { dayStyleLean, planWefr, upcomingWeekend, weekendDays, weekendOf, wefrOn, wefrPicks, wefrShort } from '../src/weekendBreakfast'
import { areaHits } from '../src/recipeSearch'
import { plannedDinners } from '../src/haSync'
import { unmatched } from '../src/cookSteps'
import { planWord, doneWord } from '../src/bbq'
import { type AppState, parseIso, sanitize, weekDays } from '../src/store'
import { tripsOf } from '../src/tripState'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── 1) Daten: 14 Rezepte, ausgewogen, eigener Bereich ─────
ok(WEEKEND_BREAKFASTS.length === 14, `14 Wochenend-Frühstücke (${WEEKEND_BREAKFASTS.length})`)
const sweet = WEEKEND_BREAKFASTS.filter((r) => r.wefr === 'suess').length
ok(sweet === 7 && WEEKEND_BREAKFASTS.length - sweet === 7, `ausgewogen: ${sweet} süß, ${WEEKEND_BREAKFASTS.length - sweet} herzhaft`)
ok(WEEKEND_BREAKFASTS.every((r) => isWefr(r) && r.basic && !r.breakfast && r.portions === 2 && r.servings === 1), 'alle: Wochenend-Frühstück, Zutaten für 2 (eine Rezeptmenge)')
ok(WEEKEND_BREAKFASTS.every((r) => !BREAKFASTS.includes(r) && !RECIPES.includes(r)), 'nicht in der Mo–Fr-Prep-Auswahl (BREAKFASTS) und nicht im Wischstapel (RECIPES)')
ok(WEEKEND_BREAKFASTS.every((r) => finishable(r) && isBake(r) && !r.yields), '„Fertig“ möglich, kein Ergebnis im Vorrat')
ok(WEEKEND_BREAKFASTS.every((r) => DEVICE_STEPS[r.id]?.length && unmatched(r).filter((i) => i.amount != null).length === 0), 'Geräte-Schritte vorhanden, jede Zutat in einem Schritt')
const titles = new Set([...RECIPES, ...BREAKFASTS, ...BASICS.filter((r) => !isWefr(r))].map((r) => r.title.toLowerCase()))
ok(WEEKEND_BREAKFASTS.every((r) => !titles.has(r.title.toLowerCase())), 'keine Doppelten zu bestehenden Titeln')
ok(!!RECIPE_BY_ID['wefr-eggs-benedict'] && !!RECIPE_BY_ID['wefr-pancakes'] && !!RECIPE_BY_ID['wefr-shakshuka'], 'Eggs Benedict, Pancakes, Shakshuka vorhanden')

// Mo–Fr-Auswahl (Wisch-Stapel Frühstück) enthält keine Wochenend-Frühstücke
const deckIds = BREAKFASTS.map((r) => r.id)
ok(!deckIds.some((id) => id.startsWith('wefr-')), 'Frühstücks-Stapel Mo–Fr: kein Wochenend-Frühstück')

// ───── 2) Einplanen Sa → Einkaufsliste (Haupteinkauf samstags deckt Sa + So) ─────
const TODAY = '2026-12-11' // Freitag
const SAT = '2026-12-12'
const SUN = '2026-12-13'
const week = weekDays(parseIso(SAT))
ok(weekendDays(week).join() === `${SAT},${SUN}`, 'Wochenendtage der Woche Sa–Fr: Sa und So')
const lastWeek = weekDays(parseIso('2026-12-05'))
ok(upcomingWeekend(lastWeek, TODAY).join() === `${SAT},${SUN}`, 'freitags: Zeile zeigt das kommende Wochenende (nächste Planungswoche)')
ok(upcomingWeekend(week, TODAY).join() === `${SAT},${SUN}` && weekendOf(SUN).join() === `${SAT},${SUN}` && weekendOf(SAT).join() === `${SAT},${SUN}`, 'Sa/So zum gewählten Tag')
let bp = planWefr({}, SAT, 'wefr-eggs-benedict')
ok(wefrOn(bp, SAT)?.recipe.id === 'wefr-eggs-benedict' && bp[SAT]![0].amount === 1, 'Sa eingeplant: Eggs Benedict, Rezeptmenge 1 (= 2 Portionen)')
bp = planWefr(bp, SAT, 'wefr-hash-browns')
ok(bp[SAT]!.length === 1 && wefrOn(bp, SAT)?.recipe.id === 'wefr-hash-browns', 'ein Wochenend-Frühstück je Tag: neues ersetzt das offene')
bp = planWefr(bp, SAT, 'wefr-eggs-benedict')
bp = planWefr(bp, SUN, 'wefr-pancakes')
ok(bakeEntriesOf(bp, TODAY).length === 2, 'beide Tage im Backplan offen')
ok(!plannedDinners({}, TODAY, bp).length, 'kein Kalendereintrag für Wochenend-Frühstück')

const base = (extra: Partial<AppState> = {}): AppState => sanitize({ onboarding: 'done', ...extra })
const trips = tripsOf(base({ bakePlan: bp }), TODAY)
const main = trips.find((t) => t.date === SAT) ?? trips[0]
const names = (t: typeof main) => (t ? t.buy.map((b) => b.name) : [])
ok(!!main && names(main).includes('English Muffins'), `Einkauf ${main?.date}: English Muffins (Sa) auf der Liste`)
ok(!!main && main.days.includes(SUN) && names(main).includes('Buttermilch') && main.staples.some((x) => x.name === 'Ahornsirup'), 'derselbe Einkauf deckt den Sonntag (Buttermilch; Ahornsirup unter „Vorrat prüfen“)')
ok(!!main && main.buy.some((b) => b.recipes.includes(RECIPE_BY_ID['wefr-pancakes'].title)), 'Einkaufsartikel nennen das Rezept')

// ───── 3) Fertig zieht ab ─────
const lot = (name: string, amount: number): PantryLot => ({ id: uid(), name, amount, unit: PRODUCTS[name].unit, expires: '2026-12-30' })
const pantry = [lot('Ei', 10), lot('English Muffins', 4), lot('Butter', 250)]
const done = settleBaked({ pantry, bakePlan: bp, baked: [] }, SAT, 'wefr-eggs-benedict')!
ok(!!done, '„Fertig“ für den Samstag möglich')
const left = (n: string) => done.pantry.filter((l) => l.name === n).reduce((s, l) => s + l.amount, 0)
ok(left('Ei') === 4 && left('English Muffins') === 2 && left('Butter') === 130, `Zutaten abgezogen (Ei ${left('Ei')}, Muffins ${left('English Muffins')}, Butter ${left('Butter')})`)
ok(done.bakePlan[SAT]![0].status === 'baked' && done.baked.some((b) => b.recipeId === 'wefr-eggs-benedict'), 'Eintrag „gemacht“, zählt fürs Lernen')
ok(settleBaked(done, SAT, 'wefr-eggs-benedict') === null, 'zweites „Fertig“ zieht nichts mehr ab')
ok(bakeEntriesOf(done.bakePlan, TODAY).length === 1, 'gemacht: reserviert nichts mehr (nur noch So offen)')
ok(planWord(RECIPE_BY_ID['wefr-pancakes']) === 'Wochenend-Frühstück' && doneWord(RECIPE_BY_ID['wefr-pancakes']) === 'gemacht', 'Hinweise: „Wochenend-Frühstück … gemacht“')

// ───── 4) Woche zeigt „☕ …“ ─────
const line = bakeLine(bp[SUN] ?? []).filter((x) => isWefr(x.recipe))
ok(line.length === 1 && wefrShort(line[0].recipe.title) === 'Buttermilch-Pancakes', `Woche So: ☕ ${wefrShort(line[0]?.recipe.title ?? '')}`)
ok(wefrShort(RECIPE_BY_ID['wefr-shakshuka'].title) === 'Shakshuka' && wefrShort(RECIPE_BY_ID['wefr-migas'].title) === 'Migas extremeñas', 'Kurztitel ohne Klammer-Erklärung')

// ───── 5) Lernen ─────
ok(features(RECIPE_BY_ID['wefr-pancakes']).includes('wefr:suess') && featureLabel('wefr:herzhaft') === 'Wochenend-Frühstück herzhaft', 'eigenes Muster „wefr:suess/herzhaft“')
const inp = (extra: Partial<TasteInput>): TasteInput => ({ plan: {}, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today: TODAY, ...extra })
const cold = buildModel(inp({}))
const pick0 = (model: ReturnType<typeof buildModel>, bakePlan = {}, day = '2026-12-19') =>
  wefrPicks({ day, today: TODAY, bakePlan, leftovers: [], prices: {}, baked: [], pref: (r) => preference(model, r) }).map((p) => p.recipe.id)
const before = pick0(cold)
ok(new Set(before.slice(0, 4).map((id) => RECIPE_BY_ID[id].wefr)).size === 2, 'ohne Gelerntes: süß und herzhaft gemischt unter den ersten 4')
const pos = (list: string[], id: string) => list.indexOf(id)
// Mehrfach eingeplant/gemacht und gut bewertet: Dutch Baby (süß) → steigt, süße Frühstücke allgemein auch
const hist: Record<string, { recipeId: string; amount: number; status?: 'baked' }[]> = {}
for (const d of ['2026-10-17', '2026-10-31', '2026-11-14', '2026-11-28']) hist[d] = [{ recipeId: 'wefr-dutch-baby', amount: 1, status: 'baked' }]
const warm = buildModel(inp({ bakePlan: hist, baked: Object.keys(hist).map((d) => ({ date: d, recipeId: 'wefr-dutch-baby' })), bakeRatings: { '2026-11-28:wefr-dutch-baby': 'again' } }))
const after = pick0(warm)
ok(pos(after, 'wefr-dutch-baby') < pos(before, 'wefr-dutch-baby'), `gemocht → weiter vorn (Dutch Baby ${pos(before, 'wefr-dutch-baby') + 1}. → ${pos(after, 'wefr-dutch-baby') + 1}.)`)
ok(pos(after, 'wefr-dutch-baby') === 0, 'Lieblings-Frühstück steht ganz vorn')
// „nicht gemacht“ wertet ab
const skipped = buildModel(inp({ bakePlan: { '2026-11-28': [{ recipeId: 'wefr-bougatsa', amount: 1, status: 'skipped' }], '2026-11-21': [{ recipeId: 'wefr-bougatsa', amount: 1, status: 'skipped' }] } }))
ok(pos(pick0(skipped), 'wefr-bougatsa') > pos(before, 'wefr-bougatsa'), 'zweimal „nicht gemacht“ → weiter hinten')
// Ausgewogen: Samstag süß → für Sonntag herzhaft vorn
const satSweet = planWefr({}, '2026-12-19', 'wefr-pancakes')
const forSun = wefrPicks({ day: '2026-12-20', today: TODAY, bakePlan: satSweet, leftovers: [], prices: {}, baked: [], pref: (r) => preference(cold, r) })
ok(forSun.slice(0, 3).every((p) => p.recipe.wefr === 'herzhaft'), `Sa süß → So zuerst herzhaft (${forSun.slice(0, 3).map((p) => wefrShort(p.recipe.title)).join(', ')})`)
ok(forSun[0].why?.startsWith('⚖️') ?? false, `Begründung auf der Kachel: „${forSun[0].why}“`)
// Abwechslung: kürzlich gemacht → hinten
const recent = wefrPicks({ day: '2026-12-19', today: TODAY, bakePlan: { '2026-12-06': [{ recipeId: 'wefr-dutch-baby', amount: 1, status: 'baked' }] }, leftovers: [], prices: {}, baked: [], pref: (r) => preference(warm, r) })
ok(recent.findIndex((p) => p.recipe.id === 'wefr-dutch-baby') > 0, 'vor einer Woche gemacht → nicht mehr ganz vorn (Abwechslung)')
// Gelernte Tages-Neigung: sonntags meist süß
const sundays: Record<string, { recipeId: string; amount: number }[]> = {}
for (const d of ['2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06']) sundays[d] = [{ recipeId: 'wefr-palatschinken', amount: 1 }]
ok(dayStyleLean(sundays, TODAY)[0] < -0.3 && dayStyleLean(sundays, TODAY)[6] === 0, `sonntags meist süß gelernt (Neigung ${dayStyleLean(sundays, TODAY)[0]})`)
const sunPicks = wefrPicks({ day: '2026-12-20', today: TODAY, bakePlan: sundays, leftovers: [], prices: {}, baked: [], pref: (r) => preference(cold, r) })
ok(sunPicks[0].recipe.wefr === 'suess' && sunPicks[0].recipe.id !== 'wefr-palatschinken', `Sonntag: süß vorn, aber nicht schon wieder Palatschinken (${wefrShort(sunPicks[0].recipe.title)})`)
// Vorrat zählt: alles für Strapatsada da → nach vorn
const stock = [lot('Tomate', 4), lot('Ei', 6), lot('Feta', 200), lot('Weißbrot', 10)]
const withStock = wefrPicks({ day: '2026-12-19', today: TODAY, bakePlan: {}, leftovers: stock, prices: {}, baked: [], pref: (r) => preference(cold, r) })
ok(withStock.findIndex((p) => p.recipe.id === 'wefr-strapatsada') < before.indexOf('wefr-strapatsada'), 'Zutaten im Vorrat → weiter vorn')
// „nicht gemacht“ über die Nachfrage bleibt als Signal stehen
const sk = skipBakes(bp, SAT, (e) => e.recipeId === 'wefr-eggs-benedict')
ok(sk[SAT]![0].status === 'skipped' && !wefrOn(sk, SAT), '„Nein, nicht gemacht“: bleibt als Signal, nicht mehr in der Woche')

// ───── 6) Rezepte-Tab: Suche über alle Bereiche findet Wochenend-Frühstücke ─────
const hits = areaHits([{ key: 'breakfast', pool: BREAKFASTS }, { key: 'wefr', pool: WEEKEND_BREAKFASTS }, { key: 'dinner', pool: RECIPES }], 'Pancakes')
ok(hits.some((h) => h.key === 'wefr' && h.count >= 1), `Suche „Pancakes“: Treffer im Wochenend-Frühstück (${JSON.stringify(hits)})`)
const hits2 = areaHits([{ key: 'breakfast', pool: BREAKFASTS }, { key: 'wefr', pool: WEEKEND_BREAKFASTS }], 'Hollandaise')
ok(hits2.length === 1 && hits2[0].key === 'wefr', 'Suche „Hollandaise“: nur Wochenend-Frühstück')

if (fails) { console.error(`${fails} Test(s) fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests OK')
