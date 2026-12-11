// Logiktest „Frühstück vorschlagen“:  npx vite-node scripts/test-bfsuggest.ts
import { BREAKFASTS, RECIPE_BY_ID, WEEKEND_BREAKFASTS } from '../src/data/recipes'
import { addDaysIso } from '../src/kitchen'
import { assignBreakfasts } from '../src/breakfast'
import { isAvoided } from '../src/avoid'
import { buildModel, bfWishAffinity, preference } from '../src/learning'
import { sanitize } from '../src/store'
import { wefrOn } from '../src/weekendBreakfast'
import { sanitizeBfWishLog } from '../src/syncLocal'
import { docOf, extract, personFrom } from '../src/sync'
import {
  addWorkBreakfast, applyBfSuggestion, bfBlockedIds, canAddWork, bfOpenSlots, bfWishDelta, bfWishKeysOf, defaultBfWish, learnedPrepCount, suggestBreakfast, swapBreakfast,
  type BfSuggestInput, type BfSuggestion, type BfWish, type BfWishKey,
} from '../src/breakfastSuggest'
import type { Recipe, WeekPlan } from '../src/types'

let fails = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++ }

// Woche Sa 12.12. – Fr 18.12.2026, heute = Samstag, Prep-Sonntag 13.12.
const days = Array.from({ length: 7 }, (_, i) => addDaysIso('2026-12-12', i))
const [SA, SO] = days
const today = SA
const keysOf = (id: string) => bfWishKeysOf(RECIPE_BY_ID[id])
const has = (id: string, k: BfWishKey) => keysOf(id).includes(k)
const taste = (id: string) => (has(id, 'suess') ? 'suess' : 'herzhaft')

/** deterministisches Ranking ohne Vorrat: leicht nach Id gestreut, damit nicht nur der Gleichstand entscheidet */
const spread = (r: Recipe) => (r.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0) % 7) / 2
const input = (wish: BfWishKey[] = [], extra: Partial<BfSuggestInput> = {}): BfSuggestInput => ({
  days, today, prepDay: SO, currentPicks: [], weekendPlanned: {}, wish: { keys: wish }, prepCount: 2,
  scoreWork: spread, scoreWeekend: (r) => spread(r), blocked: new Set(), avoid: () => false, ...extra,
})
const ids = (s: BfSuggestion) => [...s.work.map((w) => w.recipeId), ...s.weekend.map((w) => w.recipeId)]

// ───── Merkmale der Frühstücke (Chip-Zuordnung) ─────
{
  ok(has('oats-apfel-zimt', 'suess') && has('oats-apfel-zimt', 'kalt') && !has('oats-apfel-zimt', 'warm'), 'Overnight Oats: süß, kalt')
  ok(has('shakshuka-glas', 'herzhaft') && has('shakshuka-glas', 'warm') && has('shakshuka-glas', 'ei'), 'Shakshuka im Glas: herzhaft (Typ „warm“ nach Zutaten), warm, mit Ei')
  ok(has('baked-oats-apfel', 'suess') && has('baked-oats-apfel', 'ofen') && !has('baked-oats-apfel', 'ei'), 'Baked Oats: süß, Ofen, Ei nur als Bindung → nicht „Mit Ei“')
  ok(has('milchreis-pflaumen', 'suess') && has('milchreis-pflaumen', 'warm') && has('milchreis-pflaumen', 'kalt'), 'Milchreis: süß, warm oder kalt')
  ok(has('wrap-ruehrei-schinken', 'schnell') && !has('oats-beeren', 'schnell'), 'Morgens in 5 Min. = quick')
  ok(has('eiermuffins-schinken', 'ofen') && has('eiermuffins-schinken', 'ei'), 'Eiermuffins: Ofen, mit Ei')
  ok(has('burrito', 'warm') && !has('burrito', 'kalt'), 'Burrito: nur warm (Mikrowelle)')
  ok(WEEKEND_BREAKFASTS.every((r) => { const k = bfWishKeysOf(r); return !k.includes('warm') && !k.includes('kalt') && !k.includes('schnell') && k.includes(r.wefr === 'herzhaft' ? 'herzhaft' : 'suess') }), 'Sa/So: nur süß/herzhaft (aus wefr), Ei, Ofen')
  ok(has('wefr-shakshuka', 'ei') && !has('wefr-pancakes', 'ei'), 'Sa/So: Shakshuka mit Ei, Pancakes nicht')
  ok(BREAKFASTS.every((r) => { const k = bfWishKeysOf(r); return (k.includes('suess') !== k.includes('herzhaft')) && (k.includes('warm') || k.includes('kalt')) }), 'jedes Arbeitsfrühstück: genau ein Geschmack, mindestens warm oder kalt')
}

