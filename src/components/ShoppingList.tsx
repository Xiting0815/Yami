import { type ReactNode, useState } from 'react'
import type { ShopSection } from '../types'
import { SHOP_ICON, SHOP_LABEL } from '../types'
import { compareShop, shopOrderOf } from '../shopSection'
import { guessCategory, type Learned } from '../categoryGuess'
import { forDaysText, formatAmount, isBought, missingPacks, packText } from '../shopping'
import type { CustomItem } from '../store'
import { type BuyItem, type LotStore, type TripItem, canStore, formatEuro } from '../kitchen'
import { StoreChoice } from './StoreChoice'

interface Props {
  result: { buy: TripItem[]; covered: BuyItem[]; staples: { key: string; name: string; amount: string }[]; total: number }
  planned: number
  checked: string[]
  custom: CustomItem[]
  onToggleBuy: (item: BuyItem) => void
  onToggleKey: (key: string) => void
  onResetChecks: () => void
  onAddCustom: (item: CustomItem) => void
  onRemoveCustom: (id: string) => void
  onEditPrice: (name: string, pack: number, price: number) => void
  onGoPlan: () => void
  /** Liste ist mit Home Assistant verbunden */
  haShared?: boolean
  /** Meldung, wenn der Abgleich nicht klappt (blockiert nichts) */
  haError?: string
  /** angezeigte Liste wird mit HA abgeglichen (freigegeben) */
  haOnWeek?: boolean
  /** Kopf über der Liste (Einkauf, Status, Prüfen/Freigeben) */
  header?: ReactNode
  /** nach der Freigabe dazugekommen */
  newKeys?: Set<string>
  /** Text, wenn nichts geplant ist */
  emptyText?: string
  /** Abschnitts-Reihenfolge des Haushalts (`AppState.shopOrder`); fehlt = Ladenreihenfolge */
  shopOrder?: string[]
  /** Lagerung des gekauften Postens (Fleisch/Fisch), fehlt = nicht abgehakt bzw. nicht im Vorrat */
  storeOf?: (item: BuyItem) => LotStore | undefined
  /** Lagerung des gekauften Postens ändern (Gusto lernt daraus den Standard) */
  onStore?: (item: BuyItem, store: LotStore) => void
  /** eigene Zutaten und frühere eigene Artikel mit Abschnitt – daraus lernt der Abschnitts-Vorschlag */
  learnedCats?: readonly Learned[]
}

export { isBought, missingPacks, packText }

/** Warum eine Grundzutat auf der Liste steht */
const NOTE_TEXT = { knapp: 'wird knapp', leer: 'bald leer', alle: 'ist alle' } as const

