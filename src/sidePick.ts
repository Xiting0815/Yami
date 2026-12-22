/**
 * Beilagen-Auswahl (Oberfläche): aus einem Antippen die ganze neue Wahl bilden. Rein, ohne React.
 * Jede Funktion liefert die Wahl und was angetippt wurde (`tapped`) – vorausgewählte Dressings zählen nie als angetippt.
 */
import { RECIPE_BY_ID } from './data/recipes'
import { type PickedSides, type SideKind, type SideLogEntry, preferredDressing } from './sideLearning'
import { NO_SIDE, type SideChoice, cleanChoice } from './sides'
import type { Recipe, SideSlot } from './types'

/** offene Ebene der Auswahl; `instead`: der Salat ersetzt die Beilage dieses Platzes */
export type SideStep = { kind: 'menu' } | { kind: 'side'; slot: SideSlot } | { kind: 'salad'; instead?: SideSlot } | { kind: 'dressing' }

export type SideTap = Required<PickedSides>

/** Beilagen und Salat gibt es zu Abendessen, nicht zu Frühstück, Backen, BBQ, Tapas (gleiche Regel wie `cleanChoice`) */
export const canPickSides = (r: Recipe | undefined): boolean => !!r && r.meal === 'dinner' && !r.basic

/** Beilage wählen; `id` fehlt = Original, `NO_SIDE` = ohne */
export function pickSide(r: Recipe, c: SideChoice, slot: SideSlot, id: string | undefined): SideTap {
  const { [slot]: _old, ...others } = c.sides ?? {}
  return { choice: cleanChoice(r, { ...c, sides: id ? { ...others, [slot]: id } : others }, true), tapped: [slot] }
}

/** Dressing, wie es am Plan steht: die Vorgabe des Salats bleibt leer */
const stored = (saladId: string, dressing: string) => (dressing === RECIPE_BY_ID[saladId]?.dressingChoice?.default ? undefined : dressing)

/** Salat wählen, Dressing dazu vorausgewählt (derselbe Salat noch einmal behält seins); `instead` lässt die Beilage weg */
export function pickSalad(r: Recipe, c: SideChoice, id: string, log: SideLogEntry[], instead?: SideSlot): SideTap {
  const dressing = id === c.salad ? c.dressing : stored(id, preferredDressing(id, log))
  const sides = instead ? { ...c.sides, [instead]: NO_SIDE } : c.sides
  return { choice: cleanChoice(r, { sides, salad: id, dressing }, true), tapped: instead ? [instead, 'salad'] : ['salad'] }
}

/** Dressing zum gewählten Salat; `NO_SIDE` = ohne */
export function pickDressing(r: Recipe, c: SideChoice, id: string): SideTap {
  return { choice: cleanChoice(r, { ...c, dressing: c.salad && stored(c.salad, id) }, true), tapped: ['dressing'] }
}

/** Salat samt Dressing wieder weg */
export function dropSalad(r: Recipe, c: SideChoice): SideTap {
  return { choice: cleanChoice(r, { sides: c.sides }, true), tapped: ['salad'] }
}

/** gewähltes oder vorgegebenes Dressing (`NO_SIDE` = ohne); undefined, wenn der Salat keins wählen lässt */
export function currentDressing(c: SideChoice): string | undefined {
  const std = c.salad ? RECIPE_BY_ID[c.salad]?.dressingChoice?.default : undefined
  return std && (c.dressing ?? std)
}

/** Rezeptblatt ohne Plan-Tag: mehrere Antipper sammeln. Ein anderer Salat bringt sein vorausgewähltes Dressing mit. */
export function addTap(before: SideTap, tap: SideTap): SideTap {
  const kept: SideKind[] = before.choice.salad === tap.choice.salad ? before.tapped : before.tapped.filter((k) => k !== 'dressing')
  return { choice: tap.choice, tapped: [...new Set([...kept, ...tap.tapped])] }
}