// ───── Grundfall ohne Chips: 2 Arbeitsfrühstücke unterschiedlich, Sa/So unterschiedlich ─────
{
  const s = suggestBreakfast(input())
  ok(s.work.length === 2 && s.weekend.length === 2, `2 Arbeitsfrühstücke + Sa/So (${s.work.length}/${s.weekend.length})`)
  ok(taste(s.work[0].recipeId) !== taste(s.work[1].recipeId), `ohne Chips: einmal süß, einmal herzhaft (${s.work.map((w) => w.recipeId).join(', ')})`)
  ok(s.weekend[0].day === SA && s.weekend[1].day === SO, 'Sa und So in Datumsreihenfolge')
  ok(RECIPE_BY_ID[s.weekend[0].recipeId].wefr !== RECIPE_BY_ID[s.weekend[1].recipeId].wefr, 'Sa/So: nicht beide süß bzw. herzhaft')
  ok(s.work.every((w) => !!RECIPE_BY_ID[w.recipeId].breakfast) && s.weekend.every((w) => RECIPE_BY_ID[w.recipeId].kind === 'fruehstueck'), 'Arbeit = Meal-Prep, Sa/So = Wochenend-Frühstück')
  ok(s.notes.length === 0, 'keine Hinweise ohne Lockerung')
  ok([...s.work, ...s.weekend].every((w) => w.reason.length > 0), 'jeder Vorschlag mit Begründung')
  ok(JSON.stringify(suggestBreakfast(input())) === JSON.stringify(s), 'deterministisch')
  const one = suggestBreakfast(input([], { prepCount: 1 }))
  ok(one.work.length === 1, 'prepCount 1 → ein Arbeitsfrühstück')
  // „＋ Zweites Frühstück“: gelernte 1 bleibt in der Vorschau änderbar
  const in1 = input([], { prepCount: 1 })
  ok(canAddWork(in1, one), '＋ Zweites Frühstück angeboten (prepCount 1, genug Arbeitstage)')
  const two = addWorkBreakfast(in1, one)
  ok(two.work.length === 2 && two.work[0].recipeId === one.work[0].recipeId && two.work[1].recipeId !== one.work[0].recipeId, 'zweites kommt dazu, erstes bleibt')
  ok(taste(two.work[0].recipeId) !== taste(two.work[1].recipeId), 'zweites zur Abwechslung im anderen Geschmack')
  ok(!canAddWork(in1, two), 'mit zwei kein ＋ mehr')
  ok(!canAddWork(input(), suggestBreakfast(input())), 'prepCount 2: kein ＋')
  ok(!canAddWork({ ...in1, today: days[6] }, one), 'nur noch ein Arbeitstag: kein ＋')
}

