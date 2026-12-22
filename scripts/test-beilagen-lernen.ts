// Beilagen-Wahl: Lernen, Vorauswahl, Zustand, Abgleich, Rückgängig:  npx vite-node scripts/test-beilagen-lernen.ts
import { SIDES, SIDE_BY_ID } from '../src/data/beilagen'
import { RECIPE_BY_ID } from '../src/data/recipes'
import { setActiveAvoid } from '../src/avoid'
import { backupBody, parseBackup } from '../src/backup'
import { type PantryLot, cookDue, cookNow, entryRecipe, insight, recook, uncook } from '../src/kitchen'
import { buildModel, preference, type TasteInput } from '../src/learning'
import { type PickedSides, type SideLogEntry, changedKinds, logSides, preferredChoice, preferredDressing, rankedSalads, rankedSides, similarForSide } from '../src/sideLearning'
import { NO_SIDE, type SideChoice, composeEntry } from '../src/sides'
import { addTap, canPickSides, currentDressing, dropSalad, pickDressing, pickSalad, pickSide } from '../src/sidePick'
import { type AppState, sanitize } from '../src/store'
import type { RemoteTodo } from '../src/haSync'
import { applyRound, parseRemote, syncRound } from '../src/sync'
import { SIDE_LOG_MAX } from '../src/syncLocal'
import { revertChange } from '../src/undo'
import { applySuggestion, movedDinner, planActions, withDinner, withSides } from '../src/app/actions/plan'
import { profileActions } from '../src/app/actions/profile'
import { makeWeekScore } from '../src/app/weekScore'
import { suggestWeek, swapDay } from '../src/weekSuggest'
import type { PlanEntry, Recipe } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const eq = (a: unknown, b: unknown, m: string) => { const x = JSON.stringify(a); const y = JSON.stringify(b); ok(x === y, x === y ? m : `${m}\n    ist  ${x}\n    soll ${y}`) }
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6

const GANS = RECIPE_BY_ID['weihnachtsgans']
const ENTE = RECIPE_BY_ID['entenkeulen-rotkohl']
const SCHMOR = RECIPE_BY_ID['rinderschmorbraten-rotwein']
const KN: SideChoice = { sides: { saettigung: 'serviettenknoedel' } }
const DEZ = '2026-12-26'
const JUNI = '2027-06-12'
let clock = 1_000
/** Eintrag; `t` läuft mit, falls nicht angegeben */
const e = (day: string, r: Recipe, kind: SideLogEntry['kind'], pick: string, t = ++clock * 1000): SideLogEntry => ({ day, recipeId: r.id, kind, pick, t })
const salat = (id: string) => RECIPE_BY_ID[id]

// ───── 1) gleiches Gericht ─────
{
  eq(preferredChoice(GANS, [], DEZ), {}, 'ohne Protokoll: Original')
  const a = [e('2026-12-01', GANS, 'saettigung', 'serviettenknoedel')]
  eq(preferredChoice(GANS, a, DEZ), KN, 'eine Wahl genügt')
  const b = [...a, e('2026-12-08', GANS, 'saettigung', 'kroketten')]
  eq(preferredChoice(GANS, b, DEZ).sides, { saettigung: 'kroketten' }, 'letzte Wahl gewinnt')
  eq(preferredChoice(GANS, [...b].reverse(), DEZ).sides, { saettigung: 'kroketten' }, 'Reihenfolge im Protokoll egal, der Zeitpunkt zählt')
  const spaeterGetippt = [e('2026-12-24', GANS, 'saettigung', 'kroketten', 1000), e('2026-12-10', GANS, 'saettigung', 'serviettenknoedel', 2000)]
  eq(preferredChoice(GANS, spaeterGetippt, DEZ).sides, KN.sides, 'es zählt, wann angetippt wurde, nicht für welchen Tag')
  eq(preferredChoice(GANS, [...b, e('2026-12-09', GANS, 'saettigung', 'original')], DEZ), {}, '„Original“ hebt auf')
  eq(preferredChoice(GANS, [e('2026-12-01', GANS, 'gemuese', NO_SIDE)], DEZ).sides, { gemuese: NO_SIDE }, '„Ohne“ beim gleichen Gericht')
  eq(preferredChoice(GANS, [...a, e('2026-12-09', GANS, 'saettigung', 'gibtsnicht')], DEZ).sides, KN.sides, 'gelöschte Beilage: die letzte, die es noch gibt')
  eq(preferredChoice(GANS, [{ day: '2026-12-01', recipeId: GANS.id, kind: 'saettigung', pick: 'serviettenknoedel' }], DEZ), KN, 'Eintrag ohne Zeitpunkt')
}

