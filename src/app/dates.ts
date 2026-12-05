import { weekKeyOf, weekStartOf, weekdayName } from '../store'

/** Woche, die beim Öffnen gezeigt wird: die laufende Sa–Fr-Woche */
export function initialWeekStart(): Date {
  return weekStartOf(new Date())
}

/** Wochenschlüssel (Samstag) der „aktuellen“ Woche zu einem Tag */
export const defaultWeekKey = (iso: string) => weekKeyOf(iso)

/** „Di–Fr“ aus den abgedeckten Tagen */
export function dayRangeText(ds: string[]): string {
  if (!ds.length) return '–'
  return ds.length === 1 ? weekdayName(ds[0], true) : `${weekdayName(ds[0], true)}–${weekdayName(ds[ds.length - 1], true)}`
}
