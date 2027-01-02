/**
 * Vorrat durchsuchen und eintragen – rein rechnerisch, ohne Oberfläche.
 *
 * Suche: geht über alle Lagerorte und die Gewürze. Findet den Namen (auch mitten im Wort), sonst Synonyme und Tippfehler
 * („Karotten“ → Möhre). Dazu Ähnliches („Pasta“ → Spaghetti) und bei Abteilungswörtern („Käse“) den Rest der Abteilung.
 * Eintragen: in welchen Einheiten eine Zutat angegeben werden kann und welche Mengen zum Antippen angeboten werden.
 */
import { CATALOG } from './data/catalog'
import type { Product } from './data/products'
import { standInsFor, substitutesFor } from './data/substitutes'
import { normalize, searchIngredients } from './customIngredients'
import { type PantryLot, toBase } from './kitchen'
import { shopSection } from './shopSection'
import type { SpiceStatus } from './staples'
import { SHOP_LABEL } from './types'

export interface PantryHits {
  lots: PantryLot[]
  spices: [string, SpiceStatus][]
  /** nicht das Gesuchte, aber austauschbar */
  similar: PantryLot[]
  /** übrige Posten der gesuchten Abteilung („Käse“, „Fleisch“) */
  section?: { label: string; lots: PantryLot[] }
}

export function findInPantry(query: string, pantry: PantryLot[], spices: Record<string, SpiceStatus> = {}): PantryHits | null {
  const q = normalize(query)
  if (q.length < 2) return null
  const sorted = pantry.filter((l) => l.amount > 0).sort((a, b) => a.expires.localeCompare(b.expires))
  const rows = Object.entries(spices)
  const has = (name: string) => normalize(name).includes(q)
  const best = q.length >= 3 ? searchIngredients(query, 1)[0] : undefined
  let lots = sorted.filter((l) => has(l.name))
  let spiceRows = rows.filter(([n]) => has(n))
  if (!lots.length && !spiceRows.length && best) {
    lots = sorted.filter((l) => l.name === best)
    spiceRows = rows.filter(([n]) => n === best)
  }
  const like = new Set(best ? [...substitutesFor(best), ...standInsFor(best)] : [])
  const similar = sorted.filter((l) => like.has(l.name) && !lots.includes(l))
  const sectionOf = (l: PantryLot) => shopSection(l.name, CATALOG[l.name] ?? 'vorrat')
  const sec = (Object.keys(SHOP_LABEL) as (keyof typeof SHOP_LABEL)[]).find((c) => c !== 'vorrat' && normalize(SHOP_LABEL[c]).split(' ').includes(q))
  const inSection = sec ? sorted.filter((l) => sectionOf(l) === sec && !lots.includes(l) && !similar.includes(l)) : []
  return { lots, spices: spiceRows, similar, ...(sec && inSection.length ? { section: { label: SHOP_LABEL[sec], lots: inSection } } : {}) }
}

export interface AmountUnit {
  label: string
  /** 1 davon = so viel in der Einheit des Produkts */
  factor: number
}

/** Einheiten zum Eintragen; die erste ist vorgewählt */
export function amountUnits(name: string, p: Product): AmountUnit[] {
  const out: AmountUnit[] = [{ label: p.unit, factor: 1 }]
  if (p.unit === 'g') out.push({ label: 'kg', factor: 1000 })
  if (p.unit === 'ml') out.push({ label: 'l', factor: 1000 })
  const packName = p.packName && p.packName !== 'Pck' ? p.packName : 'Packung'
  for (const unit of ['Stk', 'g']) {
    const f = out.some((u) => u.label === unit) ? null : toBase(name, 1, unit, p)
    // „Kopf“ und „Stück“ sagen dasselbe wie „Stk“
    if (f && !(unit === 'Stk' && f === p.pack && p.packName)) out.push({ label: unit, factor: f })
  }
  // Brühpulver & Co.: gezählt werden Gläser, nicht die Milliliter fertiger Brühe
  const pack = { label: packName, factor: p.pack }
  if (p.yields) return [pack, ...out]
  return p.pack !== 1 && !out.some((u) => u.label === pack.label) ? [...out, pack] : out
}

/** Mengen zum Antippen, in der Einheit des Produkts: halbe bis drei Packungen, lose Stückware 1–4 */
export function quickAmounts(p: Product): number[] {
  if (p.pack === 1) return [1, 2, 3, 4]
  const whole = p.unit !== 'g' && p.unit !== 'ml'
  const pack = whole ? Math.round(p.pack) : p.pack
  return [0.5, 1, 2, 3].map((k) => pack * k).filter((v) => !whole || Number.isInteger(v))
}

/** „1,5“ → 1.5; leer, null oder Unsinn → undefined */
export function parseAmount(text: string): number | undefined {
  const t = text.trim().replace(',', '.')
  return /^\d*\.?\d+$|^\d+\.$/.test(t) && parseFloat(t) > 0 ? parseFloat(t) : undefined
}