// ───── 2) ähnliche Gerichte ─────
{
  const KEULE = RECIPE_BY_ID['gaensekeulen-rotkohl']
  const kn = (r: Recipe, d: string) => e(d, r, 'saettigung', 'serviettenknoedel')
  const one = [kn(GANS, '2026-12-01')]
  eq(preferredChoice(ENTE, one, DEZ), {}, 'ähnliches Gericht: eine Wahl reicht nicht')
  eq(preferredChoice(ENTE, [...one, kn(GANS, '2026-12-08'), kn(GANS, '2026-12-09')], DEZ), {}, 'mehrmals bei nur einem Gericht reicht auch nicht')
  const two = [...one, kn(KEULE, '2026-12-08')]
  eq(preferredChoice(ENTE, two, DEZ), KN, 'gleiche Küche, Hauptzutat und Original-Beilage: ab zwei Gerichten')
  eq(preferredChoice(ENTE, [...two, e('2026-12-09', ENTE, 'saettigung', 'original')], DEZ), {}, 'Original bei diesem Gericht schlägt Ähnliche')
  eq(preferredChoice(ENTE, [...two, e('2026-12-09', GANS, 'saettigung', 'original')], DEZ), {}, 'dort wieder aufs Original gestellt: nichts übertragen')
  eq(preferredChoice(ENTE, [e('2026-11-30', GANS, 'saettigung', 'original', 1), ...two], DEZ), KN, 'erst Original, dann umgestellt: die letzte Wahl zählt')
  eq(preferredChoice(ENTE, [...two, e('2026-12-09', KEULE, 'saettigung', 'kroketten')], DEZ), {}, 'umentschieden: je Gericht zählt nur die letzte Wahl')
  eq(preferredChoice(ENTE, [GANS, KEULE].map((r, i) => e(`2026-12-0${i + 1}`, r, 'saettigung', 'original')), DEZ), {}, '„Original“ überträgt nichts')
  eq(preferredChoice(SCHMOR, two, DEZ), {}, 'gleiche Küche und Art, andere Hauptzutat: nicht vorausgewählt')
  eq(rankedSides(SCHMOR, 'gemuese', [e('2026-12-01', GANS, 'gemuese', 'erbspueree')], DEZ)[0].id, 'erbspueree', '… steht in der Auswahl aber weiter oben')
  // größte Gruppe ähnlicher Gerichte
  const marked = Object.values(RECIPE_BY_ID).filter((r) => r.sideMarks?.some((m) => m.slot === 'saettigung'))
  const group = marked.map((r) => [r, ...marked.filter((o) => similarForSide(r, o, 'saettigung'))]).sort((a, b) => b.length - a.length)[0]
  ok(group.length >= 4, `größte Gruppe ähnlicher Gerichte: ${group.length} (${group.map((r) => r.id).join(', ')})`)
  const [ziel, a, b, c] = group
  const po = (r: Recipe, n: number) => e(`2026-12-0${n}`, r, 'saettigung', 'pommes')
  const og = (r: Recipe, n: number) => e(`2026-12-0${n}`, r, 'saettigung', 'original')
  eq([preferredChoice(ziel, [po(a, 1), po(b, 2), og(c, 3)], DEZ).sides, preferredChoice(ziel, [po(a, 1), po(b, 2)], DEZ).sides, preferredChoice(ziel, [po(a, 1), po(b, 2), og(c, 3), po(c, 4)], DEZ).sides], [undefined, { saettigung: 'pommes' }, { saettigung: 'pommes' }], '„Original“ bei einem ähnlichen Gericht ist eine Gegenstimme, bis es dort anders gewählt wird')

  // Obergrenze: wie viele andere Gerichte stellt ein Paar gleicher Wahlen höchstens um?
  const andere = (x: Recipe, y: Recipe) => {
    const log = [po(x, 1), po(y, 2)]
    return marked.filter((r) => r !== x && r !== y && preferredChoice(r, log, DEZ).sides?.saettigung === 'pommes')
  }
  const wiener = andere(RECIPE_BY_ID['wiener-schnitzel'], RECIPE_BY_ID['cordon-bleu'])
  eq(wiener.map((r) => r.id), [], 'Pommes zu Wiener Schnitzel und Cordon bleu: kein anderes Gericht umgestellt')
  let max = 0
  for (const x of marked) for (const y of marked) if (x.id < y.id) max = Math.max(max, andere(x, y).length)
  ok(max === group.length - 2 && max <= 3, `zwei gleiche Wahlen stellen höchstens ${max} von ${marked.length} Gerichten um`)

  const no = (r: Recipe, day: string) => e(day, r, 'gemuese', NO_SIDE)
  eq(preferredChoice(ENTE, [no(GANS, '2026-12-01'), no(KEULE, '2026-12-02'), no(GANS, '2026-12-03')], DEZ), {}, '„ohne“ bei anderer Original-Beilage (Rotkohl aus dem Glas): nicht übertragen')
  const noS = (r: Recipe, n: number) => e(`2026-12-0${n}`, r, 'saettigung', NO_SIDE)
  eq(preferredChoice(ENTE, [noS(GANS, 1), noS(KEULE, 2)], DEZ), {}, '„ohne“ überträgt sich nach zweien noch nicht')
  eq(preferredChoice(ENTE, [noS(GANS, 1), noS(GANS, 2), noS(GANS, 3)], DEZ), {}, '„ohne“ immer beim selben Gericht: nicht übertragen')
  const drei = [noS(GANS, 1), noS(KEULE, 2), noS(GANS, 3)]
  eq(preferredChoice(ENTE, drei, DEZ).sides, { saettigung: NO_SIDE }, '„ohne“ ab drei bei zwei Gerichten')
  eq(preferredChoice(ENTE, [...drei, e('2026-12-03', GANS, 'salad', 'feldsalat')], DEZ), {}, 'Salat statt Beilage zählt nicht als „ohne“')
  eq(preferredChoice(ENTE, [e('2026-12-01', GANS, 'salad', 'feldsalat'), e('2026-12-02', KEULE, 'salad', 'feldsalat')], DEZ), {}, 'Salat überträgt sich nicht auf ähnliche Gerichte')
}

// ───── 3) Saison und „Esse ich nicht“ ─────
{
  const saison = SIDES.find((s) => s.slot === 'gemuese' && s.season?.includes(12) && !s.season.includes(6))!
  const log = [e('2026-12-01', GANS, 'gemuese', saison.id)]
  eq([preferredChoice(GANS, log, DEZ).sides?.gemuese, preferredChoice(GANS, log, JUNI).sides?.gemuese], [saison.id, undefined], `${saison.title}: nur in der Saison`)
  const KEULE = RECIPE_BY_ID['gaensekeulen-rotkohl']
  const keulen = [e('2026-12-01', KEULE, 'gemuese', saison.id), e('2026-12-02', RECIPE_BY_ID['entenbrust-orangensauce'], 'gemuese', saison.id)]
  eq([preferredChoice(ENTE, keulen, DEZ).sides?.gemuese, preferredChoice(ENTE, keulen, JUNI).sides?.gemuese], [saison.id, undefined], 'auch übertragen nur in der Saison')
  const knAlt = [e('2026-12-01', GANS, 'saettigung', 'serviettenknoedel'), e('2026-12-02', RECIPE_BY_ID['gaensekeulen-rotkohl'], 'saettigung', 'serviettenknoedel')]
  setActiveAvoid(['Ei'])
  eq([preferredChoice(GANS, knAlt, DEZ), preferredChoice(ENTE, knAlt, DEZ)], [{}, {}], 'Gemiedenes nie vorausgewählt')
  ok(rankedSides(GANS, 'saettigung', knAlt, DEZ).findIndex((s) => s.id === 'serviettenknoedel') > 0 && rankedSides(GANS, 'saettigung', knAlt, DEZ).some((s) => s.id === 'serviettenknoedel'), 'in der Auswahl bleibt es, weiter unten')
  setActiveAvoid(['Schmand'])
  eq(preferredDressing('kopfsalat-zwiebeln', []), 'essig-oel', 'Vorgabe-Dressing gemieden: Essig-Öl')
  eq(preferredChoice(GANS, [e(DEZ, GANS, 'salad', 'kopfsalat-zwiebeln')], DEZ), { salad: 'kopfsalat-zwiebeln', dressing: 'essig-oel' }, '… auch in der Vorauswahl')
  setActiveAvoid([])
}

