/**
 * Beilagen tauschen, Salat dazu, Dressing wählen: aus Originalrezept und Wahl das Rezept bauen, das wirklich gekocht wird.
 *
 * Die Wahl steht am Plan-Eintrag (`sides`, `salad`, `dressing`); ohne Wahl kommt dasselbe Rezept-Objekt zurück. Für den Bedarf
 * (Einkauf, Vorrat, Kalender) nicht `composeEntry` aufrufen, sondern `entryRecipe(e)` aus src/kitchen/swap.ts: Das wendet danach
 * noch „Esse ich nicht“ und den angenommenen Ersatz an. Geschmack lernen rechnet weiter mit dem Originalrezept (RECIPE_BY_ID).
 *
 * Daten: src/data/beilagen.ts, dressings.ts, side-marks.ts, extra/salate/blattsalate.ts (Anleitungen dort im Kopf).
 * Dieses Modul importiert nichts aus src/kitchen (sonst Zirkel).
 */
import { SIDE_BY_ID, isOwnSide } from './data/beilagen'
import { SPICES, isVegetarian } from './data/catalog'
import { DRESSING_BY_ID } from './data/dressings'
import { learnedVersion } from './data/learned-weights'
import { nutritionOf } from './data/nutrition-calc'
import { RECIPE_BY_ID } from './data/recipes'
import { activeAvoid, avoidMatches } from './avoid'
import { fitSides, ovenUses, textUses } from './sideOven'
import { SIDE_SLOTS, isSalat, type DeviceStep, type Ingredient, type Nutrition, type PlanEntry, type Recipe, type SideMark, type SideRecipe, type StepBlock } from './types'

/** Wahl „ohne“ (Beilage oder Dressing weggelassen) */
export const NO_SIDE = 'ohne'

export type SideChoice = Pick<PlanEntry, 'sides' | 'salad' | 'dressing'>

const own = <T>(map: Record<string, T>, id: unknown): T | undefined =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(map, id) ? map[id] : undefined

/** „Ensaladilla rusa (spanischer Kartoffelsalat …)“ → „Ensaladilla rusa“ */
const short = (title: string) => title.replace(/\s*\([^()]*\)\s*$/, '')

/** nur die Wahl aus einem Plan-Eintrag, ungeprüft (leer = Original) */
export function sideChoiceOf(e: Partial<PlanEntry> | undefined): SideChoice {
  return {
    ...(e?.sides && Object.keys(e.sides).length ? { sides: e.sides } : {}),
    ...(e?.salad ? { salad: e.salad } : {}),
    ...(e?.dressing ? { dressing: e.dressing } : {}),
  }
}

/**
 * Wahl prüfen: nur bekannte Beilagen für markierte Plätze, vorhandene Salate, Dressing nur zu Salaten mit Dressing-Wahl.
 * Was nicht passt (gelöscht, falscher Platz, entspricht dem Original), fällt einzeln weg.
 *
 * `keep`: fürs Speichern. Behält auch, was dieses Gerät noch nicht auflösen kann: eine eigene Beilage, die es nicht kennt, und die
 * Wahl zu einem eigenen Rezept ohne Markierung. Beides kann beim Abgleich später ankommen als der Plan. Bis dahin gilt das Original.
 */
export function cleanChoice(r: Recipe | undefined, c: unknown, keep = false): SideChoice {
  if (!r || r.meal !== 'dinner' || r.basic || typeof c !== 'object' || c === null) return {}
  const x = c as Record<string, unknown>
  const raw = (typeof x.sides === 'object' && x.sides !== null ? x.sides : {}) as Record<string, unknown>
  const sides: NonNullable<SideChoice['sides']> = {}
  for (const slot of SIDE_SLOTS) {
    const mark = r.sideMarks?.find((m) => m.slot === slot)
    const id = raw[slot]
    if (typeof id !== 'string' || id === mark?.is || (!mark && !(keep && r.custom))) continue
    const side = own(SIDE_BY_ID, id)
    if (id === NO_SIDE || side?.slot === slot || (keep && !side && isOwnSide(id) && id.length <= 60)) sides[slot] = id
  }
  const salad = own(RECIPE_BY_ID, x.salad)
  const withSalad = salad && isSalat(salad) ? salad : undefined
  const dressing = withSalad?.dressingChoice && (x.dressing === NO_SIDE || own(DRESSING_BY_ID, x.dressing)) ? (x.dressing as string) : undefined
  return {
    ...(Object.keys(sides).length ? { sides } : {}),
    ...(withSalad ? { salad: withSalad.id } : {}),
    ...(dressing ? { dressing } : {}),
  }
}

