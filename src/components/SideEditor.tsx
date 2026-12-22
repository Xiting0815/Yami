import { useState } from 'react'
import type { Owner } from '../sideEdit'
import { SIDE_SLOT_ICON, SIDE_TITLE_MAX } from '../sideEdit'
import { SIDE_SLOTS, SIDE_SLOT_LABEL, type SideSlot } from '../types'
import { Icon } from './Icon'

/** Beilage im Rezept-Editor; Zutaten und Schritte verweisen über `key` darauf */
export interface SideDraft {
  key: string
  slot: SideSlot
  title: string
  /** auch für andere Gerichte anbieten */
  share: boolean
  /** daraus angelegte eigene Beilage */
  is?: string
}

export interface SideLine {
  /** Zutat: Zeilen-Id, Schritt: Stelle */
  id: string | number
  text: string
  owner: Owner
}

interface Props {
  sides: SideDraft[]
  ingredients: SideLine[]
  steps: SideLine[]
  /** Schritte, deren Zuordnung beim Ändern des Textes verloren ging */
  unsure: string[]
  onSides: (sides: SideDraft[]) => void
  onAdd: () => string
  onRemove: (key: string) => void
  onIngredient: (id: string, owner: Owner) => void
  onStep: (at: number, owner: Owner) => void
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Abschnitt „Beilage“: welche Zutaten und Schritte zu einer Beilage gehören, damit sie sich tauschen lässt */
export function SideEditor({ sides, ingredients, steps, unsure, onSides, onAdd, onRemove, onIngredient, onStep }: Props) {
  const [open, setOpen] = useState<string | null>(null)
  const patch = (key: string, p: Partial<SideDraft>) => onSides(sides.map((s) => (s.key === key ? { ...s, ...p } : s)))
  // je Platz eine: ist der andere Platz schon belegt, tauschen beide
  const setSlot = (side: SideDraft, slot: SideSlot) =>
    onSides(sides.map((s) => (s.key === side.key ? { ...s, slot } : s.slot === slot ? { ...s, slot: side.slot } : s)))
  const nameOf = (key: Owner) => sides.find((s) => s.key === key)?.title.trim() || 'andere Beilage'

  const list = (side: SideDraft, lines: SideLine[], set: (id: SideLine['id'], owner: Owner) => void) => (
    <ul className="ed-side-list">
      {lines.map((l) => {
        const on = l.owner === side.key
        return (
          <li key={l.id}>
            <button className={`ed-side-line ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => set(l.id, on ? undefined : side.key)}>
              <span className="ed-side-box" aria-hidden="true">{on && <Icon name="check" size={16} />}</span>
              <span className="ed-side-text">
                {l.text}
                {l.owner && !on && <small>gehört zu: {nameOf(l.owner)}</small>}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )

  return (
    <section aria-label="Beilage">
      <h3>Beilage</h3>
      <p className="muted small">
        {sides.length ? 'Beim Einplanen kannst du die Beilage gegen eine andere tauschen. Was nicht angetippt ist, gehört zum Hauptgericht.' : 'Gehört eine Beilage zum Rezept, z. B. Kartoffelpüree? Wenn du sie hier einteilst, kannst du sie später gegen eine andere tauschen.'}
      </p>
      {unsure.length > 0 && (
        <div className="ed-side-note" role="status">
          Bitte prüfen, ob {unsure.length === 1 ? 'dieser Schritt' : 'diese Schritte'} zu einer Beilage {unsure.length === 1 ? 'gehört' : 'gehören'}. Nach der Änderung am Text {unsure.length === 1 ? 'zählt er' : 'zählen sie'} zum Hauptgericht:
          <ul>{unsure.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </div>
      )}
      {sides.map((side) => {
        const shown = open === side.key
        const mine = (lines: SideLine[]) => lines.filter((l) => l.owner === side.key).length
        const nameId = `ed-side-${side.key}`
        return (
          <div key={side.key} className="ed-side">
            <button className="side-row" aria-expanded={shown} onClick={() => setOpen(shown ? null : side.key)}>
              <span className="side-icon" aria-hidden="true">{SIDE_SLOT_ICON[side.slot]}</span>
              <span className="side-text">
                {side.title.trim() || 'Neue Beilage'}
                <small>{count(mine(ingredients), 'Zutat', 'Zutaten')} · {count(mine(steps), 'Schritt', 'Schritte')}</small>
              </span>
              <span className="side-change">{shown ? 'zuklappen' : 'ändern'}</span>
            </button>
            {shown && (
              <div className="ed-side-body">
                <label className="ed-label" htmlFor={nameId}>Name der Beilage</label>
                <input id={nameId} className="ed-input" value={side.title} maxLength={SIDE_TITLE_MAX} placeholder="z. B. Kartoffelpüree" onChange={(e) => patch(side.key, { title: e.target.value })} />
                <div className="ed-label">Was ist es?</div>
                <div className="segmented">
                  {SIDE_SLOTS.map((slot) => (
                    <button key={slot} className={side.slot === slot ? 'on' : ''} aria-pressed={side.slot === slot} onClick={() => side.slot !== slot && setSlot(side, slot)}>
                      {SIDE_SLOT_ICON[slot]} {SIDE_SLOT_LABEL[slot]}
                    </button>
                  ))}
                </div>
                <div className="ed-label">Welche Zutaten gehören dazu?</div>
                {ingredients.length ? list(side, ingredients, (id, o) => onIngredient(String(id), o)) : <p className="muted small">Trage zuerst oben die Zutaten ein.</p>}
                <div className="ed-label">Welche Schritte gehören dazu?</div>
                {steps.length ? list(side, steps, (id, o) => onStep(Number(id), o)) : <p className="muted small">Trage zuerst oben die Schritte ein.</p>}
                <label className="ha-switch ed-side-share">
                  <input type="checkbox" checked={side.share} onChange={(e) => patch(side.key, { share: e.target.checked })} />
                  Auch für andere Gerichte anbieten
                </label>
                <button className="btn ghost wide" onClick={() => onRemove(side.key)}>Doch keine Beilage</button>
                <p className="muted small">Zutaten und Schritte bleiben im Rezept und zählen wieder zum Hauptgericht.</p>
              </div>
            )}
          </div>
        )
      })}
      {sides.length < SIDE_SLOTS.length && (
        <button className="btn ghost wide" onClick={() => setOpen(onAdd())}>
          {sides.length ? '+ Zweite Beilage' : '+ Beilage einteilen'}
        </button>
      )}
    </section>
  )
}
