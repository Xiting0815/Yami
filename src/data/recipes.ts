import type { CustomIngredient, CustomRecipe, Recipe, SideRecipe } from '../types'
import { registerCustomSides } from './beilagen'
import { CATALOG, isVegetarian } from './catalog'
import { pieceSize, yieldStock, type RawRecipe } from './define'
import { EXTRA_RECIPES } from './extra'
import { recipesDe } from './recipes-de'
import { recipesIt } from './recipes-it'
import { recipesAs } from './recipes-as'
import { recipesAs2 } from './recipes-as2'
import { recipesGr } from './recipes-gr'
import { recipesUs } from './recipes-us'
import { recipesEs } from './recipes-es'
import { recipesEs2 } from './recipes-es2'
import { breakfasts } from './breakfasts'
import { breakfastsWe } from './breakfasts-we'
import { basicsDe } from './recipes-basic'
import { nutritionOf } from './nutrition-calc'
import { registerCustomIngredients, registerDessertYields, type DessertYield } from './custom-registry'
import { batchCost } from './products'
import { importDeviceSteps } from './recipe-fixes'
import { NO_LEARNED, registerLearnedGrams, type LearnedGrams } from './learned-weights'
import { DEVICE_STEPS } from './device-steps'
import { SIDE_MARKS } from './side-marks'
import { substitutesFor } from './substitutes'
import imageMap from './images.json'

const images = imageMap as unknown as Record<string, { file: string } | null | undefined>

/** Abendessen (Rohdaten) */
export const RAW_RECIPES = [...recipesDe, ...recipesIt, ...recipesAs, ...recipesAs2, ...recipesGr, ...recipesUs, ...recipesEs, ...recipesEs2]
/** Frühstücke (Rohdaten) */
export const RAW_BREAKFASTS = breakfasts
/** Wochenend-Frühstücke (Rohdaten, Sa/So frisch zubereitet – nicht in der Mo–Fr-Prep-Auswahl) */
export const RAW_WEEKEND_BREAKFASTS: RawRecipe[] = breakfastsWe
/** Grundrezepte, Backen & Desserts, BBQ, Tapas, Salate und Wochenend-Frühstücke (Rohdaten) – Fonds, Kuchen, Pulled Pork, Gambas, Nudelsalat, Pancakes …, keine Abendessen */
export const RAW_BASICS: RawRecipe[] = [...basicsDe, ...EXTRA_RECIPES, ...breakfastsWe]

function build(r: RawRecipe, meal: Recipe['meal']): Recipe {
  const servings = r.servings ?? 2
  // Geräte-Schritte (nur eingebaute Rezepte; eigene Rezepte haben keine)
  const dev = DEVICE_STEPS[r.id]
  const device = dev && dev.length ? dev : undefined
  return {
    id: r.id,
    title: r.title,
    meal,
    breakfast: r.breakfast,
    cuisine: r.cuisine,
    type: r.type,
    time: r.time,
    servings,
    ingredients: r.ingredients,
    steps: device ? device.map((d) => d.text) : r.steps,
    deviceSteps: device,
    classicSteps: device ? r.steps : undefined,
    vegetarian: isVegetarian(r.ingredients),
    image: images[r.id]?.file,
    festive: r.festive,
    // BBQ: Zutaten für die ganze Ladung → Nährwerte je Portion der Ladung (Tapas: je Person, Salate: je Portion)
    nutrition: nutritionOf(r.ingredients, r.portions ?? servings, r.fatLoss, r.eaten),
    ...(r.basic ? { basic: true as const, yields: withPerPiece(r), kind: r.kind ?? 'grundrezept' } : {}),
    ...(r.bbq ? { bbq: r.bbq } : {}),
    ...(r.portions ? { portions: r.portions } : {}),
    ...(r.tapas ? { tapas: r.tapas } : {}),
    ...(r.serve ? { serve: r.serve } : {}),
    ...(r.ahead ? { ahead: r.ahead } : {}),
    ...(r.salat ? { salat: r.salat } : {}),
    ...(r.wefr ? { wefr: r.wefr } : {}),
    ...(r.dressing ? { dressingChoice: { default: r.dressing } } : {}),
    ...(SIDE_MARKS[r.id] ? { sideMarks: SIDE_MARKS[r.id] } : {}),
  }
}

