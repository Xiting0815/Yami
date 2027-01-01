import { Fragment, useEffect, useRef, useState } from 'react'
import type { Ingredient, Recipe } from '../types'
import { formatAmount, scale } from '../shopping'
import { yeastAlt, yeastStepHint } from '../yeast'
import { ingredientsForStep, unmatched } from '../cookSteps'
import { DeviceChips } from './DeviceChip'
import { type CookTimer, CookTimers } from './CookTimers'
import { Icon } from './Icon'
import { IngredientImage } from './IngredientImage'
import { clockText, stepMinutes } from '../stepTimer'
import { isBake, isBbq, isTapa, isWefr } from '../types'
import { shelfText, yieldText } from '../bake'
import { clearCookSteps, loadCookSteps, saveCookSteps } from '../cookProgress'
import { leadText, portionHint, stepSections } from '../stepBlocks'
import { useModalLayer } from './Sheet'

/** „Fertig gekocht/gebacken/vorbereitet“ am Ende des Kochmodus */
export interface CookFinish {
  /** heute steht schon ein anderes Gericht: Titel für die Rückfrage „Statt … heute eintragen?“ */
  conflict?: string
  /** eigene Beschriftung des Knopfs (Frühstück: „Fertig vorbereitet ✓“) */
  label?: string
  /** Hinweis über dem Knopf, was in den Vorrat kommt (Frühstück: „4 Gläser … (hält 4 Tage im Kühlschrank)“) – je Portionen */
  stock?: (servings: number) => string
  run: (servings: number, replace: boolean) => void
}

/** Grundrezept/Gebackenes: was „Fertig gekocht/gebacken“ in den Vorrat legt, z. B. „1,5 l Rinderfond selbstgemacht“ */
function stockText(recipe: Recipe, servings: number): string | undefined {
  const y = recipe.yields
  if (!recipe.basic || !y) return undefined
  return `${yieldText(recipe, servings)} ${y.name}`
}

/** Haltbarkeit des Ergebnisses für den Hinweis über dem Fertig-Knopf */
function keepText(recipe: Recipe): string {
  const y = recipe.yields!
  if (recipe.kind === 'bbq') return `${y.store ?? 'vakuumiert eingefroren'}, hält ca. ${shelfText(y.shelf)}`
  if (recipe.kind === 'grundrezept' && y.shelf >= 60) return `eingefroren, hält ca. ${shelfText(y.shelf)}`
  return `hält ${shelfText(y.shelf)}${y.store ? ` ${y.store}` : ''}`
}

/** Beschriftung des Fertig-Knopfs: Kuchen/Brot „Fertig gebacken“, Dessert „Fertig“, sonst „Fertig gekocht“ */
function finishLabel(recipe: Recipe): string {
  if (recipe.kind === 'kuchen' || recipe.kind === 'brot' || recipe.kind === 'gebaeck') return 'Fertig gebacken ✓'
  if (recipe.kind === 'dessert' || recipe.kind === 'tapas' || recipe.kind === 'salat' || recipe.kind === 'fruehstueck') return 'Fertig ✓'
  if (recipe.kind === 'bbq') return recipe.bbq === 'dutch' ? 'Fertig gekocht ✓' : 'Fertig gegrillt ✓'
  return 'Fertig gekocht ✓'
}

interface Props {
  recipe: Recipe
  /** Schlüssel für die abgehakten Schritte (`cookKey`: Rezept und Beilagen-Wahl) */
  progressKey: string
  /** „mit Serviettenknödeln“ (leer = Original) */
  sides?: string
  /** Portionen aus dem Rezept-Sheet */
  servings: number
  finish?: CookFinish
  onClose: () => void
}

type Wake = 'checking' | 'on' | 'off' | 'unsupported'

