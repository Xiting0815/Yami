/**
 * Lernen aus der Beilagen-Wahl: Vorauswahl beim Einplanen und Reihenfolge in der Auswahl. Rein, ohne React und Speicher.
 *
 * SIGNAL    Nur was jemand antippt, steht im Protokoll (`AppState.sideLog`), auch „Original“ und „Ohne“. Was Gusto selbst
 *           vorauswählt, wird nie eingetragen, sonst bestätigte sich eine einzige Wahl von allein (wie `noTakes` in learning.ts).
 *           Ein Eintrag je Abendessen und Platz: wer sich umentscheidet, ersetzt seinen Eintrag. Gilt für den ganzen Haushalt.
 * VORAUSWAHL (`preferredChoice`)
 *   1. Gleiches Gericht: die letzte Wahl, eine genügt. „Original“ hebt frühere Wahlen auf.
 *   2. Sonst, nur für Beilagen: was bei ähnlichen Gerichten am häufigsten gewählt wurde, ab 2 gleichen Wahlen. Ähnlich =
 *      gleiche Küche und gleiche Hauptzutat, ergibt das nichts, gleiche Küche und gleiche Art. „Original“ überträgt nichts,
 *      „ohne“ erst ab 3 Wahlen bei mindestens 2 Gerichten und nie, wenn stattdessen ein Salat dazukam.
 *   Nie vorausgewählt: Gemiedenes („Esse ich nicht“) und Saisongemüse außerhalb der Saison. Dann gilt beim gleichen Gericht die
 *   letzte Wahl davor, die passt. Salate werden nicht auf ähnliche Gerichte übertragen, sie stehen dort nur weiter oben.
 * REIHENFOLGE (`rankedSides`, `rankedSalads`)  Gelerntes zuerst, dann eigene Beilagen, dann die Bibliothek, außer Saison und Gemiedenes ans Ende.
 * Salate mit Dressing-Wahl stehen immer vorn, auch außer Saison: Kopfsalat und Gurke gibt es das ganze Jahr (Hinweis bleibt).
 */
import { SIDES, SIDE_BY_ID, isOwnSide } from './data/beilagen'
import { DRESSING_BY_ID } from './data/dressings'
import { RECIPE_BY_ID } from './data/recipes'
import { seasonOf } from './data/season'
import { mainProtein } from './learning'
import { NO_SIDE, type SideChoice, cleanChoice, sideAvoidTerms } from './sides'
import { type SideKind, type SideLogEntry, sideLogTime, sideLogKey, SIDE_LOG_MAX } from './syncLocal'
import { SIDE_SLOTS, isSalat, type PlanEntry, type Recipe, type SideRecipe, type SideSlot } from './types'

export type { SideKind, SideLogEntry } from './syncLocal'

/** `pick` für „wie im Rezept“; beim Salat: keiner dazu; beim Dressing: die Vorgabe des Salats */
export const ORIGINAL = 'original'
const SIDE_KINDS: SideKind[] = [...SIDE_SLOTS, 'salad', 'dressing']
/** gleiche Wahlen bei ähnlichen Gerichten, ab denen eine Beilage bzw. „ohne“ übertragen wird */
const TRANSFER_MIN = 2
const TRANSFER_MIN_NONE = 3

/** Wahl aus dem Rezeptblatt beim Einplanen. `tapped` = was angetippt wurde; fehlt es, zählt, was von der Vorauswahl abweicht */
export interface PickedSides {
  choice: SideChoice
  tapped?: SideKind[]
}

const own = <T>(map: Record<string, T>, id: string | undefined): T | undefined =>
  id != null && Object.prototype.hasOwnProperty.call(map, id) ? map[id] : undefined
const monthOf = (iso: string) => Number(iso.slice(5, 7))

// ───────────── Protokoll lesen ─────────────

