// Beilagen tauschen, Salat dazu, Dressing – Zusammenbau und alle Rechenwege:  npx vite-node scripts/test-beilagen.ts
import { SIDE_BY_ID, SIDES } from '../src/data/beilagen'
import { DRESSINGS, DRESSING_BY_ID } from '../src/data/dressings'
import { SIDE_MARKS } from '../src/data/side-marks'
import { RECIPE_BY_ID, registerCustom } from '../src/data/recipes'
import { avoidHits, isAvoided, setActiveAvoid } from '../src/avoid'
import { plannedDinners } from '../src/haSync'
import { buildModel, type TasteInput } from '../src/learning'
import {
  addDaysIso, avoidChanges, cookDue, cookNow, entryMods, entryRecipe, planWeek, recipeCost, shoppingTrips, simulateShortages, thawNeeds, uncook, type PantryLot,
} from '../src/kitchen'
import { salatSection } from '../src/salate'
import { shortUses, standInsOf } from '../src/shortage'
import { formatAmount } from '../src/shopping'
import { sanitize } from '../src/store'
import { backupBody, parseBackup } from '../src/backup'
import { toSideRecipe } from '../src/sideEdit'
import { revertChange } from '../src/undo'
import { withSides } from '../src/app/actions/recipes'
import { extract, rebuild } from '../src/sync'
import { rankedSides } from '../src/sideLearning'
import { NO_SIDE, choiceKey, cleanChoice, composeEntry, sideAvoidTerms, sideChoiceOf, sideText } from '../src/sides'
import { withDinner, movedDinner } from '../src/app/actions/plan'
import type { CustomRecipe, DeviceSetting, DeviceStep, PlanEntry, Recipe, WeekPlan } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const near = (a: number | null | undefined, b: number) => a != null && Math.abs(a - b) < 1e-6
const amt = (r: Recipe, n: string) => r.ingredients.filter((i) => i.name === n).reduce((s, i) => s + (i.amount ?? 0), 0)
const has = (r: Recipe, n: string) => r.ingredients.some((i) => i.name === n)
const sameLength = (r: Recipe) => r.steps.length === r.deviceSteps?.length && r.steps.length === r.classicSteps?.length && r.steps.every((s, i) => s === r.deviceSteps![i].text)
const GANS = 'weihnachtsgans'
const SCHMOR = 'rinderschmorbraten-rotwein'
const ENTE = 'entenkeulen-rotkohl'
const gans = RECIPE_BY_ID[GANS]
const schmor = RECIPE_BY_ID[SCHMOR]
const ente = RECIPE_BY_ID[ENTE]
const KN = { sides: { saettigung: 'serviettenknoedel' } }

// ───── 1) Original bleibt Original ─────
{
  ok(composeEntry(gans, {}) === gans && entryRecipe({ recipeId: GANS }) === gans, 'leere Wahl: dasselbe Rezept-Objekt')
  ok(composeEntry(gans, { sides: { saettigung: 'gibtsnicht' }, salad: 'gibtsnicht', dressing: 'x' }) === gans, 'unbekannte Ids: Original')
  ok(composeEntry(gans, { sides: { saettigung: 'apfelrotkohl-glas' } }) === gans, 'Beilage vom falschen Platz: Original')
  ok(composeEntry(gans, { sides: { saettigung: 'kloesse-fertig' } }) === gans, 'Bibliotheks-Beilage, die dem Original entspricht: Original')
  ok(composeEntry(gans, { salad: SCHMOR }) === gans && composeEntry(gans, { dressing: 'schmand' }) === gans, 'kein Salat bzw. Dressing ohne Salat: Original')
  const ohneMarke = RECIPE_BY_ID['schweinebraten']
  ok(!ohneMarke.sideMarks || !!SIDE_MARKS['schweinebraten'], 'Markierungen kommen nur aus side-marks.ts')
  const gulasch = Object.values(RECIPE_BY_ID).find((r) => r.type === 'eintopf' && !r.sideMarks)!
  ok(composeEntry(gulasch, KN) === gulasch, 'Gericht ohne Markierung: kein Tausch')
  for (const r of [gans, schmor, ente]) ok(sameLength(r) && r.sideMarks?.length === 2, `${r.id}: zwei Beilagen markiert, Schritte in allen Fassungen gleich lang`)
}

