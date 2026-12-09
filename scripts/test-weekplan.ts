// Logiktest für den Wochenvorschlag („Worauf habt ihr Lust?“):  npx vite-node scripts/test-weekplan.ts
import { RECIPES, RECIPE_BY_ID } from '../src/data/recipes'
import { addDaysIso, insight, lastSeenMap } from '../src/kitchen'
import type { BakePlan, Cuisine, Recipe, WeekPlan } from '../src/types'
import type { PantryLot } from '../src/kitchen'
import { buildModel } from '../src/learning'
import { makeWeekScore } from '../src/app/weekScore'
import { applySuggestion } from '../src/app/actions/plan'
import { defaultWish, freeDays, suggestWeek, swapDay, wishKindsOf, type SuggestInput, type Suggestion, type WeekWish } from '../src/weekSuggest'

let fails = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++ }

// Woche Sa 12.12. – Fr 18.12.2026, heute = Samstag
const days = Array.from({ length: 7 }, (_, i) => addDaysIso('2026-12-12', i))
const today = days[0]
const noBake: BakePlan = {}
const dinners = RECIPES.filter((r) => r.meal === 'dinner' && !r.basic)

/** deterministische Bewertung wie beim Wischen (ohne Zufall, ohne Vorrat) */
const scoreFor = (plan: WeekPlan) => {
  const seen = lastSeenMap(plan, today)
  return (r: Recipe, day: string, chosen: Recipe[]) => insight(r, 2, [], today, {}, seen, 0, chosen, { day }).score
}
const input = (wish: WeekWish, plan: WeekPlan = {}, extra: Partial<SuggestInput> = {}): SuggestInput => ({
  days, plan, bakePlan: noBake, today, wish, score: scoreFor(plan), ...extra,
})
const recipesOf = (s: Suggestion) => s.days.map((d) => RECIPE_BY_ID[d.recipeId])
const noAdjacentSameCuisine = (s: Suggestion) => s.days.every((d, i) => i === 0 || RECIPE_BY_ID[d.recipeId].cuisine !== RECIPE_BY_ID[s.days[i - 1].recipeId].cuisine)

// 1) wishKindsOf
ok(wishKindsOf(RECIPE_BY_ID['merluza-en-salsa-verde']).includes('fisch'), 'Merluza en salsa verde zählt als Fisch')
ok(wishKindsOf(RECIPE_BY_ID['rinderrouladen']).includes('fleisch'), 'Rinderrouladen zählen als Fleisch')
const eintopf = dinners.find((r) => r.type === 'eintopf')!
ok(wishKindsOf(eintopf).includes('suppe'), `Eintopf (${eintopf.id}) zählt zu „Suppe & Eintopf“`)
const veg = dinners.find((r) => r.vegetarian)!
ok(wishKindsOf(veg).includes('veggie') && !wishKindsOf(veg).includes('fleisch'), `vegetarisches Gericht (${veg.id}) ist Veggie, nicht Fleisch`)
const pasta = dinners.find((r) => r.type === 'pasta')!
ok(wishKindsOf(pasta).includes('pasta'), 'Pasta-Gericht zählt als Pasta')

// 2) freeDays
{
  const plan: WeekPlan = { [days[2]]: { recipeId: 'rinderrouladen', servings: 2 } }
  const tapa = Object.values(RECIPE_BY_ID).find((r) => r.kind === 'tapas' && r.tapas !== 'sauce')!
  const bake: BakePlan = { [days[3]]: [{ recipeId: tapa.id, amount: 1 }] }
  const f = freeDays(plan, bake, days, days[1])
  ok(!f.includes(days[0]), 'vergangener Tag ist nicht frei')
  ok(!f.includes(days[2]), 'Tag mit Abendessen ist nicht frei')
  ok(!f.includes(days[3]), 'Tag mit Tapas-Abend ist nicht frei')
  ok(f.length === 4 && f.includes(days[1]) && f.includes(days[6]), `übrige 4 Tage sind frei (${f.length})`)
  const skipped: WeekPlan = { [days[4]]: { recipeId: 'rinderrouladen', servings: 2, status: 'skipped' } }
  ok(!freeDays(skipped, noBake, days, today).includes(days[4]), 'ausgelassener Eintrag bleibt belegt (kein Überschreiben)')
}