const sortedCache = new WeakMap<SideLogEntry[], { n: number; out: SideLogEntry[] }>()
/** nach Zeitpunkt des Antippens, neueste zuletzt */
function sorted(log: SideLogEntry[]): SideLogEntry[] {
  const hit = sortedCache.get(log)
  if (hit?.n === log.length) return hit.out
  const out = [...log].sort((a, b) => sideLogTime(a) - sideLogTime(b))
  sortedCache.set(log, { n: log.length, out })
  return out
}

/** Hauptzutat ist teuer zu bestimmen und wird je Vorschlag tausendfach gebraucht */
const proteinCache = new WeakMap<Recipe, string>()
function proteinOf(r: Recipe): string {
  let p = proteinCache.get(r)
  if (p == null) proteinCache.set(r, (p = mainProtein(r)))
  return p
}
const sameProtein = (a: Recipe, b: Recipe) => proteinOf(a) !== 'vegetarisch' && proteinOf(a) === proteinOf(b)
const sameStyle = (a: Recipe, b: Recipe) => a.type === b.type && a.cuisine === b.cuisine

/** zum selben Abendessen gewählter Salat („Salat stattdessen“) */
const saladWith = (e: SideLogEntry, list: SideLogEntry[]) =>
  list.find((x) => x.kind === 'salad' && x.day === e.day && x.recipeId === e.recipeId && x.pick !== ORIGINAL)?.pick

// ───────────── Vorauswahl ─────────────

const sideFits = (s: SideRecipe | undefined, slot: SideSlot, day: string): s is SideRecipe =>
  !!s && s.slot === slot && (!s.season || s.season.includes(monthOf(day))) && !sideAvoidTerms(s).length

/** Kopfsalat gibt es auch im Winter: wer ihn dann ausdrücklich nimmt, bekommt ihn auch dann vorausgewählt */
const saladFits = (e: SideLogEntry, day: string) => {
  const s = own(RECIPE_BY_ID, e.pick)
  if (!s || !isSalat(s) || sideAvoidTerms(s).length) return false
  return !seasonOf(s, monthOf(day)).out.length || seasonOf(s, monthOf(e.day)).out.length > 0
}

/** Beilage, die bei ähnlichen Gerichten oft genug gewählt wurde */
function transferred(r: Recipe, slot: SideSlot, list: SideLogEntry[], day: string): string | undefined {
  for (const similar of [sameProtein, sameStyle]) {
    const count = new Map<string, { n: number; last: number; dishes: Set<string> }>()
    /** Gerichte, die später wieder aufs Original gestellt wurden: frühere Wahlen zählen nicht mehr */
    const reset = new Set<string>()
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i]
      if (e.kind !== slot || e.recipeId === r.id || reset.has(e.recipeId)) continue
      if (e.pick === ORIGINAL) {
        reset.add(e.recipeId)
        continue
      }
      const o = own(RECIPE_BY_ID, e.recipeId)
      if (!o || o.cuisine !== r.cuisine || !similar(r, o)) continue
      if (e.pick === NO_SIDE ? saladWith(e, list) : !sideFits(own(SIDE_BY_ID, e.pick), slot, day)) continue
      const c = count.get(e.pick) ?? { n: 0, last: i, dishes: new Set<string>() }
      count.set(e.pick, { n: c.n + 1, last: c.last, dishes: c.dishes.add(e.recipeId) })
    }
    const best = [...count]
      .filter(([pick, c]) => (pick === NO_SIDE ? c.n >= TRANSFER_MIN_NONE && c.dishes.size >= 2 : c.n >= TRANSFER_MIN))
      .sort(([, a], [, b]) => b.n - a.n || b.last - a.last)[0]
    if (best) return best[0]
  }
  return undefined
}

