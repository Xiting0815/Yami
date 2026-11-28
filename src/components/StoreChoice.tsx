import { type LotStore, STORES, STORE_ICON, STORE_LABEL } from '../kitchen'

/** Lagerung wählen (Fleisch/Fisch/Wurst): 🧊 Kühlschrank · 🔒 vakuumiert · ❄️ eingefroren */
/** `compact`: nur Symbole (Vorrat – der Text steht schon in der Zeile) */
export function StoreChoice({ name, value, onPick, compact }: { name: string; value: LotStore; onPick: (s: LotStore) => void; compact?: boolean }) {
  return (
    <span className="spice-seg store-seg" role="group" aria-label={`Lagerung ${name}`}>
      {STORES.map((s) => (
        <button key={s} type="button" className={value === s ? 'on' : ''} aria-pressed={value === s} title={STORE_LABEL[s]} aria-label={`${STORE_LABEL[s]}: ${name}`} onClick={() => onPick(s)}>
          {STORE_ICON[s]}{!compact && <small> {s === 'fridge' ? 'Kühlschr.' : STORE_LABEL[s]}</small>}
        </button>
      ))}
    </span>
  )
}
