// Logiktest Kochmodus (Zutaten je Schritt):  npx vite-node scripts/test-cook.ts
import { BASICS, BREAKFASTS, RECIPE_BY_ID, RECIPES } from '../src/data/recipes'
import { SIDES } from '../src/data/beilagen'
import { ingredientsForStep, unmatched } from '../src/cookSteps'
import { clearCookSteps, cookKey, loadCookSteps, saveCookSteps, type KV } from '../src/cookProgress'
import { type SideChoice, choiceKey, composeEntry } from '../src/sides'
import { leadText, portionHint, stepSections } from '../src/stepBlocks'
import type { Ingredient, Recipe } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const names = (r: Recipe, step: number) => ingredientsForStep(r, step).map((i) => i.name)

// Beispiele aus der Aufgabe
ok(names(RECIPE_BY_ID['carbonara'], 0).includes('Guanciale'), 'Carbonara Schritt 1 enthält Guanciale')

const frikadellen = RECIPE_BY_ID['frikadellen']
const frikaSteps = frikadellen.steps.map((_, i) => names(frikadellen, i))
ok(frikaSteps.some((s) => s.includes('Hackfleisch gemischt')), 'Frikadellen: Hackfleisch gemischt liegt in einem Schritt')
ok(frikaSteps.some((s) => s.includes('Zwiebel')), 'Frikadellen: Zwiebel liegt in einem Schritt')

const puffer = RECIPE_BY_ID['kartoffelpuffer']
ok(names(puffer, 0).includes('Kartoffeln mehligkochend'), 'Kartoffelpuffer Schritt 1 enthält Kartoffeln mehligkochend')
ok(names(puffer, 0).includes('Zwiebel'), 'Kartoffelpuffer Schritt 1 enthält Zwiebel')

// Kein Schritt lässt offen, worin und wie lange Brot, Brötchen, Nudeln oder Pilze einweichen
const SOAK = /(Brot|brot|Brötchen|Paniermehl|Steinpilze|Mu-Err|nudeln|Nudeln|Rosinen)[^.]*\beinweichen/
const openSoak = [...RECIPES, ...BREAKFASTS, ...BASICS].flatMap((r) => [...r.steps, ...(r.classicSteps ?? [])].flatMap((t) => t.split(/(?<=[.!?])\s+/))
  .filter((t) => SOAK.test(t) && !/darin|Essig/.test(t) && !(/(Wasser|Milch|Brühe)/.test(t) && /\d+ Minuten/.test(t))).map((t) => `${r.id}: ${t}`))
ok(openSoak.length === 0, `Einweichen nennt Flüssigkeit und Dauer ${openSoak.join(' | ')}`)
// „Paprika“ beim Würzen heißt „Paprikapulver“, „Muskat“ findet die Muskatnuss: sonst fehlt das Gewürz im Kochmodus
const rosenkohl = RECIPE_BY_ID['rahm-rosenkohl-frikadellen']
ok(names(rosenkohl, 0).includes('Paprikapulver edelsüß'), 'Rahm-Rosenkohl Schritt 1 zeigt Paprikapulver')
ok(names(rosenkohl, 2).includes('Muskatnuss'), 'Rahm-Rosenkohl Schritt 3 zeigt Muskatnuss')

// Gewürze aus der Liste nennt auch ein Schritt (beide Fassungen)
const silent = RECIPES.flatMap((r) => [r.steps, r.classicSteps ?? r.steps].flatMap((steps) => {
  const shown = new Set(steps.flatMap((_, i) => ingredientsForStep({ ...r, steps }, i).map((x) => x.name)))
  return r.ingredients.filter((i) => i.amount == null && !shown.has(i.name)).map((i) => `${r.id}: ${i.name}`)
}))
ok(silent.length === 0, `Salz, Pfeffer und Gewürze stehen in einem Schritt ${[...new Set(silent)].join(', ')}`)
// Auftauen nennt die Dauer, Kartoffeln und Nudeln die Kochzeit
const vague = [...RECIPES, ...BREAKFASTS, ...BASICS].flatMap((r) => [...r.steps.map((t) => [t, true] as const), ...(r.classicSteps ?? []).map((t) => [t, false] as const)]
  .flatMap(([t, device]) => t.split(/(?<=[.!?])\s+/).filter((x) => !/Minute|Stunde|über Nacht|Vortag|Vorabend|Packung/.test(x)
    && (/auftauen/.test(x) || (!device && /(Salzwasser (weich|gar|bissfest)? ?(kochen|garen)|als Pellkartoffeln (vor)?kochen|bissfest kochen|mit Schale (kochen|garen))/.test(x)))).map((x) => `${r.id}: ${x}`)))
