import { Fragment, type ReactNode, useState } from 'react'
import type { BakeEntry, BakePlan, Recipe, WeekPlan } from '../types'
import { isBakery, isBbq, isSalat, isTapa, isWefr } from '../types'
import { wefrShort } from '../weekendBreakfast'
import { bakeLine } from '../bakePlan'
import { eveningOn } from '../bbq'
import { shortTitle } from '../tapas'
import { RECIPE_BY_ID } from '../data/recipes'
import { shortDate, weekdayName } from '../store'
import { formatTime } from '../filter'
import { type PriceOverrides, entryRecipe, formatEuro, recipeCost } from '../kitchen'
import { sideText } from '../sides'
import { RecipeImage } from './RecipeImage'
import { Icon, type IconName } from './Icon'
import { SectionHead } from './SectionHead'

/** höchstens ein Hinweis über dem Plan (Vorrat läuft ab > Sicherung) */
export interface Notice {
  text: string
  tone?: 'warn' | 'ok'
  /** kleines Symbol vor dem Text */
  icon?: IconName
  onClick?: () => void
}

interface Props {
  days: string[]
  plan: WeekPlan
  today: string
  total: number
  prices: PriceOverrides
  notice?: Notice
  /** Wochenrückblick-Karte (sonntags) */
  reviewSlot?: ReactNode
  /** Start-Checkliste (ersetzt Hinweis und leere Frühstückszeile) */
  startSlot?: ReactNode
  /** Tageszeilen ausblenden (Checkliste läuft und noch kein Abendessen geplant) */
  hideDays?: boolean
  onSwipeDay: (day: string) => void
  onOpen: (r: Recipe, day: string) => void
  /** „Jetzt kochen“: Rezept mit offenem Kochmodus */
  onCook: (r: Recipe, day: string) => void
  /** bald ablaufende Vorräte, die das Gericht verbraucht */
  usesUp?: (r: Recipe) => string[]
  /** übliche Portionen – abweichende stehen am Bild */
  usual?: number
  /** Wochenwechsel */
  nav?: ReactNode
  /** dezenter Abgleich-Status am Ende der Seite */
  footSlot?: ReactNode
  /** „⋯“: Aktionen für den Tag */
  onMore: (day: string) => void
  onShop: () => void
  /** Frühstückszeile (Meal-Prep) oberhalb der Tage */
  breakfastSlot?: ReactNode
  /** Bewertungsfrage nach dem Essen */
  ratingSlot?: ReactNode
  /** Familie teilen: wer (andere Person) das Gericht des Tages ausgesucht hat */
  planBy?: (day: string) => string | undefined
  /** Hinweise zu Änderungen der anderen („Kim hat Montag geändert …“) */
  syncSlot?: ReactNode
  /** eingeplantes Backen: Zeile „🍰 Backen: …“ unter dem Abendessen */
  bakes?: BakePlan
  /** Backen antippen (Aktionen: Ansehen, Verschieben, Entfernen) */
  onBake?: (day: string, recipeId: string) => void
  /** Tapas-Abend antippen (Kochmodus, Verschieben, Entfernen) */
  onTapas?: (day: string) => void
  /** Nachfrage „Gebacken?“ und sanfter Backvorschlag */
  bakeSlot?: ReactNode
  /** „✨ Woche vorschlagen“ (nur wenn freie Abende da sind) und Karte „Neue Woche“ */
  suggestSlot?: ReactNode
  /** Warnung unter einem Tag („⚠️ Es fehlt: Sahne“, Hinweis nach automatischem Verschieben) */
  dayAlert?: (day: string) => ReactNode
}

export function NoticeRow({ notice }: { notice: Notice }) {
  const inner = (
    <>
      <span className="notice-icon"><Icon name={notice.icon ?? 'info'} size={18} /></span>
      <span className="notice-text">{notice.text}</span>
      {notice.onClick && <Icon name="chevron" size={18} />}
    </>
  )
  return notice.onClick ? (
    <button className={`notice ${notice.tone ?? ''}`} onClick={notice.onClick}>{inner}</button>
  ) : (
    <div className={`notice ${notice.tone ?? ''}`} role="status">{inner}</div>
  )
}

