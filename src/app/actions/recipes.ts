import type { CustomIngredient, CustomRecipe } from '../../types'
import { setLearnedGrams } from '../../data/learned-weights'
import { RECIPE_BY_ID } from '../../data/recipes'
import type { AppState, Filters } from '../../store'
import { uid, uncook } from '../../kitchen'
import type { SideChanges } from '../../components/RecipeEditor'
import type { ActionContext } from './context'

/** Eigene Beilagen ändern und weglassen. Offene Abendessen mit einer weggelassenen Beilage fallen aufs Original zurück. */
export function withSides(s: Pick<AppState, 'customSides' | 'plan'>, { save, drop }: SideChanges): Pick<AppState, 'customSides' | 'plan'> {
  const customSides = [
    ...s.customSides.filter((x) => !drop.includes(x.id)).map((x) => save.find((n) => n.id === x.id) ?? x),
    ...save.filter((n) => !s.customSides.some((x) => x.id === n.id)),
  ]
  const plan = Object.fromEntries(Object.entries(s.plan).map(([day, e]) => {
    if (!e?.sides || e.status || !Object.values(e.sides).some((id) => drop.includes(id))) return [day, e]
    const { sides, ...rest } = e
    const left = Object.fromEntries(Object.entries(sides).filter(([, id]) => !drop.includes(id)))
    return [day, Object.keys(left).length ? { ...rest, sides: left } : rest]
  }))
  return { customSides, plan }
}

/**
 * Rezept wird vom Abendessen zur Nachspeise oder zurück: offene Einträge ziehen mit um. Gekochtes bleibt, wo es ist.
 * Zurück zum Abendessen nur an Tagen, an denen noch keins geplant ist.
 */
export function moveMeal(s: Pick<AppState, 'plan' | 'breakfast' | 'breakfastPicks' | 'bakePlan'>, id: string, from: CustomRecipe['meal'], to: CustomRecipe['meal']): Pick<AppState, 'plan' | 'breakfast' | 'breakfastPicks' | 'bakePlan'> {
  const { plan, breakfast, breakfastPicks, bakePlan } = s
  if (from === to || (from !== 'dessert' && to !== 'dessert')) return { plan, breakfast, breakfastPicks, bakePlan }
  const nextPlan = { ...plan }
  const nextBake = { ...bakePlan }
  if (to === 'dessert') {
    for (const [d, e] of Object.entries(plan)) {
      if (e?.recipeId !== id || e.status) continue
      delete nextPlan[d]
      nextBake[d] = [...(bakePlan[d] ?? []), { recipeId: id, amount: 1 }]
    }
    return {
      plan: nextPlan,
      bakePlan: nextBake,
      breakfast: Object.fromEntries(Object.entries(breakfast).filter(([, e]) => e?.recipeId !== id || e.status)),
      breakfastPicks: Object.fromEntries(Object.entries(breakfastPicks).map(([k, ids]) => [k, ids.filter((x) => x !== id)])),
    }
  }
  for (const [d, list] of Object.entries(bakePlan)) {
    const open = list?.some((e) => e.recipeId === id && !e.status)
    if (!list?.some((e) => e.recipeId === id)) continue
    const rest = list.filter((e) => e.recipeId !== id)
    if (rest.length) nextBake[d] = rest
    else delete nextBake[d]
    if (open && to === 'dinner' && !plan[d]) nextPlan[d] = { recipeId: id, servings: 2 }
  }
  return { plan: nextPlan, bakePlan: nextBake, breakfast, breakfastPicks }
}

/** Eigene Rezepte & Zutaten, Filter */
export function recipeActions({ state, setState, cal, ui, flash, snapshot }: ActionContext) {
  const { today } = cal

  /** Eigenes Rezept anlegen oder ändern, samt Beilagen für andere Gerichte; ergibt die Id des gespeicherten Rezepts */
  function saveCustom(r: Omit<CustomRecipe, 'id' | 'created'> & { id?: string }, sides: SideChanges = { save: [], drop: [] }, samePhoto = false): string {
    const snap = snapshot()
    const old = state.customRecipes.find((c) => c.id === r.id)
    const rec: CustomRecipe = { ...r, id: old?.id ?? `my-${uid()}`, created: old?.created ?? today }
    setState((s) => {
      const moved = old ? moveMeal(s, rec.id, old.meal, rec.meal) : {}
      return {
      ...s,
      customRecipes: old ? s.customRecipes.map((c) => (c.id !== rec.id ? c : samePhoto ? { ...rec, image: c.image, ...(c.photo ? { photo: c.photo } : {}) } : rec)) : [...s.customRecipes, rec],
      ...moved,
      ...(sides.save.length || sides.drop.length ? withSides({ ...s, ...moved }, sides) : {}),
      }
    })
    ui.setEditor(null)
    if (rec.meal !== 'dessert') ui.setMeal(rec.meal)
    flash(old ? `${rec.title} gespeichert ✓` : `${rec.title} angelegt ✓`, snap)
    return rec.id
  }

  function createIngredient(c: CustomIngredient) {
    setState((s) => (s.customIngredients.some((x) => x.name === c.name) ? s : { ...s, customIngredients: [...s.customIngredients, c] }))
  }

  /** „1 Stk Ingwer wiegt ungefähr …“ – gilt ab sofort für alle Rezepte; erneute Eingabe ersetzt den Wert */
  function learnWeight(name: string, unit: string, grams: number) {
    setState((s) => ({ ...s, learnedPieceGrams: setLearnedGrams(s.learnedPieceGrams, name, unit, grams) }))
  }

  /** Eigenes Rezept löschen – inklusive aller Plan-Einträge (Rückgängig stellt alles wieder her) */
  function deleteCustom(id: string) {
    const snap = snapshot()
    const title = RECIPE_BY_ID[id]?.title ?? 'Rezept'
    setState((s) => {
      let pantry = s.pantry
      const strip = (p: typeof s.plan) => {
        const next = { ...p }
        for (const [d, e] of Object.entries(p)) {
          if (e?.recipeId !== id) continue
          if (e.status === 'cooked') pantry = uncook(e, pantry)
          delete next[d]
        }
        return next
      }
      const plan = strip(s.plan)
      const breakfast = strip(s.breakfast)
      return {
        ...s,
        plan,
        breakfast,
        bakePlan: Object.fromEntries(Object.entries(s.bakePlan).map(([d, l]) => [d, l?.filter((e) => e.recipeId !== id)] as const).filter(([, l]) => l?.length)),
        pantry,
        customRecipes: s.customRecipes.filter((c) => c.id !== id),
        breakfastPicks: Object.fromEntries(Object.entries(s.breakfastPicks).map(([k, ids]) => [k, ids.filter((x) => x !== id)])),
      }
    })
    ui.setSheet(null)
    flash(`${title} gelöscht`, snap)
  }

  /** Eigene Beilage aus der Auswahl nehmen; geplante Gerichte bekommen wieder ihre Beilage aus dem Rezept */
  function deleteSide(id: string) {
    const snap = snapshot()
    const title = state.customSides.find((x) => x.id === id)?.title ?? 'Beilage'
    setState((s) => ({ ...s, ...withSides(s, { save: [], drop: [id] }) }))
    flash(`${title} gelöscht`, snap)
  }

  function setFilters(f: Filters) {
    setState((s) => ({ ...s, filters: f }))
  }

  return { saveCustom, createIngredient, learnWeight, deleteCustom, deleteSide, setFilters }
}
