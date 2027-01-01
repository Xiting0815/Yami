import { Icon } from './Icon'
import { RECIPE_BY_ID } from '../data/recipes'
import { planWord } from '../bbq'
import { type ShiftRecord, weekdayName } from '../store'
import { type UseShortage, wdShort } from '../kitchen'
import type { StandIn } from '../shortage'
import { formatAmount } from '../shopping'

interface Props {
  day: string
  today: string
  /** Fehlmengen bzw. „kommt mit Heute noch“ an diesem Tag (Abendessen, Frühstück-Prep, Backen) */
  warnings: UseShortage[]
  /** automatische Verschiebung auf diesen Tag */
  shift?: ShiftRecord
  /** automatische Verschiebung von diesem Tag in eine andere (nicht gezeigte) Woche */
  shiftOut?: ShiftRecord
  /** angenommener Ersatz des Abendessens (Zutat → Ersatz) */
  swap?: Record<string, string>
  standIns: StandIn[]
  onBuy: () => void
  onShift: (day: string) => void
  onStandIn: (day: string, from: string, to: string) => void
  onDropStandIn: (day: string, from: string) => void
  onUndoShift: (id: string) => void
  onBuyBack: (id: string) => void
}

const what = (w: UseShortage) => {
  const title = RECIPE_BY_ID[w.recipeId]?.title ?? ''
  return w.kind === 'dinner' ? '' : w.kind === 'breakfast' ? `Frühstück-Prep (${title}): ` : `${planWord(RECIPE_BY_ID[w.recipeId])} (${title}): `
}

/** „Es fehlt: Sahne 200 ml“ unter der Tageskarte – mit Noch kaufen / Verschieben / Ersatz; Hinweis nach automatischem Verschieben */
export function DayAlert({ day, today, warnings, shift, shiftOut, swap, standIns, onBuy, onShift, onStandIn, onDropStandIn, onUndoShift, onBuyBack }: Props) {
  // dasselbe Frühstück kann zweimal am Tag stehen (Prep und Essen): einmal melden reicht
  const missing = warnings.filter((w, i) => w.missing.length && warnings.findIndex((x) => x.kind === w.kind && x.recipeId === w.recipeId && x.missing.length) === i)
  const coming = warnings.flatMap((w) => w.coming.map((c) => c.name))
  // was davon schon da ist: sonst wirkt es, als fehlten z. B. die Kartoffeln auf der Einkaufsliste
  const stock = [...new Set(warnings.flatMap((w) => w.fromPantry.map((p) => p.name)))].filter((n) => !coming.includes(n) && !missing.some((w) => w.missing.some((m) => m.name === n)))
  const swaps = Object.entries(swap ?? {})
  if (!missing.length && !coming.length && !shift && !shiftOut && !swaps.length) return null
  const dinnerShort = missing.some((w) => w.kind === 'dinner')
  return (
    <li className={`day-alert ${missing.length ? 'warn' : ''}`}>
      {shift && (
        <div className="alert-line shift">
          <span>Von {shift.from === today ? 'heute' : wdShort(shift.from)} hierher verschoben – {shift.missing.join(', ')} {shift.missing.length > 1 ? 'fehlten' : 'fehlte'}</span>
          <span className="alert-btns">
            <button className="chip" onClick={() => onUndoShift(shift.id)}>Rückgängig</button>
            <button className="chip" onClick={() => onBuyBack(shift.id)}>Doch {shift.from === today ? 'heute' : wdShort(shift.from)} – noch kaufen</button>
          </span>
        </div>
      )}
      {shiftOut && (
        <div className="alert-line shift">
          <span>{RECIPE_BY_ID[shiftOut.recipeId]?.title ?? 'Gericht'} auf {wdShort(shiftOut.to)} verschoben (nächste Woche) – {shiftOut.missing.join(', ')} {shiftOut.missing.length > 1 ? 'fehlten' : 'fehlte'}</span>
          <span className="alert-btns">
            <button className="chip" onClick={() => onUndoShift(shiftOut.id)}>Rückgängig</button>
            <button className="chip" onClick={() => onBuyBack(shiftOut.id)}>Doch {day === today ? 'heute' : wdShort(day)} – noch kaufen</button>
          </span>
        </div>
      )}
      {missing.map((w) => (
        <div key={w.kind + w.recipeId} className="alert-line miss" role="status">
          <b>{what(w)}Es fehlt:</b> {w.missing.map((m) => `${m.name} ${formatAmount(m.amount, m.unit)}`).join(', ')}
        </div>
      ))}
      {missing.length > 0 && (
        <span className="alert-btns">
          <button className="chip" onClick={onBuy} aria-label={`Noch kaufen für ${weekdayName(day)}: ${[...new Set(missing.flatMap((w) => w.missing.map((m) => m.name)))].join(', ')}`}><Icon name="cart" size={18} /> Noch kaufen</button>
          {dinnerShort && <button className="chip" onClick={() => onShift(day)} aria-label={`Verschieben: Abendessen ${weekdayName(day)}`}><Icon name="calendar" size={18} /> Verschieben</button>}
          {standIns.map((s) => (
            <button key={s.from} className="chip" onClick={() => onStandIn(day, s.from, s.to)}><Icon name="swap" size={18} /> {s.to} statt {s.from}</button>
          ))}
        </span>
      )}
      {coming.length > 0 && <div className="alert-line muted">{[...new Set(coming)].join(', ')} kommt mit „Heute noch“</div>}
      {stock.length > 0 && <div className="alert-line muted">Schon da: {stock.join(', ')}</div>}
      {swaps.map(([from, to]) => (
        <div key={from} className="alert-line muted">
          {to} statt {from}
          <button className="link small" onClick={() => onDropStandIn(day, from)} aria-label={`Wieder mit ${from}`}><Icon name="close" size={16} /></button>
        </div>
      ))}
    </li>
  )
}
