import { useState } from 'react'
import type { PlanEntry, Recipe } from '../types'
import { shortDate, weekdayName } from '../store'
import { formatTime } from '../filter'
import { type PriceOverrides, formatEuro, recipeCost } from '../kitchen'
import { RecipeImage } from './RecipeImage'
import { Icon } from './Icon'
import type { MoveTarget } from '../app/actions/plan'
import { Sheet } from './Sheet'

interface Props {
  day: string
  entry: PlanEntry
  /** Rezept mit den gewählten Beilagen (`entryRecipe`) */
  recipe: Recipe
  /** „mit Serviettenknödeln“ (leer = Original) */
  sides: string
  /** „Beilage & Salat“ bzw. „Salat dazu“ (fehlt, wenn es dort nichts zu wählen gibt) */
  sidesAction?: { label: string; onClick: () => void }
  today: string
  prices: PriceOverrides
  onClose: () => void
  onServings: (n: number) => void
  onView: () => void
  onSwap: () => void
  /** geplant oder gekocht → „nicht gekocht“ (Zutaten zurück in den Vorrat) */
  onUncook: () => void
  onRecook: () => void
  onRemove: () => void
  /** „↔ Verschieben/Tauschen“: mögliche Zieltage (leer = nicht möglich, z. B. schon gekocht) */
  moveTargets: MoveTarget[]
  onMove: (to: string) => void
}

/** „⋯“ in der Wochenansicht: alles, was man mit einem geplanten Tag tun kann */
export function DayActionsSheet({ day, entry, recipe, sides, sidesAction, today, prices, onClose, onServings, onView, onSwap, onUncook, onRecook, onRemove, moveTargets, onMove }: Props) {

  const planned = !entry.status
  const [moving, setMoving] = useState(false)

  return (
    <Sheet label={`Aktionen für ${weekdayName(day)}`} className="actions" onClose={onClose}>
      <div className="act-head">
        <RecipeImage recipe={recipe} className="thumb" />
        <div className="act-head-text">
          <b>{recipe.title}</b>
          {sides && <small className="act-sides">{sides}</small>}
          <small>
            {weekdayName(day, true)} {shortDate(day)} · {formatTime(recipe.time)} · ≈ {formatEuro(recipeCost(recipe, entry.servings, prices))}
          </small>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Schließen"><Icon name="close" size={18} /></button>
      </div>

      {moving ? (
        <>
          <div className="act-row static">
            <span className="act-label">
              Auf welchen Tag?
              <small>Ist der Tag belegt, werden beide Gerichte getauscht. Einkaufsliste und Kalender ziehen mit.</small>
            </span>
            <button className="btn ghost" onClick={() => setMoving(false)}>Zurück</button>
          </div>
          {moveTargets.map((t) => (
            <button key={t.day} className="act-row day-pick" disabled={!!t.blocked} onClick={() => onMove(t.day)}>
              <span className="act-label">
                {weekdayName(t.day)} {shortDate(t.day)}{t.day === today ? ' (heute)' : ''}
                <small>{t.blocked ? t.blocked : t.swapWith ? `↔ tauschen mit ${t.swapWith}` : 'frei'}</small>
              </span>
            </button>
          ))}
        </>
      ) : (
        <>
      {planned && (
        <div className="act-row static">
          <span className="act-label">
            Portionen
            <small>Für die Einkaufsliste.</small>
          </span>
          <div className="stepper">
            <button onClick={() => onServings(Math.max(1, entry.servings - 1))} aria-label="weniger Portionen">−</button>
            <b>{entry.servings}</b>
            <button onClick={() => onServings(Math.min(12, entry.servings + 1))} aria-label="mehr Portionen">+</button>
          </div>
        </div>
      )}
      <button className="act-row" onClick={onView}><Icon name="book" /> Rezept ansehen</button>
      {sidesAction && (
        <button className="act-row" onClick={sidesAction.onClick}><span className="act-arrows" aria-hidden="true">🥗</span> {sidesAction.label}</button>
      )}
      {planned && moveTargets.length > 0 && (
        <button className="act-row" onClick={() => setMoving(true)}><span className="act-arrows" aria-hidden="true">↔</span> Verschieben / Tauschen</button>
      )}
      <button className="act-row" onClick={onSwap}><Icon name="swap" /> Anderes Gericht wischen</button>
      {entry.status === 'cooked' ? (
        <button className="act-row" onClick={onUncook}><Icon name="undo" /> Nicht gekocht – Zutaten zurück in den Vorrat</button>
      ) : entry.status === 'skipped' ? (
        <button className="act-row" onClick={onRecook}><Icon name="pot" /> Doch gekocht</button>
      ) : day <= today ? (
        <button className="act-row" onClick={onUncook}><Icon name="undo" /> Als nicht gekocht markieren</button>
      ) : null}
      <button className="act-row danger" onClick={onRemove}><Icon name="trash" /> Aus dem Plan entfernen</button>
        </>
      )}
    </Sheet>
  )
}
