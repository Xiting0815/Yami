/** Schritte eines zusammengesetzten Rezepts in Abschnitte teilen: Hauptgericht, „Beilage: …“, „Dazu: …“ (`Recipe.blocks`) */
import { formatTime } from './filter'
import type { Recipe, StepBlock } from './types'

export interface StepSection {
  from: number
  /** ausschließlich */
  to: number
  /** fehlt beim Hauptgericht */
  block?: StepBlock
}

/**
 * Lückenlose Abschnitte in der Reihenfolge der Schritte. `total` ist die Zahl der gezeigten Schritte: Die klassische Fassung kann bei
 * Gerichten ohne Markierung kürzer oder länger sein als die Geräte-Fassung, der Salat steht in beiden vor dem letzten Schritt.
 */
export function stepSections(recipe: Pick<Recipe, 'steps' | 'blocks'>, total = recipe.steps.length): StepSection[] {
  const shift = total - recipe.steps.length
  const out: StepSection[] = []
  let at = 0
  for (const b of [...(recipe.blocks ?? [])].sort((x, y) => x.from - y.from)) {
    const from = b.from + shift
    const to = b.to + shift
    if (from > at) out.push({ from: at, to: from })
    out.push({ from, to, block: b })
    at = to
  }
  if (at < total) out.push({ from: at, to: total })
  return out
}

/** „etwa 70 Minuten vor dem Essen anfangen“ */
export function leadText(b: StepBlock): string | undefined {
  return b.lead ? `etwa ${b.lead <= 120 ? `${b.lead} Minuten` : formatTime(b.lead)} vor dem Essen anfangen` : undefined
}

/** Zeiten, Temperaturen und Maße gelten unabhängig von der Portionszahl */
const FIXED = /[\d½¼¾⅓⅔]+(?:[.,]\d+)?(?:\s*(?:–|-|bis)\s*[\d½¼¾]+(?:[.,]\d+)?)?\s*(?:Minuten?|Min\b|Stunden?|Std\b|Sekunden?|Tage?n?\b|cm|mm|°|Grad|Prozent|%)/gi

/** Mengen in den Texten rechnen nicht mit: Hinweis, wenn der Abschnitt welche nennt und für eine andere Portionszahl geschrieben ist */
export function portionHint(b: StepBlock, texts: string[], servings: number): string | undefined {
  if (!b.portions || b.portions === servings) return undefined
  if (!texts.some((t) => /[\d½¼¾⅓⅔]/.test(t.replace(FIXED, '')))) return undefined
  return `Mengen im Text gelten für ${b.portions} ${b.portions === 1 ? 'Portion' : 'Portionen'}.`
}
