/** Küchenlogik – Vorrat: Posten verbrauchen, Wegwerfen, Kochen/Zurücknehmen, Einkauf zurücknehmen. */
import { PRODUCTS } from '../data/products'
import { RECIPE_BY_ID } from '../data/recipes'
import { ownTiers, subFactor, substituteTiers, substitutesFor } from '../data/substitutes'
import { yieldStock } from '../data/define'
import type { PlanEntry, Recipe, WeekPlan } from '../types'
import { type EntryMods, avoidApplied, entryMods, entryRecipe } from './swap'
import { type PantryLot, type WastedItem, WASTED_MAX, WASTE_AFTER_DAYS, type PriceOverrides, addDaysIso, daysUntil, minIso, productFor, allNeedsOf, uid } from './base'

export function pantryAmount(lots: PantryLot[], name: string): number {
  return lots.filter((l) => l.name === name).reduce((s, l) => s + l.amount, 0)
}

/** Menge im Vorrat, die den Bedarf an `name` deckt: die Zutat selbst plus austauschbare (Penne für Spaghetti; Trockenhefe ×3 für frische) */
export function pantryCovering(lots: PantryLot[], name: string): number {
  const subs = new Set(substitutesFor(name))
  return lots.filter((l) => l.name === name || subs.has(l.name)).reduce((s, l) => s + l.amount * subFactor(name, l.name), 0)
}

/** Ist ein Posten an diesem Tag noch gut? (Haltbarkeit = letzter guter Tag) – Abgelaufenes zählt nicht mehr als Vorrat */
export const usableOn = (lot: { expires: string; amount: number; from?: string }, day: string) =>
  lot.amount > 1e-6 && lot.expires >= day && (!lot.from || lot.from <= day)

/**
 * Posten, die den Bedarf an `name` decken können, in Entnahme-Reihenfolge: Zutat selbst (bei Vorrang zuerst die
 * bevorzugte, z. B. selbstgemachter Fond vor gekauftem), dann Ersatz-Stufen; je Stufe frühestes Ablaufdatum zuerst.
 * `exactOnly`: nur die eigene Stufe (Zutat selbst bzw. bevorzugte + Zutat).
 */
export function lotsFor<T extends PantryLot>(lots: T[], name: string, day: string, exactOnly = false): T[] {
  const byExpiry = (a: T, b: T) => a.expires.localeCompare(b.expires)
  const own = ownTiers(name)
  const ownNames = own.flat()
  const tiers = exactOnly ? own : [...own, ...substituteTiers(name).map((t) => t.filter((n) => !ownNames.includes(n))).filter((t) => t.length)]
  return tiers.flatMap((t) => lots.filter((l) => t.includes(l.name) && usableOn(l, day)).sort(byExpiry))
}

/**
 * Menge nach FIFO (frühestes Ablaufdatum zuerst) entnehmen – erst die Zutat selbst, dann austauschbare (z. B. Penne
 * statt Spaghetti, Olivenöl statt Sonnenblumenöl, notfalls Gemüsebrühe statt Hühnerbrühe). Am Kochtag schon
 * abgelaufene Posten werden nicht genommen. Angebrochene Posten bekommen die kürzere "angebrochen"-Haltbarkeit.
 * Gibt die entnommenen Teilmengen zurück (in der Einheit des jeweiligen Postens – bei Trockenhefe statt frischer Hefe also ⅓).
 */
export function consume(lots: PantryLot[], name: string, amount: number, date: string): PantryLot[] {
  const taken: PantryLot[] = []
  let rest = amount
  for (const lot of lotsFor(lots, name, date)) {
    const prod = PRODUCTS[lot.name]
    if (rest <= 1e-9) break
    // Umrechnung (Trockenhefe für frische Hefe): `rest` zählt in der Bedarfs-Einheit, entnommen wird in der des Postens
    const f = subFactor(name, lot.name)
    const t = Math.min(lot.amount, rest / f)
    lot.amount -= t
    rest -= t * f
    taken.push({ ...lot, amount: t })
    // eingefroren: der Rest bleibt (portionsweise) im Gefrierfach – keine „angebrochen“-Haltbarkeit
    if (lot.amount > 1e-6 && prod?.opened != null && lot.store !== 'frozen') lot.expires = minIso(lot.expires, addDaysIso(date, prod.opened))
  }
  for (let i = lots.length - 1; i >= 0; i--) if (lots[i].amount <= 1e-6) lots.splice(i, 1)
  return taken
}