export function ShoppingList(props: Props) {
  const { result, planned, checked, custom, onToggleBuy, onToggleKey, onResetChecks, onAddCustom, onRemoveCustom, onEditPrice, onGoPlan, haShared, haError, haOnWeek, header, newKeys, emptyText, shopOrder, storeOf, onStore, learnedCats = [] } = props
  const order = shopOrderOf(shopOrder)
  const [newName, setNewName] = useState('')
  const [newCat, setNewCat] = useState<ShopSection>('gemuese')
  /** Abschnitt von Hand gewählt – dann nicht mehr nach dem Namen umstellen */
  const [catChosen, setCatChosen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showCovered, setShowCovered] = useState(false)
  const checkedSet = new Set(checked)

  // leer nur, wenn auch sonst nichts fehlt
  if (planned === 0 && custom.length === 0 && !result.buy.length) {
    return (
      <div className="empty-state">
        {header}
        <div className="big-emoji">🛒</div>
        <p>{emptyText ?? 'Noch keine Gerichte für diese Woche geplant.'}</p>
        <button className="btn primary" onClick={onGoPlan}>Zur Wochenplanung</button>
      </div>
    )
  }

  const keys = [...result.buy.map((b) => b.key), ...custom.map((c) => `custom:${c.id}`)]
  const done =
    result.buy.filter(isBought).length + custom.filter((c) => checkedSet.has(`custom:${c.id}`)).length

  const sorted = [...result.buy].sort(compareShop(order))
  const open = sorted.filter((b) => !isBought(b))
  const customDone = (c: CustomItem) => checkedSet.has(`custom:${c.id}`)
  const staples = [...result.staples].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const doneStaples = staples.filter((it) => checkedSet.has(it.key))
  const doneCount = done + doneStaples.length

  const itemRow = (it: TripItem) => {
    const on = isBought(it)
    const partly = !on && it.bought > 0
    const stored = on && onStore && canStore(it.name) ? storeOf?.(it) : undefined
    return (
      <li key={it.key} className={on ? 'done' : ''}>
        <label>
          <input type="checkbox" checked={on} onChange={() => onToggleBuy(it)} />
          <span className="check" aria-hidden />
          <span className="item-name">
            {it.name}
            {it.forgot && <small className="forgot">{it.forgot}</small>}
            {it.note && <small className="item-note">{NOTE_TEXT[it.note]}</small>}
            {it.reason && (it.freeze ? <small className="item-note freeze">{it.reason}</small> : <small className="item-note">🕒 {it.reason}</small>)}
            {it.forDays && <small className="item-note">{forDaysText(it)}</small>}
            {newKeys?.has(it.key) && <small className="item-note new">neu seit Freigabe</small>}
          </span>
          <span className="item-amt">
            {partly ? `noch ${missingPacks(it)} ${it.product.packName ?? 'Stk'}` : packText(it)}
            <small>{partly ? 'Portionen erhöht' : formatEuro(it.cost)}</small>
          </span>
        </label>
        <button className="icon-btn tiny" onClick={() => setExpanded(expanded === it.key ? null : it.key)} aria-label="Details">
          {it.recipes.length > 1 ? `${it.recipes.length}×` : 'ⓘ'}
        </button>
        {stored && (
          <div className="store-row">
            <span className="muted small">Eingeräumt:</span>
            <StoreChoice name={it.name} value={stored} onPick={(st) => onStore!(it, st)} />
          </div>
        )}
        {expanded === it.key && <ItemDetails it={it} onEditPrice={onEditPrice} />}
      </li>
    )
  }
  const customRow = (c: CustomItem) => {
    const key = `custom:${c.id}`
    const on = checkedSet.has(key)
    return (
      <li key={key} className={on ? 'done' : ''}>
        <label>
          <input type="checkbox" checked={on} onChange={() => onToggleKey(key)} />
          <span className="check" aria-hidden />
          <span className="item-name">{c.name}</span>
        </label>
        <button className="icon-btn tiny" onClick={() => onRemoveCustom(c.id)} aria-label="Entfernen">✕</button>
      </li>
    )
  }
  const stapleRow = (it: Props['result']['staples'][number]) => {
    const on = checkedSet.has(it.key)
    return (
      <li key={it.key} className={on ? 'done' : ''}>
        <label>
          <input type="checkbox" checked={on} onChange={() => onToggleKey(it.key)} />
          <span className="check" aria-hidden />
          <span className="item-name">{it.name}</span>
          <span className="item-amt">{it.amount}</span>
        </label>
      </li>
    )
  }

  return (
    <div className="shop">
      {header}
      <div className="shop-total">
        <div>
          <div className="muted small">Einkauf geschätzt</div>
          <div className="total">{formatEuro(result.total)}</div>
        </div>
        <div className="right muted small">
          {result.buy.length} Artikel{coveredText(result.covered)}
        </div>
      </div>
      <div className="week-progress">
        <div className="bar"><div style={{ width: `${keys.length ? (done / keys.length) * 100 : 0}%` }} /></div>
        <span>{done} von {keys.length} im Wagen</span>
        {done > 0 && <button className="link" onClick={onResetChecks}>Haken zurücksetzen</button>}
      </div>
      <p className="muted small">Abgehakte Artikel rutschen nach unten und wandern automatisch in deinen Vorrat.</p>
      {haShared && haOnWeek && <p className="muted small">🏠 Mit Home Assistant geteilt</p>}
      {haError && haOnWeek && <p className="muted small" role="status">🏠 Home Assistant: {haError} – die Liste hier funktioniert trotzdem.</p>}

      {order.filter((c) => c !== 'vorrat').map((cat) => {
        const items = open.filter((b) => b.cat === cat)
        const cust = custom.filter((c) => c.cat === cat && !customDone(c))
        if (!items.length && !cust.length) return null
        return (
          <section key={cat} className={`shop-section cat-${cat}`}>
            <h3>
              <span>{SHOP_ICON[cat]}</span> {SHOP_LABEL[cat]}
            </h3>
            <ul>
              {items.map(itemRow)}
              {cust.map(customRow)}
            </ul>
          </section>
        )
      })}
      {keys.length > 0 && done === keys.length && <p className="shop-all-done" role="status">✅ Alles im Wagen</p>}

      {staples.some((it) => !checkedSet.has(it.key)) && (
        <section className="shop-section cat-vorrat">
          <h3>
            <span>{SHOP_ICON.vorrat}</span> {SHOP_LABEL.vorrat}
            <small> – Gewürze & Grundzutaten, kurz prüfen</small>
          </h3>
          <ul>{staples.filter((it) => !checkedSet.has(it.key)).map(stapleRow)}</ul>
        </section>
      )}

      {result.covered.length > 0 && (
        <section className="shop-section covered">
          <h3>
            <button className="link plain" onClick={() => setShowCovered((v) => !v)}>
              ✅ Schon im Vorrat ({result.covered.length}) {showCovered ? '▴' : '▾'}
            </button>
          </h3>
          {showCovered && (
            <ul>
              {result.covered.map((it) => (
                <li key={it.key}>
                  <span className="item-name">
                    {it.name}
                    {it.substitutes.length > 0 && <small className="exp">aus Vorrat: {it.substitutes.map((x) => x.name).join(', ')} statt {it.name}</small>}
                  </span>
                  <span className="item-amt">{formatAmount(it.required, it.unit)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <form
        className="add-custom"
        onSubmit={(e) => {
          e.preventDefault()
          const name = newName.trim()
          if (!name) return
          onAddCustom({ id: Math.random().toString(36).slice(2, 9), name, cat: newCat })
          setNewName('')
          setCatChosen(false)
        }}
      >
        <input
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value)
            const g = catChosen ? null : guessCategory(e.target.value, learnedCats)
            if (g && g.cat !== 'vorrat') setNewCat(g.cat)
          }}
          placeholder="Eigener Artikel, z. B. Kaffee" aria-label="Eigenen Artikel hinzufügen" />
        <select
          value={newCat}
          onChange={(e) => {
            setNewCat(e.target.value as ShopSection)
            setCatChosen(true)
          }}
          aria-label="Kategorie"
        >
          {/* „Vorrat prüfen“ ist kein Ort im Laden – eigene Artikel dort würden in keinem Abschnitt erscheinen */}
          {order.filter((c) => c !== 'vorrat').map((c) => (
            <option key={c} value={c}>
              {SHOP_ICON[c]} {SHOP_LABEL[c]}
            </option>
          ))}
        </select>
        <button className="btn primary" type="submit">+</button>
      </form>

      {/* Abgehaktes ganz unten, damit oben nur steht, was noch fehlt */}
      {doneCount > 0 && (
        <section className="shop-section shop-done" aria-label="Erledigt">
          <h3>✓ Erledigt ({doneCount})</h3>
          <ul>
            {sorted.filter(isBought).map(itemRow)}
            {custom.filter(customDone).map(customRow)}
            {doneStaples.map(stapleRow)}
          </ul>
        </section>
      )}
    </div>
  )
}

/** gedeckt: wirklich im Vorrat bzw. erst mit einem früheren Einkauf (liegt noch nicht im Vorrat) – getrennt zählen */
export function coveredText(covered: BuyItem[]): string {
  const viaTrip = covered.filter((c) => (c.fromTrip ?? 0) >= c.fromPantry - 1e-6).length
  const inPantry = covered.length - viaTrip
  return `${inPantry ? ` · ${inPantry} schon im Vorrat` : ''}${viaTrip ? ` · ${viaTrip} ${viaTrip === 1 ? 'kommt' : 'kommen'} mit dem Einkauf davor` : ''}`
}

function ItemDetails({ it, onEditPrice }: { it: BuyItem; onEditPrice: (name: string, pack: number, price: number) => void }) {
  const [editing, setEditing] = useState(false)
  const [pack, setPack] = useState(String(it.product.pack))
  const [price, setPrice] = useState(it.product.price.toFixed(2).replace('.', ','))
  return (
    <div className="item-recipes">
      {it.note === 'alle' ? <div>Du hast „alle“ markiert – abgehakt ist es wieder „da“.</div> : it.required <= 0 ? <div>Nach deinem Verbrauch der letzten Wochen bald leer.</div> : (
      <div>
        Brauchst {formatAmount(it.required, it.unit)}
        {it.fromPantry > 0 && (
          <>
            {it.fromPantry - (it.fromTrip ?? 0) > 1e-6 && <>{' '}· {formatAmount(it.fromPantry - (it.fromTrip ?? 0), it.unit)} aus dem Vorrat</>}
            {(it.fromTrip ?? 0) > 1e-6 && <>{' '}· {formatAmount(it.fromTrip!, it.unit)} vom Einkauf davor</>}
            {it.substitutes.length > 0 && <> ({it.substitutes.map((x) => x.name).join(', ')} statt {it.name})</>}
          </>
        )}
        {it.leftover > 0.01 && <> · <b className="accent">{formatAmount(it.leftover, it.unit)} bleiben übrig</b></>}
      </div>
      )}
      {it.recipes.length > 0 && <div>Für: {it.recipes.join(' · ')}</div>}
      {!editing ? (
        <button className="link small" onClick={() => setEditing(true)}>
          Packung {formatAmount(it.product.pack, it.unit)} für {formatEuro(it.product.price)} ✎ anpassen
        </button>
      ) : (
        <form
          className="price-edit"
          onSubmit={(e) => {
            e.preventDefault()
            const pk = parseFloat(pack.replace(',', '.'))
            const pr = parseFloat(price.replace(',', '.'))
            if (pk > 0 && pr >= 0) onEditPrice(it.name, pk, pr)
            setEditing(false)
          }}
        >
          <label>
            Packung <input inputMode="decimal" value={pack} onChange={(e) => setPack(e.target.value)} /> {it.unit}
          </label>
          <label>
            Preis <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /> €
          </label>
          <button className="btn primary small-btn" type="submit">OK</button>
        </form>
      )}
    </div>
  )
}