/** gewähltes Dressing: ausdrücklich gewählt, sonst die Vorgabe des Salats; undefined = keins */
const dressingOf = (salad: Recipe, c: SideChoice) => own(DRESSING_BY_ID, c.dressing ?? salad.dressingChoice?.default)

/** Schlüssel der wirksamen Wahl ('' = Original), z. B. für Kalender-Signatur und Kochfortschritt; Vorgabe-Dressing zählt wie gewählt */
export function choiceKey(r: Recipe | undefined, c: SideChoice): string {
  const n = cleanChoice(r, c)
  const salad = own(RECIPE_BY_ID, n.salad)
  return [
    ...SIDE_SLOTS.flatMap((s) => (n.sides?.[s] ? [`${s}=${n.sides[s]}`] : [])),
    ...(salad ? [`salat=${salad.id}`] : []),
    ...(salad?.dressingChoice ? [`dressing=${dressingOf(salad, n)?.id ?? NO_SIDE}`] : []),
  ].join('|')
}

/** „mit Serviettenknödeln, ohne Rotkohl, dazu Kopfsalat“ ('' = Original) */
export function sideText(r: Recipe, c: SideChoice): string {
  const n = cleanChoice(r, c)
  const mit: string[] = []
  const ohne: string[] = []
  for (const slot of SIDE_SLOTS) {
    const id = n.sides?.[slot]
    if (!id) continue
    if (id !== NO_SIDE) mit.push(SIDE_BY_ID[id].dativ)
    else ohne.push(markTitle(r.sideMarks!.find((m) => m.slot === slot)!))
  }
  return [
    mit.length ? `mit ${mit.join(' und ')}` : '',
    ohne.length ? `ohne ${ohne.join(' und ')}` : '',
    n.salad ? `dazu ${short(RECIPE_BY_ID[n.salad].title)}` : '',
  ].filter(Boolean).join(', ')
}

/** Name der ursprünglichen Beilage */
export const markTitle = (m: SideMark): string => m.label ?? own(SIDE_BY_ID, m.is)?.title ?? ''

/** „Esse ich nicht“-Begriffe, die eine Beilage, ein Salat oder ein Dressing enthält (leer = nichts), für Hinweise in der Auswahl */
export function sideAvoidTerms(x: { ingredients: Ingredient[] }, list: string[] = activeAvoid()): string[] {
  return list.filter((term) => x.ingredients.some((i) => avoidMatches(i.name, term)))
}

// ───────────── Zusammenbau ─────────────

interface Cached { refs: unknown[]; out: Recipe }
const cache = new WeakMap<Recipe, Map<string, Cached>>()

/**
 * Rezept mit gewählten Beilagen, Salat und Dressing, Mengen auf `r.servings` gerechnet. Ohne wirksame Wahl `r` selbst; dieselbe
 * Wahl liefert dasselbe Objekt. Schritte der alten Beilage fallen weg, die neue steht als Abschnitt (`blocks`) an deren Stelle,
 * der Salat vor dem letzten Schritt. `sideMarks` fehlt im Ergebnis (Schrittnummern stimmen nicht mehr) – dafür das Original nehmen.
 */
export function composeEntry(r: Recipe, c: SideChoice): Recipe {
  const n = cleanChoice(r, c)
  if (!n.sides && !n.salad) return r
  const swaps = SIDE_SLOTS.flatMap((slot) => {
    const id = n.sides?.[slot]
    return id ? [{ mark: r.sideMarks!.find((m) => m.slot === slot)!, side: own(SIDE_BY_ID, id) }] : []
  })
  const salad = own(RECIPE_BY_ID, n.salad)
  const dressing = salad && dressingOf(salad, n)
  const refs = [...swaps.map((s) => s.side), salad, dressing]
  const key = `${learnedVersion()}|${choiceKey(r, n)}`
  const byKey = cache.get(r) ?? new Map<string, Cached>()
  cache.set(r, byKey)
  const hit = byKey.get(key)
  if (hit && hit.refs.every((x, i) => x === refs[i])) return hit.out
  const out = build(r, swaps, salad, dressing)
  byKey.set(key, { refs, out })
  return out
}

