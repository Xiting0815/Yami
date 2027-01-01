import type { ShopSection } from '../types'
import { Icon } from './Icon'
import { ShopPot } from './Logo'

/** Laufweg durch den Laden: ein Punkt je Abschnitt, Gustos Topf steht am aktuellen; am Ende die Kasse (✓). Nur Schmuck. */
export function ShoppingPath({ stops, current }: { stops: { cat: ShopSection; done: boolean }[]; current: number }) {
  const at = (i: number) => `${(i / Math.max(stops.length, 1)) * 100}%`
  return (
    <div className="shop-path" aria-hidden="true">
      <i className="path-line" />
      <i className="path-line gone" style={{ width: at(current) }} />
      {stops.map((s, i) => (
        <i key={s.cat} className={`path-dot sec-${s.cat} ${s.done ? 'done' : ''}`} style={{ left: at(i) }} />
      ))}
      <i className="path-end"><Icon name="check" size={15} /></i>
      <span className="path-pot" style={{ left: at(current) }}><ShopPot size={60} /></span>
    </div>
  )
}