// ───── 4) Salat und Dressing ─────
{
  const stattdessen = [e('2027-06-01', GANS, 'gemuese', NO_SIDE), e('2027-06-01', GANS, 'salad', 'kopfsalat-zwiebeln')]
  eq(preferredChoice(GANS, stattdessen, JUNI), { sides: { gemuese: NO_SIDE }, salad: 'kopfsalat-zwiebeln' }, 'Salat stattdessen kommt zusammen wieder')
  eq(preferredChoice(GANS, stattdessen, DEZ), {}, 'Kopfsalat im Dezember: weder Salat noch „ohne“ allein')
  eq(preferredChoice(GANS, [e('2026-12-01', GANS, 'salad', 'kopfsalat-zwiebeln')], DEZ).salad, 'kopfsalat-zwiebeln', 'im Winter ausdrücklich gewählt: im Winter wieder')
  eq(preferredChoice(GANS, [...stattdessen, e('2027-06-02', GANS, 'salad', 'original')], JUNI), {}, 'Salat entfernt: keiner mehr')
  eq([preferredDressing('kopfsalat-zwiebeln', []), preferredDressing('kopfsalat-zwiebeln', [e(DEZ, salat('kopfsalat-zwiebeln'), 'dressing', NO_SIDE)]), preferredDressing('nudelsalat-klassisch', [])], ['schmand', NO_SIDE, NO_SIDE], 'Dressing: Vorgabe, „ohne“, Salat ohne Wahl')
  const d = [e('2027-06-01', GANS, 'salad', 'kopfsalat-zwiebeln'), e('2027-06-01', salat('kopfsalat-zwiebeln'), 'dressing', 'essig-oel')]
  eq(preferredChoice(GANS, d, JUNI), { salad: 'kopfsalat-zwiebeln', dressing: 'essig-oel' }, 'zuletzt gewähltes Dressing dazu')
  eq(preferredDressing('kopfsalat-zwiebeln', [...d, e('2027-06-02', salat('kopfsalat-zwiebeln'), 'dressing', 'original')]), 'schmand', 'Dressing zurück auf die Vorgabe')
}

// ───── 5) Reihenfolge ─────
{
  const log = [e('2026-12-01', ENTE, 'saettigung', 'kroketten'), e('2026-12-02', ENTE, 'saettigung', 'kroketten'), e('2026-12-03', GANS, 'saettigung', 'serviettenknoedel')]
  const s = rankedSides(GANS, 'saettigung', log, DEZ).map((x) => x.id)
  eq(s.slice(0, 2), ['serviettenknoedel', 'kroketten'], 'Beilagen: eigenes Gericht, dann Ähnliche')
  ok(!s.includes('kloesse-fertig') && s.length === SIDES.filter((x) => x.slot === 'saettigung').length - 1, 'Original steht nicht doppelt in der Liste, der Rest vollständig')
  // Original ohne Entsprechung in der Bibliothek (Markierung ohne `is`): jede Beilage ist eine echte Wahl
  const eigen = { ...GANS, sideMarks: GANS.sideMarks!.map((m) => ({ ...m, is: undefined, label: 'Hausklöße' })) } as unknown as Recipe
  ok(rankedSides(eigen, 'saettigung', [], DEZ).length === SIDES.filter((x) => x.slot === 'saettigung').length, 'Markierung ohne `is`: alle Beilagen zur Wahl')
  eq([changedKinds(eigen, {}, { sides: { saettigung: 'kloesse-fertig' } }, []), preferredChoice(eigen, [e('2026-12-01', GANS, 'saettigung', 'kloesse-fertig')], DEZ).sides], [['saettigung'], { saettigung: 'kloesse-fertig' }], '… wird gemerkt und vorausgewählt')
  const g = rankedSides(GANS, 'gemuese', [], JUNI)
  const off = (x: { season?: number[] }) => !!x.season && !x.season.includes(6)
  ok(g.findIndex(off) > g.map(off).lastIndexOf(false), 'außer Saison am Ende')
  eq(rankedSides(Object.values(RECIPE_BY_ID).find((r) => r.type === 'eintopf' && !r.sideMarks)!, 'saettigung', log, DEZ), [], 'ohne Markierung keine Beilagen')
  eq(rankedSalads(ENTE, [e('2026-12-01', GANS, 'salad', 'feldsalat')])[0].id, 'feldsalat', 'Salate: bei Ähnlichen gewählter zuerst')
  ok(rankedSalads(ENTE, [])[0].dressingChoice != null, 'ohne Gelerntes: einfache Blattsalate zuerst')
  ok(rankedSalads(ENTE, []).slice(0, 5).some((s) => s.id === 'kopfsalat-zwiebeln'), 'Kopfsalat steht auch im Winter vorn')
}