// 3) Grundfall: Italienisch + Amerikanisch, Fleisch, 7 freie Tage
{
  const s = suggestWeek(input({ cuisines: ['it', 'us'], kinds: ['fleisch'] }))
  const rs = recipesOf(s)
  ok(s.days.length === 7 && s.days.every((d, i) => d.day === days[i]), `7 Tage gefüllt (${s.days.length})`)
  ok(rs.some((r) => r.cuisine === 'it') && rs.some((r) => r.cuisine === 'us'), 'jede gewählte Küche mindestens einmal')
  ok(new Set(s.days.map((d) => d.recipeId)).size === 7, 'kein Gericht doppelt')
  ok(noAdjacentSameCuisine(s), `keine gleiche Küche zweimal hintereinander (${rs.map((r) => r.cuisine).join(' ')})`)
  ok(rs.filter((r) => r.vegetarian).length <= 1, 'höchstens 1 vegetarischer Tag')
  ok(rs.filter((r) => !wishKindsOf(r).includes('fleisch')).length <= 1, 'alle Tage Fleisch (höchstens 1 Ausnahme)')
  ok(s.days.every((d) => d.reason.length > 0), 'jeder Tag hat eine Begründung')
  console.log(`  ${s.days.map((d) => `${d.recipeId} (${d.reason})`).join(' · ')}`)
  const s2 = suggestWeek(input({ cuisines: ['it', 'us'], kinds: ['fleisch'] }))
  ok(JSON.stringify(s2) === JSON.stringify(s), 'Ergebnis ist bei gleicher Eingabe gleich')
}

// 4) Ohne Wünsche: Veggie höchstens 1×
{
  const s = suggestWeek(input({ cuisines: [], kinds: [] }))
  ok(s.days.length === 7 && recipesOf(s).filter((r) => r.vegetarian).length <= 1, 'ohne Wünsche: 7 Tage, höchstens 1 vegetarisch')
  ok(noAdjacentSameCuisine(s), 'ohne Wünsche: keine gleiche Küche hintereinander')
}

// 5) Wiederholungssperre: Gericht von vor 10 Tagen kommt nicht vor
{
  const base = suggestWeek(input({ cuisines: ['it', 'us'], kinds: ['fleisch'] }))
  const past = base.days[0].recipeId
  const plan: WeekPlan = { [addDaysIso(today, -10)]: { recipeId: past, servings: 2, status: 'cooked' } }
  const s = suggestWeek(input({ cuisines: ['it', 'us'], kinds: ['fleisch'] }, plan))
  ok(!s.days.some((d) => d.recipeId === past), `${past} (vor 10 Tagen gekocht) kommt nicht wieder`)
  // ausgelassene Einträge sperren nicht
  const skippedPlan: WeekPlan = { [addDaysIso(today, -10)]: { recipeId: past, servings: 2, status: 'skipped' } }
  const s3 = suggestWeek(input({ cuisines: ['it', 'us'], kinds: ['fleisch'] }, skippedPlan, { score: scoreFor({}) }))
  ok(s3.days.some((d) => d.recipeId === past), 'ausgelassenes Gericht ist nicht gesperrt')
}

