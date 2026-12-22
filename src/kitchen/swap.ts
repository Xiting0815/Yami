/**
 * Küchenlogik – Notlösung für ein Gericht („Schmand statt Sahne“, siehe STAND_INS in substitutes.ts).
 *
 * Ein Plan-Eintrag kann `swap` tragen (Zutat → Ersatz). Alles, was den Bedarf eines geplanten Gerichts rechnet
 * (Wochenplanung, Einkäufe, Abziehen beim Kochen, Kalender), nimmt dann `entryRecipe(e)` statt des Originalrezepts:
 * dieselben Zeilen, nur die getauschte Zutat heißt anders und ist in die Einheit des Ersatz-Produkts umgerechnet.
 *
 * Gewählte Beilagen und Salat (`sides`, `salad`, `dressing`) baut `composeEntry` (src/sides.ts) vorher ein.
 * Reihenfolge: Beilagen → „Esse ich nicht“ → `swap`. Wer nur einen Teil eines Eintrags weiterreicht, nimmt `entryMods(e)` mit.
 */
import { PRODUCTS } from '../data/products'
import { RECIPE_BY_ID } from '../data/recipes'
import { learnedVersion } from '../data/learned-weights'
import { gramsOf } from '../data/nutrition-calc'
import { STAND_INS, substitutesFor } from '../data/substitutes'
import { activeAvoid, activeAvoidKey, avoidHits, avoidMatches } from '../avoid'
import { composeEntry, sideChoiceOf } from '../sides'
import type { Ingredient, PlanEntry, Recipe } from '../types'
import { canonical, toBase } from './base'

const MASS = new Set(['g', 'ml'])

/** Menge von `from` (Basiseinheit seines Produkts) in die Basiseinheit von `to` umrechnen; null = geht nicht */
export function convertAmount(from: string, amount: number, to: string): number | null {
  const a = PRODUCTS[from]
  const b = PRODUCTS[to]
  if (!a || !b) return null
  if (a.unit === b.unit) return amount
  // g ↔ ml: für Milchprodukte & Co. reicht 1:1
  if (MASS.has(a.unit) && MASS.has(b.unit)) return amount
  const grams = MASS.has(a.unit) ? amount : gramsOf(from, amount, a.unit)
  if (grams == null) return null
  if (MASS.has(b.unit)) return grams
  const per = gramsOf(to, 1, b.unit)
  return per && per > 0 ? grams / per : null
}

/** Alles an einem Plan-Eintrag, was das Rezept verändert */
export type EntryMods = Pick<PlanEntry, 'swap' | 'sides' | 'salad' | 'dressing'>

/** Ersatz, Beilagen, Salat und Dressing eines Eintrags zum Weiterreichen (leer = Originalrezept) */
export const entryMods = (e: EntryMods | undefined): EntryMods => ({
  ...(e?.swap && Object.keys(e.swap).length ? { swap: e.swap } : {}),
  ...sideChoiceOf(e),
})

/** Zutatenliste ändern, auch die der eingesetzten Beilagen (`blocks`, Kochmodus) */
const mapIngredients = (r: Recipe, f: (list: Ingredient[]) => Ingredient[]): Recipe => ({
  ...r,
  ingredients: f(r.ingredients),
  ...(r.blocks ? { blocks: r.blocks.map((b) => (b.ingredients ? { ...b, ingredients: f(b.ingredients) } : b)) } : {}),
})

/** je Rezept-Objekt (nach Beilagen und „Esse ich nicht“), damit geänderte eigene Rezepte und Beilagen nie alte Treffer liefern */
const cache = new WeakMap<Recipe, Map<string, Recipe>>()

/**
 * Rezept eines Plan-Eintrags, wie es gekocht wird: gewählte Beilagen und Salat, „Esse ich nicht“-Ersatz, angenommener Ersatz.
 * Ohne all das das Originalrezept selbst.
 */
export function entryRecipe(e: Pick<PlanEntry, 'recipeId'> & EntryMods): Recipe {
  const r0 = RECIPE_BY_ID[e.recipeId]
  const r = r0 ? avoidApplied(composeEntry(r0, e)) : r0
  const swap = e.swap
  if (!r || !swap || !Object.keys(swap).length) return r
  const key = `${learnedVersion()}|${Object.entries(swap).sort().map(([a, b]) => `${a}>${b}`).join(',')}`
  const byKey = cache.get(r) ?? new Map<string, Recipe>()
  cache.set(r, byKey)
  const hit = byKey.get(key)
  if (hit) return hit
  const out = mapIngredients(r, (list) => list.map((ing) => {
    const name = canonical(ing.name)
    const sub = swap[name]
    const prod = PRODUCTS[name]
    const subProd = sub ? PRODUCTS[sub] : undefined
    if (!sub || !prod || !subProd) return ing
    if (ing.amount == null) return { ...ing, name: sub }
    const base = toBase(name, ing.amount, ing.unit, prod)
    const v = base == null ? null : convertAmount(name, base, sub)
    return v == null ? ing : { name: sub, amount: v, unit: subProd.unit }
  }))
  byKey.set(key, out)
  return out
}