// ───── 6) Protokoll schreiben ─────
{
  eq(changedKinds(GANS, {}, KN, []), ['saettigung'], 'geändert: nur der Platz')
  eq(changedKinds(GANS, KN, { sides: { saettigung: 'kloesse-fertig' } }, []), ['saettigung'], 'Original als Beilagen-Id zählt als Original')
  eq(changedKinds(GANS, {}, { salad: 'kopfsalat-zwiebeln', dressing: 'schmand' }, []), ['salad'], 'neuer Salat mit Vorgabe-Dressing: nur der Salat')
  eq(changedKinds(GANS, { salad: 'kopfsalat-zwiebeln' }, { salad: 'kopfsalat-zwiebeln', dressing: NO_SIDE }, []), ['dressing'], 'nur das Dressing')
  let log = logSides([], GANS, DEZ, KN, ['saettigung'], 1)
  log = logSides(log, GANS, DEZ, {}, ['saettigung'], 2)
  eq(log, [{ day: DEZ, recipeId: GANS.id, kind: 'saettigung', pick: 'original', t: 2 }], 'umentschieden: ein Eintrag je Abendessen und Platz')
  ok(logSides(log, GANS, DEZ, {}, ['dressing'], 3) === log && logSides(log, RECIPE_BY_ID['nudelsalat-klassisch'], DEZ, {}, ['gemuese'], 3) === log, 'nichts Passendes angetippt: Protokoll bleibt')
  for (let i = 0; i < SIDE_LOG_MAX + 20; i++) log = logSides(log, GANS, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), KN, ['saettigung'], 10 + i)
  ok(log.length === 300 && log[299].t === 10 + SIDE_LOG_MAX + 19, 'höchstens 300, die neuesten')
}

// ───── 7) Aktionen ─────
const today = '2026-12-14'
const lot = (name: string, amount: number, unit: string, o: Partial<PantryLot> = {}): PantryLot => ({ id: name, name, amount, unit, expires: '2027-06-01', ...o })
function app(init: Partial<AppState>) {
  const box = { state: sanitize({ onboarding: 'done', ...init }), msgs: [] as string[], snaps: [] as AppState[] }
  const noop = () => {}
  const ctx = () => ({
    state: box.state,
    setState: (f: AppState | ((s: AppState) => AppState)) => { box.state = typeof f === 'function' ? f(box.state) : f },
    cal: { today, days: [today], weekStart: new Date(), setWeekStart: noop },
    ui: new Proxy({ rejected: [] }, { get: (t, k) => (k in t ? (t as Record<string | symbol, unknown>)[k] : noop) }),
    flash: (m: string, snap?: { state: AppState }) => { box.msgs.push(m); if (snap) box.snaps.push(snap.state) },
    dropUndo: noop,
    snapshot: () => ({ state: box.state, rejected: [], swipeDay: today }),
  }) as never
  return { box, act: () => planActions(ctx()), profile: () => profileActions(ctx()) }
}
const strip = (x: PlanEntry | undefined) => x && ({ sides: x.sides, salad: x.salad, dressing: x.dressing })
{
  const a = app({})
  a.act().planOn(GANS, '2026-12-16')
  eq([strip(a.box.state.plan['2026-12-16']), a.box.state.sideLog], [{}, []], 'Einplanen ohne Gelerntes: Original, kein Eintrag')
  a.act().setSides('2026-12-16', KN)
  eq(a.box.state.sideLog.map((x) => [x.day, x.recipeId, x.kind, x.pick]), [['2026-12-16', GANS.id, 'saettigung', 'serviettenknoedel']], 'setSides: Plan und Protokoll')
  ok(a.box.state.plan['2026-12-16']?.sides?.saettigung === 'serviettenknoedel' && a.box.msgs.at(-1) === 'Mittwoch: mit Serviettenknödeln ✓', `Meldung: ${a.box.msgs.at(-1)}`)
  const log = a.box.state.sideLog
  a.act().take(GANS, '2026-12-20')
  a.act().planOn(GANS, '2026-12-22')
  ok(a.box.state.sideLog === log && ['2026-12-20', '2026-12-22'].every((d) => a.box.state.plan[d]?.sides?.saettigung === 'serviettenknoedel'), 'take und planOn: Vorauswahl eingeplant, nichts ins Protokoll')
  a.act().setSides('2026-12-20', KN)
  ok(a.box.state.sideLog === log, 'unverändert ohne `tapped`: nichts gelernt')
  a.act().setSides('2026-12-20', KN, ['saettigung'])
  eq(a.box.state.sideLog.length, 2, 'Vorauswahl ausdrücklich angetippt: zählt')
  a.act().setSides('2026-12-20', { ...KN, salad: 'feldsalat' })
  eq(a.box.state.sideLog.slice(2).map((x) => x.kind), ['salad'], 'Salat dazu: die vorausgewählte Beilage zählt nicht noch einmal')

  const before = a.box.state
  a.act().setSides('2026-12-22', {})
  const after = a.box.state
  eq([after.sideLog.at(-1)?.pick, strip(after.plan['2026-12-22'])], ['original', {}], '„Original“ steht im Protokoll')
  const undone = revertChange(before, after, { ...after, defaultServings: 4 })
  eq([undone.sideLog, undone.plan, undone.defaultServings], [before.sideLog, before.plan, 4], 'Rückgängig nimmt Plan und Protokoll zurück, Späteres bleibt')

  a.act().planOn(SCHMOR, '2026-12-20')
  eq(strip(a.box.state.plan['2026-12-20']), {}, 'anderes Gericht am Tag: keine alte Wahl')
  a.act().moveDinner('2026-12-16', '2026-12-20')
  eq([a.box.state.plan['2026-12-20']?.sides, a.box.state.plan['2026-12-16']?.sides], [KN.sides, undefined], 'Tauschen nimmt die Wahl mit')

  const p: PickedSides = { choice: { sides: { saettigung: 'kroketten' } } }
  const n = a.box.state.sideLog.length
  a.act().take(ENTE, '2026-12-23', 2, p)
  a.act().planOn(ENTE, '2026-12-24', { choice: {}, tapped: ['saettigung'] })
  eq(a.box.state.sideLog.slice(n).map((x) => `${x.day} ${x.pick}`), ['2026-12-23 kroketten', '2026-12-24 original'], 'Wahl aus dem Rezeptblatt wird eingeplant und gemerkt')
  eq([a.box.state.plan['2026-12-23']?.sides, a.box.state.plan['2026-12-24']?.sides], [{ saettigung: 'kroketten' }, undefined], '… samt „Original“ trotz anderer letzter Wahl')
  a.act().setSides('2026-12-31', KN, ['saettigung'])
  ok(!a.box.state.plan['2026-12-31'], 'leerer Tag: nichts passiert')
  a.profile().resetLearning()
  eq([a.box.state.sideLog, a.box.state.plan['2026-12-23']?.sides], [[], { saettigung: 'kroketten' }], 'Gelerntes zurücksetzen: Protokoll leer, Plan bleibt')
}
{
  const a = app({ sideLog: [e('2026-12-01', GANS, 'saettigung', 'serviettenknoedel')], pantry: [lot('Brötchen vom Vortag', 10, 'Stk'), lot('Kroketten TK', 1, 'g')] })
  a.act().finishCooking(GANS, 2)
  eq([strip(a.box.state.plan[today]), a.box.state.sideLog.length], [{}, 1], 'ungeplant gekocht ohne Wahl: Original, kein Eintrag')
  const b = app({ pantry: [lot('Brötchen vom Vortag', 10, 'Stk')] })
  b.act().finishCooking(GANS, 2, undefined, false, { choice: KN })
  ok(b.box.state.plan[today]?.sides?.saettigung === 'serviettenknoedel' && near(b.box.state.pantry[0].amount, 7) && b.box.state.sideLog.length === 1, 'ungeplant gekocht mit Wahl: abgezogen und gemerkt')
  const c = app({ plan: { '2026-12-16': { recipeId: GANS.id, servings: 2, ...KN, salad: 'feldsalat', swap: { Milch: 'Sahne' } } } })
  c.act().finishCooking(GANS, 2, undefined, false, { choice: {}, tapped: [] })
  eq([strip(c.box.state.plan[today]), c.box.state.plan[today]?.swap, c.box.state.plan['2026-12-16']], [{}, { Milch: 'Sahne' }, undefined], 'für später geplant, heute mit Original gekocht: alte Wahl weg, Ersatz bleibt')
  const d = app({ plan: { [today]: { recipeId: GANS.id, servings: 2 } }, pantry: [lot('Brötchen vom Vortag', 10, 'Stk')] })
  d.act().finishCooking(GANS, 2, undefined, false, { choice: KN, tapped: ['saettigung'] })
  eq([strip(d.box.state.plan[today]), d.box.state.plan[today]?.status, d.box.state.sideLog.length, d.box.state.pantry[0].amount], [strip({ recipeId: '', servings: 2, ...KN }), 'cooked', 1, 7], 'heute geplant, aus dem Rezepte-Tab mit anderer Beilage gekocht: abgezogen und gemerkt wird das Gezeigte')
  // schon eingetragen, dann noch einmal „Fertig gekocht“ mit anderer Beilage
  const g = app({ plan: { [today]: { recipeId: GANS.id, servings: 2 } }, pantry: [lot('Brötchen vom Vortag', 10, 'Stk'), lot('Kartoffelklöße fertig', 8, 'Pck')] })
  g.act().finishCooking(GANS, 2)
  const nach1 = near(g.box.state.pantry.find((l) => l.name === 'Kartoffelklöße fertig')!.amount, 8 - 4 / 6)
  g.act().finishCooking(GANS, 2, undefined, false, { choice: KN, tapped: ['saettigung'] })
  const menge = (n: string) => g.box.state.pantry.find((l) => l.name === n)?.amount
  eq([nach1, menge('Kartoffelklöße fertig'), menge('Brötchen vom Vortag'), g.box.state.plan[today]?.sides, g.box.state.plan[today]?.status, g.box.state.sideLog.length], [true, 8, 7, KN.sides, 'cooked', 1], 'schon gekocht, noch einmal mit anderer Beilage: Vorrat umgebucht und gemerkt')
  const vorher = g.box.state.pantry
  g.act().finishCooking(GANS, 2)
  ok(g.box.state.pantry === vorher && g.box.state.plan[today]?.sides?.saettigung === 'serviettenknoedel', '… ohne Wahl noch einmal: nichts ändert sich')
}

