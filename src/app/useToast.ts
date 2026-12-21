import { useCallback, useEffect, useRef, useState } from 'react'
import type { Snapshot } from './types'

/** normale Meldung: 4 s, bei längerem Text etwas mehr (höchstens 7 s) */
export const toastMs = (msg: string) => Math.min(7000, 4000 + Math.max(0, msg.length - 50) * 40)
export const TOAST_UNDO_MS = 6000
/** mit Auswahl („Warum?“): länger, damit man in Ruhe tippen kann */
const TOAST_CHOICE_MS = 12000
/** eine zurückgestellte Meldung mit „Rückgängig“ bleibt nach dem Wiederauftauchen mindestens so lange */
const TOAST_RESUME_MS = 3000

/** Knopf im Toast (z. B. „Vergessen zu kaufen“) */
export interface ToastChoice {
  label: string
  onPick: () => void
  /** schon gewählt (z. B. Abgelaufenes zählt als „Weggeworfen“) */
  on?: boolean
}

/** „Rückgängig“ für eine Aktion: Stand davor und – nach dem nächsten Rendern – Stand direkt danach */
export interface UndoEntry {
  before: Snapshot
  after?: Snapshot
  /**
   * bis dahin (ms) zählen Folge-Änderungen noch zur Aktion (z. B. Vorrat nachziehen nach dem Tauschen eines gekochten Tags,
   * siehe useUpkeep) – endet früher, sobald man wieder tippt
   */
  settle: number
}

/** Folge-Änderungen nach einer Aktion (Effekte) kommen innerhalb weniger Frames */
const SETTLE_MS = 400

export interface Toast {
  id: number
  msg: string
  undo?: UndoEntry
  /** Frage mit Knöpfen (z. B. „Warum?“ nach dem Löschen eines Vorratspostens) */
  choices?: ToastChoice[]
}

export type Flash = (msg: string, undo?: Snapshot, choices?: ToastChoice[]) => void

interface Waiting {
  toast: Toast
  /** verbleibende Zeit, als die Meldung verdrängt wurde */
  left: number
}

/**
 * Meldungen unten. Kommt eine neue, während eine mit „Rückgängig“ steht, wird die alte zurückgestellt
 * und erscheint danach wieder (solange ihre Zeit noch nicht um ist) – so geht kein „Rückgängig“ verloren.
 */
export function useToast() {
  const [toast, setToastState] = useState<Toast | null>(null)
  const shown = useRef<{ toast: Toast; until: number } | null>(null)
  const waiting = useRef<Waiting[]>([])
  const timer = useRef<number>()
  const nextId = useRef(1)

  const show = useCallback((t: Toast | null, ms: number) => {
    window.clearTimeout(timer.current)
    shown.current = t ? { toast: t, until: Date.now() + ms } : null
    setToastState(t)
    if (!t) return
    timer.current = window.setTimeout(() => {
      // nächste zurückgestellte Meldung mit „Rückgängig“ (die zuletzt verdrängte zuerst)
      const w = waiting.current.pop()
      if (w) show(w.toast, Math.max(w.left, TOAST_RESUME_MS))
      else show(null, 0)
    }, ms)
  }, [])

  /** Toast zeigen; mit `undo` (Stand vor der Aktion) bleibt er länger und bekommt den Knopf „Rückgängig“ */
  const flash: Flash = useCallback(
    (msg: string, before?: Snapshot, choices?: ToastChoice[]) => {
      const t: Toast = { id: nextId.current++, msg, ...(before ? { undo: { before, settle: Date.now() + SETTLE_MS } } : {}), ...(choices?.length ? { choices } : {}) }
      const cur = shown.current
      // dieselbe Aktion meldet sich nochmal (z. B. „Warum?“ beantwortet) → ersetzt ihre alte Meldung, statt sie zurückzustellen
      waiting.current = waiting.current.filter((w) => !before || w.toast.undo?.before !== before)
      if (cur?.toast.undo && cur.toast.undo.before !== before) {
        const left = cur.until - Date.now()
        if (left > 500) waiting.current.push({ toast: cur.toast, left })
      }
      show(t, choices?.length ? TOAST_CHOICE_MS : before ? TOAST_UNDO_MS : toastMs(msg))
    },
    [show],
  )

  const entries = () => [shown.current?.toast, ...waiting.current.map((w) => w.toast)].flatMap((t) => (t?.undo ? [t.undo] : []))

  /** nach dem Rendern: Stand direkt nach der Aktion (samt automatischer Folge-Änderungen) merken */
  const captureAfter = useCallback((now: Snapshot) => {
    const t = Date.now()
    for (const u of entries()) if (!u.after || t < u.settle) u.after = now
  }, [])

  // neue Eingabe = neue Aktion: ab jetzt gehört nichts mehr zur vorigen
  useEffect(() => {
    const stop = () => {
      for (const u of entries()) u.settle = 0
    }
    window.addEventListener('pointerdown', stop, true)
    window.addEventListener('keydown', stop, true)
    return () => {
      window.removeEventListener('pointerdown', stop, true)
      window.removeEventListener('keydown', stop, true)
    }
  }, [])

  /** Eintrag ist erledigt (zurückgenommen): nicht wieder anzeigen */
  const forget = useCallback((id: number) => {
    waiting.current = waiting.current.filter((w) => w.toast.id !== id)
  }, [])

  /** alle „Rückgängig“ verwerfen (Wochenwechsel); eine reine Meldung bleibt stehen */
  const dropUndo = useCallback(() => {
    waiting.current = []
    if (shown.current?.toast.undo) show(null, 0)
  }, [show])

  return { toast, flash, captureAfter, forget, dropUndo }
}

/**
 * Immer der aktuelle Stand – auch für Callbacks, die verzögert feuern (Karten-Animation).
 * `snapshot()` vor einer Aktion aufrufen und an `flash` geben → „Rückgängig“.
 */
export function useSnapshot(current: Snapshot): () => Snapshot {
  const live = useRef<Snapshot>(current)
  live.current = current
  return () => live.current
}