/** „Schmand statt Sahne“ */
export function swapText(swap: Record<string, string> | undefined): string {
  return Object.entries(swap ?? {}).map(([a, b]) => `${b} statt ${a}`).join(', ')
}

// ───────────── „Esse ich nicht“: Nebenzutat ersetzen ─────────────

/**
 * Ersatz für eine gemiedene Nebenzutat, in dieser Reihenfolge: kleine Tabelle (Fisch → anderer Fisch), Notlösungen
 * (STAND_INS), Austauschgruppe (SUBSTITUTE_GROUPS). Was selbst gemieden wird, fällt weg.
 */
const AVOID_REPLACE: Record<string, string[]> = {
  Lachsfilet: ['Kabeljaufilet', 'Seelachsfilet', 'Zanderfilet'],
  Kabeljaufilet: ['Seelachsfilet', 'Zanderfilet', 'Lachsfilet'],
  Seelachsfilet: ['Kabeljaufilet', 'Zanderfilet', 'Lachsfilet'],
  Zanderfilet: ['Kabeljaufilet', 'Seelachsfilet', 'Lachsfilet'],
  Doradenfilet: ['Zanderfilet', 'Kabeljaufilet', 'Seelachsfilet'],
  'Scholle küchenfertig': ['Kabeljaufilet', 'Seelachsfilet'],
  Miesmuscheln: ['Venusmuscheln'],
  Venusmuscheln: ['Miesmuscheln'],
}

export interface AvoidChange {
  /** gemiedene Zutat (Begriff aus der Liste) */
  term: string
  /** Zutat im Rezept */
  from: string
  /** Ersatz (fehlt = weglassen, es gibt nichts Passendes) */
  to?: string
}

function replaceIng(ing: Ingredient, to: string): Ingredient | null {
  const name = canonical(ing.name)
  if (ing.amount == null) return { ...ing, name: to }
  const prod = PRODUCTS[name]
  const subProd = PRODUCTS[to]
  if (!prod || !subProd) return null
  const base = toBase(name, ing.amount, ing.unit, prod)
  const v = base == null ? null : convertAmount(name, base, to)
  return v == null ? null : { name: to, amount: v, unit: subProd.unit }
}

/** Ersatz für eine Zutat, der selbst nicht gemieden wird und sich umrechnen lässt */
function pickReplacement(ing: Ingredient, list: string[]): string | undefined {
  const name = canonical(ing.name)
  const cands = [...(AVOID_REPLACE[name] ?? []), ...(STAND_INS[name] ?? []), ...substitutesFor(name)]
  return cands.find((c) => c !== name && !!PRODUCTS[c] && !list.some((t) => avoidMatches(c, t)) && !!replaceIng(ing, c))
}

/** Was „Esse ich nicht“ an diesem Rezept ändert (nur Nebenzutaten; ist eine gemiedene Zutat die Hauptsache: nichts) */
export function avoidChanges(r: Recipe | undefined, list: string[] = activeAvoid()): AvoidChange[] {
  const hits = avoidHits(r, list)
  if (!r || !hits.length || hits.some((h) => h.main)) return []
  const out: AvoidChange[] = []
  for (const h of hits) {
    if (!h.name || out.some((c) => c.from === h.name)) continue
    const ing = r.ingredients.find((i) => i.name === h.name)!
    const to = pickReplacement(ing, list)
    out.push({ term: h.term, from: h.name, ...(to ? { to } : {}) })
  }
  return out
}

const avoidCache = new WeakMap<Recipe, { key: string; out: Recipe }>()

/** Rezept mit ersetzten (bzw. weggelassenen) gemiedenen Nebenzutaten; sonst das Rezept selbst */
export function avoidApplied(r: Recipe, list: string[] = activeAvoid()): Recipe {
  if (!r || !list.length) return r
  const key = `${learnedVersion()}|${list === activeAvoid() ? activeAvoidKey() : list.join('|')}`
  const hit = avoidCache.get(r)
  if (hit && hit.key === key) return hit.out
  const ch = avoidChanges(r, list)
  let out = r
  if (ch.length) {
    out = mapIngredients(r, (list) => list.flatMap((ing) => {
      const c = ch.find((x) => x.from === ing.name)
      return !c ? [ing] : c.to ? [replaceIng(ing, c.to) ?? ing] : []
    }))
  }
  avoidCache.set(r, { key, out })
  return out
}

/** „Kabeljaufilet statt Lachsfilet“, „ohne Koriander“ */
export function avoidText(ch: AvoidChange[]): string {
  return ch.map((c) => (c.to ? `${c.to} statt ${c.from}` : `ohne ${c.from}`)).join(', ')
}