// ───── 2) Tausch ─────
{
  const before = JSON.stringify(gans)
  const r = composeEntry(gans, KN)
  ok(!has(r, 'Kartoffelklöße fertig') && near(amt(r, 'Brötchen vom Vortag'), 6) && near(amt(r, 'Ei'), 2) && near(amt(r, 'Milch'), 250), 'Gans + Serviettenknödel: Klöße raus, Brötchen/Ei/Milch für 4 Portionen')
  ok(has(r, 'Apfelrotkohl') && amt(r, 'Butter') === 60 && r.ingredients.filter((i) => i.name === 'Butter').length === 1, 'Rotkohl bleibt, gleiche Zutaten stehen in einer Zeile')
  ok(r.ingredients.filter((i) => i.name === 'Salz').length === 1, '„Salz“ nicht doppelt')
  ok(sameLength(r), 'Schritte, Geräte-Schritte und klassische Schritte gleich lang')
  ok(!r.steps.some((s) => /Kartoffelklöße/.test(s)) && !r.classicSteps!.some((s) => /Kartoffelklöße/.test(s)) && r.steps.some((s) => /Apfelrotkohl/.test(s)), 'Klöße-Schritt weg, Rotkohl-Schritt da')
  const b = r.blocks?.[0]
  ok(r.blocks?.length === 1 && b!.title === 'Beilage: Serviettenknödel' && b!.lead === SIDE_BY_ID.serviettenknoedel.lead && b!.to - b!.from === SIDE_BY_ID.serviettenknoedel.steps.length, 'eigener Abschnitt mit Vorlauf')
  ok(r.steps.slice(b!.from, b!.to).join() === SIDE_BY_ID.serviettenknoedel.steps.map((s) => s.text).join() && /Brust in Scheiben/.test(r.steps[b!.to]), 'Abschnitt steht an der Stelle der alten Beilage, vor dem Anrichten')
  ok(r.id === GANS && r.title === gans.title && r.servings === 4 && r.image === gans.image && r.time === gans.time && !r.sideMarks, 'Titel, Id, Portionen, Zeit bleiben')
  ok(composeEntry(gans, KN) === r, 'gleiche Wahl: dasselbe Objekt (Cache)')
  ok(JSON.stringify(gans) === before, 'Originalrezept unverändert')
  ok(r.nutrition.kcal !== gans.nutrition.kcal, 'Nährwerte intern neu gerechnet')

  const o = composeEntry(gans, { sides: { saettigung: NO_SIDE, gemuese: NO_SIDE } })
  ok(!has(o, 'Kartoffelklöße fertig') && !has(o, 'Apfelrotkohl') && o.steps.length === gans.steps.length - 2 && sameLength(o) && !o.blocks, '„Ohne“ für beide Plätze: Zutaten und Schritte weg')
  ok(!o.steps.some((s) => /Rotkohl|Klöße/.test(s)), 'kein Schritt nennt mehr eine Beilage')
}
{
  const o = composeEntry(schmor, { sides: { saettigung: NO_SIDE } })
  ok(amt(o, 'Zwiebel') === 1 && amt(o, 'Butter') === 20 && !has(o, 'Brötchen vom Vortag') && !has(o, 'Ei') && !has(o, 'Muskatnuss') && has(o, 'Rotkohl'), 'Schmorbraten ohne Knödel: 1 Zwiebel und die 20 g Butter der Sauce bleiben')
  ok(!o.steps.some((s) => /nödel/.test(s)) && !o.classicSteps!.some((s) => /nödel/.test(s)) && sameLength(o), 'alle drei Knödel-Schritte weg, auch das Anbraten der Scheiben')
  const k = composeEntry(schmor, { sides: { saettigung: 'kloesse-fertig' } })
  ok(amt(k, 'Kartoffelklöße fertig') === 4 && k.blocks!.length === 1 && sameLength(k), 'Schmorbraten mit Klößen')
  const e = composeEntry(ente, { sides: { gemuese: 'apfelrotkohl-glas' } })
  ok(!has(e, 'Rotkohl') && amt(e, 'Apfelrotkohl') === 0.5 && amt(e, 'Apfel') === 1 && !has(e, 'Apfel säuerlich') && has(e, 'Kartoffelknödel halb und halb'), 'Entenkeulen mit Rotkohl aus dem Glas: Bratapfel bleibt')
}

// ───── 3) Salat und Dressing ─────
{
  const n = RECIPE_BY_ID['nudelsalat-klassisch']
  const r = composeEntry(schmor, { salad: n.id })
  ok(n.portions === 6 && near(amt(r, 'Fusilli'), 250 / 3), 'Salat für 6 Portionen: auf 2 gerechnet')
  ok(r.blocks?.length === 1 && r.blocks[0].title.startsWith('Dazu: Nudelsalat') && r.blocks[0].to === r.steps.length - 1 && sameLength(r), 'Salat als Abschnitt vor dem letzten Schritt')
  const k = composeEntry(schmor, { salad: 'kopfsalat-zwiebeln' })
  ok(amt(k, 'Kopfsalat') === 1 && amt(k, 'Zwiebel') === 2.5 && amt(k, 'Schmand') === 100, 'Kopfsalat ohne Dressing-Wahl: Vorgabe Schmand')
  ok(k.blocks![0].title === `Dazu: Kopfsalat mit Zwiebeln · ${DRESSING_BY_ID.schmand.title}`, `Abschnitt: ${k.blocks![0].title}`)
  const e = composeEntry(schmor, { salad: 'kopfsalat-zwiebeln', dressing: 'essig-oel' })
  ok(!has(e, 'Schmand') && amt(e, 'Sonnenblumenöl') === 3, 'Essig-Öl statt Schmand')
  const o = composeEntry(schmor, { salad: 'kopfsalat-zwiebeln', dressing: NO_SIDE })
  ok(!has(o, 'Schmand') && !has(o, 'Sonnenblumenöl') && o.steps.length === schmor.steps.length + 3 && sameLength(o), 'Dressing „ohne“: nur der Salat')
  ok(!has(composeEntry(schmor, { salad: n.id, dressing: 'schmand' }), 'Schmand'), 'Dressing nur bei Salaten mit Dressing-Wahl')
  ok(RECIPE_BY_ID['kopfsalat-zwiebeln'].ingredients.map((i) => i.name).sort().join() === 'Kopfsalat,Zwiebel', 'Kopfsalat: nur Kopfsalat und Zwiebel')
  ok(RECIPE_BY_ID['gurkensalat-zwiebeln'].dressingChoice?.default === 'schmand' && !RECIPE_BY_ID['gurkensalat'].dressingChoice, 'neuer Gurkensalat mit Schmand-Vorgabe, der alte bleibt')
  ok(!salatSection().some((x) => x.dressingChoice) && salatSection().some((x) => x.id === 'gurkensalat'), 'Reiter „Salate“ ohne die Salate mit Dressing-Wahl')
  const g3 = composeEntry(gans, { sides: { saettigung: NO_SIDE }, salad: 'kopfsalat-zwiebeln' })
  ok(near(amt(g3, 'Kopfsalat'), 2) && near(amt(g3, 'Schmand'), 200) && !has(g3, 'Kartoffelklöße fertig') && sameLength(g3), 'Salat statt Beilage, Rezept für 4 Portionen')

  // Gericht mit verschieden langen klassischen Schritten
  const un = Object.values(RECIPE_BY_ID).find((x) => x.meal === 'dinner' && !x.basic && x.classicSteps && x.classicSteps.length !== x.steps.length)!
  const u = composeEntry(un, { salad: 'kopfsalat-zwiebeln' })
  ok(u.classicSteps!.length - u.steps.length === un.classicSteps!.length - un.steps.length && u.classicSteps!.at(-1) === un.classicSteps!.at(-1) && u.steps.at(-1) === un.steps.at(-1), 'klassische Schritte anderer Länge: Abschnitt auch dort vor dem letzten Schritt')

  // vegetarisch und Zeit
  const veg = Object.values(RECIPE_BY_ID).find((x) => x.meal === 'dinner' && !x.basic && x.vegetarian && x.time < 30)!
  ok(composeEntry(veg, { salad: 'kopfsalat-zwiebeln' }).vegetarian && !composeEntry(veg, { salad: 'bohnensalat' }).vegetarian, 'Speck im Salat: Mahlzeit ist nicht vegetarisch')
  ok(composeEntry(veg, { salad: 'bohnensalat' }).time === 35, 'Zeit = Längstes aus Gericht und Vorlauf')

  // Eigenes Rezept ohne Geräte-Schritte
  const my: CustomRecipe = { id: 'my-x', title: 'Schnitzel', meal: 'dinner', cuisine: 'de', type: 'haupt', time: 30, servings: 4, created: '2026-12-01', ingredients: [{ name: 'Schweineschnitzel', amount: 4, unit: 'Stk' }], steps: ['Braten.', 'Servieren.'] }
  registerCustom([], [my])
  const m = composeEntry(RECIPE_BY_ID['my-x'], { salad: 'kopfsalat-zwiebeln' })
  ok(amt(m, 'Kopfsalat') === 2 && m.steps[0] === 'Braten.' && !m.classicSteps, 'eigenes Rezept: Salat dazu, für 4 Portionen')
  registerCustom([], [{ ...my, ingredients: [{ name: 'Schweineschnitzel', amount: 5, unit: 'Stk' }] }])
  ok(amt(composeEntry(RECIPE_BY_ID['my-x'], { salad: 'kopfsalat-zwiebeln' }), 'Schweineschnitzel') === 5, 'geändertes eigenes Rezept: kein alter Cache-Treffer')
  registerCustom([], [])
}

