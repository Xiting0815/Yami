import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/**
 * Gemeinsame Hülle aller aufklappenden Fenster (Sheets):
 * - Ziehgriff oben; Herunterwischen schließt (nur, wenn der Inhalt ganz oben steht)
 * - `aria-modal`, Hintergrund gesperrt (`inert`), Fokus ins Sheet und beim Schließen zurück
 * - Escape schließt das oberste Fenster (auch bei mehreren übereinander)
 * - Tippen auf den Hintergrund schließt
 */

// ───── Stapel offener Fenster (Sheets, Kochmodus, Abfragen) ─────

interface Layer {
  el: RefObject<HTMLElement>
  onEscape?: () => void
}
const stack: Layer[] = []
let inerted: HTMLElement[] = []

/** alles außer dem Weg zum obersten Fenster sperren; `data-sheet-keep` (Meldung, „Einplanen für“) bleibt bedienbar */
function applyInert() {
  for (const el of inerted) el.removeAttribute('inert')
  inerted = []
  const top = stack[stack.length - 1]?.el.current
  if (!top) return
  for (let node: HTMLElement | null = top; node && node !== document.body; node = node.parentElement) {
    const parent: HTMLElement | null = node.parentElement
    if (!parent) break
    for (const sib of Array.from(parent.children)) if (sib !== node && sib instanceof HTMLElement) lockExcept(sib)
  }
}
/** sperren – außer `data-sheet-keep` und dem Weg dorthin */
function lockExcept(el: HTMLElement) {
  if (el.tagName === 'SCRIPT' || el.hasAttribute('data-sheet-keep')) return
  if (el.querySelector('[data-sheet-keep]')) {
    for (const c of Array.from(el.children)) if (c instanceof HTMLElement) lockExcept(c)
    return
  }
  lock(el)
}
function lock(el: HTMLElement) {
  if (el.hasAttribute('inert')) return
  el.setAttribute('inert', '')
  inerted.push(el)
}

const onKey = (e: KeyboardEvent) => {
  if (e.key !== 'Escape' || !stack.length) return
  const top = stack[stack.length - 1]
  if (!top.onEscape) return
  e.preventDefault()
  top.onEscape()
}

/**
 * Ein Fenster liegt oben: Hintergrund sperren, Escape an `onEscape`, Fokus hinein und beim Schließen zurück.
 * Auch für Vollbild-Ansichten (Kochmodus) nutzbar.
 */
