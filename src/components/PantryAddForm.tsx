import { useState } from 'react'
import { CATALOG } from '../data/catalog'
import { CAT_DEFAULTS } from '../data/custom-registry'
import { PRODUCTS, type Product } from '../data/products'
import { guessCategory, guessHint, type Learned } from '../categoryGuess'
import { type LotStore, type PantryLot, type StorePrefs, addDaysIso, freezerDays, learnedStores, shelfFor, storesFor, uid, withStore } from '../kitchen'
import { amountUnits, parseAmount, quickAmounts } from '../pantrySearch'
import { formatAmount } from '../shopping'
import { shortDate } from '../store'
import { INGREDIENT_CATS, SHOP_ICON, SHOP_LABEL, type CustomIngredient, type ShopCat } from '../types'
import { IngredientImage } from './IngredientImage'

const NEW_UNITS = ['g', 'ml', 'Stk'] as const
const NEW_CATS: ShopCat[] = INGREDIENT_CATS.filter((c) => c !== 'vorrat')
const FORM_LABEL: Record<LotStore, string> = { fridge: 'frisch', vacuum: 'vakuumiert', frozen: 'tiefgefroren' }

interface Props {
  name: string
  /** Zutat gibt es noch nicht: Name, Abschnitt und Einheit werden mit abgefragt */
  isNew: boolean
  today: string
  /** was davon schon im Vorrat liegt */
  have: PantryLot[]
  /** zuletzt eingetragene Menge (gelernt) */
  lastAmount?: number
  storePrefs?: StorePrefs
  learnedCats: readonly Learned[]
  onAdd: (lot: PantryLot, created?: CustomIngredient) => void
  onClose: () => void
}

const show = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',')

/**
 * Zutat eintragen: wie viel, und bei Fleisch, Fisch, Obst und Gemüse ob frisch oder tiefgefroren. Ohne Antwort geht es nicht
 * weiter; was Gusto von früher weiß, ist schon ausgefüllt.
 */
export function PantryAddForm({ name: initial, isNew, today, have, lastAmount, storePrefs, learnedCats, onAdd, onClose }: Props) {
  const [name, setName] = useState(initial)
  const [pickedCat, setPickedCat] = useState<ShopCat>()
  const [newUnit, setNewUnit] = useState<(typeof NEW_UNITS)[number]>('g')
  /** neue Stückware: Gewicht je Stück, damit Rezepte in Gramm damit rechnen können */
  const [piece, setPiece] = useState('')
  const [unitIx, setUnitIx] = useState(0)
  const p: Product = isNew ? { pack: 1, unit: newUnit, price: 0, shelf: 0 } : PRODUCTS[initial]
  const units = isNew ? NEW_UNITS.map((u) => ({ label: u, factor: 1 })) : amountUnits(initial, p)
  const unit = isNew ? units[NEW_UNITS.indexOf(newUnit)] : units[unitIx]
  const [text, setText] = useState(lastAmount ? show(lastAmount / unit.factor) : '')
  const [pickedStore, setPickedStore] = useState<LotStore>()

  const guess = isNew ? guessCategory(name, learnedCats) : undefined
  const guessed = guess && NEW_CATS.includes(guess.cat) ? guess : undefined
  const cat = isNew ? pickedCat ?? guessed?.cat ?? 'gemuese' : CATALOG[initial]
  const stores = storesFor(name.trim(), cat)
  const learned = learnedStores(storePrefs, name.trim()).find((s) => stores.includes(s))
  const store = pickedStore && stores.includes(pickedStore) ? pickedStore : learned

  const typed = parseAmount(text)
  const amount = typed == null ? undefined : typed * unit.factor
  const ready = amount != null && !!name.trim() && (!stores.length || !!store)
  const days = (s: LotStore) => (!isNew ? shelfFor(initial, s) : s === 'frozen' ? freezerDays(name.trim(), cat) : CAT_DEFAULTS[cat].shelf)

  function add() {
    if (!ready || amount == null) return
    const base = { id: uid(), name: name.trim(), amount, unit: p.unit, expires: today }
    const s = store ?? 'fridge'
    const lot = { ...withStore(base, stores.length ? s : 'fridge', today), expires: addDaysIso(today, days(s)) }
    if (!isNew) return onAdd(lot)
    const d = CAT_DEFAULTS[cat]
    onAdd(lot, { name: lot.name, cat, kcal: d.kcal, protein: d.protein, unit: newUnit, gramsPerPiece: newUnit === 'Stk' ? parseAmount(piece) ?? 100 : undefined })
  }

  function pickUnit(label: string) {
    if (isNew) return setNewUnit(label as (typeof NEW_UNITS)[number])
    setUnitIx(units.findIndex((u) => u.label === label))
  }

  return (
    <form className="pantry-new" aria-label={`${name} eintragen`} onSubmit={(e) => { e.preventDefault(); add() }}>
      {isNew ? (
        <>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Abteilung im Laden
            <select value={cat} onChange={(e) => setPickedCat(e.target.value as ShopCat)}>
              {NEW_CATS.map((c) => (
                <option key={c} value={c}>{SHOP_ICON[c]} {SHOP_LABEL[c]}</option>
              ))}
            </select>
          </label>
          {!pickedCat && guessed && <p className="muted small">{guessHint(guessed)}</p>}
        </>
      ) : (
        <div className="add-head">
          <IngredientImage name={initial} size={44} />
          <b>{initial}</b>
        </div>
      )}
      {have.length > 0 && (
        <p className="small add-have">Schon im Vorrat: {have.map((l) => `${formatAmount(l.amount, l.unit)}${l.store === 'frozen' ? ' tiefgefroren' : ''}`).join(', ')}</p>
      )}
      <div className="amt-row">
        <label>
          Wie viel?
          <input inputMode="decimal" autoFocus value={text} placeholder="Menge" onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} />
        </label>
        <label>
          Einheit
          <select value={unit.label} onChange={(e) => pickUnit(e.target.value)}>
            {units.map((u) => <option key={u.label} value={u.label}>{u.label}</option>)}
          </select>
        </label>
      </div>
      {isNew && newUnit === 'Stk' && (
        <label>
          Wie schwer ist 1 Stück etwa, in Gramm?
          <input inputMode="decimal" value={piece} placeholder="sonst rechnet Gusto mit 100 g" onChange={(e) => setPiece(e.target.value)} />
        </label>
      )}
      {!isNew && (
        <div className="amt-quick" role="group" aria-label="Menge wählen">
          {quickAmounts(p).map((v) => (
            <button key={v} type="button" className={`chip ${amount != null && Math.abs(amount - v) < 1e-6 ? 'on' : ''}`} onClick={() => setText(show(v / unit.factor))}>
              {p.yields ? `${show(v / p.pack)} ${p.packName ?? 'Packung'}` : formatAmount(v, p.unit)}
            </button>
          ))}
        </div>
      )}
      {stores.length > 0 && (
        <div className="store-pick" role="group" aria-label="Frisch oder tiefgefroren">
          {stores.map((s) => (
            <button key={s} type="button" className={store === s ? 'on' : ''} aria-pressed={store === s} onClick={() => setPickedStore(s)}>{FORM_LABEL[s]}</button>
          ))}
        </div>
      )}
      {(!stores.length || store) && <p className="muted small">Haltbar bis etwa {shortDate(addDaysIso(today, days(store ?? 'fridge')))}, lässt sich später ändern.</p>}
      <div className="row-btns">
        <button type="button" className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn primary grow" disabled={!ready}>In den Vorrat legen</button>
      </div>
    </form>
  )
}