// ───── 4) Texte, Prüfen, Schlüssel ─────
{
  ok(sideText(gans, {}) === '' && sideText(gans, KN) === 'mit Serviettenknödeln', 'Text: Original leer, „mit Serviettenknödeln“')
  const all = { sides: { saettigung: 'serviettenknoedel', gemuese: NO_SIDE }, salad: 'kopfsalat-zwiebeln', dressing: 'schmand' }
  ok(sideText(gans, all) === 'mit Serviettenknödeln, ohne Apfelrotkohl, dazu Kopfsalat mit Zwiebeln', `Text: ${sideText(gans, all)}`)
  ok(sideText(schmor, { sides: { saettigung: NO_SIDE, gemuese: NO_SIDE } }) === 'ohne Serviettenknödel und Apfelrotkohl', 'Text: zweimal ohne')
  ok(JSON.stringify(cleanChoice(gans, all)) === JSON.stringify(all), 'cleanChoice behält Gültiges')
  ok(JSON.stringify(cleanChoice(gans, { sides: { saettigung: 'weg', gemuese: 'ohne', quatsch: 'reis' }, salad: 5, dressing: 'schmand' })) === '{"sides":{"gemuese":"ohne"}}', 'cleanChoice verwirft Unbekanntes einzeln')
  ok(['', null, 7, [], { sides: [] }, { sides: null }].every((x) => JSON.stringify(cleanChoice(gans, x)) === '{}') && JSON.stringify(cleanChoice(undefined, all)) === '{}', 'cleanChoice: kaputte Werte')
  ok(['constructor', 'toString', '__proto__'].every((id) => JSON.stringify(cleanChoice(gans, { sides: { saettigung: id }, salad: id })) === '{}'), 'cleanChoice: Namen von Objekt-Eigenschaften sind keine Ids')
  ok(choiceKey(gans, {}) === '' && choiceKey(gans, { salad: 'kopfsalat-zwiebeln' }) === choiceKey(gans, { salad: 'kopfsalat-zwiebeln', dressing: 'schmand' }) && choiceKey(gans, all) !== choiceKey(gans, { ...all, dressing: 'ohne' }), 'choiceKey: Original leer, Vorgabe-Dressing gleich, sonst verschieden')
  ok(JSON.stringify(sideChoiceOf({ recipeId: GANS, servings: 2, sides: {}, status: 'cooked' })) === '{}' && JSON.stringify(sideChoiceOf(undefined)) === '{}' && JSON.stringify(sideChoiceOf({ recipeId: GANS, servings: 2, ...all })) === JSON.stringify(all), 'sideChoiceOf: nur die Wahl')
}

