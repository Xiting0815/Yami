/**
 * Ranking für den Wochenvorschlag: dasselbe wie beim Wischen (Vorrat, Preis, Saison, Festtage, Frische, Ruheabstand,
 * Rotation, gelernte Vorliebe), aber für den jeweiligen Zieltag gerechnet statt für den gerade gewischten Tag.
 * - Frische/Monat/Festtag/Geschmack: je Zieltag (Fisch am Freitag bei Einkauf am Samstag rutscht nach hinten).
 * - Abwechslung: die schon vorgeschlagenen Gerichte zählen wie geplante (`weekRecipes` in `insight`).
 * - Vorrat: was die schon vorgeschlagenen Gerichte brauchen, ist nicht mehr da.
 * - Beilagen: Zutaten, Vorrat und Preis mit der gelernten Vorauswahl, wie sie auch eingeplant wird.
 * - Küchen-Rotation: nur, bis die Küche in der Woche einmal vorkommt.
 * Rein (ohne React), testbar.
 */
import type { Cuisine, Recipe, WeekPlan } from '../types'
import { type PantryLot, type PriceOverrides, avoidApplied, consume, daysUntil, insight, needsOf } from '../kitchen'
import { type PersonModel, type TasteModel, householdPreference, householdRest } from '../learning'
import type { SuggestInput } from '../weekSuggest'
import { type SideLogEntry, preferredChoice } from '../sideLearning'
import { composeEntry } from '../sides'

export interface WeekScoreInput {
  /** Tage der angezeigten Woche (Sa–Fr) */
  days: string[]
  today: string
  plan: WeekPlan
  /** Vorrat nach den schon geplanten Gerichten der Woche (wie beim Wischen: `planWeek(...).leftovers`) */
  leftovers: PantryLot[]
  servings: number
  prices: PriceOverrides
  lastSeen: Map<string, string>
  jitter: Map<string, number>
  taste: TasteModel
  others: PersonModel[]
  rotation: Partial<Record<Cuisine, number>>
  /** gewählte Beilagen */
  sideLog?: SideLogEntry[]
}

const monthOf = (iso: string) => new Date(iso + 'T12:00:00').getMonth() + 1

export function makeWeekScore(c: WeekScoreInput): SuggestInput['score'] {
  const planned = new Set(c.days.map((d) => c.plan[d]?.recipeId).filter((id): id is string => !!id))
  const start = c.today > c.days[0] ? c.today : c.days[0]
  const withSides = (r: Recipe, day: string) => composeEntry(r, preferredChoice(r, c.sideLog ?? [], day))
  // pickDay fragt für einen Tag alle Kandidaten mit derselben Woche ab → Vorrat/Optionen einmal je (Tag, Woche) rechnen
  let key = ''
  let left: PantryLot[] = c.leftovers
  let rotation = c.rotation
  return (r: Recipe, day: string, chosen: Recipe[]) => {
    const k = `${day}|${chosen.map((x) => x.id).join(',')}`
    if (k !== key) {
      key = k
      left = c.leftovers.map((l) => ({ ...l }))
      for (const x of chosen) {
        if (planned.has(x.id)) continue // steckt schon in `leftovers`
        for (const n of needsOf(avoidApplied(withSides(x, day)), c.servings)) consume(left, n.name, n.amount, day)
      }
      const seen = new Set(chosen.map((x) => x.cuisine))
      rotation = Object.fromEntries(Object.entries(c.rotation).map(([cu, v]) => [cu, seen.has(cu as Cuisine) ? 0 : v]))
    }
    const ins = insight(withSides(r, day), c.servings, left, c.today, c.prices, c.lastSeen, c.jitter.get(r.id) ?? 0, chosen, {
      day,
      month: monthOf(day),
      freshDays: Math.max(0, daysUntil(day, start)),
      rest: householdRest(c.taste, c.others, r, c.today),
      rotation,
    })
    return ins.score + householdPreference(c.taste, c.others, r, day).score
  }
}
