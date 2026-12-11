/**
 * Wochenend-Frühstück: Samstag/Sonntag zu Hause, frisch zubereitet (Pancakes, Shakshuka, Eggs Benedict …).
 * Reine Logik ohne React/Speicher (testbar: scripts/test-wefruehstueck.ts).
 *
 * Eingeplant wird über den Backplan (src/bakePlan.ts) – ein Wochenend-Frühstück je Tag, Rezeptmenge 1 = 2 Portionen.
 * So laufen Einkaufsliste/Einkäufe (Haupteinkauf Samstag deckt Sa + So), Vorrat-Reservierung, Nachfrage am Folgetag,
 * „Fertig“ im Kochmodus (zieht die Zutaten ab) und „Wie war’s?“ wie bei BBQ und Tapas. Kein Kalendereintrag.
 *
 * Auswahl (Kacheln): sortiert nach Vorrat und Preis, Saison, gelernter Vorliebe (learning.ts: Muster „wefr:suess“ /
 * „wefr:herzhaft“, eingeplant/gemacht/bewertet), Abwechslung (kürzlich gemacht → hinten) und Ausgewogenheit: ist der
 * andere Wochenendtag süß, kommt herzhaft nach vorn und umgekehrt. Dazu gelernt: welcher Tag eher süß bzw. herzhaft ist
 * („sonntags meist süß“), aus dem, was ihr an Sa/So eingeplant habt.
 */
import { RECIPE_BY_ID, WEEKEND_BREAKFASTS } from './data/recipes'
import { isAvoided } from './avoid'
import { addBake, bakesOn, daysBetween, decay, weekdayOf } from './bakePlan'
import { type PantryLot, type PriceOverrides, addDaysIso, insight } from './kitchen'
import type { BakeEntry, BakePlan, Recipe, WefrStyle } from './types'
import { isWefr } from './types'

/** Samstag und Sonntag einer Planungswoche (Sa–Fr) */
export const weekendDays = (days: string[]): string[] => days.filter((d) => weekdayOf(d) === 6 || weekdayOf(d) === 0)

/**
 * Das Wochenende für die Zeile „☕ Wochenend-Frühstück“: Sa/So der gezeigten Woche – sind beide schon vorbei (z. B. freitags),
 * das kommende Wochenende (nächste Planungswoche).
 */
export const upcomingWeekend = (days: string[], today: string): string[] => {
  const we = weekendDays(days)
  return we.length && we.every((d) => d < today) ? we.map((d) => addDaysIso(d, 7)) : we
}

/** Sa + So zum Tag (Samstag → dieser und der nächste Tag, Sonntag → der Tag davor und dieser), sonst nur der Tag */
export const weekendOf = (day: string): string[] =>
  weekdayOf(day) === 6 ? [day, addDaysIso(day, 1)] : weekdayOf(day) === 0 ? [addDaysIso(day, -1), day] : [day]

/** Wochenend-Frühstück eines Tages (ohne „nicht gemacht“) */
export function wefrOn(bp: BakePlan, day: string): { entry: BakeEntry; recipe: Recipe } | undefined {
  const entry = bakesOn(bp, day).find((e) => e.status !== 'skipped' && isWefr(RECIPE_BY_ID[e.recipeId]))
  return entry ? { entry, recipe: RECIPE_BY_ID[entry.recipeId] } : undefined
}

/**
 * Für einen Tag einplanen: ein offenes Wochenend-Frühstück desselben Tages wird ersetzt (eins je Tag), schon gemachte
 * bleiben stehen. `amount` = Rezeptmengen (1 = 2 Portionen).
 */
export function planWefr(bp: BakePlan, day: string, recipeId: string, amount = 1): BakePlan {
  if (!isWefr(RECIPE_BY_ID[recipeId])) return bp
  const keep = bakesOn(bp, day).filter((e) => !isWefr(RECIPE_BY_ID[e.recipeId]) || !!e.status || e.recipeId === recipeId)
  const next = { ...bp }
  if (keep.length) next[day] = keep
  else delete next[day]
  return addBake(next, day, recipeId, amount)
}

/** Zeile in der Wochenansicht: „☕ Pancakes“ (erste zwei Wörter des Titels, ohne Klammer-Erklärung) */
export function wefrShort(title: string): string {
  const t = title.replace(/\s*\(.*\)\s*/, ' ').replace(/\s+mit\s.*$/, '').trim()
  return t.length > 26 ? t.split(' ').slice(0, 2).join(' ') : t
}

// ───────────── Lernen: welcher Wochenendtag ist eher süß / herzhaft? ─────────────

/**
 * Neigung je Wochenendtag aus dem Eingeplanten (Zeitverfall 60 Tage, „nicht gemacht“ zählt nicht): > 0 = eher herzhaft,
 * < 0 = eher süß, 0 = unbekannt. Gedämpft (zwei gedachte neutrale Tage), Bereich −1…1. Schlüssel 6 = Samstag, 0 = Sonntag.
 */
export function dayStyleLean(bp: BakePlan, today: string): Record<0 | 6, number> {
  const acc = { 0: { h: 0, s: 0 }, 6: { h: 0, s: 0 } }
  for (const [day, list] of Object.entries(bp)) {
    if (day > today) continue
    const wd = weekdayOf(day)
    if (wd !== 0 && wd !== 6) continue
    for (const e of list ?? []) {
      const r = RECIPE_BY_ID[e.recipeId]
      if (!isWefr(r) || e.status === 'skipped') continue
      acc[wd][r.wefr === 'herzhaft' ? 'h' : 's'] += decay(day, today)
    }
  }
  const lean = (a: { h: number; s: number }) => Math.round(((a.h - a.s) / (a.h + a.s + 2)) * 100) / 100
  return { 0: lean(acc[0]), 6: lean(acc[6]) }
}