export function WeekView(props: Props) {
  const { days, plan, today, total, prices, notice, reviewSlot, startSlot, hideDays, onSwipeDay, onOpen, onCook, usesUp, usual = 2, nav, footSlot, onMore, onShop, breakfastSlot, ratingSlot, planBy, syncSlot, bakes = {}, onBake, onTapas, bakeSlot, dayAlert, suggestSlot } = props
  const [showPast, setShowPast] = useState(false)
  // ein Grillabend oder Tapas-Abend (im Backplan) zählt als Abendessen des Tages
  const planned = days.filter((d) => plan[d] || eveningOn(bakes, d)).length
  const recipeOn = (day: string) => (plan[day] ? RECIPE_BY_ID[plan[day]!.recipeId] : undefined)
  const hasToday = days.includes(today)
  const coming = hasToday ? days.filter((d) => d > today) : days
  // Vergangenes der laufenden Woche: nur Tage, an denen etwas war – eingeklappt am Ende
  const past = hasToday ? days.filter((d) => d < today && (recipeOn(d) || bakes[d]?.length)) : []

  const dayList = (list: string[]) => (
    <ul className="days">
      {list.map((day) => (
        <Fragment key={day}>
          {dayRow(day)}
          {extras(day)}
        </Fragment>
      ))}
    </ul>
  )

  return (
    <div className="week">
      {nav}

      {reviewSlot}

      {startSlot}

      {!hideDays && weekStrip()}

      {syncSlot}

      {notice && <NoticeRow notice={notice} />}

      {!hideDays && hasToday && hero()}

      {ratingSlot}

      {bakeSlot}

      {hideDays ? (
        <p className="muted small center start-hint">Dein Wochenplan erscheint hier, sobald du das erste Abendessen gewählt hast.</p>
      ) : (
        <>
          {coming.length > 0 && (
            <>
              <SectionHead title={hasToday ? 'Danach' : 'Abendessen'} tone="lila">
                <span className={planned === 7 ? 'full' : ''}>{planned} von 7 geplant</span>
              </SectionHead>
              {dayList(coming)}
            </>
          )}
          {suggestSlot}
          {(planned > 0 || total > 0) && (
            <button className="notice shop-link" onClick={onShop}>
              <span className="notice-icon"><Icon name="cart" size={18} /></span>
              <span className="notice-text">Einkauf ≈ {formatEuro(total)}</span>
              <Icon name="chevron" size={18} />
            </button>
          )}
        </>
      )}

      {breakfastSlot && (
        <>
          <SectionHead title="Frühstück" tone="green" />
          {breakfastSlot}
        </>
      )}

      {!hideDays && past.length > 0 && (
        <>
          <SectionHead title="Schon vorbei">
            <button className="link small" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>
              {showPast ? 'Zuklappen' : `${past.length} ${past.length === 1 ? 'Tag' : 'Tage'} zeigen`}
            </button>
          </SectionHead>
          {showPast && dayList(past)}
        </>
      )}

      {footSlot}
    </div>
  )

  /** Warnung und Backzeilen zu einem Tag */
  function extras(day: string) {
    return (
      <>
        {dayAlert?.(day)}
        <BakeRow day={day} list={bakes[day]} today={today} onBake={onBake} onTapas={onTapas} />
      </>
    )
  }

  /** sieben Tage auf einen Blick: Foto des Gerichts, „+“ für freie Tage */
  function weekStrip() {
    return (
      <div className="week-strip" role="group" aria-label="Tage der Woche">
        {days.map((day) => {
          const recipe = recipeOn(day)
          const evening = eveningOn(bakes, day)
          const gone = day < today
          const what = recipe?.title ?? (evening === 'tapas' ? 'Tapas-Abend' : evening === 'bbq' ? 'Grillabend' : gone ? 'nichts geplant' : 'noch frei, Gericht wischen')
          return (
            <button
              key={day}
              className={`strip-day ${day === today ? 'today' : ''} ${gone ? 'past' : ''}`}
              aria-label={`${weekdayName(day)} ${shortDate(day)}: ${what}`}
              aria-current={day === today ? 'date' : undefined}
              disabled={gone && !recipe && evening !== 'tapas'}
              onClick={() => (recipe ? onOpen(recipe, day) : evening === 'tapas' ? onTapas?.(day) : onSwipeDay(day))}
            >
              <b>{weekdayName(day, true)}</b>
              {recipe ? (
                <RecipeImage recipe={recipe} className="strip-img" />
              ) : evening ? (
                <span className="strip-img strip-icon">{evening === 'tapas' ? '🫒' : '🔥'}</span>
              ) : (
                <span className="strip-img strip-free">{gone ? '–' : <Icon name="plus" size={17} />}</span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  function facts(entry: NonNullable<WeekPlan[string]>) {
    // Zeit und Preis mit den gewählten Beilagen
    const cooks = entryRecipe(entry)
    return { time: formatTime(cooks.time), cost: `≈ ${formatEuro(recipeCost(cooks, entry.servings, prices))}` }
  }

  /** „Heute Abend“ als große Karte */
  function hero() {
    const entry = plan[today]
    const recipe = recipeOn(today)
    const evening = eveningOn(bakes, today)
    const extra = <ul className="days hero-extra">{extras(today)}</ul>
    if (!entry || !recipe) {
      return (
        <section className="hero free" aria-label="Heute Abend">
          <div className="hero-body">
            <span className="hero-when">Heute Abend</span>
            <h2>{evening === 'tapas' ? 'Tapas-Abend' : evening === 'bbq' ? 'Grillabend' : 'Noch nichts geplant'}</h2>
            {evening === 'tapas' ? (
              <button className="btn cta" onClick={() => onTapas?.(today)}>Tapas-Abend öffnen</button>
            ) : evening === 'bbq' ? null : (
              <button className="btn cta day-empty" onClick={() => onSwipeDay(today)}><Icon name="cards" size={20} /> Gericht wischen</button>
            )}
          </div>
          {extra}
        </section>
      )
    }
    const f = facts(entry)
    const sides = sideText(recipe, entry)
    const by = planBy?.(today)
    const uses = entry.status ? [] : usesUp?.(recipe) ?? []
    return (
      <section className={`hero day-card ${entry.status ?? ''}`} aria-label="Heute Abend">
        <button className="day-main" onClick={() => onOpen(recipe, today)}>
          <RecipeImage recipe={recipe} className="hero-img" />
          <span className="hero-body">
            <span className="hero-when">Heute Abend{by && <span className="day-by">von {by}</span>}</span>
            <span className="hero-title">{recipe.title}</span>
            {sides && <span className="day-sides">{sides}</span>}
            <span className="tags">
              {entry.status === 'cooked' && <span className="tag green"><Icon name="check" size={14} /> gekocht</span>}
              {entry.status === 'skipped' && <span className="tag">nicht gekocht</span>}
              <span className="tag"><Icon name="clock" size={14} /> {f.time}</span>
              <span className="tag">{f.cost}</span>
              {entry.servings !== usual && <span className="tag">{entry.servings} Portionen</span>}
              {uses.length > 0 && <span className="tag green"><Icon name="leaf" size={14} /> verbraucht {uses.slice(0, 2).join(', ')}</span>}
            </span>
          </span>
        </button>
        <button className="day-more" onClick={() => onMore(today)} aria-label={`Aktionen für ${weekdayName(today)}`}><Icon name="more" /></button>
        {!entry.status && (
          <div className="hero-foot">
            <button className="btn cta" onClick={() => onCook(recipe, today)}><Icon name="pot" size={20} /> Jetzt kochen</button>
          </div>
        )}
        {extra}
      </section>
    )
  }

  function dayRow(day: string) {
    const entry = plan[day]
    const recipe = recipeOn(day)
    const gone = day < today
    const date = `${weekdayName(day, true)} ${shortDate(day)}`
    const evening = eveningOn(bakes, day)

    if (!recipe || !entry) {
      if (gone && !evening)
        return (
          <li className="day past">
            <span className="day-main"><span className="thumb day-free" /><span className="day-text"><span className="day-title muted">Nichts geplant</span><span className="day-l2 muted">{date}</span></span></span>
          </li>
        )
      const [title, sub] = evening === 'tapas' ? ['Tapas-Abend', 'statt Abendessen'] : evening === 'bbq' ? ['Grillabend', 'statt Abendessen'] : ['Noch frei', 'Gericht wischen']
      return (
        <li className={`day open ${gone ? 'past' : ''}`}>
          <button className={`day-main day-empty ${evening ? `${evening}-day` : ''}`} disabled={gone && evening !== 'tapas'} onClick={() => (evening === 'tapas' ? onTapas?.(day) : onSwipeDay(day))}>
            <span className="thumb day-free" aria-hidden>{evening === 'tapas' ? '🫒' : evening === 'bbq' ? '🔥' : <Icon name="plus" size={20} />}</span>
            <span className="day-text">
              <span className="day-title">{title}</span>
              <span className="day-l2 muted">{date} · {sub}</span>
            </span>
            <Icon name="chevron" size={20} />
          </button>
        </li>
      )
    }

    const by = planBy?.(day)
    const sides = sideText(recipe, entry)
    const f = facts(entry)
    return (
      <li className={`day ${gone ? 'past' : ''}`}>
        <div className={`day-card ${entry.status ?? ''}`}>
          <button className="day-main" onClick={() => onOpen(recipe, day)}>
            <span className="day-thumb">
              <RecipeImage recipe={recipe} className="thumb" />
              {entry.servings !== usual && <i className="servings-pill">×{entry.servings}</i>}
              {entry.status === 'cooked' && <i className="cooked-mark"><Icon name="check" size={12} /></i>}
            </span>
            <span className="day-text">
              <span className="day-title">{recipe.title}</span>
              {sides && <span className="day-sides">{sides}</span>}
              {by && <span className="day-by">von {by}</span>}
              {entry.status === 'skipped' ? (
                <span className="day-l2 muted">{date} · nicht gekocht</span>
              ) : entry.status === 'cooked' ? (
                <span className="day-l2 ok">{date} · gekocht</span>
              ) : (
                <span className="day-l2 muted">{date} · {f.time} · {f.cost}</span>
              )}
            </span>
          </button>
          <button className="day-more" onClick={() => onMore(day)} aria-label={`Aktionen für ${weekdayName(day)}`}>
            <Icon name="more" />
          </button>
        </div>
      </li>
    )
  }
}

/**
 * „☕ Pancakes“ (Wochenend-Frühstück), „🍰 Backen: Bienenstich · Dinkelbrötchen“, „🔥 BBQ: Pulled Pork vom Traeger · Pit Beans“, „🫒 Tapas-Abend: Gambas · Tortilla“
 * bzw. „🥗 Dazu: Nudelsalat“ unter dem Abendessen eines Tages (Antippen: Aktionen) – je Art eine eigene Zeile.
 */
function BakeRow({ day, list, today, onBake, onTapas }: { day: string; list?: BakeEntry[]; today: string; onBake?: (day: string, recipeId: string) => void; onTapas?: (day: string) => void }) {
  const all = bakeLine(list ?? [])
  const rows = [
    { key: 'wefr', lead: '☕', word: '', items: all.filter((x) => isWefr(x.recipe)) },
    { key: 'tapas', lead: '🫒', word: 'Tapas:', items: all.filter((x) => isTapa(x.recipe)) },
    { key: 'bbq', lead: '🔥', word: 'BBQ:', items: all.filter((x) => isBbq(x.recipe)) },
    { key: 'salat', lead: '🥗', word: 'Dazu:', items: all.filter((x) => isSalat(x.recipe)) },
    { key: 'bake', lead: '🍰', word: 'Backen:', items: all.filter((x) => isBakery(x.recipe) || x.recipe.kind === 'grundrezept') },
  ].filter((r) => r.items.length)
  if (!rows.length) return null
  return (
    <>
      {rows.map((row) => (
        <li key={row.key} className={`day-bakes day-${row.key} ${day < today ? 'past' : ''}`}>
          <span className="bake-lead" aria-hidden>{row.lead}</span>
          <span className="bake-items">
            {row.key === 'tapas' ? (
              <button className="bake-word link-word" onClick={() => onTapas?.(day)}>{row.word}</button>
            ) : row.word ? (
              <span className="bake-word">{row.word}</span>
            ) : null}
            {row.items.map(({ entry, recipe }, i) => (
              <Fragment key={recipe.id}>
                {i > 0 && <span className="bake-sep" aria-hidden> · </span>}
                <button className={`bake-item ${entry.status ?? ''} ${!entry.status && day < today ? 'ask' : ''}`} onClick={() => (row.key === 'tapas' ? onTapas?.(day) : onBake?.(day, recipe.id))}>
                  {entry.status === 'baked' ? '✓ ' : ''}{row.key === 'tapas' ? shortTitle(recipe.title) : row.key === 'wefr' ? wefrShort(recipe.title) : recipe.title}{entry.amount > 1 ? ` ×${entry.amount}` : ''}
                </button>
              </Fragment>
            ))}
          </span>
        </li>
      ))}
    </>
  )
}
