import type { CustomIngredient, ShopCat } from '../types'
import { CATALOG, QTY_STAPLES, SPICES } from './catalog'
import { NUTRI, GRAMS } from './nutrition'
import { CONVERT, PRODUCTS } from './products'
import { knownFor } from './ingredient-links'
import { type CustomLinks, setCustomLinks } from './substitutes'

/** Richtwerte für neue Zutaten je Einkaufslisten-Abschnitt */
export const CAT_DEFAULTS: Record<ShopCat, { kcal: number; protein: number; fiber: number; price: number; shelf: number; fatShare: number }> = {
  gemuese: { kcal: 40, protein: 1.5, fiber: 2.5, price: 1.49, shelf: 7, fatShare: 0.1 },
  konserven: { kcal: 200, protein: 8, fiber: 4, price: 1.49, shelf: 365, fatShare: 0.25 },
  saucen: { kcal: 150, protein: 3, fiber: 1, price: 1.99, shelf: 365, fatShare: 0.3 },
  backwaren: { kcal: 250, protein: 8, fiber: 4, price: 1.99, shelf: 5, fatShare: 0.15 },
  nudeln: { kcal: 350, protein: 11, fiber: 3, price: 1.29, shelf: 365, fatShare: 0.1 },
  backen: { kcal: 350, protein: 2, fiber: 2, price: 1.29, shelf: 365, fatShare: 0.1 },
  suesses: { kcal: 480, protein: 6, fiber: 3, price: 2.29, shelf: 180, fatShare: 0.45 },
  gewuerze: { kcal: 300, protein: 8, fiber: 10, price: 1.49, shelf: 365, fatShare: 0.2 },
  molkerei: { kcal: 150, protein: 8, fiber: 0, price: 1.49, shelf: 14, fatShare: 0.6 },
  fleisch: { kcal: 180, protein: 20, fiber: 0, price: 3.49, shelf: 4, fatShare: 0.7 },
  fisch: { kcal: 120, protein: 19, fiber: 0, price: 4.49, shelf: 2, fatShare: 0.5 },
  tk: { kcal: 80, protein: 4, fiber: 2.5, price: 1.99, shelf: 365, fatShare: 0.15 },
  vorrat: { kcal: 300, protein: 5, fiber: 2, price: 1.49, shelf: 365, fatShare: 0.3 },
}

let registered = new Set<string>()
let version = 0
let lastList: CustomIngredient[] | null = null

/** ändert sich bei jeder Neuregistrierung (Cache-Schlüssel für den Zutaten-Index) */
export const catalogVersion = () => version

/** Basiseinheit der Packung zu einer Rezepteinheit */
export function baseUnitOf(unit: string): string {
  if (unit === 'kg' || unit === 'g' || unit === 'EL' || unit === 'TL' || unit === 'Prise' || unit === '') return 'g'
  if (unit === 'l' || unit === 'ml') return 'ml'
  return unit
}

