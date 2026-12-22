/** Bundesweite Feiertage (Läden zu). Regionale Feiertage fehlen bewusst: welches Bundesland gilt, weiß die App nicht. */
import { easterSunday } from './season'

const FIXED: Record<string, string> = {
  '01-01': 'Neujahr',
  '05-01': 'Tag der Arbeit',
  '10-03': 'Tag der Deutschen Einheit',
  '12-25': '1. Weihnachtstag',
  '12-26': '2. Weihnachtstag',
}
/** Tage nach Ostersonntag */
const MOVABLE: Record<number, string> = { [-2]: 'Karfreitag', 1: 'Ostermontag', 39: 'Christi Himmelfahrt', 50: 'Pfingstmontag' }

/** Name des bundesweiten Feiertags oder undefined */
export function holidayName(iso: string): string | undefined {
  const fixed = FIXED[iso.slice(5)]
  if (fixed) return fixed
  const easter = Date.parse(`${iso.slice(0, 4)}-${easterSunday(Number(iso.slice(0, 4)))}T12:00:00Z`)
  return MOVABLE[Math.round((Date.parse(`${iso}T12:00:00Z`) - easter) / 86400_000)]
}
