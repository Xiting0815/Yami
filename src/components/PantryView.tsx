import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { CATALOG, SHOP_ALIAS } from '../data/catalog'
import { PRODUCTS } from '../data/products'
import { SHOP_LABEL, SHOP_ORDER, type CustomIngredient } from '../types'
import { searchIngredients, titleCase } from '../customIngredients'
import type { Learned } from '../categoryGuess'
import { findInPantry } from '../pantrySearch'
import { formatAmount } from '../shopping'
import { type LotStore, type PantryLot, type StorePrefs, daysUntil, storeOf, storeText, storesFor } from '../kitchen'
import { PantryAddForm } from './PantryAddForm'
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
  /** Posten von Hand eingetragen; `created`: dabei neu angelegte Zutat */
  onAdd: (lot: PantryLot, created?: CustomIngredient) => void
  /** zuletzt eingetragene Menge je Zutat (gelernt) */
  amounts?: Record<string, number>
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

/** alle Zutaten mit Produktdaten (auch selbst angelegte) – zur Laufzeit, weil eigene Zutaten dazukommen */
const trackedNames = () =>
  Object.keys(PRODUCTS)
    .filter((n) => CATALOG[n] && !isSpice(n) && !isBrothBase(n))
    .sort((a, b) => a.localeCompare(b, 'de'))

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

export function PantryView({ pantry, leftovers, today, hints = {}, spices = {}, onSpice, onChange, onAdd, amounts = {}, onCook, onEat, onStore, onThaw, storePrefs, learnedCats = [] }: Props) {
  const [query, setQuery] = useState('')
  const [spiceQuery, setSpiceQuery] = useState('')
  /** Formular: Menge und Lagerung der gewählten Zutat */
  const [adding, setAdding] = useState<{ name: string; isNew: boolean } | null>(null)
  const sorted = useMemo(() => [...pantry].sort((a, b) => a.expires.localeCompare(b.expires)), [pantry])
  const cold = sorted.filter((l) => l.store !== 'frozen')
  /** angetippte Kachel: Menge, Haltbarkeit, Lagerung und Entfernen klappen darunter auf */
  const [openLot, setOpenLot] = useState<string | null>(null)
  /** aus der Suche geöffnet: zur Kachel bzw. zum Gewürz scrollen */
  const [jump, setJump] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!jump) return
    root.current?.querySelector(`[data-jump="${CSS.escape(jump)}"]`)?.scrollIntoView({ block: 'center' })
    setJump(null)
  }, [jump])
  /** Formular offen oder gerade eingetragen: Suche und Formular gehören oben ins Bild (der Fokus allein verschiebt die Seite) */
  const searchInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (adding) window.scrollTo(0, 0)
  }, [adding])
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
  const found = adding ? null : findInPantry(query, pantry, spices)
  const typedName = titleCase(query)
  const aliasOf = SHOP_ALIAS[typedName] && isStaple(typedName) ? SHOP_ALIAS[typedName] : undefined
  /** anlegen geht auch, wenn es Ähnliches gibt („Rinderhack vom Metzger“), nur nicht doppelt */
  const canCreate = q.length >= 3 && !CATALOG[typedName] && !aliasOf
  const spiceRows = Object.entries(spices).sort((a, b) => Number(b[1] === 'alle') - Number(a[1] === 'alle') || a[0].localeCompare(b[0], 'de'))
  const commonLeft = COMMON_SPICES.filter((n) => !spices[n])

  function addSpice(name: string) {
    onSpice?.(name, 'da')
    setQuery('')
    setSpiceQuery('')
  }

  function openFound(key: string, lotId?: string) {
    setQuery('')
    if (lotId) setOpenLot(lotId)
    setJump(key)
  }

  function update(id: string, patch: Partial<PantryLot>) {
    onChange(pantry.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  }

  return (
    <div className="pantry" ref={root}>
      <div className="search-box pantry-search">
        <Icon name="search" size={20} />
        <input
          ref={searchInput}
          className="search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setAdding(null)
          }}
          placeholder="Vorrat durchsuchen oder eintragen"
          aria-label="Vorrat durchsuchen oder Zutat eintragen"
        />
      </div>
      {found && (
        <div className="pantry-found">
          <h3>Im Vorrat</h3>
          {found.lots.map(foundLot)}
          {found.spices.map(([n, st]) => (
            <button key={n} onClick={() => openFound(`spice:${n}`)}>
              <span className="found-name">{n}<small>Gewürz</small></span>
              <b>{st}</b>
            </button>
          ))}
          {!found.lots.length && !found.spices.length && <p className="muted pad">„{query.trim()}“ ist nicht im Vorrat.</p>}
          {found.similar.length > 0 && <><h3>Ähnliches im Vorrat</h3>{found.similar.map(foundLot)}</>}
          {found.section && <><h3>Aus „{found.section.label}“</h3>{found.section.lots.map(foundLot)}</>}
          {(suggestions.length > 0 || spiceSuggestions.length > 0 || canCreate || aliasOf) && <h3>Neu eintragen</h3>}
          {suggestions.map((n) => (
            <button key={n} onClick={() => setAdding({ name: n, isNew: false })}>
              <IngredientImage name={n} size={36} />
              <span className="found-name">{n}</span>
              <Icon name="plus" size={20} />
            </button>
          ))}
          {spiceSuggestions.map((n) => (
            <button key={n} onClick={() => addSpice(n)}>
              <span className="found-name">{n}<small>Gewürz</small></span>
              <Icon name="plus" size={20} />
            </button>
          ))}
          {aliasOf && <p className="muted small pad">„{typedName}“ zählt unter „{aliasOf}“.</p>}
          {canCreate && (
            <button className="new-ing" onClick={() => setAdding({ name: typedName, isNew: true })}>„{typedName}“ als neue Zutat anlegen</button>
          )}
        </div>
      )}

      {adding && (
        <PantryAddForm
          key={adding.name}
          {...adding}
          today={today}
          have={pantry.filter((l) => l.name === adding.name)}
          lastAmount={amounts[adding.name]}
          storePrefs={storePrefs}
          learnedCats={learnedCats}
          onAdd={(lot, created) => {
            onAdd(lot, created)
            setAdding(null)
            setQuery('')
            // gleich weiter mit dem nächsten Posten
            searchInput.current?.focus({ preventScroll: true })
            window.scrollTo(0, 0)
          }}
          onClose={() => setAdding(null)}
        />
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
              <li key={name} data-jump={`spice:${name}`} className={st === 'alle' ? 'empty' : ''}>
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

  /** Treffer der Suche: Menge und Haltbarkeit, antippen öffnet die Kachel */
  function foundLot(l: PantryLot) {
    return (
      <button key={l.id} onClick={() => openFound(l.id, l.id)}>
        <IngredientImage name={l.name} cat={sectionOf(l)} size={36} />
        <span className="found-name">{l.name}<small>{l.store === 'frozen' ? 'Gefrierfach' : expiryText(daysUntil(l.expires, today))}</small></span>
        <b>{formatAmount(l.amount, l.unit)}</b>
      </button>
    )
  }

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
        <button className={`lot-tile ${tone} ${on ? 'on' : ''}`} data-jump={l.id} aria-expanded={on} onClick={() => setOpenLot(on ? null : l.id)}>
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
                      {onStore && storesFor(l.name).length > 0 && <StoreChoice compact stores={storesFor(l.name)} name={l.name} value={storeOf(l)} onPick={(st) => onStore(l.id, st)} />}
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
