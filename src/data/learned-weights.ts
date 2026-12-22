/**
 * Gelernte Gewichte je Einheit („1 Stk Drachenfrucht ≈ 350 g“): vom Nutzer im Rezept-Editor bestätigt, gilt für alle Rezepte und
 * künftige Importe. Gespeichert in `AppState.learnedPieceGrams` (Zutat → Einheit → Gramm, bei Flüssigem ml), geteilt und gesichert.
 *
 * Eingebaute Gewichte (GRAMS, Packung, CONVERT) gehen immer vor – die Verzeichnisse selbst werden nie verändert. Die aktive Liste
 * setzt `registerCustom` (src/data/recipes.ts), bevor Rezepte gebaut und Einkäufe gerechnet werden; sie ersetzt die vorige ganz.
 */
import { SHOP_ALIAS } from './catalog'
import { UNITS } from './define'

export type LearnedGrams = Record<string, Record<string, number>>

export const NO_LEARNED: LearnedGrams = {}
/** höchstens so viele Zutaten mit gelernten Gewichten */
export const MAX_LEARNED = 300
export const MAX_GRAMS = 5000

/** Einheiten, die schon eine Menge sind – dafür gibt es nichts zu lernen */
const MASS = new Set(['g', 'kg', 'ml', 'l'])
export const LEARN_UNITS: readonly string[] = UNITS.filter((u) => !MASS.has(u))

export const validGrams = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_GRAMS

export function sanitizeLearnedGrams(x: unknown): LearnedGrams {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {}
  const out: LearnedGrams = {}
  let n = 0
  for (const [name, units] of Object.entries(x)) {
    if (n >= MAX_LEARNED) break
    if (!name.trim() || name.length > 60 || !units || typeof units !== 'object' || Array.isArray(units)) continue
    const ok = Object.entries(units).filter(([u, v]) => LEARN_UNITS.includes(u) && validGrams(v)) as [string, number][]
    if (!ok.length) continue
    out[name] = Object.fromEntries(ok)
    n++
  }
  return out
}

const keyOf = (name: string) => SHOP_ALIAS[name] ?? name

/** Gewicht merken (ersetzt ein früher gelerntes); ungültige Werte ändern nichts */
export function setLearnedGrams(cur: LearnedGrams, name: string, unit: string, grams: number): LearnedGrams {
  if (!LEARN_UNITS.includes(unit) || !validGrams(grams)) return cur
  const k = keyOf(name)
  return { ...cur, [k]: { ...cur[k], [unit]: grams } }
}

let active: LearnedGrams = NO_LEARNED
let version = 0

/** ergibt `true`, wenn sich die aktive Liste geändert hat */
export function registerLearnedGrams(list: LearnedGrams): boolean {
  if (list === active) return false
  active = list
  version++
  return true
}

/** ändert sich mit der aktiven Liste (Cache-Schlüssel für umgerechnete Rezepte) */
export const learnedVersion = () => version

/** gelerntes Gewicht von 1 Einheit, ohne Rücksicht auf eingebaute Werte */
export function learnedGramsOf(name: string, unit: string): number | undefined {
  return active[keyOf(name)]?.[unit]
}
