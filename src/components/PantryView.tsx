import { Fragment, useMemo, useState } from 'react'
import { CATALOG, SHOP_ALIAS } from '../data/catalog'
import { PRODUCTS } from '../data/products'
import { SHOP_ICON, SHOP_LABEL, SHOP_ORDER, INGREDIENT_CATS, type CustomIngredient, type ShopCat } from '../types'
import { searchIngredients, titleCase } from '../customIngredients'
import { guessCategory, guessHint, type Learned } from '../categoryGuess'
import { CAT_DEFAULTS } from '../data/custom-registry'
import { formatAmount } from '../shopping'
import { type LotStore, type PantryLot, type StorePrefs, addDaysIso, canStore, daysUntil, storeOf, storeText, suggestStore, uid, withStore } from '../kitchen'
import { StoreChoice } from './StoreChoice'
import { Icon } from './Icon'
import { IngredientImage } from './IngredientImage'
import { SectionHead } from './SectionHead'
import { shopSection } from '../shopSection'
import { eatInfo } from '../bake'
import { SPICE_NAMES, type SpiceStatus, type StapleHint, isBrothBase, isQtyStaple, isSpice, isStaple, roughAmount, stapleKey } from '../staples'

interface Props {
  pantry: PantryLot[]
  /** voraussichtlich übrig nach den geplanten Gerichten */
  leftovers: PantryLot[]
  today: string
  /** gelernt: wie lange reichen Öl, Brühe & Co. noch (Schlüssel = Grundzutat) */
  hints?: Record<string, StapleHint>
  /** Gewürze: da / alle */
  spices?: Record<string, SpiceStatus>
  /** Gewürz-Status setzen (null = nicht mehr führen) */
  onSpice?: (name: string, status: SpiceStatus | null) => void
  onChange: (lots: PantryLot[]) => void
  /** Zutat aus dem Katalog hinzugefügt (zählt als „Wunsch“ fürs Lernen) */
  onAdded?: (name: string) => void
  /** ganz neue Zutat anlegen und gleich in den Vorrat legen */
  onCreate: (c: CustomIngredient, lot: PantryLot) => void
  onCook: () => void
  /** „1 gegessen“ bei Selbstgebackenem (Kuchen, Brot, Dessert): Stück abziehen (zählt fürs Lernen) */
  onEat?: (lotId: string) => void
  /** Fleisch/Fisch: Lagerung ändern (🧊/🔒/❄️, wird gelernt) */
  onStore?: (lotId: string, store: LotStore) => void
  /** eingefroren → aufgetaut (danach kurze Kühlschrank-Haltbarkeit) */
  onThaw?: (lotId: string) => void
  /** gelernte Lagerung – Standard beim Hinzufügen */
  storePrefs?: StorePrefs
  /** eigene Zutaten mit Abschnitt – daraus lernt der Abschnitts-Vorschlag für neue Zutaten */
  learnedCats?: readonly Learned[]
}

const NEW_UNITS = ['g', 'ml', 'Stk'] as const
const NEW_CATS: ShopCat[] = INGREDIENT_CATS.filter((c) => c !== 'vorrat')

/** alle Zutaten mit Produktdaten (auch selbst angelegte) – zur Laufzeit, weil eigene Zutaten dazukommen */
const trackedNames = () =>
  Object.keys(PRODUCTS)
    .filter((n) => CATALOG[n] && !isSpice(n) && !isBrothBase(n))
    .sort((a, b) => a.localeCompare(b, 'de'))

/** Packung für die Suche: „1 Glas (ergibt 7,5 l)“, sonst Menge */
function packHint(name: string): string {
  const p = PRODUCTS[name]
  if (p.yields) return `${p.packName ?? 'Pck'} (ergibt ${formatAmount(p.pack, p.unit)})`
  return formatAmount(p.pack, p.unit)
}

function expiryText(days: number): string {
  if (days < 0) return days === -1 ? 'seit gestern abgelaufen' : `seit ${-days} Tagen abgelaufen`
  if (days === 0) return 'heute verbrauchen'
  if (days === 1) return 'bis morgen'
  if (days <= 30) return `noch ${days} Tage`
  if (days <= 120) return `noch ${Math.round(days / 7)} Wochen`
  return 'lange haltbar'
}

