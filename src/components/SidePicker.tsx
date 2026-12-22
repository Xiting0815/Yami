import { type ReactNode, useEffect, useRef } from 'react'
import { DRESSINGS, DRESSING_BY_ID } from '../data/dressings'
import { SIDE_BY_ID, isOwnSide } from '../data/beilagen'
import { RECIPE_BY_ID } from '../data/recipes'
import { inSeason, seasonOf } from '../data/season'
import { formatTime } from '../filter'
import { type SideLogEntry, preferredDressing, rankedSalads, rankedSides } from '../sideLearning'
import { type SideStep, type SideTap, currentDressing, dropSalad, pickDressing, pickSalad, pickSide } from '../sidePick'
import { NO_SIDE, type SideChoice, markTitle, sideAvoidTerms } from '../sides'
import { SIDE_SLOT_ICON } from '../sideEdit'
import { SIDE_SLOT_LABEL, type Ingredient, type Recipe, type SideMark } from '../types'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

const originalIcon = (m: SideMark) => (m.is ? SIDE_BY_ID[m.is]?.icon : undefined) ?? SIDE_SLOT_ICON[m.slot]

// ───────────── Zeilen „… ändern“ (Rezeptblatt und Tages-Aktionen) ─────────────

interface RowsProps {
  /** Originalrezept (die Markierungen fehlen am zusammengesetzten) */
  recipe: Recipe
  choice: SideChoice
  onOpen: (step: SideStep) => void
  onTap: (tap: SideTap) => void
}

/** Je Platz die gewählte Beilage, darunter Salat und Dressing */
export function SideRows({ recipe, choice, onOpen, onTap }: RowsProps) {
  const salad = choice.salad ? RECIPE_BY_ID[choice.salad] : undefined
  const dressing = currentDressing(choice)
  return (
    <div className="side-rows" role="group" aria-label="Beilagen und Salat">
      {(recipe.sideMarks ?? []).map((m) => {
        const id = choice.sides?.[m.slot]
        const side = id ? SIDE_BY_ID[id] : undefined
        return (
          <Row
            key={m.slot}
            icon={side?.icon ?? originalIcon(m)}
            title={id === NO_SIDE ? `Ohne ${markTitle(m)}` : side?.title ?? markTitle(m)}
            label={SIDE_SLOT_LABEL[m.slot]}
            onClick={() => onOpen({ kind: 'side', slot: m.slot })}
          />
        )
      })}
      {salad ? (
        <>
          <div className="side-row-wrap">
            <Row icon="🥗" title={salad.title} label="Salat dazu" onClick={() => onOpen({ kind: 'salad' })} />
            <button className="icon-btn side-drop" aria-label={`${salad.title} entfernen`} onClick={() => onTap(dropSalad(recipe, choice))}>
              <Icon name="close" size={18} />
            </button>
          </div>
          {dressing && (
            <Row icon="🥣" title={dressing === NO_SIDE ? 'Ohne Dressing' : DRESSING_BY_ID[dressing]?.title ?? ''} label="Dressing" onClick={() => onOpen({ kind: 'dressing' })} />
          )}
        </>
      ) : (
        <button className="side-row side-add" onClick={() => onOpen({ kind: 'salad' })}>
          <span className="side-icon" aria-hidden="true">🥗</span>
          <span className="side-text">+ Salat dazu</span>
        </button>
      )}
    </div>
  )
}

function Row({ icon, title, label, onClick }: { icon: string; title: string; label: string; onClick: () => void }) {
  return (
    <button className="side-row" onClick={onClick}>
      <span className="side-icon" aria-hidden="true">{icon}</span>
      <span className="side-text">
        <small>{label}</small>
        {title}
      </span>
      <span className="side-change">ändern</span>
    </button>
  )
}

// ───────────── Auswahl-Blatt ─────────────

