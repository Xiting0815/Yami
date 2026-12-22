/**
 * Wochenvorschlag („Worauf habt ihr Lust?“): füllt die freien Abendessen-Tage der angezeigten Woche (Sa–Fr) auf einmal.
 * Reine Logik ohne React/Speicher (testbar: scripts/test-weekplan.ts).
 *
 * Wünsche kommen als Chips (Küchen, Arten). Verteilt wird greedy in Datumsreihenfolge: für jeden Tag das beste Gericht
 * nach dem bestehenden Ranking (`score`, vom Aufrufer aus `insight` + gelernter Vorliebe gebaut) plus Bonus für noch
 * nicht abgedeckte Wünsche, Malus für gleiche Küche bzw. Hauptzutat am Nachbartag. Gerichte der letzten 21 Tage sind
 * gesperrt. Reicht die Auswahl nicht, lockert Gusto der Reihe nach: Wiederholungssperre → Vorrat-Vorrang → Art-Chips →
 * Küchen-Chips, und meldet je Lockerung eine Hinweiszeile. Kein freier Tag bleibt leer.
 *
 * Vorrat-Vorrang: der Vorrat steckt im `score` des Aufrufers (insight: Vorrat, bald Ablaufendes). Hier gibt es dafür
 * keinen harten Filter, also auch nichts zu lockern; `pantry` dient nur der Begründung („nutzt … aus dem Vorrat“).
 */
import { eveningOn } from './bbq'
import { RECIPES, RECIPE_BY_ID } from './data/recipes'
import { addDaysIso, consume, entryRecipe, daysUntil, insight, needsOf, type PantryLot } from './kitchen'
import { isAvoided } from './avoid'
import { mainProtein } from './learning'
import { type SideLogEntry, preferredChoice } from './sideLearning'
import type { SideChoice } from './sides'
import { CUISINE_ICON, CUISINE_LABEL, type BakePlan, type Cuisine, type Recipe, type WeekPlan } from './types'

export type WishKind = 'fleisch' | 'fisch' | 'suppe' | 'pasta' | 'auflauf' | 'veggie'

export interface WeekWish {
  cuisines: Cuisine[]
  kinds: WishKind[]
}

/** Chip-Texte der Arten */
export const WISH_KIND_LABEL: Record<WishKind, string> = {
  fleisch: '🥩 Fleisch',
  fisch: '🐟 Fisch',
  suppe: '🍲 Suppe & Eintopf',
  pasta: '🍝 Pasta',
  auflauf: '🧀 Auflauf',
  veggie: '🌱 Veggie',
}
export const WISH_KINDS: WishKind[] = ['fleisch', 'fisch', 'suppe', 'pasta', 'auflauf', 'veggie']
export const WISH_CUISINES: Cuisine[] = ['de', 'it', 'as', 'gr', 'us', 'es']

/** Gesperrt: Gerichte, die in so vielen Tagen vor der Woche geplant/gekocht waren */
export const BLOCK_DAYS = 21
/** Abzug, wenn die Sperre gelockert werden musste */
const BLOCK_PENALTY = 12
/** eine Küche gilt als „länger nicht dran“ nach so vielen Tagen */
export const ROTATION_DAYS = 21
const BONUS_CUISINE = 6
const BONUS_KIND = 4
const MALUS_SAME_CUISINE = 5
const MALUS_SAME_PROTEIN = 4
const MALUS_OFF_WISH = 3
/** Abwechslung: je Gericht derselben Küche bzw. Gerichtart, das in der Woche schon steht */
const MALUS_REPEAT_CUISINE = 2
const MALUS_REPEAT_TYPE = 1.5
/** höchstens so viele Pasta-Abende pro Woche (außer „nur Pasta“ gewünscht) */
const PASTA_MAX = 2
/** Vorbelegung: ab dieser gelernten Vorliebe ist eine Küche bzw. Art vorgewählt */
const CUISINE_LIKE = 1
const KIND_STRONG = 1.5

