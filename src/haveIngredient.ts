import { canonical, toBase, type PantryLot } from './kitchen'
import { PRODUCTS } from './data/products'
import { isLinked, subFactor } from './data/substitutes'
import { isSpice, isStaple, stapleKey, type SpiceStatus } from './staples'

/** Ist die Zutat im Vorrat? Ohne Aussage (undefined), wenn Gusto es nicht weiß, z. B. bei nicht geführten Gewürzen. */
export type Have = 'da' | 'teils' | 'fehlt'

export function haveIngredient(name: string, amount: number | null, unit: string, pantry: PantryLot[], spices: Record<string, SpiceStatus> = {}): Have | undefined {
  if (isSpice(name)) {
    const st = spices[name] ?? spices[canonical(name)]
    return st === 'da' ? 'da' : st === 'alle' ? 'fehlt' : undefined
  }
  const key = stapleKey(canonical(name))
  const lots = pantry.filter((l) => l.amount > 0 && stapleKey(canonical(l.name)) === key)
  // eigene Zutat, die dieser entspricht („Tiger Garnelen“ für „Garnelen roh TK“)
  const linked = lots.length ? [] : pantry.filter((l) => l.amount > 0 && isLinked(key, l.name))
  if (linked.length) {
    const need = amount == null || !PRODUCTS[key] ? null : toBase(key, amount, unit, PRODUCTS[key])
    return need == null || linked.reduce((a, l) => a + l.amount * subFactor(key, l.name), 0) >= need * 0.95 ? 'da' : 'teils'
  }
  if (!lots.length) return isStaple(name) || amount == null ? undefined : 'fehlt'
  if (amount == null) return 'da'
  // andere Einheit (z. B. Stück gegen Gramm): vorhanden, aber die Menge ist nicht vergleichbar
  const same = lots.filter((l) => l.unit === unit)
  if (!same.length) return undefined
  return same.reduce((a, l) => a + l.amount, 0) >= amount * 0.95 ? 'da' : 'teils'
}
