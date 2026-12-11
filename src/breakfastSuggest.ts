/**
 * Frühstück vorschlagen („Worauf habt ihr Lust?“): schlägt für die angezeigte Woche (Sa–Fr) 1–2 Meal-Prep-Frühstücke
 * für Mo–Fr und je ein Wochenend-Frühstück für die freien Tage Sa/So vor. Reine Logik ohne React/Speicher
 * (testbar: scripts/test-bfsuggest.ts), analog zum Abendessen-Wochenvorschlag (src/weekSuggest.ts).
 *
 * Chips (`BfWishKey`) in drei Gruppen: Geschmack (süß/herzhaft), Temperatur (warm/kalt), Extras (mit Ei, aus dem Ofen,
 * morgens in 5 Min.). Geschmack und Temperatur filtern jedes Frühstück; innerhalb einer Gruppe reicht ein Treffer
 * („Süß“ + „Herzhaft“ = beides recht). Extras sollen mindestens einmal vorkommen – einmal unter den Arbeitsfrühstücken
 * und einmal am Wochenende –, nicht bei jedem Frühstück (sonst wäre mit „Mit Ei“ alles herzhaft mit Ei). Warm/Kalt und „Morgens in 5 Min.“ gelten nur für die Arbeitsfrühstücke
 * (Mikrowelle auf der Arbeit, Zusammenbauen am Morgen); Sa/So wird frisch zubereitet.
 *
 * Ranking: `scoreWork` bzw. `scoreWeekend` vom Aufrufer (Vorrat, übrige Gläser, Preis, Saison, gelernte Vorliebe), dazu
 * Bonus für noch nicht abgedeckte Chips und Abwechslung: ohne Geschmacks-Chip sind zwei Arbeitsfrühstücke einmal süß und
 * einmal herzhaft, Sa und So ebenso (solange es geht). Gemiedene Zutaten (`avoid`) fallen immer weg. Gesperrt
 * (`blocked`, siehe `bfBlockedIds`): Arbeitsfrühstücke der Vorwoche, Wochenend-Frühstücke der letzten 21 Tage.
 * Reicht die Auswahl nicht, lockert Gusto der Reihe nach: Sperre → Extras → Warm/Kalt → Süß/Herzhaft und meldet je
 * Lockerung eine Hinweiszeile („Extras“: ein gewünschtes Extra kam gar nicht vor). Kein offener Platz bleibt leer, solange es überhaupt ein Frühstück gibt.
 */
import { BREAKFASTS, RECIPE_BY_ID, WEEKEND_BREAKFASTS } from './data/recipes'
import { coveredDays, usesOven, withBreakfastPicks } from './breakfast'
import { addDaysIso } from './kitchen'
import { planWefr, weekendDays, wefrOn } from './weekendBreakfast'
import type { AppState } from './store'
import { isWefr, type BakePlan, type Recipe } from './types'

export type BfWishKey = 'suess' | 'herzhaft' | 'warm' | 'kalt' | 'ei' | 'ofen' | 'schnell'

export interface BfWish {
  keys: BfWishKey[]
}

/** alle Chips in Anzeige-Reihenfolge */
export const BF_WISH_KEYS: BfWishKey[] = ['suess', 'herzhaft', 'warm', 'kalt', 'ei', 'ofen', 'schnell']

/** Chip-Texte */
export const BF_WISH_LABEL: Record<BfWishKey, string> = {
  suess: '🍯 Süß',
  herzhaft: '🧀 Herzhaft',
  warm: '♨️ Warm',
  kalt: '🧊 Kalt',
  ei: '🥚 Mit Ei',
  ofen: '🔥 Aus dem Ofen',
  schnell: '⏱️ Morgens in 5 Min.',
}

/** Chip ohne Symbol, z. B. „Mit Ei“ */
const keyWord = (k: BfWishKey) => BF_WISH_LABEL[k].split(' ').slice(1).join(' ')

type GroupName = 'taste' | 'temp' | 'extra'
interface Group {
  name: GroupName
  keys: BfWishKey[]
}
const TASTE: BfWishKey[] = ['suess', 'herzhaft']
const WORK_GROUPS: Group[] = [
  { name: 'taste', keys: TASTE },
  { name: 'temp', keys: ['warm', 'kalt'] },
  { name: 'extra', keys: ['ei', 'ofen', 'schnell'] },
]
/** Sa/So: frisch zubereitet – Warm/Kalt und „Morgens in 5 Min.“ spielen keine Rolle */
const WEEKEND_GROUPS: Group[] = [
  { name: 'taste', keys: TASTE },
  { name: 'extra', keys: ['ei', 'ofen'] },
]