/** Zu welchen Art-Chips passt ein Gericht? */
export function wishKindsOf(r: Recipe): WishKind[] {
  const k: WishKind[] = []
  const p = mainProtein(r)
  if (r.vegetarian) k.push('veggie')
  if (p === 'Fisch') k.push('fisch')
  else if (p !== 'vegetarisch') k.push('fleisch')
  if (r.type === 'suppe' || r.type === 'eintopf') k.push('suppe')
  if (r.type === 'pasta') k.push('pasta')
  if (r.type === 'auflauf') k.push('auflauf')
  return k
}

/** Tage der Woche ab heute ohne Abendessen-Eintrag und ohne Tapas-/Grillabend */
export function freeDays(plan: WeekPlan, bakePlan: BakePlan, days: string[], today: string): string[] {
  return days.filter((d) => d >= today && !plan[d] && !eveningOn(bakePlan, d))
}

export interface SuggestInput {
  days: string[]
  plan: WeekPlan
  bakePlan: BakePlan
  today: string
  wish: WeekWish
  /** bestehendes Ranking (Vorrat, Preis, Saison, gelernte Vorliebe, Ruheabstand); `chosen` = Gerichte der Woche bisher */
  score: (r: Recipe, day: string, chosen: Recipe[]) => number
  exclude?: Set<string>
  /** nur für die Begründung („nutzt Hackfleisch aus dem Vorrat“) */
  pantry?: PantryLot[]
  /** Portionen je Abend (für den Vorrat in der Begründung), Standard 2 */
  servings?: number
  /** gewählte Beilagen: der Vorschlag plant die Vorauswahl gleich mit ein (`SuggestedDay.choice`) */
  sideLog?: SideLogEntry[]
}

export interface SuggestedDay {
  day: string
  recipeId: string
  reason: string
  /** vorausgewählte Beilagen und Salat ({} = Original); „Übernehmen“ plant genau diese ein */
  choice?: SideChoice
}

export interface Suggestion {
  days: SuggestedDay[]
  notes: string[]
}

/** Abendessen, die der Vorschlag nehmen darf (keine Grundrezepte/Backen/BBQ/Tapas, nichts von „Esse ich nicht“) */
const dinners = (): Recipe[] => RECIPES.filter((r) => r.meal === 'dinner' && !r.basic && !isAvoided(r))

/** Lockerungsstufen: 0 streng, 1 Wiederholungssperre → Strafe, 2 Vorrat-Vorrang (steckt im score, siehe oben), 3 Art-Chips egal, 4 Küchen-Chips egal */
const Stage = { Strict: 0, Repeat: 1, Pantry: 2, Kinds: 3, Cuisines: 4 } as const
type Stage = (typeof Stage)[keyof typeof Stage]
const STAGES: Stage[] = [Stage.Strict, Stage.Repeat, Stage.Pantry, Stage.Kinds, Stage.Cuisines]

interface Ctx {
  inp: SuggestInput
  pool: Recipe[]
  blocked: Set<string>
  /** Tag → Gericht (bereits Geplantes der Woche und bisher Gewähltes) */
  week: Map<string, Recipe>
}

const nonSkipped = (plan: WeekPlan, day: string) => {
  const e = plan[day]
  return e && e.status !== 'skipped' ? RECIPE_BY_ID[e.recipeId] : undefined
}

function makeCtx(inp: SuggestInput): Ctx {
  const first = inp.days.reduce((m, d) => (d < m ? d : m), inp.today)
  const from = addDaysIso(first, -BLOCK_DAYS)
  const blocked = new Set<string>()
  for (const [day, e] of Object.entries(inp.plan)) {
    if (e && e.status !== 'skipped' && day >= from && day < first) blocked.add(e.recipeId)
  }
  const week = new Map<string, Recipe>()
  for (const d of inp.days) {
    const r = nonSkipped(inp.plan, d)
    if (r) week.set(d, r)
  }
  const pool = dinners().filter((r) => !inp.exclude?.has(r.id))
  return { inp, pool, blocked, week }
}

