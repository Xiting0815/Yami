import { useEffect, useMemo, useRef, useState } from 'react'
import { isoDate, parseIso, weekDays } from '../store'
import { defaultWeekKey, initialWeekStart } from './dates'

/** Heute und die angezeigte Woche (Sa–Fr, siehe WEEK_START) */
export function useCalendar() {
  const [today, setToday] = useState(() => isoDate(new Date()))
  /** aktuelle Stunde (Wochenrückblick ab Freitag 18 Uhr) */
  const [hour, setHour] = useState(() => new Date().getHours())
  const [weekStart, setWeekStart] = useState(initialWeekStart)
  const days = useMemo(() => weekDays(weekStart), [weekStart])
  // App bleibt oft tagelang offen: wer die „aktuelle“ Woche ansieht, wandert beim Wochenwechsel mit
  const lastToday = useRef(today)
  useEffect(() => {
    const prev = lastToday.current
    lastToday.current = today
    if (prev !== today && isoDate(weekStart) === defaultWeekKey(prev) && defaultWeekKey(today) !== defaultWeekKey(prev)) {
      setWeekStart(parseIso(defaultWeekKey(today)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today])

  // Datum aktuell halten (App bleibt oft tagelang offen)
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setToday(isoDate(now))
      setHour(now.getHours())
    }
    const id = window.setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  return { today, hour, weekStart, setWeekStart, days, weekKey: days[0] }
}

export type Calendar = ReturnType<typeof useCalendar>