// ───── Chips: Geschmack/Temperatur filtern, Extras mindestens einmal ─────
{
  const s = suggestBreakfast(input(['herzhaft', 'ei']))
  ok(s.work.length === 2 && s.work.every((w) => has(w.recipeId, 'herzhaft')), `Herzhaft filtert jedes Arbeitsfrühstück (${s.work.map((w) => w.recipeId).join(', ')})`)
  ok(s.work.some((w) => has(w.recipeId, 'ei')), 'Mit Ei: mindestens ein Arbeitsfrühstück mit Ei')
  ok(s.weekend.every((w) => has(w.recipeId, 'herzhaft')) && s.weekend.some((w) => has(w.recipeId, 'ei')), 'Sa/So: herzhaft, mindestens einmal mit Ei')
  ok(s.notes.length === 0, 'genug passende → kein Hinweis')
  const egg = suggestBreakfast(input(['ei']))
  ok(egg.work.some((w) => has(w.recipeId, 'ei')) && egg.weekend.some((w) => has(w.recipeId, 'ei')), `nur „Mit Ei“: Arbeit und Wochenende je mindestens einmal (${ids(egg).join(', ')})`)
  ok(taste(egg.work[0].recipeId) !== taste(egg.work[1].recipeId), 'nur „Mit Ei“: Arbeit trotzdem einmal süß, einmal herzhaft')
  ok(RECIPE_BY_ID[egg.weekend[0].recipeId].wefr !== RECIPE_BY_ID[egg.weekend[1].recipeId].wefr, 'nur „Mit Ei“: Sa/So nicht beide gleich')
  const w = suggestBreakfast(input(['warm', 'schnell']))
  ok(w.work.every((x) => has(x.recipeId, 'warm')) && w.work.some((x) => has(x.recipeId, 'schnell')), `Warm filtert, 5 Min. mindestens einmal (${w.work.map((x) => x.recipeId).join(', ')})`)
  ok(w.weekend.length === 2 && w.notes.length === 0, 'Warm/5 Min. gelten nicht für Sa/So (kein Hinweis)')
  const both = suggestBreakfast(input(['suess', 'herzhaft']))
  ok(taste(both.work[0].recipeId) !== taste(both.work[1].recipeId), 'Süß + Herzhaft: beide Geschmäcker abgedeckt')
  const ofen = suggestBreakfast(input(['ofen']))
  ok((ofen.work.some((x) => has(x.recipeId, 'ofen')) && ofen.weekend.some((x) => has(x.recipeId, 'ofen'))) || ofen.notes.length > 0, 'Aus dem Ofen: mindestens einmal oder mit Hinweis')
  const one = suggestBreakfast(input(['ei', 'schnell'], { prepCount: 1 }))
  ok(one.work.length === 1 && (keysOf(one.work[0].recipeId).filter((k) => k === 'ei' || k === 'schnell').length === 2 || one.notes.length > 0), 'ein Platz, zwei Extras: beide oder Hinweis')
}

// ───── Lockerung mit Hinweis ─────
{
  const s = suggestBreakfast(input(['suess', 'ei']))
  ok(s.work.length === 2 && s.weekend.length === 2, 'Süß + Mit Ei (gibt es nicht): trotzdem alles gefüllt')
  ok(s.work.every((w) => has(w.recipeId, 'suess')), 'Lockerung zuerst bei den Extras: Süß bleibt')
  ok(s.notes.some((n) => n.includes('„Mit Ei“')), `Hinweis nennt den gelockerten Chip (${s.notes.join(' / ')})`)
  const all = new Set([...BREAKFASTS, ...WEEKEND_BREAKFASTS].map((r) => r.id))
  const b = suggestBreakfast(input([], { blocked: all }))
  ok(b.work.length === 2 && b.weekend.length === 2, 'alles gesperrt → trotzdem gefüllt')
  ok(b.notes.some((n) => n.includes('vor Kurzem')), `Hinweis bei gelockerter Sperre (${b.notes.join(' / ')})`)
}

// ───── Vorwoche gesperrt ─────
{
  const first = suggestBreakfast(input())
  const picks = { [addDaysIso(SA, -7)]: first.work.map((w) => w.recipeId) }
  const bakePlan = { [addDaysIso(SA, -6)]: [{ recipeId: first.weekend[0].recipeId, amount: 1 }], [addDaysIso(SA, -30)]: [{ recipeId: first.weekend[1].recipeId, amount: 1 }] }
  const blocked = bfBlockedIds({ weekKey: SA, picks, bakePlan, baked: [] })
  ok(first.work.every((w) => blocked.has(w.recipeId)) && blocked.has(first.weekend[0].recipeId) && !blocked.has(first.weekend[1].recipeId), 'gesperrt: Picks der Vorwoche + Sa/So der letzten 21 Tage (älteres nicht)')
  const skipped = bfBlockedIds({ weekKey: SA, picks: {}, bakePlan: { [addDaysIso(SA, -6)]: [{ recipeId: first.weekend[0].recipeId, amount: 1, status: 'skipped' }] } })
  ok(!skipped.has(first.weekend[0].recipeId), '„nicht gemacht“ sperrt nicht')
  const s = suggestBreakfast(input([], { blocked }))
  ok(s.work.every((w) => !blocked.has(w.recipeId)) && s.weekend.every((w) => !blocked.has(w.recipeId)), 'gesperrte kommen nicht vor')
  ok(s.notes.length === 0, 'genug andere → kein Hinweis')
}