const EGG = /^(Ei|Eier|Eigelb|Eiweiß)$/
const SWEET = /zucker|honig|zimt|apfel|banane|beere|rosine|pflaume|sirup|marmelade|kompott|vanille/i
const SAVORY = /brühe|spinat|tomate|zwiebel|sojasauce|schinken|hähnchen|feta|speck|bacon|knoblauch|kichererbsen|käse|chorizo|wurst/i

/** süß oder herzhaft: Mo–Fr aus `breakfast.type` („warm“ nach den Zutaten), Sa/So aus `wefr` */
function profileOf(r: Recipe): 'suess' | 'herzhaft' {
  if (isWefr(r)) return r.wefr === 'herzhaft' ? 'herzhaft' : 'suess'
  const t = r.breakfast?.type
  if (t === 'suess' || t === 'herzhaft') return t
  const sweet = r.ingredients.filter((i) => SWEET.test(i.name)).length
  const savory = r.ingredients.filter((i) => SAVORY.test(i.name)).length
  return savory > sweet ? 'herzhaft' : 'suess'
}

/**
 * Zu welchen Chips passt ein Frühstück?
 * - süß/herzhaft: `breakfast.type` (Typ „warm“: nach den Zutaten), Wochenend-Frühstück: `wefr`
 * - warm: Typ „warm“ oder morgens in die Mikrowelle; kalt: ohne Aufwärmen oder ausdrücklich „kalt“ essbar (beides möglich)
 * - mit Ei: herzhaft mit Ei als Zutat (Ei nur als Bindung in Baked Oats oder Pancakes zählt nicht)
 * - aus dem Ofen: `usesOven` (Combair/CombiSteamer-Backen bzw. „Ofen“ in den Schritten)
 * - morgens in 5 Min.: `breakfast.quick`
 * Wochenend-Frühstücke bekommen nur süß/herzhaft, mit Ei und aus dem Ofen.
 */
export function bfWishKeysOf(r: Recipe): BfWishKey[] {
  const profile = profileOf(r)
  const keys: BfWishKey[] = [profile]
  if (!isWefr(r) && r.breakfast) {
    const morning = r.breakfast.morning
    const warm = r.breakfast.type === 'warm' || /Mikrowelle|aufwärmen|erwärmen/i.test(morning)
    if (warm) keys.push('warm')
    if (!warm || /\bkalt\b/i.test(morning)) keys.push('kalt')
  }
  if (profile === 'herzhaft' && r.ingredients.some((i) => EGG.test(i.name))) keys.push('ei')
  if (usesOven(r)) keys.push('ofen')
  if (!isWefr(r) && r.breakfast?.quick) keys.push('schnell')
  return keys
}

export interface BfSuggestInput {
  /** Tage der Woche (Sa–Fr) */
  days: string[]
  today: string
  /** Prep-Tag der Woche (`resolvePrepDay`; bei spätem Einstieg heute) */
  prepDay: string
  /** schon gewählte Arbeitsfrühstücke der Woche (bleiben, es wird nur ergänzt) */
  currentPicks: string[]
  /** Sa/So: schon geplantes Wochenend-Frühstück je Tag (belegte Tage bekommen keinen Vorschlag) */
  weekendPlanned: Record<string, string | undefined>
  wish: BfWish
  /** wie viele Arbeitsfrühstücke vorbereitet werden (`learnedPrepCount`) */
  prepCount: 1 | 2
  /** bestehendes Frühstücks-Ranking (Vorrat, übrige Gläser, Preis, gelernte Vorliebe, Sättigung) */
  scoreWork: (r: Recipe) => number
  /** Wochenend-Ranking je Tag (z. B. aus `wefrPicks`) */
  scoreWeekend: (r: Recipe, day: string) => number
  /** gesperrt (Wiederholung), siehe `bfBlockedIds` – wird bei Mangel gelockert */
  blocked: Set<string>
  /** „Esse ich nicht“ (Hauptzutat) – wird nie gelockert */
  avoid: (r: Recipe) => boolean
}

export interface BfSuggestion {
  work: { recipeId: string; reason: string }[]
  weekend: { day: string; recipeId: string; reason: string }[]
  notes: string[]
}

