import { type ReactNode, useRef, useState } from 'react'
import type { ShopSection } from '../types'
import { SHOP_ICON, SHOP_LABEL } from '../types'
import { compareShop, shopOrderOf } from '../shopSection'
import { guessCategory, type Learned } from '../categoryGuess'
import { forDaysText, formatAmount, isBought, missingPacks, packText } from '../shopping'
import type { CustomItem } from '../store'
import { type BuyItem, type LotStore, type TripItem, canStore, formatEuro } from '../kitchen'
import { StoreChoice } from './StoreChoice'
import { Icon } from './Icon'
import { IngredientImage } from './IngredientImage'
import { SectionHead } from './SectionHead'
import { ShopPot } from './Logo'
import { ShoppingPath } from './ShoppingPath'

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

/** Abschnitt auf dem Laufweg */
interface Stop {
  cat: ShopSection
  /** offene Zeilen und ihre Namen */
  todo: ReactNode[]
  names: string[]
  /** schon im Korb */
  got: ReactNode[]
  /** im Korb liegt etwas mit wählbarer Lagerung (Fleisch/Fisch) */
  storable: boolean
}

/** „Alle Abschnitte offen“ merkt sich das Gerät (kein Teil des App-Zustands) */
const OPEN_ALL_KEY = 'gusto-liste-offen'
const loadOpenAll = () => {
  try {
    return localStorage.getItem(OPEN_ALL_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Einkaufsliste als Laufweg: oben der Weg mit Gustos Topf, darunter groß der Abschnitt, in dem man steht,
 * dann die nächsten. Ist ein Abschnitt fertig, rückt der nächste nach; antippen springt zu einem anderen.
 */
export function ShoppingList(props: Props) {
  const { result, planned, checked, custom, onToggleBuy, onToggleKey, onResetChecks, onAddCustom, onRemoveCustom, onEditPrice, onGoPlan, haShared, haError, haOnWeek, header, newKeys, emptyText, shopOrder, storeOf, onStore, learnedCats = [] } = props
  const order = shopOrderOf(shopOrder)
  const [newName, setNewName] = useState('')
  const [newCat, setNewCat] = useState<ShopSection>('gemuese')
  /** Abschnitt von Hand gewählt – dann nicht mehr nach dem Namen umstellen */
  const [catChosen, setCatChosen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showCovered, setShowCovered] = useState(false)
  /** von Hand gewählter Abschnitt (gilt, solange dort noch etwas offen ist) */
  const [focus, setFocus] = useState<ShopSection | null>(null)
  const [openAll, setOpenAll] = useState(loadOpenAll)
  /** Abschnitte mit auf- bzw. zugeklapptem „im Korb“ */
  const [basket, setBasket] = useState<Record<string, boolean>>({})
  const addRef = useRef<HTMLInputElement>(null)
  const checkedSet = new Set(checked)

  // leer nur, wenn auch sonst nichts fehlt
  if (planned === 0 && custom.length === 0 && !result.buy.length) {
    return (
      <div className="empty-state">
        {header}
        <ShopPot size={120} />
        <p>{emptyText ?? 'Noch keine Gerichte für diese Woche geplant.'}</p>
        <button className="btn primary" onClick={onGoPlan}>Zur Wochenplanung</button>
      </div>
    )
  }

  const keys = [...result.buy.map((b) => b.key), ...custom.map((c) => `custom:${c.id}`)]
  const done =
    result.buy.filter(isBought).length + custom.filter((c) => checkedSet.has(`custom:${c.id}`)).length

  const sorted = [...result.buy].sort(compareShop(order))
  const customDone = (c: CustomItem) => checkedSet.has(`custom:${c.id}`)
  const staples = [...result.staples].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const doneStaples = staples.filter((it) => checkedSet.has(it.key))

  const row = (p: { key: string; on: boolean; name: string; cat?: ShopSection; notes?: ReactNode; amount?: string; onToggle: () => void; onDetails?: () => void; extra?: ReactNode; side?: ReactNode }) => {
    const text = (
      <>
        <IngredientImage name={p.name} cat={p.cat} />
        <span className="item-name">{p.name}{p.notes}</span>
        {p.amount && <span className="item-amt">{amountLines(p.amount)}</span>}
      </>
    )
    return (
      <li key={p.key} className={`shop-item ${p.on ? 'done' : ''}`}>
        {p.onDetails ? (
          <button className="item-main" onClick={p.onDetails} aria-expanded={expanded === p.key}>{text}</button>
        ) : (
          <span className="item-main">{text}</span>
        )}
        {p.side}
        <label className="item-check">
          <input type="checkbox" checked={p.on} onChange={p.onToggle} aria-label={`${p.name} im Korb`} />
          <span className="check" aria-hidden><Icon name="check" size={21} /></span>
        </label>
        {p.extra}
      </li>
    )
  }
  const itemRow = (it: TripItem) => {
    const on = isBought(it)
    const partly = !on && it.bought > 0
    const stored = on && onStore && canStore(it.name) ? storeOf?.(it) : undefined
    return row({
      key: it.key,
      on,
      name: it.name,
      cat: it.cat,
      notes: (
        <>
          {it.forgot && <small className="forgot">{it.forgot}</small>}
          {it.note && <small className="item-note">{NOTE_TEXT[it.note]}</small>}
          {it.reason && <small className={`item-note${it.freeze ? ' freeze' : ''}`}>{it.reason}</small>}
          {it.forDays && <small className="item-note">{forDaysText(it)}</small>}
          {newKeys?.has(it.key) && <small className="item-note new">neu seit Freigabe</small>}
          <small className="item-price">{formatEuro(it.cost)}{it.recipes.length > 1 ? ` · für ${it.recipes.length} Gerichte` : ''}{partly ? ' · Portionen erhöht' : ''}</small>
        </>
      ),
      amount: partly ? `noch ${missingPacks(it)} ${it.product.packName ?? 'Stk'}` : packText(it),
      onToggle: () => onToggleBuy(it),
      onDetails: () => setExpanded(expanded === it.key ? null : it.key),
      extra: (
        <>
          {stored && (
            <div className="store-row">
              <span className="muted small">Eingeräumt:</span>
              <StoreChoice name={it.name} value={stored} onPick={(st) => onStore!(it, st)} />
            </div>
          )}
          {expanded === it.key && <ItemDetails it={it} onEditPrice={onEditPrice} />}
        </>
      ),
    })
  }
  const customRow = (c: CustomItem) => {
    const key = `custom:${c.id}`
    return row({
      key,
      on: checkedSet.has(key),
      name: c.name,
      cat: c.cat,
      onToggle: () => onToggleKey(key),
      side: <button className="icon-btn tiny" onClick={() => onRemoveCustom(c.id)} aria-label={`${c.name} entfernen`}><Icon name="close" size={18} /></button>,
    })
  }
  const stapleRow = (it: Props['result']['staples'][number]) =>
    row({ key: it.key, on: checkedSet.has(it.key), name: it.name, amount: it.amount, onToggle: () => onToggleKey(it.key) })

  // Abschnitte mit etwas darin, in Ladenreihenfolge; „Vorrat prüfen“ steht immer am Ende
  const stops = order.flatMap((cat): Stop[] => {
    if (cat === 'vorrat') {
      if (!staples.length) return []
      const todo = staples.filter((it) => !checkedSet.has(it.key))
      return [{ cat, todo: todo.map(stapleRow), names: todo.map((x) => x.name), got: doneStaples.map(stapleRow), storable: false }]
    }
    const items = sorted.filter((b) => b.cat === cat)
    const cust = custom.filter((c) => c.cat === cat)
    if (!items.length && !cust.length) return []
    const openItems = items.filter((b) => !isBought(b))
    const openCust = cust.filter((c) => !customDone(c))
    const gotItems = items.filter(isBought)
    return [{
      cat,
      todo: [...openItems.map(itemRow), ...openCust.map(customRow)],
      names: [...openItems, ...openCust].map((x) => x.name),
      got: [...gotItems.map(itemRow), ...cust.filter(customDone).map(customRow)],
      storable: gotItems.some((x) => canStore(x.name)),
    }]
  })
  const openStops = stops.filter((s) => s.todo.length)
  const now = openStops.find((s) => s.cat === focus) ?? openStops[0]
  const later = openStops.filter((s) => s !== now)
  const finished = stops.filter((s) => !s.todo.length)
  const finishedCount = finished.reduce((a, s) => a + s.got.length, 0)
  const toggleAll = () => {
    setOpenAll(!openAll)
    try {
      localStorage.setItem(OPEN_ALL_KEY, openAll ? '0' : '1')
    } catch {
      // gesperrter Speicher: gilt dann nur bis zum Schließen
    }
  }

  const stopCard = (s: Stop) => {
    // Fleisch/Fisch im Korb: offen zeigen, damit die Lagerung wählbar bleibt (daraus lernt Gusto)
    const show = basket[s.cat] ?? s.storable
    return (
      <section key={s.cat} className={`shop-stop cat-${s.cat}`} aria-label={SHOP_LABEL[s.cat]}>
        <div className="stop-head">
          <span className={`stop-icon sec-${s.cat}`} aria-hidden>{SHOP_ICON[s.cat]}</span>
          <div>
            {s === now && <span className="stop-now">{s.cat === 'vorrat' ? 'Zum Schluss' : 'Jetzt hier'}</span>}
            <h2>{SHOP_LABEL[s.cat]}</h2>
          </div>
          <span className="stop-count">{s.todo.length} offen</span>
        </div>
        {s.cat === 'vorrat' && <p className="muted small">Gewürze und Grundzutaten: kurz prüfen, ob noch genug da ist.</p>}
        <ul className="shop-items">{s.todo}</ul>
        {s.got.length > 0 && (
          <>
            <button className="in-basket" aria-expanded={show} onClick={() => setBasket({ ...basket, [s.cat]: !show })}>
              <Icon name="check" size={18} /> <span>{s.got.length} im Korb</span> <Icon name="chevronDown" size={18} />
            </button>
            {show && <ul className="shop-items got">{s.got}</ul>}
          </>
        )}
      </section>
    )
  }

  return (
    <div className="shop">
      {header}
      <div className="shop-progress">
        <span><b>{done} von {keys.length}</b> im Korb</span>
        <span>≈ <b>{formatEuro(result.total)}</b></span>
      </div>
      <ShoppingPath stops={stops.map((s) => ({ cat: s.cat, done: !s.todo.length }))} current={now ? stops.indexOf(now) : stops.length} />
      {haError && haOnWeek && <p className="muted small" role="status">Home Assistant: {haError}. Die Liste hier funktioniert trotzdem.</p>}

      {keys.length > 0 && done === keys.length && (
        <div className="shop-all-done" role="status">
          <b>Alles im Wagen</b>
          <span>Der Einkauf liegt schon in deinem Vorrat.</span>
        </div>
      )}
      {now && stopCard(now)}

      {later.length > 0 && (
        <>
          <SectionHead title="Danach auf deinem Weg" tone="lila">
            <button className="link small" onClick={toggleAll}>{openAll ? 'Zuklappen' : 'Alle öffnen'}</button>
          </SectionHead>
          {openAll ? later.map(stopCard) : (
            <ol className="shop-route">
              {later.map((s, i) => (
                <li key={s.cat}>
                  <button onClick={() => setFocus(s.cat)} aria-label={`${SHOP_LABEL[s.cat]}, ${s.todo.length} offen: jetzt hier`}>
                    <span className="route-num" aria-hidden>{i + 1}</span>
                    <span className="route-text">
                      <b>{SHOP_LABEL[s.cat]}</b>
                      <small>{s.names.join(', ')}</small>
                    </span>
                    <span className="route-pics" aria-hidden>
                      {s.names.slice(0, 3).map((n) => <IngredientImage key={n} name={n} cat={s.cat === 'vorrat' ? undefined : s.cat} size={34} />)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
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
          ref={addRef}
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
        <button className="btn soft" type="submit">Hinzufügen</button>
      </form>

      {result.covered.length > 0 && (
        <section className="shop-section covered">
          <button className="fold" aria-expanded={showCovered} onClick={() => setShowCovered((v) => !v)}>
            <span>Schon im Vorrat ({result.covered.length})</span> <Icon name="chevronDown" size={18} />
          </button>
          {showCovered && (
            <ul>
              {result.covered.map((it) => (
                <li key={it.key}>
                  <IngredientImage name={it.name} cat={it.cat} size={34} />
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

      {/* fertige Abschnitte ganz unten, damit oben nur steht, was noch fehlt */}
      {finishedCount > 0 && (
        <section className="shop-section shop-done" aria-label="Erledigt">
          <button className="fold" aria-expanded={!!basket.fertig} onClick={() => setBasket({ ...basket, fertig: !basket.fertig })}>
            <span>Erledigt ({finishedCount})</span> <Icon name="chevronDown" size={18} />
          </button>
          {basket.fertig && finished.filter((s) => s.got.length).map((s) => (
            <div key={s.cat}>
              <h3>{SHOP_LABEL[s.cat]}</h3>
              <ul className="shop-items got">{s.got}</ul>
            </div>
          ))}
        </section>
      )}
      <p className="muted small shop-foot">
        {result.buy.length} Artikel{coveredText(result.covered)}. Abgehaktes wandert automatisch in deinen Vorrat.
        {haShared && haOnWeek ? ' Mit Home Assistant geteilt.' : ''}
      </p>
      {done > 0 && <button className="link small" onClick={onResetChecks}>Haken zurücksetzen</button>}

      <button
        className="fab"
        aria-label="Artikel hinzufügen"
        onClick={() => {
          addRef.current?.scrollIntoView({ block: 'center' })
          addRef.current?.focus({ preventScroll: true })
        }}
      >
        <Icon name="plus" size={26} />
      </button>
    </div>
  )
}

/** „1 Beutel (10 Stk)“ in zwei Zeilen, damit neben der Menge Platz für den Namen bleibt */
function amountLines(text: string): ReactNode {
  const m = /^(.+?) \((.+)\)$/.exec(text)
  return m ? <>{m[1]}<small>{m[2]}</small></> : text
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
          Packung {formatAmount(it.product.pack, it.unit)} für {formatEuro(it.product.price)} anpassen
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