// 6) Bereits Geplantes zählt für die Abdeckung
{
  const itDish = dinners.find((r) => r.cuisine === 'it' && !r.vegetarian && r.type === 'haupt')!
  const plan: WeekPlan = {}
  for (const d of days) if (d !== days[3] && d !== days[5]) plan[d] = { recipeId: dinners.find((r) => r.cuisine === 'de' && !r.vegetarian && !Object.values(plan).some((e) => e?.recipeId === r.id))!.id, servings: 2 }
  plan[days[3]] = { recipeId: itDish.id, servings: 2 }
  delete plan[days[4]]
  // frei: Mi (days[4]) und Do (days[5]); Di (days[3]) ist italienisch geplant
  const s = suggestWeek(input({ cuisines: ['it', 'us'], kinds: [] }, plan))
  ok(s.days.length === 2 && s.days[0].day === days[4] && s.days[1].day === days[5], `nur die 2 freien Tage werden gefüllt (${s.days.map((d) => d.day).join(',')})`)
  ok(recipesOf(s).some((r) => r.cuisine === 'us'), 'Amerikanisch kommt vor (Italienisch ist schon abgedeckt)')
  ok(RECIPE_BY_ID[s.days[0].recipeId].cuisine !== 'it', 'Tag nach dem geplanten Italiener ist nicht italienisch')
  ok(!s.days.some((d) => d.recipeId === itDish.id), 'geplantes Gericht der Woche wird nicht nochmal vorgeschlagen')
}

// 7) Mehr Küchen als freie Tage
{
  const plan: WeekPlan = {}
  for (let i = 0; i < 5; i++) plan[days[i]] = { recipeId: dinners.filter((r) => r.cuisine === 'de' && !r.vegetarian)[i].id, servings: 2 }
  const s = suggestWeek(input({ cuisines: ['it', 'as', 'gr', 'es'], kinds: [] }, plan))
  const cs = recipesOf(s).map((r) => r.cuisine)
  ok(s.days.length === 2 && cs[0] !== cs[1] && cs.every((c) => ['it', 'as', 'gr', 'es'].includes(c)), `2 Tage, 2 verschiedene gewählte Küchen (${cs.join(',')})`)
  ok(s.notes.some((n) => n.includes('nicht alle')), `Hinweis „nicht alle“ (${s.notes.join(' | ')})`)
}

// 8) Fisch + Veggie
{
  const s = suggestWeek(input({ cuisines: [], kinds: ['fisch', 'veggie'] }))
  const rs = recipesOf(s)
  ok(s.days.length === 7, '7 Tage gefüllt')
  ok(rs.some((r) => r.vegetarian) && rs.some((r) => mainProteinIsFish(r)), `mindestens 1 Veggie und 1 Fisch (${rs.filter((r) => r.vegetarian).length} veggie)`)
  ok(rs.every((r) => r.vegetarian || mainProteinIsFish(r)), 'nur Fisch oder Veggie')
  const only = suggestWeek(input({ cuisines: [], kinds: ['veggie'] }))
  ok(only.days.length === 7 && recipesOf(only).every((r) => r.vegetarian), 'nur Veggie → alle Tage vegetarisch')
  const meatVeg = suggestWeek(input({ cuisines: ['de'], kinds: ['fleisch', 'veggie'] }))
  ok(recipesOf(meatVeg).some((r) => r.vegetarian), 'Fleisch + Veggie → mindestens 1 vegetarisch')
}
function mainProteinIsFish(r: Recipe) { return wishKindsOf(r).includes('fisch') }

// 9) Lockerung: Spanische Pasta gibt es kaum
{
  const s = suggestWeek(input({ cuisines: ['es'], kinds: ['pasta'] }))
  ok(s.days.length === 7 && new Set(s.days.map((d) => d.recipeId)).size === 7, '7 verschiedene Gerichte trotz unerfüllbarem Wunsch')
  ok(s.notes.length >= 1, `Hinweis auf Lockerung (${s.notes.join(' | ')})`)
  // nur eine Küche → mehr Gerichte nötig, als es ohne Sperre gibt? Wiederholungssperre wird abgeschwächt
  const greek = dinners.filter((r) => r.cuisine === 'gr' && !r.vegetarian)
  const plan: WeekPlan = {}
  greek.forEach((r, i) => { plan[addDaysIso(today, -1 - i)] = { recipeId: r.id, servings: 2, status: 'cooked' } })
  const g = suggestWeek(input({ cuisines: ['gr'], kinds: [] }, plan))
  ok(g.days.length === 7 && recipesOf(g).filter((r) => r.cuisine === 'gr').length >= 5, `griechisch trotz Sperre (${recipesOf(g).filter((r) => r.cuisine === 'gr').length}× gr)`)
  ok(g.notes.length >= 1, `Hinweis auf abgeschwächte Sperre (${g.notes.join(' | ')})`)
}