// ───── Gemiedene Zutat nie ─────
{
  const list = ['Ei']
  const avoid = (r: Recipe) => isAvoided(r, list)
  const s = suggestBreakfast(input([], { avoid }))
  ok(ids(s).every((id) => !isAvoided(RECIPE_BY_ID[id], list)), `„Esse ich nicht: Ei“: kein betroffenes Frühstück (${ids(s).join(', ')})`)
  const e = suggestBreakfast(input(['ei'], { avoid }))
  ok(ids(e).every((id) => !isAvoided(RECIPE_BY_ID[id], list)), 'auch mit Chip „Mit Ei“: Meiden wird nie gelockert')
  const salmon = (r: Recipe) => isAvoided(r, ['Lachs'])
  ok(ids(suggestBreakfast(input(['herzhaft'], { avoid: salmon }))).every((id) => !salmon(RECIPE_BY_ID[id])), 'Lachs gemieden → kein Lachs')
  // Tausch hält sich ebenfalls dran
  let cur = s
  const tried = new Set<string>()
  for (let i = 0; i < 15; i++) {
    tried.add(cur.work[0].recipeId)
    cur = swapBreakfast(input([], { avoid }), cur, 'work', 0, tried)
  }
  ok(ids(cur).every((id) => !isAvoided(RECIPE_BY_ID[id], list)), 'auch nach mehrfachem Tauschen nichts Gemiedenes')
}

// ───── Nur Fehlendes: schon gewählte Picks, geplantes Sa/So ─────
{
  const s = suggestBreakfast(input([], { currentPicks: ['oats-apfel-zimt'], weekendPlanned: { [SA]: 'wefr-shakshuka' } }))
  ok(s.work.length === 1 && s.work[0].recipeId !== 'oats-apfel-zimt', 'ein Pick schon da → nur noch einer')
  ok(taste(s.work[0].recipeId) === 'herzhaft', 'und zwar anders als der schon gewählte (süß → herzhaft)')
  ok(s.weekend.length === 1 && s.weekend[0].day === SO, 'Samstag geplant → nur Sonntag')
  ok(RECIPE_BY_ID[s.weekend[0].recipeId].wefr === 'suess', 'Sonntag süß zum herzhaften Samstag')
  ok(/Samstag/.test(s.weekend[0].reason), `Begründung nennt den Samstag (${s.weekend[0].reason})`)
  const full = suggestBreakfast(input([], { currentPicks: ['oats-apfel-zimt', 'burrito'], weekendPlanned: { [SA]: 'wefr-shakshuka', [SO]: 'wefr-pancakes' } }))
  ok(full.work.length === 0 && full.weekend.length === 0, 'alles belegt → nichts vorzuschlagen')
}

// ───── Später Einstieg ─────
{
  const wed = days[4]
  const late = suggestBreakfast(input([], { today: wed, prepDay: wed }))
  ok(late.work.length === 2 && late.weekend.length === 0, 'Mittwoch, Prep heute: Do+Fr offen → 2 Arbeitsfrühstücke, Sa/So vorbei')
  const thu = days[5]
  ok(suggestBreakfast(input([], { today: thu, prepDay: thu })).work.length === 1, 'Donnerstag, Prep heute: nur Fr übrig → 1')
  const fri = days[6]
  ok(suggestBreakfast(input([], { today: fri, prepDay: fri })).work.length === 0, 'Freitag, Prep heute: kein Arbeitstag mehr → keins')
}