export function useModalLayer(el: RefObject<HTMLElement>, onEscape?: () => void, focus: () => HTMLElement | null | undefined = () => el.current) {
  const esc = useRef(onEscape)
  esc.current = onEscape
  const focusRef = useRef(focus)
  focusRef.current = focus
  useLayoutEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const layer: Layer = { el, onEscape: () => esc.current?.() }
    if (!stack.length) window.addEventListener('keydown', onKey)
    stack.push(layer)
    applyInert()
    const target = focusRef.current() ?? el.current
    target?.focus({ preventScroll: true })
    return () => {
      const i = stack.indexOf(layer)
      if (i >= 0) stack.splice(i, 1)
      if (!stack.length) window.removeEventListener('keydown', onKey)
      applyInert()
      // Fokus zurück auf den Knopf, der das Fenster geöffnet hat (falls es ihn noch gibt)
      if (opener && opener.isConnected && !opener.closest('[inert]')) opener.focus({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** Escape-Verhalten: nur `onEscape` ist im Stapel – ohne Wert schließt Escape dieses Fenster nicht (z. B. Kochmodus darüber) */
interface Props {
  /** Name des Fensters für Bildschirmleser */
  label: string
  /** zusätzliche Klassen für `.sheet` (z. B. `actions`, `profile`) */
  className?: string
  /** zusätzliche Klasse für den Hintergrund (z. B. `light`) */
  backdropClass?: string
  onClose: () => void
  /** Escape schließt (Standard: ja) */
  escape?: boolean
  children: ReactNode
}

/** so weit (px) nach unten ziehen, damit das Fenster schließt */
const CLOSE_DRAG = 90

export function Sheet({ label, className = '', backdropClass = '', onClose, escape = true, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useModalLayer(ref, escape ? () => close.current() : undefined, () => ref.current?.querySelector<HTMLElement>('.sheet-close') ?? ref.current)

  // Hintergrund scrollt nicht mit
  useEffect(() => {
    document.body.classList.add('sheet-open')
    return () => {
      if (!document.querySelector('.sheet-backdrop')) document.body.classList.remove('sheet-open')
    }
  }, [])

  // Oberkante des Fensters für die Meldung (Toast erscheint darüber statt über den Knöpfen)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const set = () => document.documentElement.style.setProperty('--sheet-top', `${Math.round(el.getBoundingClientRect().top)}px`)
    const ro = new ResizeObserver(set)
    ro.observe(el)
    set()
    return () => {
      ro.disconnect()
      const other = document.querySelector('.sheet')
      if (other && other !== el) document.documentElement.style.setProperty('--sheet-top', `${Math.round(other.getBoundingClientRect().top)}px`)
      else document.documentElement.style.removeProperty('--sheet-top')
    }
  }, [])

  // Herunterwischen schließt – nur wenn der Inhalt ganz oben steht
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let startY = 0
    let startX = 0
    let startT = 0
    let dy = 0
    let active = false
    const scrolledInside = (t: EventTarget | null) => {
      for (let n = t instanceof HTMLElement ? t : null; n && n !== el; n = n.parentElement) {
        if (n.scrollTop > 0) return true
        if (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.tagName === 'SELECT') return true
      }
      return false
    }
    const start = (e: TouchEvent) => {
      active = e.touches.length === 1 && el.scrollTop <= 0 && !scrolledInside(e.target)
      startY = e.touches[0].clientY
      startX = e.touches[0].clientX
      startT = Date.now()
      dy = 0
    }
    const move = (e: TouchEvent) => {
      if (!active) return
      dy = e.touches[0].clientY - startY
      const dx = Math.abs(e.touches[0].clientX - startX)
      // seitlich (Chip-Reihen) oder nach oben gewischt, oder Inhalt scrollt: kein Schließen
      if (dx > 10 && dx > dy) active = false
      if (dy < -4 || el.scrollTop > 0) active = false
      if (!active || dy <= 0) {
        el.style.transform = ''
        return
      }
      e.preventDefault()
      el.style.transition = 'none'
      el.style.transform = `translateY(${dy}px)`
    }
    const end = () => {
      if (!active) return
      active = false
      const fast = dy > 40 && dy / Math.max(1, Date.now() - startT) > 0.6
      el.style.transition = 'transform 180ms ease-out'
      if (dy > CLOSE_DRAG || fast) {
        el.style.transform = 'translateY(100%)'
        window.setTimeout(() => close.current(), 160)
      } else el.style.transform = ''
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [])

  return (
    <div className={`sheet-backdrop ${backdropClass}`} onClick={onClose}>
      <div
        ref={ref}
        className={`sheet ${className}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        <div className="sheet-grip" aria-hidden="true" />
        {children}
      </div>
    </div>
  )
}

/** Gusto-eigene Rückfrage statt `window.confirm()` */
export function ConfirmSheet({
  title,
  text,
  confirm,
  cancel = 'Abbrechen',
  danger = false,
  onConfirm,
  onClose,
}: {
  title: string
  text?: ReactNode
  confirm: string
  cancel?: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  // eigenes Fenster über allem (auch über einem offenen Sheet), daher direkt in <body>
  return createPortal(
    <Sheet label={title} className="actions confirm-sheet" onClose={onClose}>
      <h2 className="confirm-title">{title}</h2>
      {text && <p className="confirm-text">{text}</p>}
      <div className="confirm-btns">
        <button className="btn ghost" onClick={onClose}>
          {cancel}
        </button>
        <button
          className={`btn primary ${danger ? 'danger' : ''}`}
          onClick={() => {
            onClose()
            onConfirm()
          }}
        >
          {confirm}
        </button>
      </div>
    </Sheet>,
    document.body,
  )
}