/** Wert einer Menge in € (anteilig an Packungsgröße × Preis), 0 ohne Produkt */
export function amountValue(name: string, amount: number, overrides?: PriceOverrides): number {
  const prod = productFor(name, overrides)
  return prod && prod.pack > 0 ? (amount / prod.pack) * prod.price : 0
}

/** Vorratsposten als weggeworfen erfassen */
export function wasteOf(lot: PantryLot, date: string, overrides?: PriceOverrides): WastedItem {
  return { name: lot.name, amount: lot.amount, unit: lot.unit, date, value: Math.round(amountValue(lot.name, lot.amount, overrides) * 100) / 100 }
}

/**
 * Ein entfernter Posten zählt als weggeworfen, wenn er abgelaufen war (Haltbarkeit ≤ heute). Datum = Ablaufdatum,
 * damit er im Rückblick und beim Lernen in der Woche landet, in der er verdorben ist.
 */
export function discardWaste(lot: PantryLot, today: string, overrides?: PriceOverrides): WastedItem | null {
  return lot.expires <= today && lot.amount > 1e-6 ? wasteOf(lot, lot.expires, overrides) : null
}

/** Posten, die vor mehr als 7 Tagen abgelaufen sind, wandern automatisch in „weggeworfen“ (idempotent), datiert aufs Ablaufdatum */
export function moveExpired(
  pantry: PantryLot[],
  wasted: WastedItem[],
  today: string,
  overrides?: PriceOverrides,
): { pantry: PantryLot[]; wasted: WastedItem[]; changed: boolean } {
  const gone = pantry.filter((l) => daysUntil(l.expires, today) < -WASTE_AFTER_DAYS)
  if (!gone.length) return { pantry, wasted, changed: false }
  return {
    pantry: pantry.filter((l) => !gone.includes(l)),
    wasted: [...wasted, ...gone.map((l) => wasteOf(l, minIso(l.expires, today), overrides))].slice(-WASTED_MAX),
    changed: true,
  }
}

/**
 * Menge aus genau einem Posten nehmen (vorbereitete Frühstücksportionen) – ohne Ablaufprüfung und ohne Ersatz:
 * Fehlt der Posten (weggeworfen, schon gegessen), wird nichts genommen – die Zutaten werden NICHT noch einmal abgezogen.
 */
export function takeFromLot(lots: PantryLot[], id: string, amount: number): PantryLot[] {
  const i = lots.findIndex((l) => l.id === id)
  if (i < 0 || amount <= 1e-9) return []
  const lot = lots[i]
  const t = Math.min(lot.amount, amount)
  lot.amount -= t
  if (lot.amount <= 1e-6) lots.splice(i, 1)
  return t > 1e-9 ? [{ ...lot, amount: t }] : []
}

/** Gekochte Gerichte (Tage vor heute) automatisch vom Vorrat abziehen */
export function cookDue(plan: WeekPlan, pantry: PantryLot[], today: string, factor = 1): { plan: WeekPlan; pantry: PantryLot[]; changed: boolean } {
  const due = Object.keys(plan)
    .filter((d) => d < today && plan[d] && !plan[d]!.status)
    .sort()
  if (!due.length) return { plan, pantry, changed: false }
  const lots = pantry.map((l) => ({ ...l }))
  const next = { ...plan }
  for (const day of due) {
    const entry = next[day]!
    const recipe = RECIPE_BY_ID[entry.recipeId] ? entryRecipe(entry) : undefined
    const consumed: PantryLot[] = []
    // vorbereitetes Frühstück: Zutaten sind schon beim Vorbereiten abgezogen → nur 1 Portion aus dem Glas-Posten
    if (entry.prep) consumed.push(...takeFromLot(lots, entry.prep, entry.servings))
    else if (recipe) for (const n of allNeedsOf(recipe, entry.servings * factor)) consumed.push(...consume(lots, n.name, n.amount, day))
    next[day] = { ...entry, status: 'cooked', consumed }
  }
  return { plan: next, pantry: lots, changed: true }
}

/**
 * „Fertig gekocht“: den Eintrag dieses Tages sofort als gekocht eintragen und die Zutaten vom Vorrat abziehen –
 * genau wie cookDue am nächsten Tag (dort ist der Eintrag dann schon „gekocht“ und wird nicht noch einmal abgezogen).
 * Ein vorhandener Eintrag mit Status wird zuerst zurückgenommen (Zutaten zurück), damit nie doppelt abgezogen wird.
 */