// ───── 8) schon gekocht ─────
{
  const day = '2026-12-13'
  const pantry = [lot('Brötchen vom Vortag', 10, 'Stk'), lot('Kartoffelklöße fertig', 2, 'Pck'), lot('Milch', 1000, 'ml'), lot('Butter', 250, 'g'), lot('Ei', 6, 'Stk'), lot('Zwiebel', 5, 'Stk'), lot('Petersilie', 2, 'Bund')]
  const plan = { [day]: { recipeId: GANS.id, servings: 2 } as PlanEntry }
  const cooked = cookDue(plan, pantry, today)
  // danach gekauft: gehört nicht zum gekochten Tag
  const later = [...cooked.pantry, lot('Gans küchenfertig', 9, 'Stk'), lot('Gans', 9, 'Stk')]
  const amounts = (p: PantryLot[]) => Object.fromEntries(p.map((l) => [l.name, Math.round(l.amount * 1000) / 1000]))
  const same = (a: Record<string, unknown>, b: Record<string, unknown>, m: string) => { const sort = (o: Record<string, unknown>) => Object.entries(o).sort(([x], [y]) => (x < y ? -1 : 1)); eq(sort(a), sort(b), m) }
  const st = sanitize({ plan: cooked.plan, pantry: later, onboarding: 'done' })
  const s1 = withSides(st, day, KN, undefined, 5)
  const want = cookDue({ [day]: { recipeId: GANS.id, servings: 2, ...KN } }, pantry, today)
  same(amounts(s1.pantry), { ...amounts(want.pantry), Gans: 9, 'Gans küchenfertig': 9 }, 'gekocht, dann geändert: Vorrat wie gleich mit der neuen Beilage gekocht, später Gekauftes unberührt')
  eq([s1.plan[day]?.status, s1.plan[day]?.sides, s1.sideLog.length], ['cooked', KN.sides, 1], 'bleibt gekocht, Wahl gemerkt')
  same(amounts(uncook(s1.plan[day]!, s1.pantry)), { ...amounts(pantry), Gans: 9, 'Gans küchenfertig': 9 }, '„nicht gekocht“ danach: genau der Ausgangsvorrat')
  const s2 = withSides(s1, day, {}, undefined, 6)
  same(amounts(s2.pantry), amounts(st.pantry), 'zurück aufs Original: wie vorher')
  const s3 = withSides(st, day, {}, ['saettigung'], 7)
  ok(s3.pantry === st.pantry && s3.sideLog.length === 1, 'gekocht, Original bestätigt: Vorrat unberührt, Wahl gemerkt')
  const skipped = { ...st, plan: { [day]: { recipeId: GANS.id, servings: 2, status: 'skipped' as const } } }
  ok(withSides(skipped, day, KN, undefined, 8).pantry === st.pantry, 'nicht gekocht: Vorrat unberührt')

  // war weniger da als nötig, darf nicht mehr zurückkommen, als entnommen wurde
  const wenig = cookDue({ [day]: { recipeId: SCHMOR.id, servings: 2 } }, [lot('Butter', 15, 'g')], today)
  const r = recook(wenig.plan[day]!, { ...wenig.plan[day]!, sides: { saettigung: NO_SIDE } }, wenig.pantry, day)
  ok(!r.pantry.length && near(r.entry.consumed![0].amount, 15), 'nur 15 von 40 g Butter da, ohne Knödel noch 20 nötig: nichts zurück')
  // angebrochene Packung bleibt angebrochen
  const milch = cookDue({ [day]: { recipeId: SCHMOR.id, servings: 2 } }, [lot('Butter', 250, 'g', { expires: '2028-01-01' })], today)
  const m = recook(milch.plan[day]!, { ...milch.plan[day]!, sides: { saettigung: NO_SIDE } }, milch.pantry, day)
  eq([m.pantry[0].amount, m.pantry[0].expires], [230, milch.pantry[0].expires], 'Teil zurück: Packung bleibt angebrochen')
  // Portionsfaktor vom Kochtag: damals 1,1 gelernt, heute 1
  const f11 = cookDue(plan, pantry, today, 1.1)
  const r11 = recook(f11.plan[day]!, { ...f11.plan[day]!, ...KN }, f11.pantry, day, 1)
  const w11 = cookDue({ [day]: { recipeId: GANS.id, servings: 2, ...KN } }, pantry, today, 1.1)
  same(amounts(r11.pantry), amounts(w11.pantry), 'umgebucht mit dem Portionsfaktor vom Kochtag, nicht mit dem heutigen')
  // knapp: aus einer einzigen, nicht gedeckten Zutat lässt sich kein Faktor ablesen → heutiger Faktor
  const knapp = cookDue({ [day]: { recipeId: SCHMOR.id, servings: 2 } }, [lot('Butter', 38, 'g'), lot('Kroketten TK', 1000, 'g')], today)
  const rk = recook(knapp.plan[day]!, { ...knapp.plan[day]!, sides: { saettigung: 'kroketten' } }, knapp.pantry, day, 1.1)
  ok(near(rk.pantry.find((l) => l.name === 'Kroketten TK')!.amount, 1000 - 440), 'Faktor nicht ermittelbar: der heutige gilt')
  const a = app({ plan: cooked.plan, pantry: later })
  a.act().setSides(day, KN)
  ok(/Vorrat angepasst/.test(a.box.msgs.at(-1)!), `Meldung: ${a.box.msgs.at(-1)}`)
}