/** Vorauswahl beim Einplanen von `r` am Tag `day` (leer = Original). Ergebnis nie ins Protokoll schreiben. */
export function preferredChoice(r: Recipe, log: SideLogEntry[], day: string): SideChoice {
  if (!log.length || r.meal !== 'dinner' || r.basic) return {}
  const list = sorted(log)
  const mine = list.filter((e) => e.recipeId === r.id && e.kind !== 'dressing').reverse()
  /** letzte passende Wahl; „Original“ beendet die Suche */
  const last = (kind: SideKind, fits: (e: SideLogEntry) => boolean) => {
    const e = mine.find((x) => x.kind === kind && (x.pick === ORIGINAL || fits(x)))
    return e && e.pick !== ORIGINAL ? e.pick : undefined
  }
  const salad = last('salad', (e) => saladFits(e, day))
  const sides: NonNullable<SideChoice['sides']> = {}
  for (const { slot } of r.sideMarks ?? []) {
    const pick = mine.some((e) => e.kind === slot)
      // „ohne“ mit Salat statt der Beilage nur, wenn auch wieder ein Salat dazukommt
      ? last(slot, (e) => (e.pick === NO_SIDE ? !!salad || !saladWith(e, list) : sideFits(own(SIDE_BY_ID, e.pick), slot, day)))
      : transferred(r, slot, list, day)
    if (pick) sides[slot] = pick
  }
  const dressing = salad && dressingChange(salad, log)
  return cleanChoice(r, { sides, salad, dressing })
}

/** vorausgewähltes Dressing zu einem Salat: das zuletzt gewählte, sonst die Vorgabe; `NO_SIDE` = ohne */
export function preferredDressing(saladId: string, log: SideLogEntry[]): string {
  const std = own(RECIPE_BY_ID, saladId)?.dressingChoice?.default
  if (!std) return NO_SIDE
  const fits = (id: string) => {
    const d = own(DRESSING_BY_ID, id)
    return id === NO_SIDE || (!!d && !sideAvoidTerms(d).length)
  }
  const e = sorted(log).filter((x) => x.kind === 'dressing' && x.recipeId === saladId).reverse().find((x) => x.pick === ORIGINAL || fits(x.pick))
  // Vorgabe gemieden: Essig und Öl passt zu jedem Blattsalat
  return [e && e.pick !== ORIGINAL ? e.pick : std, std, 'essig-oel'].find(fits) ?? NO_SIDE
}

/** vorausgewähltes Dressing, falls es von der Vorgabe des Salats abweicht (nur dann steht es am Plan-Eintrag) */
function dressingChange(saladId: string, log: SideLogEntry[]): string | undefined {
  const d = preferredDressing(saladId, log)
  return d === own(RECIPE_BY_ID, saladId)?.dressingChoice?.default ? undefined : d
}

// ───────────── Reihenfolge in der Auswahl ─────────────

/** wie oft bei diesem, bei ähnlichen und bei anderen Gerichten gewählt; die letzte Wahl bei diesem Gericht steht ganz oben */
function pickScores(r: Recipe, kind: SideKind, log: SideLogEntry[]): Map<string, number> {
  const out = new Map<string, number>()
  const add = (id: string, n: number) => out.set(id, (out.get(id) ?? 0) + n)
  const list = sorted(log).filter((e) => e.kind === kind && e.pick !== ORIGINAL && e.pick !== NO_SIDE)
  for (const e of list) {
    const o = own(RECIPE_BY_ID, e.recipeId)
    add(e.pick, e.recipeId === r.id ? 5 : o && sameProtein(r, o) ? 2 : o && sameStyle(r, o) ? 1 : 0.2)
  }
  const last = list.filter((e) => e.recipeId === r.id).pop()
  if (last) add(last.pick, 10_000)
  return out
}

function ranked<T extends { id: string }>(items: T[], scores: Map<string, number>, late: (x: T) => number): T[] {
  return items
    .map((x) => ({ x, late: late(x), score: scores.get(x.id) ?? 0 }))
    .sort((a, b) => a.late - b.late || b.score - a.score)
    .map(({ x }) => x)
}
const lateness = (avoided: boolean, offSeason: boolean) => (avoided ? 2 : 0) + (offSeason ? 1 : 0)