export function cookNow(plan: WeekPlan, pantry: PantryLot[], day: string, entry: { recipeId: string; servings: number } & EntryMods, factor = 1): { plan: WeekPlan; pantry: PantryLot[] } {
  const old = plan[day]
  const base = old?.status ? uncook(old, pantry) : pantry
  // Ersatz („Schmand statt Sahne“), Beilagen und Salat: was `entry` mitbringt (z. B. vom Tag, für den es geplant war),
  // sonst gilt der alte Eintrag weiter, solange dasselbe Gericht dort steht
  const own = entryMods(entry)
  const mods = Object.keys(own).length || old?.recipeId !== entry.recipeId ? own : entryMods(old)
  const r = cookDue({ [day]: { recipeId: entry.recipeId, servings: entry.servings, ...mods } }, base, addDaysIso(day, 1), factor)
  return { plan: { ...plan, [day]: r.plan[day]! }, pantry: r.pantry }
}

/**
 * Grundrezept fertig gekocht bzw. Kuchen/Brot/Dessert fertig gebacken: Zutaten vom Vorrat abziehen und das Ergebnis
 * als neuen Posten anlegen (Menge × Ansätze, Haltbarkeit ab heute). Ausgangsvorrat bleibt unverändert.
 */
export function cookBasic(
  pantry: PantryLot[],
  recipe: Recipe,
  servings: number,
  day: string,
  id = uid(),
): { pantry: PantryLot[]; lot: PantryLot | null; consumed: PantryLot[] } {
  const lots = pantry.map((l) => ({ ...l }))
  const consumed: PantryLot[] = []
  for (const n of allNeedsOf(avoidApplied(recipe), servings)) consumed.push(...consume(lots, n.name, n.amount, day))
  const y = recipe.yields
  if (!recipe.basic || !y) return { pantry: lots, lot: null, consumed }
  // Brotlaib (g) liegt in Scheiben im Vorrat, sonst in der Einheit des Ergebnisses
  const st = yieldStock(recipe.kind, y)
  const unit = PRODUCTS[y.name]?.unit ?? st.unit
  const lot: PantryLot = { id, name: y.name, amount: (st.amount * servings) / recipe.servings, unit, expires: addDaysIso(day, y.shelf) }
  lots.push(lot)
  return { pantry: lots, lot, consumed }
}

/** "Nicht gekocht": entnommene Mengen zurück in den Vorrat */
export function uncook(entry: PlanEntry, pantry: PantryLot[]): PantryLot[] {
  const lots = pantry.map((l) => ({ ...l }))
  for (const c of entry.consumed ?? []) {
    const same = lots.find((l) => l.id === c.id)
    if (same) {
      same.amount += c.amount
      if (c.expires > same.expires) same.expires = c.expires
    } else lots.push({ ...c })
  }
  return lots
}

/**
 * Portionsfaktor, mit dem ein gekochter Eintrag abgezogen wurde (der gelernte kann sich seitdem geändert haben). Aus einer Zutat
 * allein ist er nicht ablesbar, weil sie knapp gewesen sein kann: Es zählt der höchste Anteil, wenn ihn mindestens zwei Zutaten
 * zeigen, von denen keine andere denselben Ersatz nutzt. undefined = nicht ermittelbar.
 */
function cookedFactor(e: PlanEntry): number | undefined {
  const needs = allNeedsOf(entryRecipe(e), e.servings).filter((n) => n.amount > 1e-9)
  const usable = (name: string) => new Set([name, ...ownTiers(name).flat(), ...substitutesFor(name)])
  const names = needs.map((n) => ({ ...n, from: usable(n.name) }))
  const shares = names.flatMap((n) => {
    const mine = (e.consumed ?? []).filter((c) => n.from.has(c.name))
    if (!mine.length || names.some((o) => o !== n && mine.some((c) => o.from.has(c.name)))) return []
    return [mine.reduce((s, c) => s + c.amount * subFactor(n.name, c.name), 0) / n.amount]
  })
  const top = Math.max(0, ...shares)
  // gelernte Faktoren (portionFactor in learning.ts) gehen in 5-%-Schritten von 0,85 bis 1,2
  const plausible = top > 0.849 && top < 1.201 && Math.abs(top * 20 - Math.round(top * 20)) < 1e-6
  return plausible && shares.filter((x) => Math.abs(x - top) < 1e-6).length >= 2 ? top : undefined
}