interface Swap { mark: SideMark; side?: SideRecipe }

const scaled = (ings: Ingredient[], factor: number): Ingredient[] => ings.map((i) => (i.amount == null ? i : { ...i, amount: i.amount * factor }))

/** Zutaten der Beilage herausnehmen; liefert den Rest und das Entfernte */
function takeOut(ings: Ingredient[], parts: SideMark['parts']): { rest: Ingredient[]; removed: Ingredient[] } {
  let rest = ings
  const removed: Ingredient[] = []
  for (const p of parts) {
    // mit Einheit ist genau eine Zeile gemeint (die Zutat gehört auch zum Hauptgericht)
    const at = p.unit == null ? -1 : rest.findIndex((i) => i.name === p.name && i.unit === p.unit && (i.amount ?? undefined) === p.amount)
    if (at >= 0) {
      removed.push(rest[at])
      rest = rest.filter((_, k) => k !== at)
      continue
    }
    if (p.unit != null && p.amount == null) continue
    let need = p.amount
    rest = rest.flatMap((i) => {
      if (i.name !== p.name || (p.unit != null && (i.unit !== p.unit || i.amount == null))) return [i]
      if (need == null || i.amount == null) {
        removed.push(i)
        return []
      }
      const take = Math.min(need, i.amount)
      need -= take
      if (take > 0) removed.push({ ...i, amount: take })
      return i.amount - take > 1e-9 ? [{ ...i, amount: i.amount - take }] : []
    })
  }
  return { rest, removed }
}

/** Zutaten anhängen, gleiche Zeilen zusammenfassen („Salz“ nur einmal) */
function addTo(ings: Ingredient[], more: Ingredient[]): Ingredient[] {
  const out = [...ings]
  for (const m of more) {
    const at = out.findIndex((i) => i.name === m.name && (i.amount == null || m.amount == null ? i.amount === m.amount || SPICES.has(m.name) : i.unit === m.unit))
    if (at < 0) out.push(m)
    else if (out[at].amount == null) out[at] = m
    else if (m.amount != null) out[at] = { ...out[at], amount: out[at].amount! + m.amount }
  }
  return out
}

interface Insert { title: string; lead: number; hint?: StepBlock['hint']; portions: number; ingredients: Ingredient[]; steps: DeviceStep[]; classic: string[] }

/** Position des letzten Schritts, der bleibt (Anrichten); davor kommt der Salat */
const lastKept = (length: number, gone: Set<number>) => {
  for (let i = length - 1; i >= 0; i--) if (!gone.has(i)) return i
  return length
}

/** Liste ohne `gone`, mit den Einschüben an ihrer (alten) Stelle; `onInsert` meldet, wo ein Einschub im Ergebnis steht */
function splice<T>(list: T[], gone: Set<number>, inserts: { at: number; items: T[] }[], onInsert?: (k: number, from: number, to: number) => void): T[] {
  const out: T[] = []
  for (let i = 0; i <= list.length; i++) {
    inserts.forEach((ins, k) => {
      if (ins.at !== i) return
      onInsert?.(k, out.length, out.length + ins.items.length)
      out.push(...ins.items)
    })
    if (i < list.length && !gone.has(i)) out.push(list[i])
  }
  return out
}

const combine = (a: Nutrition, b: Nutrition, sign: 1 | -1): Nutrition => {
  const one = (x: number, y: number) => Math.max(0, Math.round((x + sign * y) * 10) / 10)
  return { kcal: Math.round(one(a.kcal, b.kcal)), protein: one(a.protein, b.protein), fat: one(a.fat, b.fat), carbs: one(a.carbs, b.carbs), fiber: one(a.fiber, b.fiber) }
}

