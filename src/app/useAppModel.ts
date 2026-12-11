import { useEffect, useRef } from 'react'
import { useAppState } from '../store'
import { findHaItem } from '../tripState'
import { useHomeAssistant } from '../useHa'
import { useCalendar } from './useCalendar'
import { useUi } from './useUi'
import { useSnapshot, useToast } from './useToast'
import { useUpkeep } from './upkeep'
import { usePlanning } from './usePlanning'
import { useBreakfastPlan } from './useBreakfastPlan'
import { useStatus } from './useStatus'
import type { ActionContext } from './actions/context'
import { planActions } from './actions/plan'
import { bakeActions } from './actions/bake'
import { breakfastActions } from './actions/breakfast'
import { shoppingActions } from './actions/shopping'
import { pantryActions } from './actions/pantry'
import { shortageActions } from './actions/shortage'
import { recipeActions } from './actions/recipes'
import { type Appearance, applyAppearance } from '../theme'
import { profileActions } from './actions/profile'
import { setActiveAvoid } from '../avoid'
import { householdAvoid } from '../sync'

/** Darstellung anwenden; bei „Wie Handy“ live mitgehen, wenn das Handy zwischen hell und dunkel wechselt */
function useAppearance(a: Appearance) {
  useEffect(() => {
    applyAppearance(a)
    if (a !== 'system') return
    const q = window.matchMedia('(prefers-color-scheme: dark)')
    const on = () => applyAppearance('system')
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [a])
}

/**
 * Der ganze App-Zustand an einer Stelle: gespeicherter Zustand, Bildschirm-Zustand, abgeleitete Werte und Aktionen.
 * Aktionen werden bei jedem Rendern neu gebaut (wie vorher die Funktionen in App) – so sehen sie immer den aktuellen Stand.
 */
export function useAppModel() {
  const [state, setState] = useAppState()
  useAppearance(state.appearance ?? 'system')
  const cal = useCalendar()
  const ui = useUi(cal.days, cal.weekKey)
  const { toast, setToast, flash } = useToast()
  const snapshot = useSnapshot({ state, rejected: ui.rejected, swipeDay: ui.swipeDay, tab: ui.tab, meal: ui.meal })
  useUpkeep(cal.today, state, setState)

  // „Esse ich nicht“ des ganzen Haushalts gilt beim Planen (Stapel, Vorschläge, Ersatz in Einkauf/Vorrat)
  setActiveAvoid(householdAvoid(state))
  const plan = usePlanning(state, cal, ui)
  const bf = useBreakfastPlan(state, cal, ui, plan)
  const status = useStatus(state, setState, cal, ui, bf.picks)

  const ctx: ActionContext = { state, setState, cal, ui, flash, setToast, snapshot }
  const act = {
    ...planActions(ctx),
    ...bakeActions(ctx),
    ...breakfastActions(ctx, bf),
    ...shoppingActions(ctx),
    ...pantryActions(ctx),
    ...shortageActions(ctx),
    ...recipeActions(ctx),
    ...profileActions(ctx),
  }

  function undo() {
    const u = toast?.undo
    if (!u) return
    // Home-Assistant-Zuordnung bleibt, wie sie ist (sie beschreibt, was dort schon liegt)
    // … und der Familien-Abgleich-Stand auch: das Zurückgenommene gilt dann als eigene Änderung und wird geteilt
    setState((cur) => ({ ...u.state, ha: cur.ha, sync: cur.sync }))
    ui.setRejected(u.rejected)
    ui.setSwipeDay(u.swipeDay)
    ui.setTab(u.tab)
    ui.setMeal(u.meal)
    ui.setRateDay(null)
    flash('Rückgängig gemacht ✓')
  }

  // ───── Home Assistant: geteilte Einkaufsliste, Kalender, Erinnerungen ─────
  const haRef = useRef(plan.trips)
  haRef.current = plan.trips
  const ha = useHomeAssistant({
    ha: state.ha,
    setState,
    local: plan.haLocal,
    state,
    // in HA abgehakt → als gekauft markieren (Vorrat füllt sich); Schlüssel `<Einkaufstag>|<Artikel>`.
    // Nie umschalten: ob schon gekauft, entscheidet der aktuelle Stand (markBought), nicht die letzte Anzeige.
    // Zurück kommen nur die übernommenen Schlüssel – ein nicht gefundener Artikel wird beim nächsten Lauf erneut versucht,
    // statt dass Yami den Haken in Google Tasks wieder öffnet.
    // Kauftag: echtes Abhak-Datum aus Google Tasks, sonst „nachgetragen“ (zählt nicht für den gelernten Einkaufstag).
    onBought: (keys, when) => {
      const taken: string[] = []
      for (const k of keys) {
        const hit = findHaItem(haRef.current, k)
        if (!hit) continue
        act.markBought(hit.item, hit.trip, when?.[k])
        taken.push(k)
      }
      return taken
    },
  })

  return { state, setState, cal, ui, toast, flash, snapshot, undo, plan, bf, status, act, ha }
}

export type AppModel = ReturnType<typeof useAppModel>