/**
 * Schon gekochtes Gericht mit anderer Beilage: nur den Unterschied umbuchen. Was die neue Fassung weniger braucht, geht aus dem
 * Entnommenen zurück in den Vorrat, was sie mehr braucht, wird entnommen. Alles andere bleibt, wie es am Kochtag gebucht wurde
 * (ein neues Abziehen des ganzen Gerichts nähme sonst Zutaten, die erst danach gekauft wurden). Gerechnet wird mit dem
 * Portionsfaktor vom Kochtag, `factor` (der heutige) gilt nur, wenn er sich nicht ermitteln lässt.
 */
export function recook(old: PlanEntry, next: PlanEntry, pantry: PantryLot[], day: string, factor = 1): { entry: PlanEntry; pantry: PantryLot[] } {
  const f0 = cookedFactor(old) ?? factor
  const needs = (e: PlanEntry) => new Map(allNeedsOf(entryRecipe(e), e.servings * f0).map((n) => [n.name, n.amount]))
  const before = needs(old)
  const after = needs(next)
  const consumed: PantryLot[] = (old.consumed ?? []).map((c) => ({ ...c }))
  const back: PantryLot[] = []
  for (const [name, amount] of before) {
    const want = after.get(name) ?? 0
    if (want >= amount - 1e-9) continue
    // Entnommenes für diese Zutat: sie selbst und Ersatz, der nicht selbst im Rezept steht
    const subs = new Set([...ownTiers(name).flat(), ...substitutesFor(name)].filter((n) => n !== name && !before.has(n)))
    const mine = [...consumed.filter((c) => subs.has(c.name)), ...consumed.filter((c) => c.name === name)]
    // war weniger da als nötig, geht nur zurück, was über den neuen Bedarf hinaus entnommen wurde
    let rest = mine.reduce((s, c) => s + c.amount * subFactor(name, c.name), 0) - want
    for (const c of mine) {
      if (rest <= 1e-9) break
      const f = subFactor(name, c.name)
      const t = Math.min(c.amount, rest / f)
      c.amount -= t
      rest -= t * f
      const opened = PRODUCTS[c.name]?.opened
      // ein Teil ist verbraucht: die Packung bleibt angebrochen
      const expires = c.amount > 1e-6 && opened != null && c.store !== 'frozen' ? minIso(c.expires, addDaysIso(day, opened)) : c.expires
      back.push({ ...c, amount: t, expires })
    }
  }
  const lots = uncook({ ...old, consumed: back }, pantry)
  const more = [...after].flatMap(([name, amount]) => {
    const extra = amount - (before.get(name) ?? 0)
    return extra > 1e-9 ? consume(lots, name, extra, day) : []
  })
  return { entry: { ...next, status: 'cooked', consumed: [...consumed.filter((c) => c.amount > 1e-6), ...more] }, pantry: lots }
}

/**
 * Abgehakten Einkauf wieder abwählen („doch nicht gekauft“): nur das, was vom gekauften Posten noch übrig ist,
 * verlässt den Vorrat. Wurde schon damit gekocht, verweisen die „entnommen“-Einträge der Gerichte auf einen Posten,
 * den es nie gab – sie werden gestrichen, damit „nicht gekocht“ später keinen Vorrat aus dem Nichts zurückbringt.
 */
export function unbuy(
  pantry: PantryLot[],
  plans: WeekPlan[],
  lotId: string,
  amount: number,
): { pantry: PantryLot[]; plans: WeekPlan[] } {
  const lot = pantry.find((l) => l.id === lotId)
  const used = lot ? Math.max(0, amount - lot.amount) : amount
  const next = pantry
    .map((l) => (l.id === lotId ? { ...l, amount: Math.max(0, l.amount - amount) } : l))
    .filter((l) => l.amount > 1e-6)
  if (used <= 1e-6) return { pantry: next, plans }
  const strip = (p: WeekPlan): WeekPlan => {
    if (!Object.values(p).some((e) => e?.consumed?.some((c) => c.id === lotId))) return p
    return Object.fromEntries(
      Object.entries(p).map(([d, e]) => [d, e?.consumed?.some((c) => c.id === lotId) ? { ...e, consumed: e.consumed.filter((c) => c.id !== lotId) } : e]),
    )
  }
  return { pantry: next, plans: plans.map(strip) }
}

// ───────────── Wochenplanung ─────────────