// ───── 5) alle Rechenwege ─────
const today = '2026-12-14' // Montag
const day = '2026-12-16'
const days = Array.from({ length: 7 }, (_, i) => addDaysIso(today, i))
// ───── Weihnachtsgans: eine Gans für 4, Beifußzweige, Fühler in der Keule, Essen um 18 Uhr ─────
{
  const r = composeEntry(gans, KN)
  const miss = simulateShortages([{ day: '2026-12-25', kind: 'dinner', recipeId: GANS, servings: 4, ...KN }], [{ id: 'g', name: 'Gans ganz', amount: 1, unit: 'Stk', expires: '2026-12-25' }], [])[0].missing
  ok(!miss.some((m) => m.name === 'Gans ganz') && miss.some((m) => m.name === 'Beifuß' && m.amount === 4 && m.unit === 'Zweig'), '4 Portionen: eine Gans genügt, 4 Zweige Beifuß stehen auf der Liste')
  const brust = r.deviceSteps!.flatMap((s) => s.settings ?? []).find((x) => x.core)!
  ok(brust.core === 85 && /Keule/.test(brust.note ?? ''), 'Fühler in der Keule, 85 °C')
  for (const steps of [r.steps, r.classicSteps!]) {
    const uhr = steps.flatMap((s) => [...s.matchAll(/[Gg]egen (\d+)(?::(\d+))? Uhr/g)].map((m) => Number(m[1]) * 60 + Number(m[2] ?? 0)))
    ok(uhr.length >= 7 && uhr.every((x, i) => !i || x >= uhr[i - 1]) && uhr.at(-1) === 17 * 60 + 45, `Uhrzeiten aufsteigend, fertig vor 18 Uhr: ${uhr.map((x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`).join(' ')}`)
  }
}

const entry: PlanEntry = { recipeId: GANS, servings: 3, ...KN, salad: 'kopfsalat-zwiebeln' }
const plan: WeekPlan = { [day]: entry }
const lot = (name: string, amount: number, unit: string, o: Partial<PantryLot> = {}): PantryLot => ({ id: name, name, amount, unit, expires: '2027-06-01', ...o })
const pantry = [lot('Brötchen vom Vortag', 10, 'Stk'), lot('Kartoffelklöße fertig', 2, 'Pck'), lot('Schmand', 400, 'g'), lot('Ei', 6, 'Stk'), lot('Milch', 1000, 'ml')]
{
  const w = planWeek(plan, days, [], {}, today, {}, formatAmount)
  const names = w.buy.map((b) => b.name)
  ok(names.includes('Brötchen vom Vortag') && names.includes('Schmand') && names.includes('Kopfsalat') && names.includes('Apfelrotkohl') && !names.includes('Kartoffelklöße fertig'), 'Einkauf der Woche rechnet mit Beilage, Salat und Dressing')
  const t = shoppingTrips({ today, plan, pantry: [], bought: {}, prices: {}, formatStaple: formatAmount }).flatMap((x) => x.buy.map((b) => b.name))
  ok(t.includes('Brötchen vom Vortag') && t.includes('Schmand') && !t.includes('Kartoffelklöße fertig'), 'Einkäufe (trips) ebenso')
  const frozen = [lot('Bacon', 200, 'g', { store: 'frozen' }), lot('Speckwürfel', 200, 'g', { store: 'frozen' })]
  ok(thawNeeds({ [day]: { ...entry, salad: 'bohnensalat' } }, frozen, today)[0]?.names.join() === 'Speckwürfel' && !thawNeeds(plan, frozen, today).length, 'Auftauen: Speck für den Salat')

  const cooked = cookDue(plan, pantry, addDaysIso(day, 1))
  const left = (p: PantryLot[], n: string) => p.find((l) => l.name === n)?.amount ?? 0
  ok(near(left(cooked.pantry, 'Brötchen vom Vortag'), 5.5) && left(cooked.pantry, 'Kartoffelklöße fertig') === 2 && near(left(cooked.pantry, 'Schmand'), 250), 'cookDue zieht die gewählte Beilage ab')
  const back = uncook(cooked.plan[day]!, cooked.pantry)
  ok(pantry.every((l) => near(left(back, l.name), l.amount)) && back.length === pantry.length, '„Nicht gekocht“: genau diese Zutaten kommen zurück')
  const now = cookNow(plan, pantry, day, { recipeId: GANS, servings: 3 })
  ok(near(left(now.pantry, 'Brötchen vom Vortag'), 5.5) && now.plan[day]?.sides?.saettigung === 'serviettenknoedel' && now.plan[day]?.salad === 'kopfsalat-zwiebeln', 'cookNow behält die Wahl des Eintrags')
  const moved = cookNow({}, pantry, today, { recipeId: GANS, servings: 3, ...entryMods(entry) })
  ok(near(left(moved.pantry, 'Schmand'), 250) && moved.plan[today]?.salad === 'kopfsalat-zwiebeln', 'cookNow nimmt eine mitgegebene Wahl (für später geplant, heute gekocht)')
  const other = cookNow(plan, pantry, day, { recipeId: SCHMOR, servings: 2 })
  ok(!other.plan[day]?.sides && !other.plan[day]?.salad, 'anderes Gericht gekocht: alte Wahl bleibt nicht hängen')
  const again = cookNow(now.plan, now.pantry, day, { recipeId: GANS, servings: 3 })
  ok(near(left(again.pantry, 'Brötchen vom Vortag'), 5.5), 'zweimal „Fertig gekocht“: nicht doppelt abgezogen')

  const sim = simulateShortages([{ day, kind: 'dinner', recipeId: GANS, servings: 3, ...entryMods(entry) }], pantry, [])[0]
  ok(sim.missing.some((m) => m.name === 'Kopfsalat') && !sim.missing.some((m) => /Brötchen|klöße|Schmand/.test(m.name)), 'Fehlmengen: Salat fehlt, Klöße nicht')
  const st = sanitize({ plan, pantry, onboarding: 'done' })
  ok(shortUses(st, today).find((u) => u.kind === 'dinner')?.salad === 'kopfsalat-zwiebeln', 'shortUses reicht die Wahl weiter')
  const st2 = sanitize({ plan: { [today]: entry }, pantry: [...pantry.filter((l) => l.name !== 'Schmand'), lot('Joghurt natur', 500, 'g')], onboarding: 'done' })
  ok(standInsOf(st2, today, today, []).some((x) => x.from === 'Schmand' && x.to === 'Joghurt natur'), 'Notlösung auch für Zutaten aus dem Dressing')
  ok(recipeCost(entryRecipe(entry), 3) !== recipeCost(gans, 3), 'Warenwert ändert sich')
}
{
  const d = plannedDinners(plan, today)[0]
  const d0 = plannedDinners({ [day]: { recipeId: GANS, servings: 3 } }, today)[0]
  ok(d.summary === d0.summary && d.sig !== d0.sig && /mit Serviettenknödeln, dazu Kopfsalat/.test(d.description) && /Brötchen/.test(d.description) && !/klöße/.test(d.description), 'Kalender: Zutaten und Text der Wahl, eigene Signatur')
  ok(d0.sig === `${GANS}×3`, 'Kalender: Signatur ohne Wahl wie bisher (keine neuen Termine nach dem Update)')
  const s2 = plannedDinners({ [day]: { ...entry, dressing: 'ohne' } }, today)[0]
  ok(s2.sig !== d.sig, 'Kalender: anderes Dressing, andere Signatur')
}

// ───── 6) mit swap und „Esse ich nicht“ ─────
{
  const r = entryRecipe({ ...entry, swap: { Schmand: 'Joghurt natur' } })
  ok(!has(r, 'Schmand') && amt(r, 'Joghurt natur') === 200 && has(r, 'Brötchen vom Vortag') && r.blocks?.length === 2, 'Ersatz wirkt auf das zusammengesetzte Rezept')

  // Zutat nur in der Beilage und im Titel
  setActiveAvoid(['Rotkohl'])
  ok(avoidHits(gans).length > 0 && !avoidHits(composeEntry(gans, { sides: { gemuese: NO_SIDE } })).length, 'gemiedener Rotkohl weggetauscht: kein Hinweis mehr, obwohl der Titel ihn nennt')
  ok(sideAvoidTerms(SIDE_BY_ID['rotkohl-selbst']).join() === 'Rotkohl' && !sideAvoidTerms(SIDE_BY_ID.serviettenknoedel).length, 'Auswahl: Beilage mit gemiedener Zutat erkennbar')
  setActiveAvoid(['Speck'])
  const veg = Object.values(RECIPE_BY_ID).find((x) => x.meal === 'dinner' && !x.basic && x.vegetarian)!
  const c = composeEntry(veg, { salad: 'bohnensalat' })
  ok(!isAvoided(c) && avoidChanges(c).length === 1 && !entryRecipe({ recipeId: veg.id, servings: 2, salad: 'bohnensalat' } as PlanEntry).ingredients.some((i) => i.name === 'Speckwürfel'), 'gemiedener Speck im Salat: Nebenzutat, wird ersetzt oder weggelassen')
  setActiveAvoid([])
}

// ───── 7) Zustand ─────
{
  const s = sanitize({ plan: { [day]: { ...entry, dressing: 'essig-oel' }, '2026-12-17': { recipeId: SCHMOR, servings: 2, sides: { saettigung: 'geloescht' }, salad: 'weg' } }, breakfast: { [day]: { recipeId: 'linsen-ei-salat', servings: 1, salad: 'kopfsalat-zwiebeln' } }, onboarding: 'done' })
  ok(s.plan[day]?.sides?.saettigung === 'serviettenknoedel' && s.plan[day]?.salad === 'kopfsalat-zwiebeln' && s.plan[day]?.dressing === 'essig-oel', 'Laden behält Gültiges')
  ok(JSON.stringify(s.plan['2026-12-17']) === JSON.stringify({ recipeId: SCHMOR, servings: 2 }) && !s.breakfast[day]?.salad, 'Laden: gelöschte Beilage → Original, Frühstück ohne Salat')
  const round = rebuild({ ...s, plan: {} }, extract(s), new Set(['plan']))
  ok(JSON.stringify(round.plan) === JSON.stringify(s.plan), 'Abgleich überträgt die Wahl')

  const w = withDinner(s, day, { recipeId: SCHMOR, servings: 2 })
  ok(!w.plan[day]?.sides && !w.plan[day]?.salad, 'anderes Gericht am Tag: alte Wahl weg')
  const m = movedDinner(s, day, '2026-12-17', today)!
  ok(m.plan['2026-12-17']?.salad === 'kopfsalat-zwiebeln' && !m.plan[day]?.salad, 'Verschieben/Tauschen nimmt die Wahl mit')

  // Lernen über das Gericht bleibt beim Originalrezept
  const inp = (p: WeekPlan) => buildModel({ plan: p, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, wasted: [], today: '2026-12-20', since: undefined, customRecipes: [] } as unknown as TasteInput)
  const veg = Object.values(RECIPE_BY_ID).find((x) => x.meal === 'dinner' && !x.basic && x.vegetarian)!
  const a = inp({ [day]: { recipeId: veg.id, servings: 2, status: 'cooked' } })
  const b = inp({ [day]: { recipeId: veg.id, servings: 2, status: 'cooked', salad: 'bohnensalat' } })
  ok(JSON.stringify([...a.feature]) === JSON.stringify([...b.feature]) && a.feature.size > 0, 'Lernen: Muster des Gerichts unabhängig von Beilage und Salat')
}
// ───── jedes markierte Gericht ohne seine Beilage ─────
{
  // Woran man die Beilage im Text erkennt; erlaubt nur, wenn das Gericht selbst noch eine solche Zutat hat
  const KARTOFFEL = /kartoffel|püree/i
  const WORT: Record<string, RegExp> = {
    'kloesse-fertig': /kloß|klöß|knödel/i, 'kloesse-selbst': /kloß|klöß|knödel|kartoffel/i, serviettenknoedel: /knödel/i, semmelknoedel: /knödel/i,
    salzkartoffeln: KARTOFFEL, petersilienkartoffeln: KARTOFFEL, kartoffelpueree: KARTOFFEL, bratkartoffeln: KARTOFFEL, kartoffelgratin: /kartoffel|gratin/i,
    pommes: /pommes|kartoffel/i, kroketten: /kroketten|kartoffel/i, spaetzle: /spätzle/i, bandnudeln: /nudeln/i, reis: /\breis/i,
    'apfelrotkohl-glas': /rotkohl/i, 'rotkohl-selbst': /rotkohl/i, sauerkraut: /kraut\b/i, rosenkohl: /rosenkohl/i, rahmwirsing: /wirsing/i,
    speckbohnen: /bohnen/i, 'erbsen-moehren': /erbsen/i,
    kartoffelsalat: /kartoffel|\bsalat\b/i, ofenkartoffeln: KARTOFFEL, polenta: /polenta/i, roesti: /rösti|kartoffel/i, schupfnudeln: /nudeln/i,
    krautsalat: /krautsalat|weißkohl/i, 'gruene-bohnen': /bohnen/i, blattspinat: /spinat/i, rahmkohlrabi: /kohlrabi/i, gurkengemuese: /gurke/i, zucchinigemuese: /zucchini/i,
  }
  const bad: string[] = []
  let n = 0
  for (const [id, marks] of Object.entries(SIDE_MARKS)) {
    const r = RECIPE_BY_ID[id]
    for (const m of marks) {
      n++
      const o = composeEntry(r, { sides: { [m.slot]: NO_SIDE } })
      const gone = m.parts.filter((p) => p.amount == null).map((p) => p.name)
      if (gone.some((x) => has(o, x))) bad.push(`${id} ${m.slot}: Zutat der Beilage noch da`)
      for (const p of m.parts) if (p.amount != null && !(marks.length > 1 ? amt(o, p.name) >= 0 : amt(o, p.name) > 0)) bad.push(`${id}: vom ${p.name} bleibt nichts fürs Gericht`)
      if (!sameLength(o) && r.classicSteps) bad.push(`${id} ${m.slot}: Schritte ungleich lang`)
      if (o.steps.length !== r.steps.length - m.steps.length || o.steps.at(-1) !== r.steps.at(-1)) bad.push(`${id} ${m.slot}: falsche Schritte entfernt`)
      const words = [m.is ? WORT[m.is] : undefined, ...(m.label ? [new RegExp(m.label.split(' ')[0], 'i')] : []), ...gone.map((x) => new RegExp(x.split(/[\s(,]/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))].filter((w): w is RegExp => !!w)
      for (const s of [...o.steps, ...(o.classicSteps ?? [])]) {
        const w = words.find((x) => x.test(s) && !o.ingredients.some((i) => x.test(i.name)))
        if (w) bad.push(`${id} ohne ${m.slot}: „${s.match(w)![0]}“ in „${s.slice(0, 90)}“`)
      }
    }
  }
  for (const b of bad) console.log(`  ${b}`)
  ok(!bad.length, `${Object.keys(SIDE_MARKS).length} Gerichte, ${n} Beilagen: „Ohne“ entfernt Zutaten und Schritte, kein Schritt nennt die Beilage noch`)
}
// ───── nur ähnliche Beilage: Original hat keine Entsprechung in der Bibliothek ─────
{
  const p = RECIPE_BY_ID['piccata']
  const c = { sides: { saettigung: 'bandnudeln' } }
  const r = composeEntry(p, c)
  ok(!p.sideMarks![0].is && JSON.stringify(cleanChoice(p, c)) === JSON.stringify(c) && choiceKey(p, c) === 'saettigung=bandnudeln', 'Piccata + Bandnudeln: echte Wahl, nicht Original')
  ok(!has(r, 'Spaghetti') && !has(r, 'Geschälte Tomaten') && amt(r, 'Bandnudeln') === 200 && sameLength(r), 'Piccata + Bandnudeln: Tomatenspaghetti raus, Bandnudeln rein')
  ok(sideText(p, c) === 'mit Bandnudeln' && sideText(p, { sides: { saettigung: NO_SIDE } }) === 'ohne Tomatenspaghetti', 'Piccata: Name des Originals aus dem Label')
  ok(rankedSides(p, 'saettigung', [], day).some((s) => s.id === 'bandnudeln') && !rankedSides(RECIPE_BY_ID['rindergulasch'], 'saettigung', [], day).some((s) => s.id === 'bandnudeln'), 'Auswahl bietet Bandnudeln bei Piccata an, bei Gulasch (Original) nicht')
  ok(Object.values(SIDE_MARKS).flat().every((m) => m.is || m.label), 'jede Markierung hat `is` oder `label`')
}
// ───── Bibliothek vollständig ─────
{
  const SAETT = 'kloesse-fertig kloesse-selbst serviettenknoedel semmelknoedel salzkartoffeln petersilienkartoffeln kartoffelpueree bratkartoffeln kroketten spaetzle bandnudeln reis kartoffelgratin pommes kartoffelsalat ofenkartoffeln polenta roesti schupfnudeln'.split(' ')
  const GEM = 'apfelrotkohl-glas rotkohl-selbst rosenkohl rahmwirsing speckbohnen moehrengemuese erbsen-moehren sauerkraut brokkoli blumenkohl spargel krautsalat gruene-bohnen blattspinat rahmkohlrabi gurkengemuese erbspueree zucchinigemuese'.split(' ')
  const slotIds = (slot: string) => SIDES.filter((x) => x.slot === slot).map((x) => x.id).sort().join()
  ok(slotIds('saettigung') === SAETT.sort().join() && slotIds('gemuese') === GEM.sort().join(), 'alle Beilagen aus dem Plan, im richtigen Platz')
  ok(DRESSINGS.map((d) => d.id).sort().join() === 'american,balsamico,caesar,essig-oel,italienisch,joghurt-kraeuter,schmand,senf-honig,zitrone-olivenoel', 'alle Dressings')
  const names = (id: string) => RECIPE_BY_ID[id].ingredients.map((i) => i.name).sort().join()
  ok(names('kopfsalat-zwiebeln') === 'Kopfsalat,Zwiebel', 'Kopfsalat: nur Kopfsalat und Zwiebel')
  ok(DRESSING_BY_ID.schmand.ingredients.map((i) => i.name).sort().join() === 'Milch,Pfeffer,Salz,Schmand,Weißweinessig,Zucker', 'Schmand-Dressing unverändert')
  const vorgabe: Record<string, string> = { 'kopfsalat-zwiebeln': 'schmand', 'gurkensalat-zwiebeln': 'schmand', feldsalat: 'essig-oel', 'rucola-tomaten': 'balsamico', 'gemischter-salat': 'essig-oel' }
  for (const [id, d] of Object.entries(vorgabe)) ok(RECIPE_BY_ID[id]?.dressingChoice?.default === d, `${id}: Vorgabe ${d}`)
  const season: Record<string, string> = { rosenkohl: '10,11,12,1,2', rahmwirsing: '9,10,11,12,1,2,3', speckbohnen: '6,7,8,9,10', brokkoli: '6,7,8,9,10', blumenkohl: '6,7,8,9,10,11', spargel: '4,5,6', 'gruene-bohnen': '6,7,8,9,10', rahmkohlrabi: '5,6,7,8,9,10,11', gurkengemuese: '6,7,8,9', zucchinigemuese: '6,7,8,9' }
  ok(Object.entries(season).every(([id, m]) => SIDE_BY_ID[id]?.season?.join() === m), 'Saisongemüse mit Saison')
  ok(SIDES.every((x) => !!season[x.id] === !!x.season), 'nur Saisongemüse hat eine Saison')
}

// ───── Geräte: Beilage und Gericht zugleich ─────
{
  const OVENS = ['steamer', 'combair', 'airfryer']
  const uses = (steps: DeviceStep[]) => steps.flatMap((s) => s.settings ?? []).filter((x) => !x.alt && OVENS.includes(x.device))
  const steaming = (x: DeviceSetting) => x.mode === 'Dämpfen'
  // dasselbe Gerät, aber nacheinander: Kohl bzw. Eier dämpfen, danach 45 bis 50 Minuten im Combair; Kartoffeln dämpfen, danach
  // Klöße ziehen lassen bzw. Kartoffeln braten, die Entenbrust kommt erst in den letzten 6 Minuten in den CombiSteamer
  const NACHEINANDER = new Set([
    'kohlrouladen + Kartoffelgratin', 'kohlrouladen + Ofenkartoffeln mit Rosmarin', 'hackbraten + Kartoffelgratin', 'hackbraten + Ofenkartoffeln mit Rosmarin',
    'entenbrust-orangensauce + Kartoffelklöße selbstgemacht', 'entenbrust-orangensauce + Bratkartoffeln',
  ])
  let n = 0
  let hinweise = 0
  let alt = 0
  let schief = 0
  const bad = new Set<string>()
  for (const r of Object.values(RECIPE_BY_ID).filter((x) => x.sideMarks)) {
    const opts = r.sideMarks!.map((m) => [undefined, NO_SIDE, ...SIDES.filter((s) => s.slot === m.slot && s.id !== m.is).map((s) => s.id)].map((id) => [m.slot, id] as const))
    for (const c of opts.reduce<(readonly [string, string | undefined])[][]>((a, o) => a.flatMap((x) => o.map((y) => [...x, y])), [[]])) {
      const x = composeEntry(r, { sides: Object.fromEntries(c.filter(([, id]) => id)) })
      if (x === r) continue
      n++
      if (!sameLength(x)) schief++
      for (const b of x.blocks ?? []) {
        if (b.hint?.device) hinweise++
        const mine = x.deviceSteps!.slice(b.from, b.to)
        if (mine.some((s) => !SIDES.find((y) => `Beilage: ${y.title}` === b.title)!.steps.includes(s))) alt++
        const rest = uses([...x.deviceSteps!.slice(0, b.from), ...x.deviceSteps!.slice(b.to)])
        const clash = uses(mine).some((u) => rest.some((o) => o.device === u.device && !(steaming(u) && steaming(o) && u.temp === o.temp)))
        if (clash && !b.hint?.device && !NACHEINANDER.has(`${r.id} + ${b.title.slice(9)}`)) bad.add(`${r.id} + ${b.title}`)
      }
    }
  }
  ok(!bad.size, `${n} Kombinationen: kein Gerät doppelt belegt ohne Hinweis${bad.size ? `\n    ${[...bad].join('\n    ')}` : ''}`)
  ok(!schief, 'beide Schritt-Fassungen bleiben gleich lang')
  ok(alt > 0 && hinweise <= 5, `${alt}× Ausweich-Fassung, ${hinweise}× Hinweis`)

  const step = (id: string, sides: Record<string, string>, title: string) => {
    const x = composeEntry(RECIPE_BY_ID[id], { sides })
    const b = x.blocks!.find((y) => y.title.includes(title))!
    return { on: uses(x.deviceSteps!.slice(b.from, b.to)).map((u) => u.device).join() || 'bora', hint: b.hint, classic: x.classicSteps!.slice(b.from, b.to).join(' ') }
  }
  ok(step(GANS, { saettigung: 'kroketten' }, 'Kroketten').on === 'airfryer', 'Gans + Kroketten: Airfryer')
  ok(step('jaegerschnitzel', { saettigung: 'pommes' }, 'Pommes').on === 'airfryer', 'Schnitzel im Combair warm: Pommes in den Airfryer')
  ok(step('rinderrouladen', { saettigung: 'kartoffelgratin', gemuese: 'brokkoli' }, 'gratin').on === 'steamer' && step('rinderrouladen', { saettigung: 'kartoffelgratin', gemuese: 'brokkoli' }, 'Brokkoli').on === 'bora', 'Gratin im CombiSteamer: Brokkoli in den Topf')
  ok(step('schweinebraten', { saettigung: 'salzkartoffeln' }, 'Salzkartoffeln').on === 'bora', 'Braten im CombiSteamer: Salzkartoffeln in den Topf')
  ok(step('huehnerfrikassee', { saettigung: 'salzkartoffeln' }, 'Salzkartoffeln').on === 'steamer', 'beides dämpfen: zusammen im CombiSteamer')
  ok(step('wiener-schnitzel', { saettigung: 'pommes' }, 'Pommes').on === 'combair', 'nichts belegt: übliche Fassung')
  ok(step('kohlrouladen', { saettigung: 'kartoffelgratin' }, 'gratin').on === 'steamer' && !step('kohlrouladen', { saettigung: 'kartoffelgratin' }, 'gratin').hint, 'Kohl vorher gedämpft: CombiSteamer ist danach frei')
  ok(/CombiSteamer wird auch .*Dämpfen 100 °C, 7 Minuten/.test(step('rinderfilet-rotweinjus', { saettigung: 'kartoffelgratin' }, 'gratin').hint?.device ?? ''), 'alles belegt: Hinweis nennt das Gerät mit der kürzesten Überschneidung')
  // klassisch: ein Ofen
  const kl = (id: string, s: string, t: string) => step(id, { saettigung: s }, t).hint?.classic ?? ''
  ok(kl(GANS, 'kroketten', 'Kroketten') === 'Der Ofen ist belegt: Das Gericht braucht 100 und 220 °C, die Beilage 200 °C. Das Fleisch so lange offen ruhen lassen, abgedeckt wird die Kruste weich.', `klassisch: ${kl(GANS, 'kroketten', 'Kroketten')}`)
  ok(/auf dem Herd/.test(kl(SCHMOR, 'kartoffelgratin', 'gratin')) && /abgedeckt ruhen/.test(kl('hackbraten', 'kroketten', 'Kroketten')) && /nacheinander/.test(kl('hackbraten', 'ofenkartoffeln', 'Ofen')) && /nacheinander/.test(kl('dorada-a-la-sal', 'pommes', 'Pommes')), 'klassisch: Vorschlag nur, wo das Gericht warten kann')
  ok(!kl('backfisch', 'pommes', 'Pommes') && !kl('schweinebraten', 'salzkartoffeln', 'Salz') && !kl('hackbraten', 'kartoffelgratin', 'gratin'), 'klassisch: kein Hinweis bei Frittieröl, Kochfeld oder fast gleicher Temperatur')
  ok(!/Airfryer|CombiSteamer/.test(step(GANS, { saettigung: 'kroketten' }, 'Kroketten').classic), 'klassischer Text bleibt ohne Gerätenamen')
  // eigenes Gericht ohne Geräte-Schritte: der Ofen im Text zählt
  const eigen = { ...gans, id: 'my-ofen', deviceSteps: undefined, classicSteps: undefined, steps: gans.classicSteps! } as Recipe
  const e = composeEntry(eigen, { sides: { saettigung: 'kroketten' } })
  ok(uses(e.deviceSteps!).some((u) => u.device === 'airfryer') && !!e.blocks![0].hint?.classic, 'eigenes Rezept mit Ofen im Text: Airfryer und klassischer Hinweis')
}
// ───── „ohne“: Schritte bleiben stimmig ─────
{
  const alone = ['spinat-spiegelei', 'kotelett-rahmkohlrabi', ENTE].map((id) => composeEntry(RECIPE_BY_ID[id], { sides: { saettigung: NO_SIDE, gemuese: NO_SIDE } }))
  ok(alone.every((r) => ![...r.steps, ...r.classicSteps!].some((s) => /Alles zusammen/.test(s))), 'ohne Beilagen kein „Alles zusammen anrichten“')
  const k = composeEntry(RECIPE_BY_ID.gruenkohl, { sides: { saettigung: NO_SIDE } })
  ok(near(amt(k, 'Zucker'), 0.25) && [...k.steps, ...k.classicSteps!].some((s) => /Prise Zucker/.test(s)), 'Grünkohl ohne Karamellkartoffeln: nur der Rest vom Zucker bleibt')
}

// ───── Eigene Beilagen („auch für andere Gerichte anbieten“) ─────
{
  const builtin = SIDES.length
  const side = toSideRecipe('eigen-1', { slot: 'saettigung', title: 'Omas Kartoffelknödel' }, { servings: 4, time: 60 }, [{ name: 'Kartoffeln mehligkochend', amount: 1000, unit: 'g' }], ['Kochen.', 'Formen.'])
  const day = '2026-12-24'
  const state = sanitize({ customSides: [side], plan: { [day]: { recipeId: GANS, servings: 3, sides: { saettigung: 'eigen-1' } } } })
  ok(state.customSides.length === 1 && SIDE_BY_ID['eigen-1'] === state.customSides[0] && SIDES.length === builtin + 1, 'beim Laden eingetragen')
  const e = state.plan[day]!
  ok(e.sides?.saettigung === 'eigen-1' && near(amt(entryRecipe(e), 'Kartoffeln mehligkochend'), 1000), 'Wahl im Plan bleibt, Menge auf 4 Portionen gerechnet')
  ok(sideText(gans, sideChoiceOf(e)) === 'mit Omas Kartoffelknödeln' && sameLength(entryRecipe(e)), 'Text und Schritte')
  ok(rankedSides(gans, 'saettigung', [], day)[0].id === 'eigen-1' && !rankedSides(gans, 'gemuese', [], day).some((x) => x.id === 'eigen-1'), 'Auswahl: am richtigen Platz, vor den eingebauten')
  ok(!rankedSides({ ...gans, sideMarks: gans.sideMarks!.map((m) => ({ ...m, is: 'eigen-1' })) }, 'saettigung', [], day).some((x) => x.id === 'eigen-1'), 'im eigenen Rezept nicht doppelt')
  // geändert: kein alter Zwischenspeicher
  registerCustom([], [], {}, [{ ...side, ingredients: [{ name: 'Kartoffeln mehligkochend', amount: 2000, unit: 'g' }] }])
  ok(near(amt(entryRecipe(e), 'Kartoffeln mehligkochend'), 2000), 'geänderte Beilage gilt sofort')
  // gelöscht
  const gone = { ...state, ...withSides(state, { save: [], drop: ['eigen-1'] }) }
  ok(!gone.customSides.length && !gone.plan[day]!.sides, 'gelöscht: offenes Gericht wieder mit Original-Beilage')
  const cooked = { ...state, plan: { [day]: { ...e, status: 'cooked' as const } } }
  ok(withSides(cooked, { save: [], drop: ['eigen-1'] }).plan[day]!.sides?.saettigung === 'eigen-1', 'gekochtes Gericht bleibt unberührt')
  const back = revertChange(state, gone, gone)
  ok(back.customSides.length === 1 && back.plan[day]!.sides?.saettigung === 'eigen-1', 'Rückgängig: Beilage und Wahl wieder da')
  registerCustom([], [], {}, [])
  ok(SIDES.length === builtin && !SIDE_BY_ID['eigen-1'] && entryRecipe(e) === gans && choiceKey(gans, sideChoiceOf(e)) === '' && sideText(gans, sideChoiceOf(e)) === '', 'abgemeldet: geplantes Gericht zeigt das Original')
  ok(cleanChoice(gans, e, true).sides?.saettigung === 'eigen-1' && !cleanChoice(gans, e).sides && !cleanChoice(gans, { sides: { saettigung: 'quatsch' } }, true).sides, 'gespeichert bleibt nur eine unbekannte EIGENE Beilage')
  // Prüfen
  const junk = sanitize({ customSides: [side, side, null, { ...side, id: 'kloesse-fertig' }, { ...side, id: 'eigen-2', slot: 'x' }, { ...side, id: 'eigen-3', ingredients: [] }, { ...side, id: 'eigen-4', title: '' }] as never })
  ok(junk.customSides.map((x) => x.id).join() === 'eigen-1' && sanitize({}).customSides.length === 0 && sanitize({ customSides: 'x' as never }).customSides.length === 0, 'sanitize: nur gültige, alte Stände leer')
  ok(parseBackup(JSON.stringify(backupBody(state))).plan[day]!.sides?.saettigung === 'eigen-1', 'Sicherung: Beilage und Wahl kommen zurück')
  registerCustom([], [], {}, [])
}

ok(SIDES.length >= 4 && DRESSINGS.length >= 2, `${SIDES.length} Beilagen, ${DRESSINGS.length} Dressings`)

if (fails) { console.error(`${fails} fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests bestanden')
