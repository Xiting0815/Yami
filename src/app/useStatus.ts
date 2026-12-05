import { useEffect, useMemo, useRef, useState } from 'react'
import { defaultReviewWeek, reviewCardDue, weekReview } from '../review'
import { type AppState, addDays, isoDate, parseIso, sharingActive, weekDays } from '../store'
import { daysUntil } from '../kitchen'
import { eveningOn } from '../bbq'
import type { SetAppState } from './types'
import type { Calendar } from './useCalendar'
import type { Ui } from './useUi'

/** Erinnerungen & Hinweise: Start-Checkliste, Sicherung, Wochenrückblick, bald ablaufender Vorrat */
export function useStatus(
  state: AppState,
  setState: SetAppState,
  { today, hour, days }: Calendar,
  { tab, reviewWeek }: Pick<Ui, 'tab' | 'reviewWeek'>,
  picks: string[],
) {
  // ───── Start-Checkliste (nur beim allerersten Benutzen) ─────
  const onboarding = !state.onboarding
  // ein Grillabend oder Tapas-Abend (im Backplan) zählt als Abendessen des Tages
  const plannedCount = days.filter((d) => state.plan[d] || eveningOn(state.bakePlan, d)).length
  const openDay = days.find((d) => !state.plan[d] && !eveningOn(state.bakePlan, d) && d >= today)
  const dinnersDone = plannedCount > 0 && !openDay
  const somethingPlanned = plannedCount > 0 || picks.length > 0
  const listDone = !!state.onboardingListSeen
  // Familie teilen: Frühstück ist persönlich und optional – die Checkliste verlangt es nicht
  const allDone = (sharingActive(state.ha) || picks.length > 0) && dinnersDone && listDone
  /** Start-Checkliste gerade abgeschlossen → einmal „Alles eingerichtet“ zeigen */
  const [justFinished, setJustFinished] = useState(false)
  const finishShown = useRef(false)
  useEffect(() => {
    if (!onboarding) return
    if (tab === 'liste' && somethingPlanned && !listDone) setState((s) => ({ ...s, onboardingListSeen: true }))
    else if (allDone) {
      setState((s) => ({ ...s, onboarding: 'done' }))
      setJustFinished(true)
    }
  }, [onboarding, tab, somethingPlanned, listDone, allDone, setState])
  // „Alles eingerichtet“ verschwindet, sobald man die Woche einmal damit gesehen hat und den Tab wechselt
  useEffect(() => {
    if (!justFinished) return
    if (tab === 'woche') finishShown.current = true
    else if (finishShown.current) setJustFinished(false)
  }, [tab, justFinished])
  // Sicherung: fehlt oder ist älter als 28 Tage – aber erst, wenn es schon Daten gibt, die älter als eine Woche sind
  const backupDue = (() => {
    const dates = Object.keys(state.plan)
    if (dates.length === 0) return false
    const weekAgo = isoDate(addDays(parseIso(today), -7))
    if (!dates.some((d) => d < weekAgo)) return false
    return !state.lastBackup || state.lastBackup < isoDate(addDays(parseIso(today), -28))
  })()

  // ───── Wochenrückblick: Freitagabend (ab 18 Uhr) und samstags als Karte oben in der Woche (für die Sa–Fr-Woche, die endet) ─────
  const cardDue = reviewCardDue(today, hour)
  const cardWeek = defaultReviewWeek(today, hour)
  const cardReview = useMemo(
    () => (cardDue && !onboarding ? weekReview(state, weekDays(parseIso(cardWeek)), today) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cardDue, onboarding, state, cardWeek, today],
  )
  const showReviewCard = !!cardReview && cardReview.hasData && !state.reviewDismissed.includes(cardWeek)
  const sheetReview = useMemo(
    () => (reviewWeek ? weekReview(state, weekDays(parseIso(reviewWeek)), today) : null),
    [reviewWeek, state, today],
  )

  const urgentNames = new Set(state.pantry.filter((l) => daysUntil(l.expires, today) <= 2).map((l) => l.name))

  return {
    onboarding,
    plannedCount,
    openDay,
    dinnersDone,
    somethingPlanned,
    listDone,
    justFinished,
    backupDue,
    cardWeek,
    cardReview,
    showReviewCard,
    sheetReview,
    urgentNames,
  }
}

export type Status = ReturnType<typeof useStatus>
