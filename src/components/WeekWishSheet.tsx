import { useEffect, useRef, useState } from 'react'
import type { BakePlan, Cuisine, WeekPlan } from '../types'
import { CUISINE_ICON, CUISINE_LABEL } from '../types'
import { RECIPE_BY_ID } from '../data/recipes'
import type { PantryLot } from '../kitchen'
import { shortDate, weekdayName } from '../store'
import { formatTime } from '../filter'
import { WISH_CUISINES, WISH_KINDS, WISH_KIND_LABEL, type Suggestion, type SuggestInput, type WeekWish, type WishKind, suggestWeek, swapDay } from '../weekSuggest'
import { RecipeImage } from './RecipeImage'
import { Icon } from './Icon'

interface Props {
  days: string[]
  plan: WeekPlan
  bakePlan: BakePlan
  today: string
  pantry: PantryLot[]
  /** Portionen je Abend */
  servings: number
  /** bestehendes Ranking (Vorrat, Preis, Saison, gelernte Vorliebe) */
  score: SuggestInput['score']
  /** vorbelegte Chips (gelernte Vorlieben + Küchen-Rotation) */
  initial: WeekWish
  onClose: () => void
  /** `initial` mitgeben: gelernt wird nur, was an der Vorbelegung geändert wurde */
  onApply: (s: Suggestion, wish: WeekWish, initial: WeekWish) => void
  /** 🔄: das getauschte Gericht war an diesem Tag nicht gewünscht (Lernsignal) */
  onSwap: (day: string, recipeId: string) => void
}

const toggle = <T,>(list: T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/** „✨ Woche vorschlagen“: Chips „Worauf habt ihr Lust?“, dann Vorschau Sa–Fr zum Tauschen und Übernehmen */
export function WeekWishSheet({ days, plan, bakePlan, today, pantry, servings, score, initial, onClose, onApply, onSwap }: Props) {
  // Vorbelegung beim Öffnen festhalten (🔄 ändert das Gelernte und damit die berechnete Vorbelegung)
  const [init] = useState<WeekWish>(initial)
  const [wish, setWish] = useState<WeekWish>(initial)
  const [sug, setSug] = useState<Suggestion | null>(null)
  const tried = useRef(new Map<string, Set<string>>())
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', h)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const input = (): SuggestInput => ({ days, plan, bakePlan, today, wish, score, pantry, servings })
  const propose = () => {
    tried.current = new Map()
    setSug(suggestWeek(input()))
  }
  const swap = (day: string) => {
    if (!sug) return
    const cur = sug.days.find((d) => d.day === day)
    if (!cur) return
    const set = tried.current.get(day) ?? new Set<string>()
    set.add(cur.recipeId)
    tried.current.set(day, set)
    onSwap(day, cur.recipeId)
    setSug(swapDay(input(), sug, day, set))
  }
  const drop = (day: string) => sug && setSug({ ...sug, days: sug.days.filter((d) => d.day !== day) })

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet ww" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Woche vorschlagen">
        <div className="ww-head">
          <h2>{sug ? 'Vorschlag für die Woche' : 'Worauf habt ihr Lust?'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Schließen"><Icon name="close" size={18} /></button>
        </div>

        {!sug ? (
          <div className="ww-body">
            <h3>Küche</h3>
            <div className="ww-chips">
              {WISH_CUISINES.map((c: Cuisine) => (
                <button key={c} className={`chip ${wish.cuisines.includes(c) ? 'on' : ''}`} aria-pressed={wish.cuisines.includes(c)} onClick={() => setWish({ ...wish, cuisines: toggle(wish.cuisines, c) })}>
                  {CUISINE_ICON[c]} {CUISINE_LABEL[c]}
                </button>
              ))}
            </div>
            <h3>Art</h3>
            <div className="ww-chips">
              {WISH_KINDS.map((k: WishKind) => (
                <button key={k} className={`chip ${wish.kinds.includes(k) ? 'on' : ''}`} aria-pressed={wish.kinds.includes(k)} onClick={() => setWish({ ...wish, kinds: toggle(wish.kinds, k) })}>
                  {WISH_KIND_LABEL[k]}
                </button>
              ))}
            </div>
            <p className="muted small">Vorbelegt nach euren Vorlieben und dem, was länger nicht dran war. Ohne Auswahl entscheidet Gusto.</p>
            <button className="btn primary wide big" onClick={propose}>Vorschlagen</button>
          </div>
        ) : (
          <div className="ww-body">
            {sug.notes.map((n) => (
              <p key={n} className="ww-note">{n}</p>
            ))}
            {sug.days.length === 0 && <p className="muted">Kein Tag übrig. Zurück zu den Wünschen oder schließen.</p>}
            <ul className="ww-list">
              {sug.days.map((d) => {
                const r = RECIPE_BY_ID[d.recipeId]
                if (!r) return null
                return (
                  <li key={d.day} className="ww-row">
                    <div className="ww-day">
                      <b>{weekdayName(d.day, true)}</b>
                      <span>{shortDate(d.day)}</span>
                    </div>
                    <RecipeImage recipe={r} className="thumb" />
                    <div className="ww-text">
                      <b>{r.title}</b>
                      <small>{formatTime(r.time)}{d.reason ? ` · ${d.reason}` : ''}</small>
                    </div>
                    <button className="icon-btn" onClick={() => swap(d.day)} aria-label={`${weekdayName(d.day)}: anderes Gericht`}>🔄</button>
                    <button className="icon-btn" onClick={() => drop(d.day)} aria-label={`${weekdayName(d.day)}: frei lassen`}>✕</button>
                  </li>
                )
              })}
            </ul>
            <div className="ww-actions">
              {sug.days.length > 0 && (
                <button className="btn primary wide" onClick={() => onApply(sug, wish, init)}>
                  Übernehmen ({sug.days.length} {sug.days.length === 1 ? 'Abend' : 'Abende'})
                </button>
              )}
              <button className="btn wide ghost" onClick={() => setSug(null)}>Zurück zu den Wünschen</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