/** Gewürze, die fast jedes Rezept braucht – zum schnellen Antippen */
const COMMON_SPICES = ['Salz', 'Pfeffer', 'Muskatnuss', 'Paprikapulver edelsüß', 'Majoran', 'Oregano getrocknet']

export function PantryView({ pantry, leftovers, today, hints = {}, spices = {}, onSpice, onChange, onAdded, onCreate, onCook, onEat, onStore, onThaw, storePrefs, learnedCats = [] }: Props) {
  const [query, setQuery] = useState('')
  const [spiceQuery, setSpiceQuery] = useState('')
  /** Formular „neue Zutat anlegen“ */
  const [creating, setCreating] = useState<{ name: string; cat: ShopCat; amount: string; unit: (typeof NEW_UNITS)[number]; catChosen?: boolean; hint?: string } | null>(null)
  /** Abschnitt nach dem Namen vorschlagen (gelernt → Stichwort → ähnlich); „Vorrat prüfen“ gibt es hier nicht */
  const guessed = (name: string) => {
    const g = guessCategory(name, learnedCats)
    return g && NEW_CATS.includes(g.cat) ? { cat: g.cat, hint: guessHint(g) } : { cat: 'gemuese' as ShopCat, hint: undefined }
  }
  const sorted = useMemo(() => [...pantry].sort((a, b) => a.expires.localeCompare(b.expires)), [pantry])
  const cold = sorted.filter((l) => l.store !== 'frozen')
  /** angetippte Kachel: Menge, Haltbarkeit, Lagerung und Entfernen klappen darunter auf */
  const [openLot, setOpenLot] = useState<string | null>(null)
  const sectionOf = (l: PantryLot) => shopSection(l.name, CATALOG[l.name] ?? 'vorrat')
  const soon = cold.filter((l) => daysUntil(l.expires, today) <= 3)
  const rest3 = cold.filter((l) => daysUntil(l.expires, today) > 3)
  const groups = [
    ...SHOP_ORDER.map((c) => ({ title: c === 'vorrat' ? 'Grundzutaten' : SHOP_LABEL[c], items: rest3.filter((l) => sectionOf(l) === c) })),
    { title: 'Gefrierfach', items: sorted.filter((l) => l.store === 'frozen') },
  ].filter((g) => g.items.length)

  // Was bleibt nach dem Wochenplan übrig? (zusammengefasst je Zutat, nur Frisches)
  const rest = useMemo(() => {
    const m = new Map<string, { amount: number; unit: string; expires: string }>()
    for (const l of leftovers) {
      if (daysUntil(l.expires, today) > 14) continue
      const cur = m.get(l.name)
      if (cur) { cur.amount += l.amount; if (l.expires < cur.expires) cur.expires = l.expires }
      else m.set(l.name, { amount: l.amount, unit: l.unit, expires: l.expires })
    }
    return [...m].filter(([, v]) => v.amount > 0.01).sort((a, b) => a[1].expires.localeCompare(b[1].expires))
  }, [leftovers, today])

  // Treffer am Wortanfang zuerst („Sa“ → Sahne, Salz … vor Austernsauce)
  const TRACKED = trackedNames()
  const q = query.trim().toLowerCase()
  const hits = q.length >= 2 ? TRACKED.filter((n) => n.toLowerCase().includes(q)) : []
  // erst der unscharfe Abgleich („Creme fraiche“, „Pasta“, „Hack“), dann Treffer am Wortanfang und im Wort
  const fuzzy = q.length >= 3 ? searchIngredients(query, 12).filter((n) => TRACKED.includes(n)) : []
  const spiceHits = (text: string) => {
    const t = text.trim().toLowerCase()
    if (t.length < 2) return []
    return SPICE_NAMES.filter((n) => !spices[n] && n.toLowerCase().includes(t)).sort(
      (a, b) => Number(b.toLowerCase().startsWith(t)) - Number(a.toLowerCase().startsWith(t)),
    )
  }
  const suggestions = [
    ...new Set([...fuzzy, ...hits.filter((n) => n.toLowerCase().startsWith(q)), ...hits.filter((n) => !n.toLowerCase().startsWith(q))]),
  ].slice(0, 6)
  const spiceSuggestions = spiceHits(query).slice(0, 3)
  const spiceSearch = spiceHits(spiceQuery).slice(0, 6)
  const spiceRows = Object.entries(spices).sort((a, b) => Number(b[1] === 'alle') - Number(a[1] === 'alle') || a[0].localeCompare(b[0], 'de'))
  const commonLeft = COMMON_SPICES.filter((n) => !spices[n])

  function addSpice(name: string) {
    onSpice?.(name, 'da')
    setQuery('')
    setSpiceQuery('')
  }

  function add(name: string) {
    const p = PRODUCTS[name]
    // Fleisch/Fisch: so eingeräumt, wie ihr es meist macht (gelernt), sonst Kühlschrank
    const lot = { id: uid(), name, amount: p.pack, unit: p.unit, expires: addDaysIso(today, p.shelf) }
    onChange([...pantry, canStore(name) ? withStore(lot, suggestStore(name, today, undefined, storePrefs), today) : lot])
    onAdded?.(name)
    setQuery('')
  }

  function create() {
    if (!creating) return
    const name = creating.name.trim()
    const amount = parseFloat(creating.amount.replace(',', '.'))
    if (!name || !(amount > 0)) return
    const d = CAT_DEFAULTS[creating.cat]
    const ci: CustomIngredient = {
      name,
      cat: creating.cat,
      kcal: d.kcal,
      protein: d.protein,
      unit: creating.unit,
      gramsPerPiece: creating.unit === 'Stk' ? 100 : undefined,
    }
    onCreate(ci, { id: uid(), name, amount, unit: creating.unit, expires: addDaysIso(today, d.shelf) })
    setCreating(null)
    setQuery('')
  }

  function update(id: string, patch: Partial<PantryLot>) {
    onChange(pantry.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  }

  return (
    <div className="pantry">
      <div className="pantry-add">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setCreating(null)
          }}
          placeholder="Zutat hinzufügen, z. B. Sahne"
          aria-label="Zutat zum Vorrat hinzufügen"
        />
        {suggestions.length === 0 && spiceSuggestions.length === 0 && q.length >= 3 && !creating && SHOP_ALIAS[titleCase(query)] && isStaple(titleCase(query)) && (
          <div className="suggest"><p className="muted small pad">„{titleCase(query)}“ zählt unter „{SHOP_ALIAS[titleCase(query)]}“.</p></div>
        )}
        {suggestions.length === 0 && spiceSuggestions.length === 0 && q.length >= 3 && !creating && !CATALOG[titleCase(query)] && (
          <div className="suggest">
            <button
              className="new-ing"
              onClick={() => setCreating({ name: titleCase(query), ...guessed(titleCase(query)), amount: '1', unit: 'Stk' })}
            >
              „{titleCase(query)}“ als neue Zutat anlegen
            </button>
          </div>
        )}
        {(suggestions.length > 0 || spiceSuggestions.length > 0) && (
          <div className="suggest">
            {suggestions.map((n) => (
              <button key={n} onClick={() => add(n)}>
                <IngredientImage name={n} size={32} /> {n} <span className="muted small">{packHint(n)}</span>
              </button>
            ))}
            {spiceSuggestions.map((n) => (
              <button key={n} onClick={() => addSpice(n)}>
                {n} <span className="muted small">Gewürz · da</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {creating && (
        <div className="pantry-new">
          <label>
            Name
            <input
              value={creating.name}
              onChange={(e) => setCreating({ ...creating, name: e.target.value, ...(creating.catChosen ? {} : guessed(e.target.value)) })}
            />
          </label>
          <label>
            Einkaufsliste – Abschnitt
            <select value={creating.cat} onChange={(e) => setCreating({ ...creating, cat: e.target.value as ShopCat, catChosen: true, hint: undefined })}>
              {NEW_CATS.map((c) => (
                <option key={c} value={c}>
                  {SHOP_ICON[c]} {SHOP_LABEL[c]}
                </option>
              ))}
            </select>
          </label>
          {creating.hint && <p className="muted small">{creating.hint}</p>}
          <div className="amt-row">
            <label>
              Menge
              <input inputMode="decimal" value={creating.amount} onChange={(e) => setCreating({ ...creating, amount: e.target.value })} />
            </label>
            <label>
              Einheit
              <select value={creating.unit} onChange={(e) => setCreating({ ...creating, unit: e.target.value as (typeof NEW_UNITS)[number] })}>
                {NEW_UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="row-btns">
            <button className="btn ghost" onClick={() => setCreating(null)}>Abbrechen</button>
            <button className="btn primary grow" disabled={!creating.name.trim() || !(parseFloat(creating.amount.replace(',', '.')) > 0)} onClick={create}>
              In den Vorrat legen
            </button>
          </div>
          <p className="muted small">Die App kennt „{creating.name.trim() || 'die Zutat'}“ dann auch beim Wischen und Einkaufen.</p>
        </div>
      )}

      {pantry.length === 0 && (
        <div className="empty-state small-pad">
          <p>Dein Vorrat ist leer.</p>
          <p className="muted small">Hake beim Einkaufen ab oder trage hier ein, was noch im Kühlschrank liegt.</p>
        </div>
      )}

      {soon.length > 0 && (
        <section className="soon-card" aria-label="Bald aufbrauchen">
          <h2>Bald aufbrauchen</h2>
          <div className="tiles">{soon.map(lotTile)}</div>
          <button className="btn cta wide" onClick={onCook}><Icon name="cards" size={20} /> Passende Gerichte zeigen</button>
        </section>
      )}

      {groups.map((g, i) => (
        <section key={g.title} className="pantry-group">
          <SectionHead title={g.title} tone={i % 3 === 0 ? 'green' : i % 3 === 1 ? 'lila' : undefined}><span>{g.items.length}</span></SectionHead>
          <div className="tiles">{g.items.map(lotTile)}</div>
        </section>
      ))}

      {soon.length === 0 && (pantry.length > 0 || rest.length > 0) && (
        <button className="btn cta wide" onClick={onCook}><Icon name="cards" size={20} /> Passende Gerichte zeigen</button>
      )}

      <section className="shop-section spices">
        <h3>Gewürze</h3>
        <p className="muted small pad">Nur „da“ oder „alle“ – was „alle“ ist, kommt auf die Einkaufsliste, abgehakt ist es wieder „da“.</p>
        <div className="pantry-add">
          <input value={spiceQuery} onChange={(e) => setSpiceQuery(e.target.value)} placeholder="Gewürz hinzufügen, z. B. Muskat" aria-label="Gewürz hinzufügen" />
          {spiceSearch.length > 0 && (
            <div className="suggest">
              {spiceSearch.map((n) => (
                <button key={n} onClick={() => addSpice(n)}>{n}</button>
              ))}
            </div>
          )}
        </div>
        {spiceRows.length === 0 && commonLeft.length > 0 && (
          <div className="spice-quick">
            {commonLeft.map((n) => (
              <button key={n} className="chip" onClick={() => addSpice(n)}>+ {n}</button>
            ))}
          </div>
        )}
        {spiceRows.length > 0 && (
          <ul className="spice-list">
            {spiceRows.map(([name, st]) => (
              <li key={name} className={st === 'alle' ? 'empty' : ''}>
                <span className="item-name">{name}</span>
                <span className="spice-seg" role="group" aria-label={`Status ${name}`}>
                  <button className={st === 'da' ? 'on' : ''} aria-pressed={st === 'da'} onClick={() => onSpice?.(name, 'da')}>da</button>
                  <button className={st === 'alle' ? 'on warn' : ''} aria-pressed={st === 'alle'} onClick={() => onSpice?.(name, 'alle')}>alle</button>
                </span>
                <button className="icon-btn tiny" onClick={() => onSpice?.(name, null)} aria-label={`${name} nicht mehr führen`}>✕</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {rest.length > 0 && (
        <section className="shop-section covered">
          <h3>Bleibt nach deinem Wochenplan übrig</h3>
          <ul>
            {rest.map(([name, v]) => (
              <li key={name}>
                <span className="item-name">{name}<small className="exp">{expiryText(daysUntil(v.expires, today))}</small></span>
                <span className="item-amt">{formatAmount(v.amount, v.unit)}</span>
              </li>
            ))}
          </ul>
          <p className="muted small pad">Diese Reste bevorzugt die App beim Wischen der übrigen Tage.</p>
        </section>
      )}
      <p className="muted small">
        Was du auf der Einkaufsliste abhakst, landet hier. Gekochte Gerichte werden am Folgetag automatisch abgezogen.
        Beim Wischen kommen Gerichte zuerst, die deinen Vorrat aufbrauchen.
      </p>
    </div>
  )

  /** Kachel eines Postens, angetippt mit Bearbeitungsfeld darunter (volle Breite) */
  function lotTile(l: PantryLot) {
    const d = daysUntil(l.expires, today)
    const key = stapleKey(l.name)
    const hint = isQtyStaple(l.name) && hints[key] && pantry.find((x) => stapleKey(x.name) === key)?.id === l.id ? hints[key] : undefined
    const yields = PRODUCTS[l.name]?.yields
    const eat = onEat ? eatInfo(l) : undefined
    const stText = storeText(l)
    const on = openLot === l.id
    const tone = d <= 1 ? 'urgent' : d <= 3 ? 'soon' : ''
    return (
      <Fragment key={l.id}>
        <button className={`lot-tile ${tone} ${on ? 'on' : ''}`} aria-expanded={on} onClick={() => setOpenLot(on ? null : l.id)}>
          <IngredientImage name={l.name} cat={sectionOf(l)} size={48} />
          <b>{l.name}</b>
          <small>{formatAmount(l.amount, l.unit)}</small>
          <small className="exp">{l.store === 'frozen' ? 'eingefroren' : expiryText(d)}</small>
          {hint?.low && <small className="exp low">wird knapp</small>}
        </button>
        {on && (
          <div className={`lot ${tone} ${eat ? 'bake' : ''}`}>
            <span className="item-name">
              {l.name}
              <small className="exp">{stText ? `${stText} · ` : ''}{yields ? `${roughAmount(l.amount, l.unit)} übrig · ` : ''}{expiryText(d)}</small>
                      {hint && <small className={`exp ${hint.low ? 'low' : ''}`}>{key === l.name ? l.name : key} {hint.text}</small>}
            </span>
                      {onStore && canStore(l.name) && <StoreChoice compact name={l.name} value={storeOf(l)} onPick={(st) => onStore(l.id, st)} />}
                      {onThaw && l.store === 'frozen' && (
                        <button className="chip thaw-btn" onClick={() => onThaw(l.id)} aria-label={`aufgetaut: ${l.name}`}>
                          aufgetaut
                        </button>
                      )}
                      {eat && (
                        <button className="chip eat-btn" onClick={() => onEat!(l.id)} aria-label={`${eat.label}: ${l.name}`}>
                          {eat.label}
                        </button>
                      )}
                    <span className="lot-amt">
                      <input
                        inputMode="decimal"
                        aria-label={`Menge ${l.name}`}
                        value={String(Math.round(l.amount * 10) / 10).replace('.', ',')}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value.replace(',', '.'))
                          if (!isNaN(v)) update(l.id, { amount: v })
                        }}
                      />
                      <span>{l.unit}</span>
                    </span>
                    <input
                      type="date"
                      className="lot-date"
                      aria-label={`Haltbar bis ${l.name}`}
                      value={l.expires}
                      onChange={(e) => e.target.value && update(l.id, { expires: e.target.value })}
                    />
                    <button className="btn ghost lot-del" onClick={() => onChange(pantry.filter((x) => x.id !== l.id))} aria-label="Verbraucht / entfernen">
                      <Icon name="trash" size={18} /> Entfernen
                    </button>
          </div>
        )}
      </Fragment>
    )
  }
}
