import { type LotStore, STORES, STORE_ICON, STORE_LABEL } from '../kitchen'

/**
 * Lagerung wählen: 🧊 Kühlschrank · 🔒 vakuumiert · ❄️ eingefroren.
 * `compact`: nur Symbole (Vorrat – der Text steht schon in der Zeile). `stores`: nur diese Lagerungen (Gemüse: ohne vakuumiert).
 */
export function StoreChoice({ name, value, onPick, compact, stores = STORES }: { name: string; value: LotStore; onPick: (s: LotStore) => void; compact?: boolean; stores?: LotStore[] }) {
  return (
    <span className="spice-seg store-seg" role="group" aria-label={`Lagerung ${name}`}>
      {stores.map((s) => (
        <button key={s} type="button" className={value === s ? 'on' : ''} aria-pressed={value === s} title={STORE_LABEL[s]} aria-label={`${STORE_LABEL[s]}: ${name}`} onClick={() => onPick(s)}>
          {STORE_ICON[s]}{!compact && <small> {s === 'fridge' ? 'Kühlschr.' : STORE_LABEL[s]}</small>}
        </button>
      ))}
    </span>
  )
}