interface Props {
  /** Originalrezept */
  recipe: Recipe
  choice: SideChoice
  log: SideLogEntry[]
  /** Tag des Abendessens (Saison) */
  day: string
  /** offene Ebenen, die letzte wird gezeigt (Zurück-Taste nimmt sie einzeln weg) */
  steps: SideStep[]
  onSteps: (steps: SideStep[]) => void
  onTap: (tap: SideTap) => void
  /** eigene Beilage löschen (mit Rückgängig) */
  onDelete: (id: string) => void
}

const avoidHint = (x: { ingredients: Ingredient[] }) => {
  const t = sideAvoidTerms(x)
  return t.length ? `🚫 enthält ${t.join(', ')} (Esse ich nicht)` : undefined
}

/** „Beilage & Salat“: Übersicht, Beilage je Platz, Salat, Dressing */
export function SidePicker({ recipe, choice, log, day, steps, onSteps, onTap, onDelete }: Props) {
  const step = steps[steps.length - 1]
  const head = useRef<HTMLHeadingElement>(null)
  const month = Number(day.slice(5, 7))
  /** nach der Auswahl zurück zur Übersicht bzw. zum Rezept */
  const base = steps.filter((s) => s.kind === 'menu')
  const close = () => onSteps([])
  const marks = recipe.sideMarks ?? []

  // nächster Schritt im selben Blatt: oben anfangen, Fokus auf die neue Überschrift
  const depth = `${steps.length}${step.kind}`
  const shown = useRef(depth)
  useEffect(() => {
    if (shown.current === depth) return
    shown.current = depth
    head.current?.closest('.sheet')?.scrollTo(0, 0)
    head.current?.focus({ preventScroll: true })
  }, [depth])

  const tap = (t: SideTap, next: SideStep[] = base) => {
    onTap(t)
    onSteps(next)
  }

  let title = ''
  let sub = recipe.title
  let body: ReactNode = null
  let foot: ReactNode = null

  if (step.kind === 'menu') {
    title = marks.length ? 'Beilage & Salat' : 'Salat dazu'
    body = <SideRows recipe={recipe} choice={choice} onOpen={(s) => onSteps([...steps, s])} onTap={onTap} />
    foot = <button className="btn primary" onClick={close}>Fertig</button>
  } else if (step.kind === 'side') {
    const { slot } = step
    const mark = marks.find((m) => m.slot === slot)
    const chosen = choice.sides?.[slot]
    // gelöschte oder noch nicht angekommene eigene Beilage: es gilt das Original
    const now = chosen === NO_SIDE || (chosen && SIDE_BY_ID[chosen]) ? chosen : undefined
    const pick = (id: string | undefined) => tap(pickSide(recipe, choice, slot, id))
    title = SIDE_SLOT_LABEL[slot]
    body = mark && (
      <>
        <Option icon={originalIcon(mark)} title={markTitle(mark)} notes={['wie im Rezept', avoidHint({ ingredients: recipe.ingredients.filter((i) => mark.parts.some((p) => p.name === i.name)) })]} on={!now} onClick={() => pick(undefined)} />
        {rankedSides(recipe, slot, log, day).map((s) => (
          <Option
            key={s.id}
            icon={s.icon}
            title={s.title}
            notes={[formatTime(s.lead), isOwnSide(s.id) ? 'eigene Beilage' : undefined, s.season && !s.season.includes(month) ? '❄️ keine Saison' : undefined, avoidHint(s)]}
            on={now === s.id}
            onClick={() => pick(s.id)}
            onDelete={isOwnSide(s.id) ? () => onDelete(s.id) : undefined}
          />
        ))}
      </>
    )
    foot = (
      <>
        <button className={`btn ghost ${now === NO_SIDE ? 'on' : ''}`} aria-pressed={now === NO_SIDE} onClick={() => pick(NO_SIDE)}>Ohne Beilage</button>
        <button className="btn ghost" onClick={() => onSteps([...steps, { kind: 'salad', instead: slot }])}>Salat stattdessen</button>
      </>
    )
  } else if (step.kind === 'salad') {
    const mark = marks.find((m) => m.slot === step.instead)
    title = mark ? `Salat statt ${markTitle(mark)}` : 'Salat dazu'
    body = rankedSalads(recipe, log).map((s) => {
      const out = seasonOf(s, month).out
      return (
        <Option
          key={s.id}
          icon="🥗"
          title={s.title}
          notes={[formatTime(s.time), s.dressingChoice ? 'Dressing wählbar' : undefined, out.length ? `❄️ keine Saison: ${out.slice(0, 2).join(', ')}` : undefined, avoidHint(s)]}
          on={choice.salad === s.id}
          onClick={() => tap(pickSalad(recipe, choice, s.id, log, step.instead), s.dressingChoice ? [...base, { kind: 'dressing' }] : base)}
        />
      )
    })
    foot = choice.salad && !step.instead ? <button className="btn ghost" onClick={() => tap(dropSalad(recipe, choice))}>Ohne Salat</button> : null
  } else {
    const salad = choice.salad ? RECIPE_BY_ID[choice.salad] : undefined
    const now = currentDressing(choice)
    const std = salad?.dressingChoice?.default
    title = 'Dressing'
    sub = salad ? `für ${salad.title}` : ''
    const first = salad ? preferredDressing(salad.id, log) : undefined
    const rank = (d: (typeof DRESSINGS)[number]) => (sideAvoidTerms(d).length ? 3 : d.id === first ? 0 : d.id === std ? 1 : 2)
    body = salad && [...DRESSINGS].sort((a, b) => rank(a) - rank(b)).map((d) => {
      const out = d.ingredients.filter((i) => i.amount != null && inSeason(i.name, month) === false)
      return (
        <Option
          key={d.id}
          icon="🥣"
          title={d.title}
          notes={[d.ingredients.filter((i) => i.amount != null).slice(0, 3).map((i) => i.name).join(', '), out.length ? `❄️ keine Saison: ${out.map((i) => i.name).join(', ')}` : undefined, avoidHint(d)]}
          on={now === d.id}
          onClick={() => tap(pickDressing(recipe, choice, d.id))}
        />
      )
    })
    foot = (
      <>
        <button className={`btn ghost ${now === NO_SIDE ? 'on' : ''}`} aria-pressed={now === NO_SIDE} onClick={() => tap(pickDressing(recipe, choice, NO_SIDE))}>Ohne Dressing</button>
        <button className="btn primary" onClick={() => onSteps(base)}>Fertig</button>
      </>
    )
  }

  return (
    <Sheet label={title} className="actions side-sheet" backdropClass="side-backdrop" onClose={close}>
      <div className="side-head">
        {steps.length > 1 && (
          <button className="icon-btn" onClick={() => onSteps(steps.slice(0, -1))} aria-label="Zurück"><Icon name="chevronLeft" size={20} /></button>
        )}
        <div className="side-head-text">
          <h2 ref={head} tabIndex={-1}>{title}</h2>
          {sub && <small>{sub}</small>}
        </div>
        <button className="icon-btn" onClick={close} aria-label="Schließen"><Icon name="close" size={18} /></button>
      </div>
      <div className="side-list">{body}</div>
      {foot && <div className="side-foot">{foot}</div>}
    </Sheet>
  )
}

function Option({ icon, title, notes, on, onClick, onDelete }: { icon: string; title: string; notes: (string | undefined)[]; on: boolean; onClick: () => void; onDelete?: () => void }) {
  const row = (
    <button className={`act-row side-option ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
      <span className="side-icon" aria-hidden="true">{icon}</span>
      <span className="act-label">
        {title}
        <small>{notes.filter(Boolean).join(' · ')}</small>
      </span>
      {on && <Icon name="check" size={20} />}
    </button>
  )
  if (!onDelete) return row
  return (
    <div className="side-option-wrap">
      {row}
      <button className="icon-btn side-drop" aria-label={`${title} löschen`} onClick={onDelete}><Icon name="trash" size={18} /></button>
    </div>
  )
}