/**
 * Nährwerte je Stück/Portion/Scheibe eines Back-Ergebnisses: Summe aller Zutaten ÷ Anzahl im Vorrat
 * (Brotlaib: ÷ Scheiben à 50 g). Ein angegebener Wert (`perPiece`) hat Vorrang.
 */
function withPerPiece(r: RawRecipe): Recipe['yields'] {
  const y = r.yields
  // BBQ-Reste (vakuumiert, grammweise für Resteessen) haben kein „Stück“
  if (!y || y.perPiece || !r.kind || r.kind === 'grundrezept' || r.kind === 'bbq') return y
  // Zutaten und `yields` gelten beide für ein ganzes Rezept; Stück = 1 Stk/Portion/Scheibe (bzw. 50 g)
  const st = yieldStock(r.kind, y)
  const units = st.amount / pieceSize(st.unit)
  if (!(units > 0)) return y
  const n = nutritionOf(r.ingredients, units, r.fatLoss, r.eaten)
  return { ...y, perPiece: { kcal: n.kcal, protein: n.protein } }
}

/** Abendessen */
export const RECIPES: Recipe[] = RAW_RECIPES.map((r) => build(r, 'dinner'))
/** Meal-Prep-Frühstücke (Mengen für 1 Portion) */
export const BREAKFASTS: Recipe[] = RAW_BREAKFASTS.map((r) => build(r, 'breakfast'))

/**
 * Grundrezepte (Fonds): bewusst NICHT in RECIPES – so bleiben sie aus Wischstapel, Planung, Abwechslung,
 * Veggie-Quote und Geschmackslernen heraus. Über RECIPE_BY_ID für Rezept-Sheet und Kochmodus erreichbar.
 */
export const BASICS: Recipe[] = RAW_BASICS.map((r) => build(r, 'dinner'))

/** Back-Rezept (Dessert, Kuchen, Brot), dessen Ergebnis so heißt – für „1 gegessen“ im Vorrat (BBQ-Reste nicht) */
export function bakeFor(yieldName: string): Recipe | undefined {
  return BASICS.find((b) => b.kind && b.kind !== 'grundrezept' && b.kind !== 'bbq' && b.yields?.name === yieldName)
}

/** Grundrezept, das diese Zutat selbst herstellt (Rinderfond → Brauner Rinderfond), sonst undefined */
export function basicFor(name: string): Recipe | undefined {
  return BASICS.find((b) => b.yields && (b.yields.name === name || substitutesFor(name).includes(b.yields.name)))
}

/** Wochenend-Frühstücke (Sa/So, Backplan; `kind: 'fruehstueck'`) */
export const WEEKEND_BREAKFASTS: Recipe[] = BASICS.filter((r) => r.kind === 'fruehstueck')

export const RECIPE_BY_ID: Record<string, Recipe> = Object.fromEntries([...RECIPES, ...BREAKFASTS, ...BASICS].map((r) => [r.id, r]))

// ───────────── eigene Rezepte (zur Laufzeit) ─────────────

const BUILTIN_DINNERS = RECIPES.length
const BUILTIN_BREAKFASTS = BREAKFASTS.length
const BUILTIN_BASICS = BASICS.length
let lastCustom: CustomRecipe[] | null = null

/** So lange hält eine selbstgemachte Nachspeise im Kühlschrank */
const DESSERT_SHELF = 3

/** eigene Nachspeise wie die eingebauten (`backen('dessert', …)`): Mengen für ein Rezept, ergibt Portionen für den Vorrat */
const rawDessert = (c: CustomRecipe, name: string): RawRecipe => ({
  id: c.id, title: c.title, cuisine: c.cuisine, type: 'haupt', time: c.time, servings: 1, ingredients: c.ingredients, steps: c.steps,
  basic: true, kind: 'dessert', yields: { name, amount: c.servings, unit: 'Portion', shelf: DESSERT_SHELF, store: 'im Kühlschrank' },
})