// 9b) Lockerungen sind kumulativ: Hinweise nennen alles, was das gewählte Gericht wirklich bricht
{
  const allowed = dinners.filter((r) => r.cuisine === 'de' && r.type === 'haupt' && !r.vegetarian).slice(0, 7)
  const exclude = new Set(dinners.filter((r) => !allowed.includes(r)).map((r) => r.id))
  const plan: WeekPlan = {}
  allowed.forEach((r, i) => { plan[addDaysIso(today, -2 - i)] = { recipeId: r.id, servings: 2, status: 'cooked' } })
  const s = suggestWeek(input({ cuisines: ['gr'], kinds: ['pasta'] }, plan, { exclude }))
  ok(s.days.length === 7, `7 Tage gefüllt, obwohl nur gesperrte deutsche Gerichte übrig sind (${s.days.length})`)
  ok(s.notes.some((n) => n.startsWith('Nicht genug neue Gerichte')), 'Hinweis auf die Wiederholungssperre')
  ok(s.notes.some((n) => n.startsWith('Zu wenig passende Gerichte')), 'Hinweis auf die Art-Chips')
  ok(s.notes.some((n) => n.startsWith('Nicht genug Gerichte (Griechisch)')), 'Hinweis auf die Küchen-Chips')
  ok(s.notes.length === 3, `jeder Hinweis nur einmal (${s.notes.join(' | ')})`)
}

// 10) swapDay
{
  const inp = input({ cuisines: ['it', 'us'], kinds: ['fleisch'] })
  const s = suggestWeek(inp)
  const day = days[2]
  const old = s.days.find((d) => d.day === day)!.recipeId
  const tried = new Set([old])
  const t = swapDay(inp, s, day, tried)
  const neu = t.days.find((d) => d.day === day)!.recipeId
  ok(neu !== old && !tried.has(neu), `Tausch liefert ein anderes Gericht (${old} → ${neu})`)
  ok(t.days.every((d) => d.day === day || d.recipeId === s.days.find((x) => x.day === d.day)!.recipeId), 'übrige Tage unverändert')
  ok(!t.days.some((d) => d.day !== day && d.recipeId === neu), 'neues Gericht ist nicht schon in der Woche')
  tried.add(neu)
  const t2 = swapDay(inp, t, day, tried)
  const neu2 = t2.days.find((d) => d.day === day)!.recipeId
  ok(!tried.has(neu2), 'zweiter Tausch: wieder ein neues Gericht')
  // der Tausch hält die Abdeckung: einziger Amerikaner der Woche getauscht → wieder amerikanisch
  const plan: WeekPlan = {}
  for (let i = 0; i < 5; i++) plan[days[i]] = { recipeId: dinners.filter((r) => r.cuisine === 'de' && !r.vegetarian)[i].id, servings: 2 }
  const inp2 = input({ cuisines: ['it', 'us'], kinds: [] }, plan)
  const s2 = suggestWeek(inp2)
  const us = s2.days.find((d) => RECIPE_BY_ID[d.recipeId].cuisine === 'us')!
  const u = swapDay(inp2, s2, us.day, new Set([us.recipeId]))
  const after = u.days.find((d) => d.day === us.day)!.recipeId
  ok(after !== us.recipeId && RECIPE_BY_ID[after].cuisine === 'us', `Tausch des einzigen Amerikaners bleibt amerikanisch (${us.recipeId} → ${after})`)
}