ok(vague.length === 0, `Auftau- und Kochzeiten stehen dabei ${vague.join(' | ')}`)

// Jede Zutat nur im ersten Schritt, der sie nennt
const dupes = [...RECIPES, ...BREAKFASTS].filter((r) => {
  const seen = new Set<Ingredient>()
  return r.steps.some((_, i) => ingredientsForStep(r, i).some((ing) => {
    if (seen.has(ing)) return true
    seen.add(ing)
    return false
  }))
})
ok(dupes.length === 0, 'Keine Zutat in zwei Schritten')

// Abdeckung über alle Rezepte (nur Zutaten mit Menge)
const all = [...RECIPES, ...BREAKFASTS]
let withAmount = 0
let missed = 0
const missFreq = new Map<string, number>()
for (const r of all) {
  const loose = new Set(unmatched(r))
  for (const ing of r.ingredients) {
    if (ing.amount == null) continue
    withAmount++
    if (loose.has(ing)) {
      missed++
      missFreq.set(ing.name, (missFreq.get(ing.name) ?? 0) + 1)
    }
  }
}
const share = ((withAmount - missed) / withAmount) * 100
console.log(`  Abdeckung: ${share.toFixed(1)} % der Zutaten mit Menge (${withAmount - missed} von ${withAmount}) stehen in einem Schritt`)
console.log('  Häufigste nicht zugeordnete Zutaten (zum Prüfen):')
;[...missFreq.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 15)
  .forEach(([n, c], i) => console.log(`    ${String(i + 1).padStart(2)}. ${n} (${c}×)`))
ok(share >= 85, 'Mindestens 85 % der Zutaten mit Menge sind einem Schritt zugeordnet')

// ───── Kochmodus: abgehakte Schritte bleiben bis zum Abschluss ─────
{
  const mem = new Map<string, string>()
  const kv: KV = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) }
  const t0 = Date.parse('2026-12-21T18:00:00Z')
  saveCookSteps('carbonara', new Set([0, 2]), t0, kv)
  ok([...loadCookSteps('carbonara', t0 + 60_000, kv)].join() === '0,2', 'Kochmodus zu und wieder auf: Schritte 1 und 3 bleiben abgehakt')
  ok(loadCookSteps('gulasch', t0, kv).size === 0, 'anderes Rezept: nichts abgehakt')
  ok(loadCookSteps('carbonara', t0 + 25 * 3600_000, kv).size === 0, 'nach mehr als einem Tag: neuer Kochvorgang, nichts abgehakt')
  clearCookSteps('carbonara', kv)
  ok(loadCookSteps('carbonara', t0 + 60_000, kv).size === 0, '„Fertig gekocht“ löscht die Haken')
  saveCookSteps('carbonara', new Set(), t0, kv)
  mem.set('gusto-cook-steps', 'kaputt{')
  ok(loadCookSteps('carbonara', t0, kv).size === 0, 'kaputter Speicher: kein Absturz, nichts abgehakt')
}