// ───── Tauschen ─────
{
  const s = suggestBreakfast(input())
  const t = swapBreakfast(input(), s, 'work', 0, new Set())
  ok(t.work[0].recipeId !== s.work[0].recipeId && t.work[1].recipeId === s.work[1].recipeId, 'Tausch Arbeit #1: neues Frühstück, #2 bleibt')
  ok(t.work[0].recipeId !== t.work[1].recipeId, 'Tausch: keine Doppelten')
  ok(JSON.stringify(t.weekend) === JSON.stringify(s.weekend), 'Tausch Arbeit lässt Sa/So unverändert')
  const tried = new Set([s.work[0].recipeId, t.work[0].recipeId])
  const t2 = swapBreakfast(input(), t, 'work', 0, tried)
  ok(!tried.has(t2.work[0].recipeId), 'Tausch nimmt nichts schon Probiertes')
  const w = swapBreakfast(input(), s, SO, 0, new Set())
  ok(w.weekend[1].recipeId !== s.weekend[1].recipeId && w.weekend[0].recipeId === s.weekend[0].recipeId, 'Tausch Sonntag: neues Frühstück, Samstag bleibt')
  ok(RECIPE_BY_ID[w.weekend[1].recipeId].wefr !== RECIPE_BY_ID[w.weekend[0].recipeId].wefr, 'Tausch Sonntag: weiter anders als Samstag')
  // Platz nach ✕ wieder füllen: Tag ohne Eintrag
  const gone: BfSuggestion = { ...s, weekend: s.weekend.filter((x) => x.day !== SO) }
  const back = swapBreakfast(input(), gone, SO, 0, new Set())
  ok(back.weekend.length === 2 && back.weekend[1].day === SO, 'Tausch auf leerem Sa/So-Platz füllt ihn wieder')
  ok(swapBreakfast(input(), s, 'work', 5, new Set()) === s, 'Tausch mit ungültigem Index ändert nichts')
}

// ───── Prep-Anzahl gelernt ─────
{
  const wk = (n: number) => addDaysIso(SA, -7 * n)
  ok(learnedPrepCount({}, today) === 2, 'ohne Daten: 2')
  ok(learnedPrepCount({ [wk(1)]: ['a'], [wk(2)]: ['b'], [wk(3)]: ['c', 'd'] }, today) === 1, 'überwiegend ein Pick → 1')
  ok(learnedPrepCount({ [wk(1)]: ['a'], [wk(2)]: ['b', 'c'] }, today) === 2, 'gleich oft → 2')
  ok(learnedPrepCount({ [SA]: ['a'], [wk(1)]: ['b', 'c'] }, today) === 2, 'laufende Woche zählt nicht')
  ok(learnedPrepCount({ [wk(10)]: ['a'], [wk(11)]: ['b'], [wk(1)]: ['c', 'd'] }, today) === 2, 'nur die letzten 8 Wochen')
}