// ───── 9) Wochenvorschlag ─────
{
  const days = ['2026-12-19', '2026-12-20']
  const sideLog = [e('2026-12-01', GANS, 'saettigung', 'serviettenknoedel'), e('2026-12-01', GANS, 'salad', 'feldsalat')]
  const pantry = [lot('Brötchen vom Vortag', 6, 'Stk', { expires: '2026-12-21' })]
  const base = { days, plan: {}, bakePlan: {}, today, wish: { cuisines: [], kinds: [] }, pantry, servings: 2 }
  const only = (r: Recipe) => (x: Recipe) => (x.id === r.id ? 100 : 0)
  const s = suggestWeek({ ...base, days: [days[0]], score: only(GANS), sideLog })
  eq([s.days[0].recipeId, s.days[0].choice], [GANS.id, { ...KN, salad: 'feldsalat' }], 'Vorschlag trägt die Vorauswahl')
  ok(/Brötchen/.test(s.days[0].reason) && !/Brötchen/.test(suggestWeek({ ...base, days: [days[0]], score: only(GANS) }).days[0].reason), 'Begründung rechnet mit der Beilage')
  const r = applySuggestion({ plan: {}, sideLog: [] }, s, 2, {}, today)
  eq(strip(r.plan[days[0]]), { ...KN, salad: 'feldsalat' }, 'Übernehmen plant genau die Vorschau')
  const alt = applySuggestion({ plan: {}, sideLog }, { days: [{ day: days[0], recipeId: GANS.id, reason: '' }], notes: [] }, 2, {}, today)
  eq(alt.plan[days[0]]?.sides, KN.sides, 'Vorschlag ohne Wahl: Vorauswahl beim Übernehmen')
  const sw = swapDay({ ...base, days: [days[0]], score: only(ENTE), sideLog }, s, days[0], new Set())
  eq([sw.days[0].recipeId, sw.days[0].choice], [ENTE.id, {}], '🔄: Wahl des alten Gerichts bleibt nicht hängen')

  const score = (log?: SideLogEntry[], lots = pantry) => makeWeekScore({
    days, today, plan: {}, leftovers: lots, servings: 2, prices: {}, lastSeen: new Map(), jitter: new Map(), others: [], rotation: {}, sideLog: log,
    taste: buildModel({ plan: {}, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, wasted: [], today } as unknown as TasteInput),
  })
  ok(score(sideLog)(GANS, days[0], []) !== score()(GANS, days[0], []) && score(sideLog)(ENTE, days[0], []) === score()(ENTE, days[0], []), 'Rangfolge rechnet mit der Beilage, andere Gerichte unverändert')
  const cost = (r: Recipe) => insight(r, 2, [], today, {}, new Map(), 0).cost
  ok(cost(entryRecipe(r.plan[days[0]]!)) !== cost(GANS) && composeEntry(GANS, s.days[0].choice!) !== GANS, 'Preis mit Beilage und Salat')
  // Gans verbraucht die Brötchen: am zweiten Tag nicht mehr da
  const knoedelLog = [...sideLog, e('2026-12-02', SCHMOR, 'saettigung', 'original')]
  ok(score(knoedelLog)(SCHMOR, days[1], [GANS]) < score(undefined)(SCHMOR, days[1], [GANS]), 'schon Vorgeschlagenes verbraucht den Vorrat mit seiner Beilage')
}