// 11) defaultWish
{
  const empty = defaultWish({ plan: {}, today, cuisineAffinity: {}, kindAffinity: {} })
  ok(empty.cuisines.length >= 2, `leerer Plan: mindestens 2 Küchen (${empty.cuisines.join(',')})`)
  ok(empty.kinds.length === 0, 'ohne deutliches Muster keine Art vorgewählt')
  const plan: WeekPlan = {}
  let i = 1
  for (const c of ['de', 'it', 'as', 'gr', 'es'] as const) {
    for (const r of dinners.filter((x) => x.cuisine === c).slice(0, 2)) plan[addDaysIso(today, -i++)] = { recipeId: r.id, servings: 2, status: 'cooked' }
  }
  const usOld = dinners.find((r) => r.cuisine === 'us')!
  plan[addDaysIso(today, -30)] = { recipeId: usOld.id, servings: 2, status: 'cooked' }
  const w = defaultWish({ plan, today, cuisineAffinity: { de: 2, it: 1.5 }, kindAffinity: {} })
  ok(w.cuisines.includes('us'), `Amerikanisch (seit 4 Wochen nicht dran) ist vorgewählt (${w.cuisines.join(',')})`)
  ok(w.cuisines.includes('de'), 'gelernte Lieblingsküche ist vorgewählt')
  const k = defaultWish({ plan, today, cuisineAffinity: {}, kindAffinity: { fleisch: 3, pasta: 0.2 } })
  ok(k.kinds.join() === 'fleisch', `deutliches Muster → Art vorgewählt (${k.kinds.join(',')})`)
  const v = defaultWish({ plan, today, cuisineAffinity: {}, kindAffinity: { veggie: 3 } })
  ok(!(v.kinds.length === 1 && v.kinds[0] === 'veggie'), 'nie nur „Veggie“ vorgewählt')
}

// 12) applySuggestion: schreibt nur noch freie Tage
{
  const s = suggestWeek(input({ cuisines: ['it'], kinds: [] }))
  const tapa = Object.values(RECIPE_BY_ID).find((r) => r.kind === 'tapas' && r.tapas !== 'sauce')!
  // inzwischen belegt: Tag 2 (Abendessen), Tag 3 (Tapas-Abend); Tag 0 ist vergangen, wenn heute = Tag 1
  const st = { plan: { [days[2]]: { recipeId: 'rinderrouladen', servings: 2 } } as WeekPlan }
  const bake: BakePlan = { [days[3]]: [{ recipeId: tapa.id, amount: 1 }] }
  const r = applySuggestion(st as never, s, 2, bake, days[1])
  ok(r.plan[days[2]].recipeId === 'rinderrouladen', 'applySuggestion überschreibt keinen belegten Tag')
  ok(!r.plan[days[3]] && !r.plan[days[0]], 'kein Eintrag auf Tapas-Abend und vergangenem Tag')
  ok(r.written.join() === [days[1], days[4], days[5], days[6]].join(), `written = nur freie Tage (${r.written.join(',')})`)
  ok(r.written.every((d) => r.plan[d].recipeId === s.days.find((x) => x.day === d)!.recipeId && r.plan[d].servings === 2), 'Einträge entsprechen dem Vorschlag, mit Portionen')
  ok(!st.plan[days[1]], 'Eingabe-Plan bleibt unverändert')
}

