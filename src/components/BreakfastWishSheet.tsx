import { useEffect, useRef, useState } from 'react'
import { RECIPE_BY_ID } from '../data/recipes'
import { prepDayText } from '../breakfast'
import { shortDate, weekdayName } from '../store'
import { formatTime } from '../filter'
import { BF_WISH_KEYS, BF_WISH_LABEL, type BfSuggestInput, type BfSuggestion, type BfWish, type BfWishKey, addWorkBreakfast, canAddWork, suggestBreakfast, swapBreakfast } from '../breakfastSuggest'
import { RecipeImage } from './RecipeImage'
import { Icon } from './Icon'

interface Props {
  /** alles außer den Chips (Woche, Auswahl, Rankings, Sperren, „Esse ich nicht“) */
  base: Omit<BfSuggestInput, 'wish'>
  /** Tage Mo–Fr, die das Vorbereitete abdeckt (Überschrift) */
  coveredText: string
  /** vorbelegte Chips (gelernte Vorlieben) */
  initial: BfWish
  onClose: () => void
  /** `initial` mitgeben: gelernt wird nur, was an der Vorbelegung geändert wurde */
  onApply: (s: BfSuggestion, wish: BfWish, initial: BfWish) => void
  /** 🔄: das getauschte Frühstück war nicht gewünscht (Lernsignal); `day` = Wochenendtag bzw. Wochenbeginn (Samstag) */
  onSwap: (day: string, recipeId: string) => void
}

const toggle = <T,>(list: T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/** „✨ Frühstück vorschlagen“: Chips „Worauf habt ihr Lust?“, dann Vorschau (Mo–Fr vorbereiten, Sa, So) zum Tauschen und Übernehmen */
export function BreakfastWishSheet({ base, coveredText, initial, onClose, onApply, onSwap }: Props) {
  // Vorbelegung beim Öffnen festhalten (🔄 ändert das Gelernte und damit die berechnete Vorbelegung)
  const [init] = useState<BfWish>(initial)
  const [wish, setWish] = useState<BfWish>(initial)
  const [sug, setSug] = useState<BfSuggestion | null>(null)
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

  const input = (): BfSuggestInput => ({ ...base, wish })
  const propose = () => {
    tried.current = new Map()
    setSug(suggestBreakfast(input()))
  }
  /** slot = 'work' (index in der Liste) oder der Wochenendtag */
  const swap = (slot: string, index: number) => {
    if (!sug) return
    const cur = slot === 'work' ? sug.work[index] : sug.weekend.find((w) => w.day === slot)
    if (!cur) return
    const set = tried.current.get(slot) ?? new Set<string>()
    set.add(cur.recipeId)
    tried.current.set(slot, set)
    onSwap(slot === 'work' ? base.days[0] : slot, cur.recipeId)
    setSug(swapBreakfast(input(), sug, slot, index, set))
  }
  const total = sug ? sug.work.length + sug.weekend.length : 0
  const addable = !!sug && canAddWork(input(), sug)

  const row = (key: string, id: string, reason: string, day: string | undefined, label: string, onSwapClick: () => void, onDrop: () => void) => {
    const r = RECIPE_BY_ID[id]
    if (!r) return null
    return (
      <li key={key} className="ww-row">
        {day && (
          <div className="ww-day">
            <b>{weekdayName(day, true)}</b>
            <span>{shortDate(day)}</span>
          </div>
        )}
        <RecipeImage recipe={r} className="thumb" />
        <div className="ww-text">
          <b>{r.title}</b>
          <small>{r.time ? `${formatTime(r.time)} · ` : ''}{reason}</small>
        </div>
        <button className="icon-btn" onClick={onSwapClick} aria-label={`${label}: anderes Frühstück`}>🔄</button>
        <button className="icon-btn" onClick={onDrop} aria-label={`${label}: weglassen`}>✕</button>
      </li>
    )
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet ww" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Frühstück vorschlagen">
        <div className="ww-head">
          <h2>{sug ? 'Vorschlag fürs Frühstück' : 'Worauf habt ihr Lust?'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Schließen"><Icon name="close" size={18} /></button>
        </div>

        {!sug ? (
          <div className="ww-body">
            <div className="ww-chips">
              {BF_WISH_KEYS.map((k: BfWishKey) => (
                <button key={k} className={`chip ${wish.keys.includes(k) ? 'on' : ''}`} aria-pressed={wish.keys.includes(k)} onClick={() => setWish({ keys: toggle(wish.keys, k) })}>
                  {BF_WISH_LABEL[k]}
                </button>
              ))}
            </div>
            <p className="muted small">Süß und Herzhaft zusammen: beides ist recht. Warm, Kalt und „Morgens in 5 Min.“ gelten nur für die Arbeitsfrühstücke. Vorbelegt nach euren Vorlieben, ohne Auswahl entscheidet Gusto.</p>
            <button className="btn primary wide big" onClick={propose}>Vorschlagen</button>
          </div>
        ) : (
          <div className="ww-body">
            {sug.notes.map((n) => (
              <p key={n} className="ww-note">{n}</p>
            ))}
            {total === 0 && <p className="muted">Nichts übrig. Zurück zu den Wünschen oder schließen.</p>}
            {(sug.work.length > 0 || addable) && (
              <>
                <h3>{coveredText} vorbereiten ({prepDayText(base.prepDay, base.today)})</h3>
                <ul className="ww-list">
                  {sug.work.map((w, i) =>
                    row(`w${w.recipeId}`, w.recipeId, w.reason, undefined, RECIPE_BY_ID[w.recipeId]?.title ?? 'Frühstück', () => swap('work', i), () => setSug({ ...sug, work: sug.work.filter((_, j) => j !== i) })),
                  )}
                </ul>
                {addable && (
                  <button className="btn ghost wide" onClick={() => setSug(addWorkBreakfast(input(), sug, tried.current.get('work')))}>
                    ＋ Zweites Frühstück
                  </button>
                )}
              </>
            )}
            {sug.weekend.length > 0 && (
              <>
                <h3>Wochenende</h3>
                <ul className="ww-list">
                  {sug.weekend.map((w) =>
                    row(w.day, w.recipeId, w.reason, w.day, weekdayName(w.day), () => swap(w.day, 0), () => setSug({ ...sug, weekend: sug.weekend.filter((x) => x.day !== w.day) })),
                  )}
                </ul>
              </>
            )}
            <div className="ww-actions">
              {total > 0 && (
                <button className="btn primary wide" onClick={() => onApply(sug, wish, init)}>
                  Übernehmen ({total} {total === 1 ? 'Frühstück' : 'Frühstücke'})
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
