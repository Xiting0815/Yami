import { useEffect, useRef, useState } from 'react'
import { clockText } from '../stepTimer'
import { Icon } from './Icon'

export interface CookTimer {
  id: number
  label: string
  /** Ende (ms); bei Pause die Restzeit in `left` */
  end: number
  left?: number
}

/** drei kurze Töne und Vibration; ohne Ton-Erlaubnis bleibt die Anzeige */
function ring() {
  try {
    navigator.vibrate?.([300, 150, 300, 150, 300])
    const ctx = new AudioContext()
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.5)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.5 + 0.35)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.5)
      o.stop(ctx.currentTime + i * 0.5 + 0.4)
    }
    window.setTimeout(() => void ctx.close(), 2500)
  } catch {
    // kein Ton verfügbar
  }
}

/** laufende Timer im Kochmodus; laufen nur, solange der Kochmodus offen ist (der Bildschirm bleibt dabei an) */
export function CookTimers({ timers, onChange }: { timers: CookTimer[]; onChange: (t: CookTimer[]) => void }) {
  const [now, setNow] = useState(Date.now())
  const rung = useRef(new Set<number>())
  const running = timers.some((t) => t.left == null && !rung.current.has(t.id))
  useEffect(() => {
    if (!running) return
    const i = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(i)
  }, [running, timers])
  useEffect(() => {
    for (const t of timers)
      if (t.left == null && t.end <= now && !rung.current.has(t.id)) {
        rung.current.add(t.id)
        ring()
      }
  }, [now, timers])

  return (
    <>
      {timers.map((t) => {
        const rest = t.left ?? t.end - now
        const over = rest <= 0
        return (
          <div key={t.id} className={`cook-timer ${over ? 'over' : ''}`}>
            <div>
              <small>{over ? `${t.label}: fertig` : t.left != null ? 'Timer angehalten' : `Timer läuft, ${t.label}`}</small>
              <b role={over ? 'alert' : 'timer'}>{over ? 'Zeit ist um' : clockText(rest)}</b>
            </div>
            {!over && (
              <button className="btn soft" onClick={() => onChange(timers.map((x) => (x !== t ? x : t.left != null ? { ...t, left: undefined, end: Date.now() + t.left } : { ...t, left: Math.max(0, t.end - Date.now()) })))}>
                {t.left != null ? 'Weiter' : 'Pause'}
              </button>
            )}
            <button className="icon-btn" onClick={() => onChange(timers.filter((x) => x !== t))} aria-label={`Timer ${t.label} beenden`}><Icon name="close" size={18} /></button>
          </div>
        )
      })}
    </>
  )
}