// ───── Lernen: Chips nur als Abweichung, Tausch als leichtes Minus ─────
{
  const base = { plan: {} as WeekPlan, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today }
  const m = buildModel(base)
  const initial: BfWish = { keys: ['suess'] }
  const d0 = bfWishDelta(initial, initial)
  ok(d0.on.length === 0 && d0.off.length === 0, 'unveränderte Vorbelegung → keine Abweichung')
  const empty = sanitizeBfWishLog([{ week: SA, ...d0 }])
  ok(empty.length === 0, 'leere Abweichung wird nicht gespeichert')
  ok(JSON.stringify(bfWishAffinity(m, empty)) === JSON.stringify(bfWishAffinity(m, [])), 'unveränderte Vorbelegung ändert die Affinität nicht')
  const d1 = bfWishDelta(initial, { keys: ['herzhaft', 'ei'] })
  ok(d1.on.join() === 'herzhaft,ei' && d1.off.join() === 'suess', 'Abweichung: zugeschaltet/abgewählt')
  const log = sanitizeBfWishLog([0, 1, 2].map((i) => ({ week: addDaysIso(SA, -7 * i), on: ['ei', 'kaputt'], off: ['suess'] })))
  ok(log.length === 3 && log.every((e) => e.on.join() === 'ei'), 'Verlauf: kaputte Werte verworfen')
  const a0 = bfWishAffinity(m, [])
  const a1 = bfWishAffinity(m, log)
  ok((a1.ei ?? 0) > (a0.ei ?? 0) && (a1.suess ?? 0) < (a0.suess ?? 0), `Chips verschieben die Affinität (ei ${(a0.ei ?? 0).toFixed(2)} → ${(a1.ei ?? 0).toFixed(2)})`)
  ok(defaultBfWish({ affinity: a1 }).keys.includes('ei') && !defaultBfWish({ affinity: a0 }).keys.length, 'Vorbelegung: „Mit Ei“ nach dreimal zugeschaltet, ohne Daten nichts')
  ok(defaultBfWish({ affinity: { suess: 2, herzhaft: 1.5, ei: 1.2 } }).keys.join() === 'suess,herzhaft', 'Vorbelegung: höchstens 2, die stärksten')
  // Bewertung prägt die Chip-Affinität; bloßes Wählen/Vorbereiten/Einplanen nicht (Modell mit `noTakes`)
  const picks = Object.fromEntries([1, 2, 3, 4].map((i) => [addDaysIso(SA, -7 * i), ['shakshuka-glas', 'savory-oats']]))
  const preps = [1, 2, 3, 4].map((i) => ({ date: addDaysIso(SA, -7 * i + 1), recipeId: 'shakshuka-glas' }))
  const wePlan = Object.fromEntries([1, 2, 3].map((i) => [addDaysIso(SA, -7 * i), [{ recipeId: 'wefr-shakshuka', amount: 1 }]]))
  const ratings = Object.fromEntries([1, 2, 3, 4].map((i) => [`${addDaysIso(SA, -7 * i + 1)}:shakshuka-glas`, 'up' as const]))
  const liked = buildModel({ ...base, breakfastPicks: picks, bfRatings: ratings, noTakes: true })
  const al = bfWishAffinity(liked, [])
  ok((al.herzhaft ?? 0) > (al.suess ?? 0) && (al.ei ?? 0) > 0, `herzhafte Eier-Frühstücke gut bewertet → Herzhaft/Mit Ei vorn (h ${(al.herzhaft ?? 0).toFixed(2)}, ei ${(al.ei ?? 0).toFixed(2)})`)
  const plain = buildModel({ ...base, breakfastPicks: picks, bfPrepped: preps, bakePlan: wePlan, noTakes: true })
  ok(JSON.stringify(bfWishAffinity(plain, [])) === JSON.stringify(bfWishAffinity(m, [])), 'dieselben Picks/Preps/Sa-So ohne Bewertung → Chip-Affinität unverändert (übernommene Vorschläge bestätigen sich nicht selbst)')
  ok(preference(buildModel({ ...base, breakfastPicks: picks }), RECIPE_BY_ID['shakshuka-glas']).score > preference(m, RECIPE_BY_ID['shakshuka-glas']).score, 'fürs Ranking zählt Wählen weiter (ohne `noTakes`)')
  // Tausch = leichtes Minus aufs Frühstück
  const r = RECIPE_BY_ID['oats-beeren']
  const neutral = preference(m, r).score
  const swapped = preference(buildModel({ ...base, bfSwaps: [{ day: addDaysIso(SA, -2), id: r.id }] }), r).score
  ok(swapped < neutral, `Frühstücks-Tausch senkt die Vorliebe leicht (${neutral.toFixed(2)} → ${swapped.toFixed(2)})`)
}

// ───── Speichern & Abgleich: eigenes Profil im person-Dokument ─────
{
  const s = sanitize({
    bfWishLog: [{ week: SA, on: ['ei'], off: ['suess'] }, { week: 'x', on: ['ei'], off: [] }, null],
    bfSwaps: [{ day: SO, id: 'oats-beeren' }, { day: SO, id: 'oats-beeren' }, { day: 'kaputt', id: 'x' }],
  })
  ok(s.bfWishLog.length === 1 && s.bfSwaps.length === 1, 'Laden: kaputte/doppelte Einträge verworfen')
  ok(sanitize({}).bfWishLog.length === 0 && sanitize({}).bfSwaps.length === 0, 'alter Stand ohne Felder → leere Listen')
  const many = sanitize({ bfWishLog: Array.from({ length: 40 }, (_, i) => ({ week: addDaysIso('2026-01-03', 7 * i), on: ['ei'], off: [] })), bfSwaps: Array.from({ length: 80 }, (_, i) => ({ day: addDaysIso('2026-01-01', i), id: 'oats-beeren' })) })
  ok(many.bfWishLog.length === 26 && many.bfSwaps.length === 60, 'höchstens 26 Wochen bzw. 60 Tausche')
  const ex = extract(s)
  ok(JSON.stringify(ex[`bwish:${SA}`]) === JSON.stringify({ on: ['ei'], off: ['suess'] }) && ex[`bswap:${SO}|oats-beeren`] === 1, 'Abgleich: bwish:<Woche> und bswap:<Tag>|<Id>')
  ok(docOf(`bwish:${SA}`, 'Marc') === 'person:Marc' && docOf(`bswap:${SO}|oats-beeren`, 'Marc') === 'person:Marc', 'Abgleich: im Personen-Dokument, nicht im Haushalt')
  const p = personFrom(ex)
  ok(p.bfWishLog.length === 1 && p.bfWishLog[0].on.join() === 'ei' && p.bfWishLog[0].off.join() === 'suess' && p.bfSwaps.length === 1, 'Personen-Dokument lesen: Wünsche und Tausch zurück')
}