function build(r: Recipe, swaps: Swap[], salad: Recipe | undefined, dressing: (typeof DRESSING_BY_ID)[string] | undefined): Recipe {
  // Zutaten: erst alles Alte heraus, dann das Neue hinein
  let kept = r.ingredients
  // Nährwerte über die Differenz: das Original kann abgegossenes Fett o. Ä. berücksichtigen
  let nutrition = r.nutrition
  for (const { mark } of swaps) {
    const t = takeOut(kept, mark.parts)
    kept = t.rest
    nutrition = combine(nutrition, nutritionOf(t.removed, r.servings), -1)
  }
  let ingredients = kept
  const add = (ings: Ingredient[], servings: number) => {
    const more = scaled(ings, r.servings / servings)
    ingredients = addTo(ingredients, more)
    nutrition = combine(nutrition, nutritionOf(more, r.servings), 1)
    return more
  }
  const sideIngs = swaps.map(({ side }) => (side ? add(side.ingredients, side.servings) : []))
  let saladIngs = salad ? add(salad.ingredients, salad.portions ?? 2) : []
  if (dressing) saladIngs = addTo(saladIngs, add(dressing.ingredients, dressing.servings))

  // Schritte
  const gone = new Set(swaps.flatMap((s) => s.mark.steps))
  // Geräte: Gericht und verbliebene Original-Beilagen belegen sie, die neuen Beilagen weichen aus
  const keptMarks = (r.sideMarks ?? []).filter((m) => !swaps.some((s) => s.mark === m))
  const marked = new Set((r.sideMarks ?? []).flatMap((m) => m.steps))
  const busy = r.deviceSteps
    ? [ovenUses(r.deviceSteps.filter((_, i) => !marked.has(i)), true), ...keptMarks.map((m) => ovenUses(m.steps.flatMap((i) => r.deviceSteps![i] ?? []), true))].flat()
    : textUses(r.steps.filter((_, i) => !gone.has(i)))
  const fitted = fitSides(r.id, swaps.flatMap((s) => s.side ?? []), busy, (r.classicSteps ?? r.steps).filter((_, i) => !gone.has(i)))
  const inserts: (Insert & { first?: number })[] = swaps.flatMap(({ mark, side }, k) => {
    if (!side) return []
    const v = fitted.shift()!
    return [{ title: `Beilage: ${side.title}`, lead: v.lead, hint: v.hint, portions: side.servings, ingredients: sideIngs[k], steps: v.steps, classic: side.steps.map((s) => s.text), first: mark.steps.length ? Math.min(...mark.steps) : undefined }]
  })
  if (salad) {
    const steps = salad.deviceSteps ?? salad.steps.map((text) => ({ text }))
    // klassische Fassung des Salats nur, wenn sie Schritt für Schritt passt
    const classic = salad.classicSteps?.length === steps.length ? salad.classicSteps : salad.steps
    inserts.push({
      title: `Dazu: ${short(salad.title)}${dressing ? ` · ${dressing.title}` : ''}`,
      lead: salad.time,
      portions: salad.portions ?? 2,
      ingredients: saladIngs,
      steps: [...steps, ...(dressing?.steps ?? [])],
      classic: [...classic, ...(dressing?.steps ?? []).map((s) => s.text)],
    })
  }
  const place = <T,>(list: T[], items: (i: Insert) => T[], onInsert?: (k: number, from: number, to: number) => void) =>
    splice(list, gone, inserts.map((i) => ({ at: i.first ?? lastKept(list.length, gone), items: items(i) })), onInsert)
  const blocks: StepBlock[] = []
  const all = place<DeviceStep>(r.deviceSteps ?? r.steps.map((text) => ({ text })), (i) => i.steps, (k, from, to) => blocks.push({ title: inserts[k].title, lead: inserts[k].lead, ...(inserts[k].hint ? { hint: inserts[k].hint } : {}), portions: inserts[k].portions, ingredients: inserts[k].ingredients, from, to }))
  const withDevices = !!r.deviceSteps || all.some((s) => s.settings?.length)

  const names = (ings: Ingredient[]) => new Set(ings.map((i) => i.name))
  const now = names(ingredients)
  const keptNames = names(kept)
  const { sideMarks: _marks, ...rest } = r
  return {
    ...rest,
    time: Math.max(r.time, ...inserts.map((i) => i.lead)),
    ingredients,
    steps: all.map((s) => s.text),
    deviceSteps: withDevices ? all : undefined,
    classicSteps: r.classicSteps ? place(r.classicSteps, (i) => i.classic) : undefined,
    nutrition,
    vegetarian: isVegetarian(ingredients),
    ...(blocks.length ? { blocks } : {}),
    composed: {
      gone: [...new Set([...r.ingredients.map((i) => i.name).filter((x) => !now.has(x) || !keptNames.has(x)), ...swaps.map((s) => markTitle(s.mark))])],
      added: [...now].filter((x) => !keptNames.has(x)),
    },
  }
}