/** Lockerungsstufen: 0 streng, 1 Sperre → Abzug, 2 Warm/Kalt egal, 3 Süß/Herzhaft egal (Extras filtern nie, siehe oben) */
const STAGES = [0, 1, 2, 3] as const
const GROUP_STAGE: Record<Exclude<GroupName, 'extra'>, number> = { temp: 2, taste: 3 }
const BONUS_WISH = 4
const MALUS_OFF_WISH = 3
const BLOCK_PENALTY = 12

interface Ctx {
  inp: BfSuggestInput
  workPool: Recipe[]
  wePool: Recipe[]
  /** Arbeitsfrühstücke der Woche: schon gewählte + vorgeschlagene */
  work: Recipe[]
  /** Sa/So: geplante + vorgeschlagene */
  we: Map<string, Recipe>
}

interface Pick {
  recipe: Recipe
  loosened: { repeat: boolean } & Record<Exclude<GroupName, 'extra'>, boolean>
  /** letzter Platz dieser Art: diese gewünschten Extras kommen trotzdem nicht vor */
  missed: BfWishKey[]
  /** deckte einen noch offenen Chip ab */
  newKey?: BfWishKey
  /** zur Abwechslung süß/herzhaft gewählt (anders als das andere Frühstück) */
  balanced?: { against: 'suess' | 'herzhaft'; day?: string }
}

function makeCtx(inp: BfSuggestInput): Ctx {
  const work = inp.currentPicks.map((id) => RECIPE_BY_ID[id]).filter((r): r is Recipe => !!r)
  const we = new Map<string, Recipe>()
  for (const [d, id] of Object.entries(inp.weekendPlanned)) {
    const r = id ? RECIPE_BY_ID[id] : undefined
    if (r) we.set(d, r)
  }
  return {
    inp,
    workPool: BREAKFASTS.filter((r) => !!r.breakfast && !inp.avoid(r)),
    wePool: WEEKEND_BREAKFASTS.filter((r) => !inp.avoid(r)),
    work,
    we,
  }
}

interface ChooseOpts {
  pool: Recipe[]
  groups: Group[]
  score: (r: Recipe) => number
  /** Frühstücke derselben Art (Arbeit bzw. Sa/So), die schon stehen: für Abdeckung und Doppelte */
  taken: Recipe[]
  /** anderer Geschmack als dieses Frühstück, solange es geht (ohne bzw. mit beiden Geschmacks-Chips) */
  contrast?: { recipe: Recipe; day?: string }
  /** offene Plätze dieser Art ab hier (inkl.) */
  remaining: number
  skip: Set<string>
}