// 13) Abwechslung: ohne Wunsch nicht nur zwei Küchen im Wechsel, höchstens 2× Pasta; bei 3 Küchen keine öfter als 3×
{
  const count = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())
  const free = suggestWeek(input({ cuisines: [], kinds: [] }))
  const rf = recipesOf(free)
  ok(rf.length === 7 && new Set(rf.map((r) => r.cuisine)).size >= 3, `ohne Wunsch mindestens 3 Küchen (${rf.map((r) => r.cuisine).join(' ')})`)
  ok(rf.filter((r) => r.type === 'pasta').length <= 2, `ohne Wunsch höchstens 2× Pasta (${rf.map((r) => r.type).join(' ')})`)
  const three = recipesOf(suggestWeek(input({ cuisines: ['it', 'us', 'de'], kinds: [] })))
  ok(Math.max(...count(three.map((r) => r.cuisine)).values()) <= 3, `3 Küchen: keine öfter als 3× (${three.map((r) => r.cuisine).join(' ')})`)
  ok(three.filter((r) => r.type === 'pasta').length <= 2, '3 Küchen: höchstens 2× Pasta')
  const onlyPasta = recipesOf(suggestWeek(input({ cuisines: [], kinds: ['pasta'] })))
  ok(onlyPasta.filter((r) => r.type === 'pasta').length >= 5, `nur „Pasta“ gewünscht: Pasta-Grenze gilt nicht (${onlyPasta.filter((r) => r.type === 'pasta').length}×)`)
}

// 14) Ranking je Zieltag (makeWeekScore): Frische, schon Vorgeschlagenes, Vorrat
{
  const base = { plan: {} as WeekPlan, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today }
  const taste = buildModel(base)
  const ws = (leftovers: PantryLot[] = [], rotation: Partial<Record<Cuisine, number>> = {}) => makeWeekScore({
    days, today, plan: {}, leftovers, servings: 2, prices: {}, lastSeen: new Map(), jitter: new Map(), taste, others: [], rotation,
  })
  const fish = dinners.find((r) => r.id === 'merluza-en-salsa-verde')!
  const score = ws()
  ok(score(fish, days[6], []) < score(fish, days[0], []), `Fisch am Freitag hinter Fisch am Samstag (Frische: ${score(fish, days[6], []).toFixed(1)} < ${score(fish, days[0], []).toFixed(1)})`)
  const p2 = dinners.filter((r) => r.type === 'pasta' && r.cuisine === 'it')
  ok(score(p2[0], days[2], [p2[1], p2[2]]) < score(p2[0], days[2], []), 'schon vorgeschlagene Pasta/Italienisch senkt das Ranking')
  const rot = ws([], { us: 3 })
  const us = dinners.filter((r) => r.cuisine === 'us')
  ok(rot(us[0], days[3], [us[1]]) < rot(us[0], days[3], []), 'Rotationsbonus nur, bis die Küche einmal in der Woche vorkommt')
  // Vorrat: ein schon vorgeschlagenes Gericht verbraucht das Hackfleisch
  const hack = [RECIPE_BY_ID['frikadellen'], RECIPE_BY_ID['kohlrouladen']]
  const lots: PantryLot[] = [{ id: 'h1', name: 'Hackfleisch gemischt', amount: 500, unit: 'g', expires: addDaysIso(today, 3) }]
  const pv = ws(lots)
  ok(pv(hack[0], days[2], [hack[1]]) < pv(hack[0], days[2], []), 'Vorrat: Hackfleisch zählt nur einmal für die Woche')
}

if (fails) { console.error(`${fails} Test(s) fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests OK')

// Rotation reihum: bei mehreren nie geplanten Küchen wechselt die vorbelegte Rotations-Küche von Woche zu Woche
{
  const { defaultWish: dw } = await import('../src/weekSuggest')
  const picks = new Set<string>()
  for (let w = 0; w < 6; w++) {
    const d = new Date(Date.UTC(2026, 11, 12 + w * 7)).toISOString().slice(0, 10)
    const wish = dw({ plan: {}, today: d, cuisineAffinity: {}, kindAffinity: {} })
    picks.add(wish.cuisines.join(','))
  }
  if (picks.size < 3) { console.log('✗ Rotation wechselt nicht über die Wochen', [...picks]); process.exitCode = 1 } else console.log('✓ Rotation wechselt über die Wochen', [...picks].join(' | '))
}