/** Zutaten zur Laufzeit in Katalog, Produkte und Nährwerte eintragen (ersetzt die zuvor eingetragenen) */
export function registerCustomIngredients(list: CustomIngredient[]): void {
  if (list === lastList) return
  lastList = list
  version++
  for (const n of registered) {
    delete CATALOG[n]
    delete PRODUCTS[n]
    delete NUTRI[n]
    delete GRAMS[n]
    delete CONVERT[n]
  }
  registered = new Set()
  for (const c of list) {
    if (CATALOG[c.name]) continue // Katalog hat Vorrang
    const d = CAT_DEFAULTS[c.cat]
    CATALOG[c.name] = c.cat
    const fatKcal = Math.max(0, c.kcal - c.protein * 4) * d.fatShare
    const carbKcal = Math.max(0, c.kcal - c.protein * 4 - fatKcal)
    NUTRI[c.name] = [c.kcal, c.protein, Math.round((fatKcal / 9) * 10) / 10, Math.round((carbKcal / 4) * 10) / 10, d.fiber]
    GRAMS[c.name] = c.gramsPerPiece ? { Stk: c.gramsPerPiece } : {}
    // eigene Zutat unter „Vorrat prüfen“ = Grundzutat ohne Packung (siehe isStaple in src/staples.ts); alle anderen Abschnitte
    // bekommen ein Produkt – auch „Saucen“ oder „Gewürze“: eigene Zutaten dort werden wie normale Zutaten mit Menge geführt
    if (c.cat !== 'vorrat') {
      const pack = c.unit === 'g' ? (c.cat === 'fleisch' ? 400 : 250) : c.unit === 'ml' ? 500 : 1
      PRODUCTS[c.name] = { pack, unit: c.unit, price: d.price, shelf: d.shelf }
      // Stückware: Gramm in Stück umrechnen können
      if (c.unit === 'Stk' && c.gramsPerPiece) CONVERT[c.name] = { g: 1 / c.gramsPerPiece, kg: 1000 / c.gramsPerPiece }
    }
    registered.add(c.name)
  }
  setCustomLinks(linksOf(list.filter((c) => registered.has(c.name))))
}

/** Grundzutaten (Öl, Mehl, Gewürze) laufen über eigene Regeln (staples.ts) und werden nicht zugeordnet */
const isStaple = (n: string) => CATALOG[n] === 'vorrat' || QTY_STAPLES.has(n) || SPICES.has(n)

/** Gewicht, das das Anlegen ohne Rückfrage einträgt – sagt nichts über das echte Stück */
const DEFAULT_PIECE = 100

/** Eigene Zutaten, die einer eingebauten entsprechen, samt Umrechnung; ohne sichere Umrechnung keine Zuordnung */
function linksOf(own: CustomIngredient[]): CustomLinks {
  const out: CustomLinks = {}
  const known = Object.keys(PRODUCTS).filter((n) => CATALOG[n] && !registered.has(n) && !isStaple(n))
  const mass = (u: string) => u === 'g' || u === 'ml'
  for (const c of own) {
    if (!PRODUCTS[c.name]) continue
    const k = knownFor(c.name, known)
    if (!k) continue
    const unit = PRODUCTS[k.to].unit
    const perPiece = GRAMS[k.to]?.Stk
    const own1 = c.gramsPerPiece && c.gramsPerPiece !== DEFAULT_PIECE ? c.gramsPerPiece : k.piece ?? perPiece
    const factor =
      c.unit === unit ? 1
      : mass(c.unit) && mass(unit) ? 1
      : c.unit === 'Stk' && mass(unit) ? own1
      : mass(c.unit) && unit === 'Stk' ? (perPiece ? 1 / perPiece : undefined)
      : undefined
    if (factor) out[c.name] = { to: k.to, factor }
  }
  return out
}

/** Ergebnis einer eigenen Nachspeise im Vorrat, z. B. „Lotus-Dessert (selbstgemacht)“ */
export interface DessertYield { name: string; portions: number; price: number; shelf: number; kcal: number; protein: number }
let desserts: string[] = []

/** Ergebnisse eigener Nachspeisen in Katalog, Produkte und Nährwerte eintragen (ersetzt die zuvor eingetragenen) */
export function registerDessertYields(list: DessertYield[]): void {
  if (!list.length && !desserts.length) return
  version++
  for (const n of desserts) {
    delete CATALOG[n]
    delete PRODUCTS[n]
    delete NUTRI[n]
    delete GRAMS[n]
  }
  desserts = list.map((y) => y.name)
  for (const y of list) {
    CATALOG[y.name] = 'backwaren' // wie die eingebauten Ergebnisse, wird nie gekauft
    PRODUCTS[y.name] = { pack: y.portions, unit: 'Portion', price: y.price, shelf: y.shelf }
    // Werte je Portion, die Portion zählt rechnerisch als 100 g
    NUTRI[y.name] = [y.kcal, y.protein, 0, 0, 0]
    GRAMS[y.name] = { Portion: 100 }
  }
}