// ───── 10) Laden, Sicherung ─────
const full = sanitize({ onboarding: 'done', sideLog: [e('2026-12-01', GANS, 'saettigung', 'serviettenknoedel'), e('2026-12-01', salat('feldsalat'), 'dressing', NO_SIDE)] })
{
  eq(full.sideLog.length, 2, 'Laden behält Gültiges')
  eq(sanitize({ onboarding: 'done' }).sideLog, [], 'alter Stand ohne Protokoll')
  eq(sanitize({ sideLog: 'x' }).sideLog, [], 'falscher Typ')
  const k = { day: DEZ, recipeId: GANS.id, kind: 'saettigung', pick: 'reis' }
  eq(sanitize({ sideLog: [null, 3, [], {}, { ...k, day: 'x' }, { ...k, kind: 'quatsch' }, { ...k, pick: 5 }, { ...k, recipeId: '' }, { ...k, t: 'x' }] }).sideLog, [k], 'kaputte Einträge fallen weg')
  eq(sanitize({ sideLog: [{ ...k, t: 9, pick: 'neu' }, { ...k, t: 5 }] }).sideLog.map((x) => x.pick), ['neu'], 'doppelter Eintrag: der neuere')
  const unknown = sanitize({ sideLog: [{ ...k, recipeId: 'my-weg', pick: 'weg' }] }).sideLog
  ok(unknown.length === 1 && JSON.stringify(preferredChoice(GANS, unknown, DEZ)) === '{}' && rankedSides(GANS, 'saettigung', unknown, DEZ).length > 0, 'unbekanntes Gericht: bleibt gespeichert, stört nicht')
  eq(parseBackup(JSON.stringify(backupBody(full))).sideLog, full.sideLog, 'Sicherung hin und zurück')
}

// ───── 11) Familien-Abgleich ─────
{
  let todos: (RemoteTodo & { description: string })[] = []
  let uid = 1
  let now = Date.UTC(2026, 11, 14, 10)
  const round = (s: AppState, me: string): AppState => {
    const res = syncRound({ state: s, todos, now: (now += 60_000), today, me })
    for (const o of res.ops) {
      if (o.op === 'add') todos.push({ uid: `u${uid++}`, summary: o.summary, description: o.description, status: 'needs_action' } as never)
      else if (o.op === 'update') todos = todos.map((t) => (t.uid === o.uid ? { ...t, description: o.description } : t))
      else todos = todos.filter((t) => t.uid !== o.uid)
    }
    return applyRound(s, res).state
  }
  let marc = round(full, 'Marc')
  let lisa = round(sanitize({ onboarding: 'done' }), 'Lisa')
  eq(lisa.sideLog, full.sideLog, 'Lisa bekommt die Wahlen des Haushalts')
  ok([...parseRemote(todos).docs.get('prefs')!.constructor === Object ? Object.keys(parseRemote(todos).docs.get('prefs')!) : []].some((k) => k === `side:2026-12-01|saettigung|${GANS.id}`), 'eindeutiger Schlüssel im gemeinsamen Dokument')
  // Lisa stellt dasselbe Abendessen um, Marc wählt für ein anderes
  lisa = { ...lisa, sideLog: logSides(lisa.sideLog, GANS, '2026-12-01', {}, ['saettigung'], now) }
  marc = { ...marc, sideLog: logSides(marc.sideLog, ENTE, '2026-12-02', KN, ['saettigung'], now + 1) }
  lisa = round(lisa, 'Lisa')
  marc = round(marc, 'Marc')
  lisa = round(lisa, 'Lisa')
  eq(marc.sideLog, lisa.sideLog, 'beide Änderungen zusammengeführt')
  eq([marc.sideLog.length, preferredChoice(GANS, marc.sideLog, DEZ), preferredChoice(ENTE, lisa.sideLog, DEZ)], [3, {}, KN], 'Vorauswahl auf beiden Geräten gleich')
  // Rückgängig bzw. Zurücksetzen wandert mit
  marc = round({ ...marc, sideLog: [] }, 'Marc')
  lisa = round(lisa, 'Lisa')
  marc = round(marc, 'Marc')
  eq([lisa.sideLog, marc.sideLog], [[], []], 'Löschung wandert mit und kommt nicht zurück')
}

// ───── 12) Gekocht und gleichzeitig geändert ─────
{
  let todos: (RemoteTodo & { description: string })[] = []
  let uid = 1
  let now = Date.UTC(2026, 11, 14, 10)
  const round = (s: AppState, me: string): AppState => {
    const res = syncRound({ state: s, todos, now: (now += 60_000), today, me })
    for (const o of res.ops) {
      if (o.op === 'add') todos.push({ uid: `u${uid++}`, summary: o.summary, description: o.description, status: 'needs_action' } as never)
      else if (o.op === 'update') todos = todos.map((t) => (t.uid === o.uid ? { ...t, description: o.description } : t))
      else todos = todos.filter((t) => t.uid !== o.uid)
    }
    return applyRound(s, res).state
  }
  const start = () => {
    todos = []
    const marc = round(sanitize({ onboarding: 'done', plan: { [today]: { recipeId: GANS.id, servings: 2 } }, pantry: [lot('Kartoffelklöße fertig', 8, 'Pck'), lot('Brötchen vom Vortag', 10, 'Stk')] }), 'Marc')
    return { marc, lisa: round(sanitize({ onboarding: 'done' }), 'Lisa') }
  }
  const cook = (s: AppState) => ({ ...s, ...cookNow(s.plan, s.pantry, today, { recipeId: GANS.id, servings: 2 }) })
  const view = (s: AppState) => [s.plan[today]?.status, s.plan[today]?.consumed?.length, Math.round(s.pantry.find((l) => l.name === 'Kartoffelklöße fertig')!.amount * 100) / 100]
  for (const zuerst of ['Marc', 'Lisa'] as const) for (const change of [KN, { servings: 3 }]) {
    let { marc, lisa } = start()
    marc = cook(marc)
    lisa = { ...lisa, plan: { ...lisa.plan, [today]: { ...lisa.plan[today]!, ...change } } }
    if (zuerst === 'Marc') { marc = round(marc, 'Marc'); lisa = round(lisa, 'Lisa'); marc = round(marc, 'Marc') }
    else { lisa = round(lisa, 'Lisa'); marc = round(marc, 'Marc'); lisa = round(lisa, 'Lisa') }
    eq([view(marc), view(lisa)], [['cooked', 1, 7.33], ['cooked', 1, 7.33]], `Marc kocht, Lisa ändert ${'sides' in change ? 'die Beilage' : 'die Portionen'}, ${zuerst} gleicht zuerst ab: bleibt gekocht`)
    const later = cookDue(lisa.plan, lisa.pantry, '2026-12-15')
    ok(!later.changed, '… und wird am nächsten Tag nicht noch einmal abgezogen')
    // stabil, kein Hin und Her
    const text = JSON.stringify([marc.plan, lisa.plan])
    marc = round(marc, 'Marc'); lisa = round(lisa, 'Lisa')
    ok(JSON.stringify([marc.plan, lisa.plan]) === text, '… und bleibt so')
  }
  // zurückgenommen, nachdem „gekocht“ überall bekannt war
  for (const status of ['skipped', undefined] as const) {
    let { marc, lisa } = start()
    marc = round(cook(marc), 'Marc')
    lisa = round(lisa, 'Lisa')
    lisa = { ...lisa, pantry: uncook(lisa.plan[today]!, lisa.pantry), plan: { ...lisa.plan, [today]: { ...lisa.plan[today]!, status, consumed: undefined } } }
    lisa = round(lisa, 'Lisa')
    marc = round(marc, 'Marc')
    eq(view(marc), [status, undefined, 8], `${status ? '„nicht gekocht“' : 'Rückgängig'} gewinnt`)
  }
}