interface Pick {
  recipe: Recipe
  stage: Stage
  /** deckte eine noch offene gewählte Küche bzw. Art ab */
  newCuisine: boolean
  newKind?: WishKind
  /** tatsächlich gelockert: gesperrtes Gericht, Art-Chips bzw. Küchen-Chips nicht getroffen */
  loosened: { repeat: boolean; kinds: boolean; cuisines: boolean }
}

/** bestes Gericht für `day`; `remaining` = freie Tage ab hier (inkl.), `tried` = nicht nehmen */
function pickDay(ctx: Ctx, day: string, remaining: number, tried: Set<string>): Pick | undefined {
  const { inp, week } = ctx
  const { cuisines, kinds } = inp.wish
  const weekList = [...week.entries()].filter(([d]) => d !== day).map(([, r]) => r)
  const used = new Set(weekList.map((r) => r.id))
  const coveredC = new Set(weekList.map((r) => r.cuisine))
  const coveredK = new Set(weekList.flatMap(wishKindsOf))
  const openC = cuisines.filter((c) => !coveredC.has(c))
  const openK = kinds.filter((k) => !coveredK.has(k))
  const vegCount = weekList.filter((r) => r.vegetarian).length
  const vegCapped = !kinds.includes('veggie') && vegCount >= 1
  const prev = week.get(addDaysIso(day, -1))
  const next = week.get(addDaysIso(day, 1))
  const neighbours = [prev, next].filter((r): r is Recipe => !!r)

  const countCuisine = (c: Cuisine) => weekList.filter((w) => w.cuisine === c).length
  const countType = (t: Recipe['type']) => weekList.filter((w) => w.type === t).length
  const capCuisine = Math.ceil(inp.days.length / Math.max(2, cuisines.length || 3))
  const onlyPasta = kinds.length === 1 && kinds[0] === 'pasta'

  const base = ctx.pool.filter((r) => !used.has(r.id) && !tried.has(r.id) && !(vegCapped && r.vegetarian))
  if (!base.length) return undefined
  const scores = new Map<string, number>()
  const scoreOf = (r: Recipe) => {
    let s = scores.get(r.id)
    if (s == null) {
      s = inp.score(r, day, weekList)
      scores.set(r.id, s)
    }
    return s
  }
  const matchesC = (r: Recipe) => !cuisines.length || cuisines.includes(r.cuisine)
  const matchesK = (r: Recipe) => !kinds.length || wishKindsOf(r).some((k) => kinds.includes(k))

  for (const stage of STAGES) {
    if (stage === Stage.Pantry) continue // nichts zu lockern (siehe Kopfkommentar)
    let cand = base.filter(
      (r) => (stage >= Stage.Repeat || !ctx.blocked.has(r.id)) && (stage >= Stage.Kinds || matchesK(r)) && (stage >= Stage.Cuisines || matchesC(r)),
    )
    if (!cand.length) continue
    // Abdeckung sichern: reichen die restlichen Tage gerade noch für die offenen Wünsche, nur noch diese
    const narrow = (f: (r: Recipe) => boolean) => {
      const n = cand.filter(f)
      if (n.length) cand = n
    }
    if (openC.length && openC.length >= remaining) narrow((r) => openC.includes(r.cuisine))
    if (openK.length && openK.length >= remaining) narrow((r) => wishKindsOf(r).some((k) => openK.includes(k)))
    // keine gleiche Küche am Nachbartag, solange es anders geht
    narrow((r) => !neighbours.some((n) => n.cuisine === r.cuisine))
    // Abwechslung über die Woche: keine Küche öfter als ihr Anteil (bei 7 Tagen und 3 Küchen höchstens 3×),
    // höchstens 2× Pasta – beides nur, solange es Alternativen gibt
    narrow((r) => countCuisine(r.cuisine) < capCuisine)
    if (!onlyPasta) narrow((r) => r.type !== 'pasta' || countType('pasta') < PASTA_MAX)

    let best: Recipe | undefined
    let bestPts = -Infinity
    for (const r of cand) {
      const rk = wishKindsOf(r)
      const p = mainProtein(r)
      const pts =
        scoreOf(r) +
        (openC.includes(r.cuisine) ? BONUS_CUISINE : 0) +
        (rk.some((k) => openK.includes(k)) ? BONUS_KIND : 0) -
        (neighbours.some((n) => n.cuisine === r.cuisine) ? MALUS_SAME_CUISINE : 0) -
        (p !== 'vegetarisch' && neighbours.some((n) => mainProtein(n) === p) ? MALUS_SAME_PROTEIN : 0) -
        (matchesC(r) ? 0 : MALUS_OFF_WISH) -
        (matchesK(r) ? 0 : MALUS_OFF_WISH) -
        (ctx.blocked.has(r.id) ? BLOCK_PENALTY : 0) -
        countCuisine(r.cuisine) * MALUS_REPEAT_CUISINE -
        countType(r.type) * MALUS_REPEAT_TYPE
      // bei Gleichstand stabil nach Id (deterministisch)
      if (pts > bestPts || (pts === bestPts && best && r.id < best.id)) {
        best = r
        bestPts = pts
      }
    }
    if (best) {
      const rk = wishKindsOf(best)
      return {
        recipe: best,
        stage,
        newCuisine: openC.includes(best.cuisine),
        newKind: rk.find((k) => openK.includes(k)),
        loosened: { repeat: ctx.blocked.has(best.id), kinds: !matchesK(best), cuisines: !matchesC(best) },
      }
    }
  }
  return undefined
}