// Beilagen: Abschnitte im Kochmodus und Fortschritt je Wahl
{
  const gans = RECIPE_BY_ID['weihnachtsgans']
  const choice: SideChoice = { sides: { saettigung: 'serviettenknoedel' }, salad: 'kopfsalat-zwiebeln' }
  const r = composeEntry(gans, choice)
  const sec = stepSections(r)
  ok(sec[0].from === 0 && sec[sec.length - 1].to === r.steps.length && sec.every((s, i) => !i || s.from === sec[i - 1].to), 'Abschnitte lückenlos, jeder Schritt genau einmal')
  ok(sec.filter((s) => s.block).map((s) => s.block!.title.split(' · ')[0]).join(' | ') === 'Beilage: Serviettenknödel | Dazu: Kopfsalat mit Zwiebeln', 'Abschnitte „Beilage: …“ und „Dazu: …“')
  ok(!sec[sec.length - 1].block, 'Anrichten gehört wieder zum Hauptgericht')
  ok(stepSections(gans).length === 1 && !stepSections(gans)[0].block, 'Original: ein Abschnitt ohne Überschrift')
  // Zutaten je Schritt: Milch für den Knödel beim Knödel, Milch fürs Dressing beim Dressing
  const milk = (title: string) => { const b = r.blocks!.find((x) => x.title.startsWith(title))!; return r.steps.slice(b.from, b.to).flatMap((_, k) => ingredientsForStep(r, b.from + k)).filter((i) => i.name === 'Milch').map((i) => i.unit).join() }
  ok(milk('Beilage') === 'ml' && milk('Dazu') === 'EL', 'Kochmodus: jede Zutat steht bei ihrem Abschnitt')
  let sums = 0
  const wrong: string[] = []
  for (const x of RECIPES.filter((y) => y.sideMarks)) for (const m of x.sideMarks!) for (const s of SIDES.filter((y) => y.slot === m.slot && y.id !== m.is)) {
    const c = composeEntry(x, { sides: { [m.slot]: s.id }, salad: 'kopfsalat-zwiebeln' })
    const total = (list: Ingredient[]) => { const t: Record<string, number> = {}; for (const i of list) if (i.amount != null) t[`${i.name}|${i.unit}`] = (t[`${i.name}|${i.unit}`] ?? 0) + i.amount; return t }
    const want = total(c.ingredients)
    const got = total([...c.steps.flatMap((_, i) => ingredientsForStep(c, i)), ...unmatched(c)])
    sums++
    if (Object.keys({ ...want, ...got }).some((k) => Math.abs((want[k] ?? 0) - (got[k] ?? 0)) > 1e-6)) wrong.push(`${x.id}+${s.id}`)
  }
  ok(sums > 100 && !wrong.length, `Mengen der Schritte ergeben zusammen die Zutatenliste (${sums} Kombinationen) ${wrong.slice(0, 5).join(', ')}`)
  // klassische Fassung mit anderer Schrittzahl: der Salat steht an seiner Stelle
  const uneven = RECIPES.filter((x) => x.meal === 'dinner' && !x.basic && x.classicSteps && x.classicSteps.length !== x.steps.length)
  ok(uneven.length > 0 && uneven.every((x) => {
    const c = composeEntry(x, { salad: 'kopfsalat-zwiebeln' })
    const b = stepSections(c, c.classicSteps!.length).find((s) => s.block)!
    return c.classicSteps!.slice(b.from, b.to).join() === c.steps.slice(c.blocks![0].from, c.blocks![0].to).join()
  }), `klassische Schritte: Salat-Abschnitt trifft die Salat-Schritte (${uneven.length} Gerichte mit anderer Schrittzahl)`)
  ok(leadText({ title: '', lead: 70, from: 0, to: 1 }) === 'etwa 70 Minuten vor dem Essen anfangen', 'Vorlauf-Text')
  const b6 = { title: '', portions: 6, from: 0, to: 1 }
  ok(portionHint(b6, ['300 g Nudeln kochen.'], 2) === 'Mengen im Text gelten für 6 Portionen.', 'andere Portionszahl und Menge im Text: Hinweis')
  ok(!portionHint(b6, ['300 g Nudeln kochen.'], 6), 'gleiche Portionszahl: kein Hinweis')
  ok(!portionHint(b6, ['10–15 Minuten bei 180 °C backen, in 2 cm dicke Scheiben schneiden.'], 2), 'nur Zeit, Temperatur, Maß: kein Hinweis')
  ok(r.blocks!.every((b) => b.portions === 2), 'Abschnitte kennen die Portionszahl ihrer Texte')

  const mem = new Map<string, string>()
  const kv: KV = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) }
  const t0 = 1_800_000_000_000
  const key = cookKey(gans.id, choiceKey(gans, choice))
  ok(cookKey(gans.id, choiceKey(gans, {})) === gans.id, 'Original: Schlüssel wie bisher, alte Häkchen gelten weiter')
  saveCookSteps(gans.id, new Set([0, 1]), t0, kv)
  ok(key !== gans.id && loadCookSteps(key, t0, kv).size === 0, 'andere Beilage: keine Häkchen auf falschen Schritten')
  saveCookSteps(key, new Set([3]), t0, kv)
  ok([...loadCookSteps(gans.id, t0, kv)].join() === '0,1' && [...loadCookSteps(key, t0, kv)].join() === '3', 'beide Fortschritte nebeneinander')
  saveCookSteps('weihnachtsgans-2', new Set([1]), t0, kv)
  clearCookSteps(gans.id, kv)
  ok(!loadCookSteps(gans.id, t0, kv).size && !loadCookSteps(key, t0, kv).size && loadCookSteps('weihnachtsgans-2', t0, kv).size === 1, '„Fertig gekocht“ vergisst alle Fassungen dieses Gerichts, sonst nichts')
}

if (fails) { console.error(`${fails} Test(s) fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests OK')