function choose(ctx: Ctx, o: ChooseOpts): Pick | undefined {
  const wish = ctx.inp.wish.keys
  const relevant = o.groups.flatMap((g) => g.keys).filter((k) => wish.includes(k))
  const covered = new Set(o.taken.flatMap(bfWishKeysOf))
  const open = relevant.filter((k) => !covered.has(k))
  const used = new Set(o.taken.map((r) => r.id))
  const base = o.pool.filter((r) => !used.has(r.id) && !o.skip.has(r.id))
  if (!base.length) return undefined
  const tasteWish = wish.filter((k) => TASTE.includes(k))
  const against = o.contrast && tasteWish.length !== 1 ? profileOf(o.contrast.recipe) : undefined
  const keysCache = new Map<string, BfWishKey[]>()
  const keysOf = (r: Recipe) => {
    let k = keysCache.get(r.id)
    if (!k) keysCache.set(r.id, (k = bfWishKeysOf(r)))
    return k
  }
  const fits = (r: Recipe, g: Group) => {
    const sel = g.keys.filter((k) => wish.includes(k))
    return !sel.length || keysOf(r).some((k) => sel.includes(k))
  }
  /** Geschmack/Temperatur gelten für jedes Frühstück, Extras nur über die Abdeckung */
  const strict = o.groups.filter((g): g is Group & { name: Exclude<GroupName, 'extra'> } => g.name !== 'extra')
  const extraKeys = o.groups.find((g) => g.name === 'extra')?.keys ?? []
  const openExtra = open.filter((k) => extraKeys.includes(k))
  const hits = (r: Recipe) => keysOf(r).filter((k) => open.includes(k)).length
  const scores = new Map<string, number>()
  const scoreOf = (r: Recipe) => {
    let s = scores.get(r.id)
    if (s == null) scores.set(r.id, (s = o.score(r)))
    return s
  }

  for (const stage of STAGES) {
    let cand = base.filter((r) => (stage >= 1 || !ctx.inp.blocked.has(r.id)) && strict.every((g) => stage >= GROUP_STAGE[g.name] || fits(r, g)))
    if (!cand.length) continue
    const narrow = (f: (r: Recipe) => boolean) => {
      const n = cand.filter(f)
      if (n.length) cand = n
    }
    // Abdeckung sichern: reichen die restlichen Plätze gerade noch für die offenen Chips, nur noch diese
    if (open.length && open.length >= o.remaining) narrow((r) => keysOf(r).some((k) => open.includes(k)))
    if (against) narrow((r) => profileOf(r) !== against)

    let best: Recipe | undefined
    let bestPts = -Infinity
    for (const r of cand) {
      const pts =
        scoreOf(r) +
        hits(r) * BONUS_WISH -
        strict.filter((g) => !fits(r, g)).length * MALUS_OFF_WISH -
        (ctx.inp.blocked.has(r.id) ? BLOCK_PENALTY : 0)
      // bei Gleichstand stabil nach Id (deterministisch)
      if (pts > bestPts || (pts === bestPts && best && r.id < best.id)) {
        best = r
        bestPts = pts
      }
    }
    if (!best) continue
    const b = best
    const loosened = { repeat: ctx.inp.blocked.has(b.id), taste: false, temp: false }
    for (const g of strict) loosened[g.name] = !fits(b, g)
    return {
      recipe: b,
      loosened,
      missed: o.remaining <= 1 ? openExtra.filter((k) => !keysOf(b).includes(k)) : [],
      newKey: keysOf(b).find((k) => open.includes(k)),
      balanced: against && profileOf(b) !== against ? { against, day: o.contrast?.day } : undefined,
    }
  }
  return undefined
}

/** offene Arbeitsfrühstücke: höchstens `prepCount` (und nicht mehr als noch Arbeitstage kommen), abzüglich der gewählten */
function workSlots(inp: Omit<BfSuggestInput, 'wish' | 'scoreWork' | 'scoreWeekend' | 'blocked' | 'avoid'>): number {
  const left = coveredDays(inp.days, inp.prepDay).filter((d) => d >= inp.today).length
  if (!left) return 0
  return Math.max(0, Math.min(inp.prepCount, left) - inp.currentPicks.length)
}

/** Was für die Woche noch fehlt: offene Arbeitsfrühstücke (Anzahl) und freie Wochenend-Tage (Sa/So ab heute) */
export function bfOpenSlots(inp: Omit<BfSuggestInput, 'wish' | 'scoreWork' | 'scoreWeekend' | 'blocked' | 'avoid'>): { work: number; weekend: string[] } {
  return { work: workSlots(inp), weekend: freeWeekend(inp) }
}

/** Sa/So der Woche ab heute ohne Wochenend-Frühstück */
function freeWeekend(inp: Omit<BfSuggestInput, 'wish' | 'scoreWork' | 'scoreWeekend' | 'blocked' | 'avoid'>): string[] {
  return weekendDays(inp.days).filter((d) => d >= inp.today && !inp.weekendPlanned[d])
}

const otherWeekendDay = (ctx: Ctx, day: string): { recipe: Recipe; day: string } | undefined => {
  for (const [d, r] of ctx.we) if (d !== day) return { recipe: r, day: d }
  return undefined
}

function pickWork(ctx: Ctx, remaining: number, skip: Set<string>): Pick | undefined {
  const last = ctx.work[ctx.work.length - 1]
  return choose(ctx, {
    pool: ctx.workPool,
    groups: WORK_GROUPS,
    score: ctx.inp.scoreWork,
    taken: ctx.work,
    contrast: last ? { recipe: last } : undefined,
    remaining,
    skip,
  })
}

function pickWeekend(ctx: Ctx, day: string, remaining: number, skip: Set<string>): Pick | undefined {
  const taken = [...ctx.we.entries()].filter(([d]) => d !== day).map(([, r]) => r)
  return choose(ctx, {
    pool: ctx.wePool,
    groups: WEEKEND_GROUPS,
    score: (r) => ctx.inp.scoreWeekend(r, day),
    taken,
    contrast: otherWeekendDay(ctx, day),
    remaining,
    skip,
  })
}