/** Mengenangabe wie im Rezept, auf die gewählten Portionen umgerechnet */
function Chip({ ing, base, servings, exact = false }: { ing: Ingredient; base: number; servings: number; exact?: boolean }) {
  const amt = formatAmount(scale(ing, base, servings), ing.unit, exact) || 'n. B.'
  // frische Hefe: Trockenhefe-Menge gleich mit (und umgekehrt)
  const alt = yeastAlt(ing.name, scale(ing, base, servings), ing.unit)
  return (
    <span className="cook-chip">
      <IngredientImage name={ing.name} size={30} />
      <span><b>{amt}</b> {ing.name}
      {alt && <small className="yeast-alt"> · {alt}</small>}</span>
    </span>
  )
}

export function CookMode({ recipe, progressKey, sides, servings, finish, onClose }: Props) {
  // abgehakte Schritte bleiben erhalten, wenn man mit Zurück rausgeht – bis das Rezept abgeschlossen ist
  const [done, setDone] = useState<Set<number>>(() => loadCookSteps(progressKey))
  const [asking, setAsking] = useState(false)
  const [wake, setWake] = useState<Wake>('checking')
  const loose = unmatched(recipe)
  // Beilage und Salat fangen oft vor dem Hauptgericht an: gleich oben zeigen
  const early = (recipe.blocks ?? []).filter((b) => b.lead).sort((a, b) => b.lead! - a.lead!)
  const yeast = yeastStepHint(recipe, recipe.steps)

  const total = recipe.steps.length
  const sections = stepSections(recipe)
  const hasPrep = early.length > 0 || loose.length > 0
  /** ein Schritt nach dem anderen; −1 = Vorbereiten, `total` = fertig. Wer wiederkommt, landet beim ersten offenen Schritt. */
  const [at, setAt] = useState(() => {
    const open = recipe.steps.findIndex((_, i) => !done.has(i))
    return done.size ? (open < 0 ? total : open) : hasPrep ? -1 : 0
  })
  /** Übersicht aller Schritte statt Schritt für Schritt */
  const [all, setAll] = useState(false)
  const [timers, setTimers] = useState<CookTimer[]>([])
  const exact = !!recipe.kind && recipe.kind !== 'grundrezept'

  // Zurück-Taste schließt über App, Escape über den Fenster-Stapel; Hintergrund gesperrt, Fokus auf ✕
  const root = useRef<HTMLDivElement>(null)
  useModalLayer(root, onClose, () => root.current?.querySelector<HTMLElement>('.cook-close'))

  // Bildschirm anlassen (Screen Wake Lock); nach Wechsel in eine andere App neu anfordern
  useEffect(() => {
    if (!navigator.wakeLock) {
      setWake('unsupported')
      return
    }
    let sentinel: WakeLockSentinel | null = null
    let alive = true

    const request = async () => {
      if (!alive || sentinel || document.visibilityState !== 'visible') return
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (!alive) {
          void lock.release()
          return
        }
        sentinel = lock
        setWake('on')
        lock.addEventListener('release', () => {
          sentinel = null
          if (alive) setWake('off')
        })
      } catch {
        if (alive) setWake('off')
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request()
    }

    void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release()
    }
  }, [])

  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      saveCookSteps(progressKey, next)
      return next
    })
  const go = (i: number) => {
    setAt(i)
    root.current?.scrollTo(0, 0)
  }
  const next = () => {
    if (at >= 0 && at < total && !done.has(at)) toggle(at)
    go(at + 1)
  }
  const startTimer = (min: number) => setTimers([...timers, { id: Date.now(), label: min % 60 ? `${min} Min.` : `${min / 60} Std.`, end: Date.now() + min * 60_000 }])
  const finishRun = (replace: boolean) => {
    clearCookSteps(recipe.id)
    finish?.run(servings, replace)
  }

  return (
    <div ref={root} className="cook" role="dialog" aria-modal="true" aria-label={`Kochmodus: ${recipe.title}`}>
      <header className="cook-head">
        <button className="icon-btn cook-close" onClick={onClose} aria-label="Kochmodus beenden"><Icon name="close" /></button>
        <div className="cook-title">
          <h2>{recipe.title}</h2>
          <div className="muted small">
            {isTapa(recipe)
              ? `Tapa · Teller für 2${servings > 1 ? ` ×${servings}` : ''}`
              : isWefr(recipe)
              ? `Wochenend-Frühstück · ${(recipe.portions ?? 2) * servings} Portionen`
              : isBbq(recipe)
              ? `Rezept ×${servings} · ca. ${(recipe.portions ?? 2) * servings} Portionen${recipe.yields ? ` · Rest ${yieldText(recipe, servings)} vakuumiert` : ''}`
              : isBake(recipe)
              ? `Rezept ×${servings} · ergibt ${yieldText(recipe, servings)}`
              : recipe.basic
                ? `${servings} ${servings === 1 ? 'Ansatz' : 'Ansätze'} · ergibt ${stockText(recipe, servings)}`
                : `für ${servings} ${servings === 1 ? 'Portion' : 'Portionen'}`}
            {sides ? ` · ${sides}` : ''}
          </div>
        </div>
        <button className="icon-btn" onClick={() => setAll(!all)} aria-pressed={all} aria-label={all ? 'Schritt für Schritt' : 'Alle Schritte'} title={all ? 'Schritt für Schritt' : 'Alle Schritte'}>
          <Icon name={all ? 'cards' : 'list'} />
        </button>
      </header>
      <div className="cook-progress" aria-hidden="true">
        {recipe.steps.map((_, i) => <i key={i} className={done.has(i) ? 'done' : i === at && !all ? 'now' : ''} />)}
      </div>

      <div className="cook-body">
        {wake === 'on' && (all || at < 0) && <p className="cook-wake">Bildschirm bleibt an</p>}
        {(wake === 'unsupported' || wake === 'off') && (all || at < 0) && (
          <p className="cook-tip small muted">
            Tipp: Bildschirm-Timeout in den Handy-Einstellungen verlängern – dein Browser kann den Bildschirm nicht wachhalten.
          </p>
        )}

        {(all || at < 0) && early.length > 0 && (
          <section className="cook-box">
            <h3>Rechtzeitig anfangen</h3>
            <ul className="cook-early">
              {early.map((b) => (
                <li key={b.from}><b>{b.title}</b> – {leadText(b)}</li>
              ))}
            </ul>
          </section>
        )}

        {(all || at < 0) && loose.length > 0 && (
          <section className="cook-box">
            <h3>Alles bereitstellen</h3>
            <div className="cook-chips">
              {loose.map((ing, i) => (
                <Chip key={i} ing={ing} base={recipe.servings} servings={servings} exact={exact} />
              ))}
            </div>
          </section>
        )}

        {!all && at >= 0 && at < total && oneStep(at)}

        {all && sections.map(({ from, to, block }) => {
          const texts = recipe.steps.slice(from, to)
          const list = (
            <ol className="cook-steps" start={from + 1}>
              {texts.map((text, k) => {
                const i = from + k
                const isDone = done.has(i)
                const needs = ingredientsForStep(recipe, i)
                return (
                  <li key={i}>
                    <button className={`cook-step ${isDone ? 'done' : ''}`} onClick={() => toggle(i)} aria-pressed={isDone}>
                      <span className="cook-num">{i + 1}</span>
                      <span className="cook-text">{text}</span>
                      <DeviceChips settings={recipe.deviceSteps?.[i]?.settings} />
                      {yeast?.step === i && <span className="yeast-hint">{yeast.text}</span>}
                      {needs.length > 0 && (
                        <span className="cook-chips">
                          {needs.map((ing, j) => (
                            <Chip key={j} ing={ing} base={recipe.servings} servings={servings} exact={exact} />
                          ))}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ol>
          )
          if (!block) return <Fragment key={from}>{list}</Fragment>
          const note = portionHint(block, texts, servings)
          return (
            <section key={from} className="cook-block">
              <h3>{block.title}</h3>
              {leadText(block) && <p>{leadText(block)}</p>}
              {note && <p>{note}</p>}
              {block.hint?.device && <p className="step-hint">{block.hint.device}</p>}
              {list}
            </section>
          )
        })}

        {finish && (all || at >= total) && (
          <section className="cook-finish" aria-label="Fertig">
            {asking && finish.conflict ? (
              <>
                <p>Statt <b>{finish.conflict}</b> heute eintragen?</p>
                <div className="cook-finish-btns">
                  <button className="btn primary" onClick={() => finishRun(true)}>Ja</button>
                  <button className="btn ghost" onClick={onClose}>Nein</button>
                </div>
              </>
            ) : (
              <>
                {finish.stock && (
                  <p className="muted small">Kommt in den Vorrat: <b>{finish.stock(servings)}</b>. Die Zutaten werden abgezogen.</p>
                )}
                {!finish.stock && stockText(recipe, servings) && (
                  <p className="muted small">Kommt in den Vorrat: <b>{stockText(recipe, servings)}</b> ({keepText(recipe)}). Die Zutaten werden abgezogen.</p>
                )}
                <button className="btn primary wide" onClick={() => (finish.conflict ? setAsking(true) : finishRun(false))}>
                  {finish.label ?? finishLabel(recipe)}
                </button>
              </>
            )}
          </section>
        )}
        {!all && !finish && at >= total && <p className="cook-wake">Alle Schritte erledigt.</p>}
        <CookTimers timers={timers} onChange={setTimers} />
      </div>

      {!all && (
        <div className="cook-nav">
          <button className="icon-btn" disabled={at <= (hasPrep ? -1 : 0)} onClick={() => go(at - 1)} aria-label="Schritt zurück"><Icon name="chevronLeft" size={24} /></button>
          {at < total ? (
            <button className="btn cta" onClick={next}>{at + 1 < total ? `Weiter zu Schritt ${at + 2}` : 'Letzter Schritt erledigt'}</button>
          ) : (
            <button className="btn soft" onClick={onClose}>Kochmodus schließen</button>
          )}
        </div>
      )}
    </div>
  )

  /** ein Schritt groß: Zutaten mit Bild, Text, Gerät, Timer */
  function oneStep(i: number) {
    const text = recipe.steps[i]
    const needs = ingredientsForStep(recipe, i)
    const section = sections.find((x) => i >= x.from && i < x.to)
    const block = section?.block
    const note = block && i === section.from ? portionHint(block, recipe.steps.slice(section.from, section.to), servings) : undefined
    const settings = recipe.deviceSteps?.[i]?.settings
    return (
      <>
        <section className="cook-one" aria-label={`Schritt ${i + 1} von ${total}`} aria-live="polite">
          <span className="cook-count">{block ? `${block.title} · ` : ''}Schritt {i + 1} von {total}</span>
          <p className={`cook-big ${text.length > 260 ? 'long' : text.length > 140 ? 'mid' : ''}`}>{text}</p>
          {note && <p className="muted">{note}</p>}
          {block?.hint?.device && i === section!.from && <p className="step-hint">{block.hint.device}</p>}
          {yeast?.step === i && <span className="yeast-hint">{yeast.text}</span>}
          {needs.length > 0 && (
            <div className="cook-chips">
              {needs.map((ing, j) => <Chip key={j} ing={ing} base={recipe.servings} servings={servings} exact={exact} />)}
            </div>
          )}
        </section>
        {settings && settings.length > 0 && <div className="cook-devices"><DeviceChips settings={settings} /></div>}
        {stepMinutes(text).length > 0 && (
          <div className="cook-timer-start">
            {stepMinutes(text).map((min) => (
              <button key={min} className="chip" onClick={() => startTimer(min)}><Icon name="clock" size={18} /> Timer {clockText(min * 60_000)}</button>
            ))}
          </div>
        )}
      </>
    )
  }
}