/** Beilagen zum Tauschen, ohne die des Originals (die steht als „Original“ darüber); leer, wenn der Platz nicht markiert ist */
export function rankedSides(r: Recipe, slot: SideSlot, log: SideLogEntry[], day: string): SideRecipe[] {
  const mark = r.sideMarks?.find((m) => m.slot === slot)
  if (!mark) return []
  const scores = pickScores(r, slot, log)
  // eigene Beilagen vor den eingebauten, die noch nie gewählt wurden
  for (const s of SIDES) if (isOwnSide(s.id) && !scores.has(s.id)) scores.set(s.id, 0.1)
  return ranked(SIDES.filter((s) => s.slot === slot && s.id !== mark.is), scores, (s) =>
    lateness(sideAvoidTerms(s).length > 0, !!s.season && !s.season.includes(monthOf(day))))
}

/** Salate für „+ Salat dazu“; ohne Gelerntes die einfachen Blattsalate zuerst */
export function rankedSalads(r: Recipe, log: SideLogEntry[]): Recipe[] {
  const all = Object.values(RECIPE_BY_ID).filter(isSalat)
  const list = [...all.filter((s) => s.dressingChoice), ...all.filter((s) => !s.dressingChoice)]
  return ranked(list, pickScores(r, 'salad', log), (s) => lateness(sideAvoidTerms(s).length > 0, false))
}

// ───────────── Protokoll schreiben ─────────────

const withDefault = (c: SideChoice) => c.dressing ?? own(RECIPE_BY_ID, c.salad)?.dressingChoice?.default

/** Was unterscheidet zwei Wahlen? Ein neuer Salat zählt samt Dressing nur, wenn es vom vorausgewählten abweicht. */
export function changedKinds(r: Recipe, before: SideChoice, after: SideChoice, log: SideLogEntry[]): SideKind[] {
  const a = cleanChoice(r, before)
  const b = cleanChoice(r, after)
  const oldDressing = a.salad === b.salad ? withDefault(a) : b.salad && preferredDressing(b.salad, log)
  return SIDE_KINDS.filter((k) => {
    if (k === 'salad') return a.salad !== b.salad
    if (k === 'dressing') return !!own(RECIPE_BY_ID, b.salad)?.dressingChoice && withDefault(b) !== oldDressing
    return a.sides?.[k] !== b.sides?.[k]
  })
}

/** Angetipptes eintragen (`day` = Tag des Abendessens, `now` = Zeitpunkt in ms); ersetzt frühere Einträge desselben Abendessens */
export function logSides(log: SideLogEntry[], r: Recipe, day: string, choice: SideChoice, tapped: SideKind[], now: number): SideLogEntry[] {
  const c = cleanChoice(r, choice)
  const fresh = SIDE_KINDS.filter((k) => tapped.includes(k)).flatMap((kind): SideLogEntry[] => {
    if (kind === 'salad') return [{ day, recipeId: r.id, kind, pick: c.salad ?? ORIGINAL, t: now }]
    if (kind === 'dressing') return c.salad && RECIPE_BY_ID[c.salad].dressingChoice ? [{ day, recipeId: c.salad, kind, pick: c.dressing ?? ORIGINAL, t: now }] : []
    return r.sideMarks?.some((m) => m.slot === kind) ? [{ day, recipeId: r.id, kind, pick: c.sides?.[kind] ?? ORIGINAL, t: now }] : []
  })
  if (!fresh.length) return log
  const keys = new Set(fresh.map(sideLogKey))
  return [...log.filter((e) => !keys.has(sideLogKey(e))), ...fresh].slice(-SIDE_LOG_MAX)
}

// ───────────── Plan-Eintrag ─────────────

/** Eintrag mit genau dieser Wahl (die alte fällt weg) */
export function withChoice(e: PlanEntry, choice: SideChoice): PlanEntry {
  const { sides: _sides, salad: _salad, dressing: _dressing, ...rest } = e
  return { ...rest, ...cleanChoice(RECIPE_BY_ID[e.recipeId], choice, true) }
}