// ───────────── Auswahl ─────────────

export interface WefrPick {
  recipe: Recipe
  score: number
  /** kurze Begründung auf der Kachel */
  why?: string
  /** Euro, die noch eingekauft werden müssten */
  buyCost: number
  /** Zutaten aus dem Vorrat */
  fromPantry: string[]
}

export interface WefrInput {
  /** Tag, für den ausgewählt wird (Sa oder So) */
  day: string
  today: string
  bakePlan: BakePlan
  /** Vorrat nach dem, was die Woche schon braucht (week.leftovers) */
  leftovers: PantryLot[]
  prices: PriceOverrides
  /** Gemachtes (fürs Abwechslungs-Abziehen), siehe AppState.baked */
  baked: { date: string; recipeId: string }[]
  /** gelernte Vorliebe (householdPreference): Score −6…6 und Begründung */
  pref: (r: Recipe) => { score: number; reason?: string }
  /** Monat (1–12) für die Saison; Standard: Monat von `day` */
  month?: number
}

/** so viele Tage nach dem letzten Mal bleibt ein Wochenend-Frühstück hinten */
export const WEFR_REST_DAYS = 21
const REST_PENALTY = 8
const BALANCE = 4
const DAY_LEAN = 2.5

/**
 * Kacheln für die Auswahl, bestes zuerst. Ausgewogenheit: das Frühstück des anderen Wochenendtags (derselben Woche)
 * zieht die Gegenart nach vorn; gelernte Tages-Neigung („sonntags meist süß“) kommt dazu.
 */
export function wefrPicks(inp: WefrInput, pool: Recipe[] = WEEKEND_BREAKFASTS): WefrPick[] {
  const { day, today } = inp
  const month = inp.month ?? new Date(day + 'T12:00:00').getMonth() + 1
  const wd = weekdayOf(day)
  const other = wd === 6 ? addDaysIso(day, 1) : wd === 0 ? addDaysIso(day, -1) : undefined
  const otherStyle = other ? wefrOn(inp.bakePlan, other)?.recipe.wefr : undefined
  const lean = wd === 0 || wd === 6 ? dayStyleLean(inp.bakePlan, today)[wd] : 0
  // zuletzt eingeplant/gemacht (außer dem Tag selbst)
  const last = new Map<string, string>()
  const seen = (id: string, d: string) => {
    if (d === day) return
    const cur = last.get(id)
    if (!cur || d > cur) last.set(id, d)
  }
  for (const [d, list] of Object.entries(inp.bakePlan)) for (const e of list ?? []) if (e.status !== 'skipped' && isWefr(RECIPE_BY_ID[e.recipeId])) seen(e.recipeId, d)
  for (const b of inp.baked) if (isWefr(RECIPE_BY_ID[b.recipeId])) seen(b.recipeId, b.date)

  const ranked = pool
    .filter((r) => !isAvoided(r))
    .map((r) => {
      const ins = insight(r, 1, inp.leftovers, today, inp.prices, new Map(), 0, [], { month, day })
      const p = inp.pref(r)
      const l = last.get(r.id)
      const gap = l ? Math.abs(daysBetween(l, day)) : undefined
      const rest = gap != null && gap < WEFR_REST_DAYS ? REST_PENALTY * (1 - gap / WEFR_REST_DAYS) : 0
      const balance = otherStyle ? (r.wefr === otherStyle ? -BALANCE : BALANCE) : 0
      const dayLean = lean * DAY_LEAN * (r.wefr === 'herzhaft' ? 1 : -1)
      const score = ins.score + p.score + balance + dayLean - rest
      const why =
        p.reason ??
        (otherStyle && r.wefr !== otherStyle
          ? `⚖️ ${r.wefr === 'suess' ? 'süß' : 'herzhaft'} zum ${otherStyle === 'suess' ? 'süßen' : 'herzhaften'} ${wd === 6 ? 'Sonntag' : 'Samstag'}`
          : Math.abs(lean) >= 0.3 && (lean > 0) === (r.wefr === 'herzhaft')
            ? `${wd === 6 ? 'samstags' : 'sonntags'} meist ${lean > 0 ? 'herzhaft' : 'süß'}`
            : ins.fromPantry.length >= 2
              ? `🥫 ${ins.fromPantry.length} Zutaten im Vorrat`
              : ins.season?.peak.length
                ? '🌿 Saison'
                : undefined)
      return { recipe: r, score, why, buyCost: ins.buyCost, fromPantry: ins.fromPantry }
    })
    .sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title, 'de'))
  // Ist der andere Tag noch frei, mischen sich süß und herzhaft: jede weitere Kachel derselben Art zählt etwas weniger
  // (eine deutliche Vorliebe bleibt trotzdem vorn)
  return otherStyle ? ranked : mix(ranked)
}

const MIX = 3
function mix(list: WefrPick[]): WefrPick[] {
  const rest = [...list]
  const out: WefrPick[] = []
  const count = { suess: 0, herzhaft: 0 }
  while (rest.length) {
    let best = 0
    let bestV = -Infinity
    rest.forEach((p, i) => {
      const v = p.score - MIX * count[p.recipe.wefr ?? 'suess']
      if (v > bestV) { bestV = v; best = i }
    })
    const [p] = rest.splice(best, 1)
    count[p.recipe.wefr ?? 'suess']++
    out.push(p)
  }
  return out
}

/** Stil-Text für Kacheln/Zeilen: „🥞 süß“ / „🍳 herzhaft“ */
export const styleText = (s: WefrStyle | undefined): string => (s === 'suess' ? '🥞 süß' : s === 'herzhaft' ? '🍳 herzhaft' : '')
