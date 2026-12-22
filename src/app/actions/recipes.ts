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

/** Eigene Rezepte & Zutaten, Filter */
export function recipeActions({ state, setState, cal, ui, flash, snapshot }: ActionContext) {
  const { today } = cal

  /** Eigenes Rezept anlegen oder ändern, samt Beilagen für andere Gerichte; ergibt die Id des gespeicherten Rezepts */
  function saveCustom(r: Omit<CustomRecipe, 'id' | 'created'> & { id?: string }, sides: SideChanges = { save: [], drop: [] }): string {
    const snap = snapshot()
    const old = state.customRecipes.find((c) => c.id === r.id)
    const rec: CustomRecipe = { ...r, id: old?.id ?? `my-${uid()}`, created: old?.created ?? today }
    setState((s) => ({
      ...s,
      customRecipes: old ? s.customRecipes.map((c) => (c.id === rec.id ? rec : c)) : [...s.customRecipes, rec],
      ...(sides.save.length || sides.drop.length ? withSides(s, sides) : {}),
    }))
    ui.setEditor(null)
    ui.setMeal(rec.meal)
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