const weekdayWord = (day: string) => (new Date(`${day}T12:00:00`).getDay() === 6 ? 'Samstag' : 'Sonntag')
const tasteWord = (p: 'suess' | 'herzhaft') => (p === 'suess' ? 'süß' : 'herzhaft')

function reasonFor(p: Pick, weekend: boolean): string {
  const r = p.recipe
  if (p.newKey) return `${keyWord(p.newKey)} wie gewünscht`
  if (p.loosened.repeat) return weekend ? 'gab es vor Kurzem schon' : 'gab es letzte Woche schon'
  if (p.balanced) {
    const mine = tasteWord(profileOf(r))
    if (weekend && p.balanced.day) return `⚖️ ${mine} zum ${p.balanced.against === 'suess' ? 'süßen' : 'herzhaften'} ${weekdayWord(p.balanced.day)}`
    return `zur Abwechslung ${mine}`
  }
  const keys = bfWishKeysOf(r)
  const parts = [tasteWord(profileOf(r))]
  if (!weekend) parts.push(keys.includes('warm') ? 'warm' : 'kalt')
  return parts.join(', ')
}

const count = (n: number) => (n === 1 ? '1 Frühstück' : `${n} Frühstücke`)
const list = (xs: string[], word = 'oder') => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs[xs.length - 1]}`)

function collectNotes(inp: BfSuggestInput, picks: Pick[]): string[] {
  const notes: string[] = []
  const rep = picks.filter((p) => p.loosened.repeat).length
  if (rep) notes.push(`Zu wenig andere Frühstücke: ${count(rep)} gab es vor Kurzem schon.`)
  const missed = BF_WISH_KEYS.filter((k) => picks.some((p) => p.missed.includes(k)))
  if (missed.length) notes.push(`Kein passendes Frühstück für ${list(missed.map((k) => `„${keyWord(k)}“`), 'und')}.`)
  for (const g of ['temp', 'taste'] as const) {
    const n = picks.filter((p) => p.loosened[g]).length
    if (!n) continue
    const words = [...WORK_GROUPS, ...WEEKEND_GROUPS]
      .filter((x) => x.name === g)
      .flatMap((x) => x.keys)
      .filter((k, i, a) => a.indexOf(k) === i && inp.wish.keys.includes(k))
      .map((k) => `„${keyWord(k)}“`)
    notes.push(`Zu wenig passende Frühstücke: ${count(n)} ohne ${list(words)}.`)
  }
  return notes
}

/** Vorschlag für die offenen Frühstücks-Plätze der Woche (Arbeitsfrühstücke und Sa/So) */
export function suggestBreakfast(inp: BfSuggestInput): BfSuggestion {
  const ctx = makeCtx(inp)
  const picks: Pick[] = []
  const work: BfSuggestion['work'] = []
  const n = workSlots(inp)
  for (let i = 0; i < n; i++) {
    const p = pickWork(ctx, n - i, new Set())
    if (!p) break
    ctx.work.push(p.recipe)
    picks.push(p)
    work.push({ recipeId: p.recipe.id, reason: reasonFor(p, false) })
  }
  const weekend: BfSuggestion['weekend'] = []
  const free = freeWeekend(inp)
  free.forEach((day, i) => {
    const p = pickWeekend(ctx, day, free.length - i, new Set())
    if (!p) return
    ctx.we.set(day, p.recipe)
    picks.push(p)
    weekend.push({ day, recipeId: p.recipe.id, reason: reasonFor(p, true) })
  })
  return { work, weekend, notes: collectNotes(inp, picks) }
}

/**
 * Tauscht einen Vorschlag gegen den nächstbesten passenden (nicht aus `tried`, nicht den bisherigen); die übrigen
 * bleiben. `slot` = 'work' (dann `index` in `current.work`) oder der Tag (Sa/So).
 */
export function swapBreakfast(inp: BfSuggestInput, current: BfSuggestion, slot: 'work' | string, index: number, tried: Set<string>): BfSuggestion {
  const ctx = makeCtx(inp)
  const skip = new Set(tried)
  let pick: Pick | undefined
  let next: BfSuggestion
  if (slot === 'work') {
    const cur = current.work[index]
    if (!cur) return current
    for (const [i, w] of current.work.entries()) if (i !== index && RECIPE_BY_ID[w.recipeId]) ctx.work.push(RECIPE_BY_ID[w.recipeId])
    for (const w of current.weekend) if (RECIPE_BY_ID[w.recipeId]) ctx.we.set(w.day, RECIPE_BY_ID[w.recipeId])
    skip.add(cur.recipeId)
    pick = pickWork(ctx, 1, skip)
    if (!pick) return current
    const entry = { recipeId: pick.recipe.id, reason: reasonFor(pick, false) }
    next = { ...current, work: current.work.map((w, i) => (i === index ? entry : w)) }
  } else {
    const day = slot
    for (const w of current.work) if (RECIPE_BY_ID[w.recipeId]) ctx.work.push(RECIPE_BY_ID[w.recipeId])
    for (const w of current.weekend) if (w.day !== day && RECIPE_BY_ID[w.recipeId]) ctx.we.set(w.day, RECIPE_BY_ID[w.recipeId])
    const cur = current.weekend.find((w) => w.day === day)
    if (cur) skip.add(cur.recipeId)
    pick = pickWeekend(ctx, day, 1, skip)
    if (!pick) return current
    const entry = { day, recipeId: pick.recipe.id, reason: reasonFor(pick, true) }
    const weekend = cur ? current.weekend.map((w) => (w.day === day ? entry : w)) : [...current.weekend, entry].sort((a, b) => a.day.localeCompare(b.day))
    next = { ...current, weekend }
  }
  const notes = [...current.notes]
  for (const n of collectNotes(inp, [pick])) if (!notes.includes(n)) notes.push(n)
  return { ...next, notes }
}

/**
 * „＋ Zweites Frühstück“ in der Vorschau: Gusto hat gelernt, dass meist eins vorbereitet wird (`prepCount` 1), es kommen
 * aber noch mindestens zwei Arbeitstage. So bleibt die gelernte Anzahl änderbar (sonst bestätigte sie sich selbst).
 */
export function canAddWork(inp: BfSuggestInput, current: BfSuggestion): boolean {
  const left = coveredDays(inp.days, inp.prepDay).filter((d) => d >= inp.today).length
  return inp.prepCount === 1 && left >= 2 && inp.currentPicks.length + current.work.length === 1
}

/** zweites Arbeitsfrühstück zur Vorschau hinzufügen (passend zu den Chips, anders als das erste); `tried` bleibt außen vor */
export function addWorkBreakfast(inp: BfSuggestInput, current: BfSuggestion, tried: Set<string> = new Set()): BfSuggestion {
  const ctx = makeCtx(inp)
  for (const w of current.work) if (RECIPE_BY_ID[w.recipeId]) ctx.work.push(RECIPE_BY_ID[w.recipeId])
  for (const w of current.weekend) if (RECIPE_BY_ID[w.recipeId]) ctx.we.set(w.day, RECIPE_BY_ID[w.recipeId])
  const pick = pickWork(ctx, 1, new Set(tried))
  if (!pick) return current
  const notes = [...current.notes]
  for (const n of collectNotes(inp, [pick])) if (!notes.includes(n)) notes.push(n)
  return { ...current, work: [...current.work, { recipeId: pick.recipe.id, reason: reasonFor(pick, false) }], notes }
}

/** so viele Tage vor der Woche geplante/gemachte Wochenend-Frühstücke sind gesperrt */
export const BF_WEEKEND_BLOCK_DAYS = 21

/**
 * Gesperrte Frühstücke für `blocked`: die Arbeitsfrühstücke der Vorwoche (`picks`, Schlüssel = Samstag) und die
 * Wochenend-Frühstücke, die in den 21 Tagen vor der Woche eingeplant (nicht „nicht gemacht“) oder gemacht waren.
 */
export function bfBlockedIds(inp: { weekKey: string; picks: Record<string, string[]>; bakePlan: BakePlan; baked?: { date: string; recipeId: string }[] }): Set<string> {
  const out = new Set<string>(inp.picks[addDaysIso(inp.weekKey, -7)] ?? [])
  const from = addDaysIso(inp.weekKey, -BF_WEEKEND_BLOCK_DAYS)
  const inRange = (d: string) => d >= from && d < inp.weekKey
  for (const [d, list] of Object.entries(inp.bakePlan))
    if (inRange(d)) for (const e of list ?? []) if (e.status !== 'skipped' && isWefr(RECIPE_BY_ID[e.recipeId])) out.add(e.recipeId)
  for (const b of inp.baked ?? []) if (inRange(b.date) && isWefr(RECIPE_BY_ID[b.recipeId])) out.add(b.recipeId)
  return out
}

/** Vorbelegung: ab dieser gelernten Vorliebe ist ein Chip vorgewählt (höchstens 2) */
const BF_LIKE = 1
const BF_DEFAULT_MAX = 2

/** Vorbelegung der Chips aus der gelernten Vorliebe (`bfWishAffinity`); ohne deutliches Muster keine */
export function defaultBfWish(inp: { affinity: Partial<Record<BfWishKey, number>> }): BfWish {
  const aff = (k: BfWishKey) => inp.affinity[k] ?? 0
  const keys = BF_WISH_KEYS.filter((k) => aff(k) >= BF_LIKE)
    .sort((a, b) => aff(b) - aff(a) || BF_WISH_KEYS.indexOf(a) - BF_WISH_KEYS.indexOf(b))
    .slice(0, BF_DEFAULT_MAX)
  return { keys: BF_WISH_KEYS.filter((k) => keys.includes(k)) }
}

/**
 * Lernsignal der Chips: nur, was gegenüber der Vorbelegung geändert wurde (zugeschaltet = `on`, abgewählt = `off`).
 * Unverändert übernommene Vorbelegung ergibt nichts – sonst bestätigt sie sich jede Woche selbst.
 */
export function bfWishDelta(initial: BfWish, wish: BfWish): { on: BfWishKey[]; off: BfWishKey[] } {
  return { on: wish.keys.filter((k) => !initial.keys.includes(k)), off: initial.keys.filter((k) => !wish.keys.includes(k)) }
}

/** so viele abgeschlossene Wochen zählen für die Prep-Anzahl */
const PREP_COUNT_WEEKS = 8

/**
 * Wie viele Arbeitsfrühstücke vorbereitet werden: aus den Picks der letzten 8 abgeschlossenen Wochen. Überwiegend
 * eins → 1, sonst (auch ohne Daten) 2.
 */
export function learnedPrepCount(picks: Record<string, string[]>, today: string): 1 | 2 {
  const from = addDaysIso(today, -7 * PREP_COUNT_WEEKS)
  let single = 0
  let multi = 0
  for (const [week, ids] of Object.entries(picks)) {
    // nur abgeschlossene Wochen (die laufende ist vielleicht noch nicht fertig gewählt)
    if (week < from || addDaysIso(week, 7) > today) continue
    const n = new Set(ids ?? []).size
    if (n === 1) single++
    else if (n >= 2) multi++
  }
  return single > multi ? 1 : 2
}

/**
 * Vorschlag übernehmen (rein, im `setState`-Updater aufgerufen, also gegen den aktuellen Stand): schreibt nur, was
 * noch frei ist. Arbeitsfrühstücke kommen zu den schon gewählten dazu (höchstens zwei, Prep-Tag und Verteilung bleiben,
 * wenn schon etwas gewählt ist); Sa/So nur ohne vorhandenes Wochenend-Frühstück. Parallel gesetztes (z. B. von Lisa
 * oder aus einem zweiten Fenster) bleibt unverändert.
 */
export function applyBfSuggestion(
  s: AppState,
  sug: BfSuggestion,
  o: { days: string[]; today: string; weekKey: string; prepDay: string; late: boolean },
): { state: AppState; work: string[]; weekend: string[] } {
  let next = s
  const cur = s.breakfastPicks[o.weekKey] ?? []
  const add = [...new Set(sug.work.map((w) => w.recipeId))].filter((id) => !cur.includes(id) && RECIPE_BY_ID[id]?.breakfast).slice(0, Math.max(0, 2 - cur.length))
  if (add.length) {
    const prepDay = cur.length ? (s.prepDays[o.weekKey] ?? o.prepDay) : o.prepDay
    const late = cur.length ? s.prepLate.includes(o.weekKey) : o.late
    next = withBreakfastPicks(next, [...cur, ...add], { days: o.days, today: o.today, weekKey: o.weekKey, prepDay, late })
  }
  const weekend: string[] = []
  let bakePlan = next.bakePlan
  for (const w of sug.weekend) {
    if (w.day < o.today || !o.days.includes(w.day) || !isWefr(RECIPE_BY_ID[w.recipeId]) || wefrOn(bakePlan, w.day)) continue
    bakePlan = planWefr(bakePlan, w.day, w.recipeId)
    weekend.push(w.day)
  }
  if (weekend.length) next = { ...next, bakePlan }
  return { state: next, work: add, weekend }
}