// ───── 13) Antippen in der Auswahl ─────
{
  const none: SideChoice = {}
  eq(pickSide(GANS, none, 'saettigung', 'serviettenknoedel'), { choice: KN, tapped: ['saettigung'] }, 'Beilage antippen')
  eq(pickSide(GANS, { ...KN, salad: 'feldsalat' }, 'saettigung', undefined), { choice: { salad: 'feldsalat' }, tapped: ['saettigung'] }, 'Original: nur dieser Platz zurück, Salat bleibt')
  eq(pickSalad(GANS, KN, 'kopfsalat-zwiebeln', [], 'saettigung'), { choice: { sides: { saettigung: NO_SIDE }, salad: 'kopfsalat-zwiebeln' }, tapped: ['saettigung', 'salad'] }, 'Salat stattdessen: Beilage weg, Salat dazu')
  // gelerntes Dressing kommt mit, zählt aber nicht als angetippt
  const learned = logSides([], GANS, DEZ, { salad: 'kopfsalat-zwiebeln', dressing: 'senf-honig' }, ['dressing'], 1)
  const s = pickSalad(GANS, none, 'kopfsalat-zwiebeln', learned)
  eq(s, { choice: { salad: 'kopfsalat-zwiebeln', dressing: 'senf-honig' }, tapped: ['salad'] }, 'Salat bringt das gelernte Dressing mit, angetippt ist nur der Salat')
  eq(currentDressing({ salad: 'kopfsalat-zwiebeln' }), 'schmand', 'Vorgabe des Salats gilt als gewählt')
  eq(pickDressing(GANS, s.choice, 'schmand').choice, { salad: 'kopfsalat-zwiebeln' }, 'Vorgabe gewählt: nichts Eigenes am Plan')
  eq(pickDressing(GANS, s.choice, NO_SIDE).choice, { salad: 'kopfsalat-zwiebeln', dressing: NO_SIDE }, 'ohne Dressing')
  eq(pickSalad(GANS, pickDressing(GANS, s.choice, NO_SIDE).choice, 'kopfsalat-zwiebeln', learned).choice.dressing, NO_SIDE, 'derselbe Salat noch einmal: Dressing bleibt')
  eq(dropSalad(GANS, { ...KN, salad: 'kopfsalat-zwiebeln', dressing: NO_SIDE }).choice, KN, 'Salat entfernen: Beilage bleibt')
  // mehrere Antipper vor dem Einplanen
  let t = addTap({ choice: none, tapped: [] }, pickSalad(GANS, none, 'kopfsalat-zwiebeln', []))
  t = addTap(t, pickDressing(GANS, t.choice, 'essig-oel'))
  eq(t.tapped, ['salad', 'dressing'], 'Salat und Dressing angetippt')
  t = addTap(t, pickSalad(GANS, t.choice, 'feldsalat', []))
  eq(t, { choice: { salad: 'feldsalat' }, tapped: ['salad'] }, 'anderer Salat: sein Dressing ist nur vorausgewählt')
  ok(canPickSides(GANS) && canPickSides(RECIPE_BY_ID.carbonara) && !canPickSides(RECIPE_BY_ID['kopfsalat-zwiebeln']) && !canPickSides(RECIPE_BY_ID['brot-box']), 'Salat dazu nur beim Abendessen')
}

// ───── 14) Rest ─────
{
  const st = sanitize({ onboarding: 'done', plan: { [DEZ]: { recipeId: GANS.id, servings: 2, ...KN, salad: 'feldsalat' }, '2026-12-27': { recipeId: SCHMOR.id, servings: 2 } } })
  eq(strip(withDinner(st, DEZ, { recipeId: ENTE.id, servings: 2 }).plan[DEZ]), {}, 'withDinner: nichts vom alten Gericht')
  eq(strip(movedDinner(st, '2026-12-27', DEZ, today)!.plan['2026-12-27']), { ...KN, salad: 'feldsalat' }, 'getauscht: Wahl steht beim Gericht')
  // weggeworfene Brötchen: das Gericht zählt mit der gekochten Beilage, nicht mit dem Original
  const waste = (choice: SideChoice) => buildModel({ plan: { '2026-12-10': { recipeId: GANS.id, servings: 2, status: 'cooked', ...choice } }, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, wasted: [{ name: 'Brötchen vom Vortag', amount: 2, unit: 'Stk', date: '2026-12-11', value: 1 }], today } as unknown as TasteInput)
  ok(preference(waste(KN), GANS).score < preference(waste({}), GANS).score, 'Weggeworfenes: Zutaten der gewählten Beilage zählen')
  ok(!!SIDE_BY_ID.serviettenknoedel && !!SIDE_BY_ID.kroketten, 'benutzte Beilagen vorhanden')
}

if (fails) { console.error(`${fails} fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests bestanden')