/** letzter Tag (vor `before`), an dem die Küche geplant oder gekocht war */
function lastCuisineDay(plan: WeekPlan, c: Cuisine, before: string): string | undefined {
  let last: string | undefined
  for (const [day, e] of Object.entries(plan)) {
    if (!e || e.status === 'skipped' || day >= before) continue
    if (RECIPE_BY_ID[e.recipeId]?.cuisine === c && (!last || day > last)) last = day
  }
  return last
}

/** Rezept, wie es an diesem Tag gekocht wird: Geplantes mit seiner Wahl, Vorgeschlagenes mit der Vorauswahl, samt „Esse ich nicht“ */
function asCooked(ctx: Ctx, day: string, r: Recipe): Recipe {
  const e = nonSkipped(ctx.inp.plan, day) ? ctx.inp.plan[day] : undefined
  return entryRecipe(e ?? { recipeId: r.id, ...preferredChoice(r, ctx.inp.sideLog ?? [], day) })
}

/** Vorrat für die Begründung: abzüglich dessen, was die übrigen (noch nicht gekochten) Gerichte der Woche brauchen */
function pantryLeft(ctx: Ctx, day: string): PantryLot[] {
  const { inp } = ctx
  const lots = (inp.pantry ?? []).map((l) => ({ ...l }))
  for (const [d, r] of [...ctx.week.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (d === day || inp.plan[d]?.status) continue
    for (const n of needsOf(asCooked(ctx, d, r), inp.servings ?? 2)) consume(lots, n.name, n.amount, d)
  }
  return lots
}

function reasonFor(ctx: Ctx, day: string, pick: Pick): string {
  const { inp } = ctx
  const r = pick.recipe
  if (inp.pantry?.length) {
    const ins = insight(asCooked(ctx, day, r), r.servings, pantryLeft(ctx, day), inp.today, {}, new Map(), 0, [], { day })
    const urgent = ins.urgent[0]
    if (urgent) return `nutzt ${urgent} aus dem Vorrat (bald fällig)`
    if (ins.fromPantry.length) return `nutzt ${ins.fromPantry.slice(0, 2).join(' und ')} aus dem Vorrat`
  }
  const icon = CUISINE_ICON[r.cuisine]
  if (pick.newCuisine) {
    const last = lastCuisineDay(inp.plan, r.cuisine, inp.today)
    if (!last || daysUntil(inp.today, last) >= ROTATION_DAYS) return `${icon} länger nicht dran`
    return `${icon} ${CUISINE_LABEL[r.cuisine]} wie gewünscht`
  }
  if (pick.newKind) return `${WISH_KIND_LABEL[pick.newKind]} wie gewünscht`
  if (ctx.blocked.has(r.id)) return `${icon} gab es vor Kurzem schon`
  return `${icon} ${CUISINE_LABEL[r.cuisine]}`
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} oder ${xs[xs.length - 1]}`)
/** Art ohne Symbol, z. B. „Suppe & Eintopf“ */
const kindWord = (k: WishKind) => WISH_KIND_LABEL[k].split(' ').slice(1).join(' ')
const dayCount = (n: number) => (n === 1 ? 'ein Tag' : `${n} Tage`)

function stageNote(inp: SuggestInput, stage: Stage, n: number): string {
  if (stage === Stage.Repeat) return `Nicht genug neue Gerichte: ${dayCount(n)} mit etwas aus den letzten drei Wochen.`
  if (stage === Stage.Kinds) {
    const wish = [...inp.wish.cuisines.map((c) => CUISINE_LABEL[c]), ...inp.wish.kinds.map(kindWord)].join(' · ')
    return `Zu wenig passende Gerichte (${wish}): ${dayCount(n)} ohne ${list(inp.wish.kinds.map(kindWord))}.`
  }
  return `Nicht genug Gerichte (${list(inp.wish.cuisines.map((c) => CUISINE_LABEL[c]))}): ${dayCount(n)} aus einer anderen Küche.`
}

function collectNotes(inp: SuggestInput, picks: Pick[]): string[] {
  const notes: string[] = []
  // je Lockerung, die das gewählte Gericht wirklich braucht (Stufen sind kumulativ: Stufe 4 kann auch Art und Sperre brechen)
  const checks = [
    [Stage.Repeat, (p: Pick) => p.loosened.repeat],
    [Stage.Kinds, (p: Pick) => p.loosened.kinds],
    [Stage.Cuisines, (p: Pick) => p.loosened.cuisines],
  ] as const
  for (const [stage, hit] of checks) {
    const n = picks.filter(hit).length
    if (n) notes.push(stageNote(inp, stage, n))
  }
  return notes
}

const suggested = (ctx: Ctx, day: string, pick: Pick): SuggestedDay => ({
  day, recipeId: pick.recipe.id, reason: reasonFor(ctx, day, pick), choice: preferredChoice(pick.recipe, ctx.inp.sideLog ?? [], day),
})

/** Vorschlag für alle freien Abendessen-Tage der Woche */
export function suggestWeek(inp: SuggestInput): Suggestion {
  const free = freeDays(inp.plan, inp.bakePlan, inp.days, inp.today)
  const ctx = makeCtx(inp)
  const notes: string[] = []
  const covered = new Set([...ctx.week.values()].map((r) => r.cuisine))
  const coveredK = new Set([...ctx.week.values()].flatMap(wishKindsOf))
  const openC = inp.wish.cuisines.filter((c) => !covered.has(c))
  const openK = inp.wish.kinds.filter((k) => !coveredK.has(k))
  if (free.length && openC.length > free.length) notes.push(`${dayCount(free.length)} frei – nicht alle gewünschten Küchen passen in die Woche.`)
  if (free.length && openK.length > free.length) notes.push(`${dayCount(free.length)} frei – nicht alle gewünschten Arten passen in die Woche.`)
  const days: SuggestedDay[] = []
  const picks: Pick[] = []
  free.forEach((day, i) => {
    const pick = pickDay(ctx, day, free.length - i, new Set())
    if (!pick) return
    ctx.week.set(day, pick.recipe)
    picks.push(pick)
    days.push(suggested(ctx, day, pick))
  })
  return { days, notes: [...notes, ...collectNotes(inp, picks)] }
}

/** Tauscht das Gericht eines Tages gegen das nächstbeste passende (nicht aus `tried`); übrige Tage bleiben */
export function swapDay(inp: SuggestInput, current: Suggestion, day: string, tried: Set<string>): Suggestion {
  const ctx = makeCtx(inp)
  for (const d of current.days) if (d.day !== day) ctx.week.set(d.day, RECIPE_BY_ID[d.recipeId])
  const cur = current.days.find((d) => d.day === day)
  const skip = new Set(tried)
  if (cur) skip.add(cur.recipeId)
  const pick = pickDay(ctx, day, 1, skip)
  if (!pick) return current
  const entry = suggested(ctx, day, pick)
  const days = cur ? current.days.map((d) => (d.day === day ? entry : d)) : [...current.days, entry].sort((a, b) => (a.day < b.day ? -1 : 1))
  const notes = [...current.notes]
  for (const n of collectNotes(inp, [pick])) if (!notes.includes(n)) notes.push(n)
  return { days, notes }
}

/**
 * Lernsignal der Chips: nur, was gegenüber der Vorbelegung geändert wurde (zugeschaltet = `on`, abgewählt = `off`).
 * Unverändert übernommene Vorbelegung zählt nicht – sonst bestätigt sie sich jede Woche selbst.
 */
export function wishDelta(initial: WeekWish, wish: WeekWish): { on: WeekWish; off: WeekWish } {
  return {
    on: { cuisines: wish.cuisines.filter((c) => !initial.cuisines.includes(c)), kinds: wish.kinds.filter((k) => !initial.kinds.includes(k)) },
    off: { cuisines: initial.cuisines.filter((c) => !wish.cuisines.includes(c)), kinds: initial.kinds.filter((k) => !wish.kinds.includes(k)) },
  }
}

export interface WishDefaultsInput {
  plan: WeekPlan
  today: string
  cuisineAffinity: Partial<Record<Cuisine, number>>
  kindAffinity: Partial<Record<WishKind, number>>
}

/**
 * Vorbelegung der Chips: Küchen mit deutlicher gelernter Vorliebe (höchstens 3) plus die Küche, die am längsten nicht
 * dran war (mindestens 14 Tage); mindestens 2 Küchen. Arten nur bei deutlichem Muster (höchstens 2), nie nur „Veggie“.
 */
export function defaultWish(inp: WishDefaultsInput): WeekWish {
  const aff = (c: Cuisine) => inp.cuisineAffinity[c] ?? 0
  const byAff = [...WISH_CUISINES].sort((a, b) => aff(b) - aff(a))
  const cuisines: Cuisine[] = byAff.filter((c) => aff(c) >= CUISINE_LIKE).slice(0, 3)
  // Rotation: letzter Plan-Eintrag je Küche (auch schon für die kommenden Tage geplante zählen)
  const lastOf = (c: Cuisine) => lastCuisineDay(inp.plan, c, '9999-12-31')
  const stale = byAff.filter((c) => {
    const l = lastOf(c)
    return !l || daysUntil(inp.today, l) >= ROTATION_DAYS
  })
  // die am längsten nicht geplante (nie = am längsten); bei Gleichstand die beliebtere
  const sortedStale = [...stale].sort((a, b) => (lastOf(a) ?? '').localeCompare(lastOf(b) ?? ''))
  // Gleichstand (z. B. mehrere nie geplante Küchen): Woche für Woche reihum, damit nicht immer dieselbe drankommt
  const ties = sortedStale.filter((c) => (lastOf(c) ?? '') === (lastOf(sortedStale[0]) ?? ''))
  const weekNo = Math.floor(Date.parse(`${inp.today}T12:00:00Z`) / (7 * 86_400_000))
  const rot = ties.length ? ties[weekNo % ties.length] : undefined
  if (rot && !cuisines.includes(rot)) cuisines.push(rot)
  for (const c of byAff) if (cuisines.length < 2 && !cuisines.includes(c)) cuisines.push(c)

  const kaff = (k: WishKind) => inp.kindAffinity[k] ?? 0
  let kinds = WISH_KINDS.filter((k) => kaff(k) >= KIND_STRONG).sort((a, b) => kaff(b) - kaff(a)).slice(0, 2)
  if (kinds.length === 1 && kinds[0] === 'veggie') kinds = []
  return { cuisines, kinds }
}