function buildCustom(c: CustomRecipe, yieldName: string): Recipe {
  const meal = c.meal === 'breakfast' ? 'breakfast' : 'dinner'
  const rec = build(
    c.meal === 'dessert' ? rawDessert(c, yieldName) :
    { id: c.id, title: c.title, cuisine: c.cuisine, type: c.type, time: c.time, servings: c.servings, ingredients: c.ingredients, steps: c.steps, breakfast: c.breakfast },
    meal,
  )
  rec.image = c.image
  rec.custom = true
  if (c.source) rec.source = c.source
  const device = importDeviceSteps(c)
  if (device) Object.assign(rec, { deviceSteps: device, classicSteps: c.steps, steps: device.map((d) => d.text) })
  if (c.sideMarks?.length && c.meal === 'dinner') rec.sideMarks = c.sideMarks
  return rec
}

/**
 * Eigene Rezepte in RECIPES / BREAKFASTS / BASICS (Nachspeisen) / RECIPE_BY_ID eintragen (die Objekte werden direkt verändert,
 * damit alle Importeure sie sehen). Ersetzt die zuvor eingetragenen eigenen Rezepte.
 * Zutaten müssen vorher registriert sein (siehe `registerCustom`).
 */
export function registerCustomRecipes(list: CustomRecipe[]): void {
  if (list === lastCustom) return
  lastCustom = list
  for (const id of Object.keys(RECIPE_BY_ID)) if (id.startsWith('my-')) delete RECIPE_BY_ID[id]
  RECIPES.length = BUILTIN_DINNERS
  BREAKFASTS.length = BUILTIN_BREAKFASTS
  BASICS.length = BUILTIN_BASICS
  registerDessertYields([])
  const yields: DessertYield[] = []
  for (const c of list) {
    if (RECIPE_BY_ID[c.id]) continue
    const taken = (n: string) => !!CATALOG[n] || yields.some((y) => y.name === n)
    let name = `${c.title} (selbstgemacht)`
    for (let i = 2; taken(name); i++) name = `${c.title} (eigenes Rezept${i > 2 ? ` ${i - 1}` : ''})`
    const rec = buildCustom(c, name)
    if (c.meal === 'dessert')
      yields.push({ name, portions: c.servings, price: Math.round(batchCost(rawDessert(c, name)) * 100) / 100, shelf: DESSERT_SHELF, kcal: rec.yields?.perPiece?.kcal ?? 0, protein: rec.yields?.perPiece?.protein ?? 0 })
    ;(rec.basic ? BASICS : rec.meal === 'breakfast' ? BREAKFASTS : RECIPES).push(rec)
    RECIPE_BY_ID[rec.id] = rec
  }
  registerDessertYields(yields)
}

/**
 * Eigene Zutaten, gelernte Gewichte, Rezepte und Beilagen zusammen registrieren (idempotent – nur bei neuen Listen wird gearbeitet).
 * `learned` bzw. `sides` fehlt = keine (vorher eingetragene werden abgemeldet).
 */
export function registerCustom(ingredients: CustomIngredient[], recipes: CustomRecipe[], learned: LearnedGrams = NO_LEARNED, sides: SideRecipe[] = NO_SIDES): void {
  const changedIng = registerLearnedGrams(learned) || ingredients !== lastIngredients
  lastIngredients = ingredients
  registerCustomIngredients(ingredients)
  // neue Zutaten und Gewichte verändern Nährwerte/Vegetarisch-Flag → Rezepte neu bauen
  if (changedIng) lastCustom = null
  registerCustomSides(sides)
  registerCustomRecipes(recipes)
}
const NO_SIDES: SideRecipe[] = []
let lastIngredients: CustomIngredient[] | null = null