// ───── Übernehmen: nur Unbelegtes, nichts Paralleles überschreiben ─────
{
  const sug = suggestBreakfast(input())
  const o = { days, today, weekKey: SA, prepDay: SO, late: false }
  const s0 = sanitize({})
  const r0 = applyBfSuggestion(s0, sug, o)
  ok(JSON.stringify(r0.state.breakfastPicks[SA]) === JSON.stringify(sug.work.map((w) => w.recipeId)) && r0.work.length === 2, 'Übernehmen: Arbeitsfrühstücke gewählt')
  ok(Object.keys(r0.state.breakfast).length > 0 && Object.keys(r0.state.breakfast).length === Object.keys(assignBreakfasts(sug.work.map((w) => w.recipeId), days, SO).days).length && r0.state.prepDays[SA] === SO, 'Übernehmen: Mo–Fr verteilt, Prep-Tag gemerkt')
  ok(r0.weekend.length === 2 && sug.weekend.every((w) => wefrOn(r0.state.bakePlan, w.day)?.recipe.id === w.recipeId), 'Übernehmen: Sa und So im Backplan')
  // parallel (z. B. Lisa): Picks und Samstag schon belegt
  const other = BREAKFASTS.map((r) => r.id).filter((id) => !sug.work.some((w) => w.recipeId === id)).slice(0, 2)
  const mine = WEEKEND_BREAKFASTS.find((r) => r.id !== sug.weekend[0].recipeId && r.id !== sug.weekend[1].recipeId)!
  const par = { ...s0, breakfastPicks: { [SA]: other }, bakePlan: { [SA]: [{ recipeId: mine.id, amount: 1 }] } }
  const r1 = applyBfSuggestion(par, sug, o)
  ok(JSON.stringify(r1.state.breakfastPicks[SA]) === JSON.stringify(other) && r1.work.length === 0, 'parallel gewählte Arbeitsfrühstücke bleiben (kein Ergänzen über zwei)')
  ok(wefrOn(r1.state.bakePlan, SA)?.recipe.id === mine.id && r1.weekend.join() === SO, 'parallel gesetzter Samstag bleibt, nur Sonntag ergänzt')
  // ein Pick vorhanden: ergänzt höchstens bis zwei, behält den Prep-Tag
  const one = { ...s0, breakfastPicks: { [SA]: [other[0]] }, prepDays: { [SA]: addDaysIso(SA, 2) } }
  const r2 = applyBfSuggestion(one, sug, o)
  ok(r2.state.breakfastPicks[SA].length === 2 && r2.state.breakfastPicks[SA][0] === other[0] && r2.state.prepDays[SA] === addDaysIso(SA, 2), 'ein Pick vorhanden: eins ergänzt, Prep-Tag bleibt')
  // später Einstieg: Prep heute, prepLate gemerkt
  const late = applyBfSuggestion(s0, sug, { ...o, prepDay: SA, late: true })
  ok(late.state.prepDays[SA] === SA && late.state.prepLate.includes(SA), 'später Einstieg: Prep heute, als prepLate gemerkt')
  // nichts offen → Zustand unverändert
  const full = applyBfSuggestion(r0.state, sug, o)
  ok(full.state === r0.state && !full.work.length && !full.weekend.length, 'nichts mehr frei → nichts geschrieben')
  ok(bfOpenSlots({ days, today, prepDay: SO, currentPicks: [], weekendPlanned: {}, prepCount: 2 }).work === 2 && bfOpenSlots({ days, today, prepDay: SO, currentPicks: other, weekendPlanned: { [SA]: 'x', [SO]: 'y' }, prepCount: 2 }).weekend.length === 0, 'offene Plätze: Zählung')
}

console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : '\nAlle Tests OK')
if (fails) process.exit(1)
