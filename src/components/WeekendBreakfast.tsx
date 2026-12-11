import { useEffect, useState } from 'react'
import type { BakeEntry, Recipe, WefrStyle } from '../types'
import { WEFR_STYLE_ICON, WEFR_STYLE_LABEL } from '../types'
import { type WefrPick, wefrShort } from '../weekendBreakfast'
import { shortDate, weekdayName } from '../store'
import { formatTime } from '../filter'
import { formatEuro } from '../kitchen'
import { Icon } from './Icon'
import { RecipeImage } from './RecipeImage'

type Planned = { entry: BakeEntry; recipe: Recipe } | undefined

/**
 * Zeile „☕ Wochenend-Frühstück“ in der Woche (unter dem Mo–Fr-Frühstück): zeigt, was für Sa/So geplant ist;
 * antippen öffnet die Auswahl.
 */
export function WeekendBreakfastBar({ days, dated, planned, onOpen }: { days: string[]; /** nächstes Wochenende (nicht in der gezeigten Woche): mit Datum */ dated?: boolean; planned: (day: string) => Planned; onOpen: (day: string) => void }) {
  const any = days.some((d) => planned(d))
  const summary = days.map((d) => `${weekdayName(d, true)}${dated ? ` ${shortDate(d)}` : ''} ${planned(d) ? wefrShort(planned(d)!.recipe.title) : '–'}`).join(' · ')
  return (
    <button className="bf-bar empty wefr-bar" onClick={() => onOpen(days.find((d) => !planned(d)) ?? days[0])} aria-label={`Wochenend-Frühstück: ${any ? summary : 'noch nichts geplant'}`}>
      <span className="bf-sun wefr-cup" aria-hidden>☕</span>
      <span className="bf-mid">
        <b>Wochenend-Frühstück</b>
        <small>{any ? summary : `${dated ? `Sa ${shortDate(days[0])} & So` : 'Sa & So'} frisch zu Hause – süß oder herzhaft`}</small>
      </span>
      <Icon name="chevron" size={20} />
    </button>
  )
}

function useSheetKeys(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', h)
      document.body.style.overflow = ''
    }
  }, [onClose])
}

/**
 * Auswahl „Wochenend-Frühstück“: Tag (Sa/So) wählen, Kacheln nach Vorrat, Saison, gelernter Vorliebe, Abwechslung und
 * Ausgewogenheit süß/herzhaft sortiert (src/weekendBreakfast.ts). Kachel antippen = für den Tag einplanen (2 Portionen);
 * „Rezept“ öffnet das Rezept (dort auch Kochmodus mit „Fertig“).
 */
export function WeekendBreakfastSheet({ days, day, today, planned, picks, onDay, onPlan, onView, onRemove, onClose }: {
  /** Sa und So der Woche */
  days: string[]
  day: string
  today: string
  planned: (day: string) => Planned
  /** Kacheln für `day`, bestes zuerst */
  picks: WefrPick[]
  onDay: (day: string) => void
  onPlan: (recipe: Recipe, day: string) => void
  onView: (recipe: Recipe, day?: string) => void
  onRemove: (day: string, recipeId: string) => void
  onClose: () => void
}) {
  useSheetKeys(onClose)
  const [style, setStyle] = useState<WefrStyle | null>(null)
  const cur = planned(day)
  const list = picks.filter((p) => !style || p.recipe.wefr === style)
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet actions wefr-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Wochenend-Frühstück">
        <div className="act-head">
          <span className="tapas-head-icon" aria-hidden>☕</span>
          <div className="act-head-text">
            <b>Wochenend-Frühstück</b>
            <small>Frisch zu Hause · 2 Portionen · Zutaten kommen auf die Einkaufsliste</small>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Schließen"><Icon name="close" size={18} /></button>
        </div>

        <div className="segmented" role="tablist" aria-label="Tag">
          {days.map((d) => (
            <button key={d} role="tab" aria-selected={d === day} className={d === day ? 'on' : ''} disabled={d < today && !planned(d)} onClick={() => onDay(d)}>
              {weekdayName(d, true)} {shortDate(d)}
              {planned(d) ? ' ✓' : ''}
            </button>
          ))}
        </div>

        {cur && (
          <div className="wefr-current">
            <button className="act-row" onClick={() => onView(cur.recipe, day)}>
              <RecipeImage recipe={cur.recipe} className="thumb tapas-thumb" />
              <span className="act-label">
                {cur.entry.status === 'baked' ? '✓ ' : ''}{cur.recipe.title}
                <small>{weekdayName(day)} · {cur.entry.status === 'baked' ? 'gemacht' : 'Rezept & Kochmodus'}</small>
              </span>
            </button>
            {!cur.entry.status && (
              <button className="act-row danger" onClick={() => onRemove(day, cur.recipe.id)}><Icon name="trash" /> Für {weekdayName(day)} entfernen</button>
            )}
          </div>
        )}

        {day >= today && (!cur || !cur.entry.status) && (
          <>
            <div className="chips-row own-row" role="group" aria-label="Süß oder herzhaft">
              <button className={`chip ${!style ? 'on' : ''}`} aria-pressed={!style} onClick={() => setStyle(null)}>Alle</button>
              {(['suess', 'herzhaft'] as const).map((s) => (
                <button key={s} className={`chip ${style === s ? 'on' : ''}`} aria-pressed={style === s} onClick={() => setStyle(s)}>
                  {WEFR_STYLE_ICON[s]} {WEFR_STYLE_LABEL[s]}
                </button>
              ))}
            </div>
            <p className="muted small">{cur ? 'Antippen tauscht' : 'Antippen plant'} das Frühstück für {weekdayName(day)}.</p>
            <div className="grid">
              {list.map(({ recipe: r, why, buyCost }) => (
                <div key={r.id} className={`tile tapa-tile ${cur?.recipe.id === r.id ? 'picked' : ''}`}>
                  <button className="tile-open" onClick={() => onPlan(r, day)} aria-label={`${r.title} für ${weekdayName(day)} einplanen`}>
                    <RecipeImage recipe={r} className="tile-img" />
                    <div className="tile-text">
                      <div className="tile-title">{wefrShort(r.title)}</div>
                      <div className="muted small">
                        {r.wefr ? `${WEFR_STYLE_ICON[r.wefr]} ` : ''}{formatTime(r.time)}{buyCost > 0 ? ` · ≈ ${formatEuro(buyCost)}` : ' · alles da'}
                      </div>
                      {why && <div className="muted small wefr-why">{why}</div>}
                    </div>
                  </button>
                  <button className="tapa-pick wefr-view" onClick={() => onView(r)} aria-label={`Rezept ${r.title} ansehen`}>Rezept</button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
