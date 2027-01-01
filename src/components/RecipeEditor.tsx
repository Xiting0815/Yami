import { Icon } from './Icon'
import { useEffect, useId, useRef, useState } from 'react'
import { CATALOG } from '../data/catalog'
import { CAT_DEFAULTS, baseUnitOf } from '../data/custom-registry'
import { UNITS } from '../data/define'
import { PRODUCTS } from '../data/products'
import { type WeightQuestion, ingredientText, parseIngredientText, searchIngredients, titleCase, unitWorks, weightQuestion, CONFIDENT } from '../customIngredients'
import { validGrams } from '../data/learned-weights'
import { guessCategory, guessHint, type Learned } from '../categoryGuess'
import { shrinkDataUrl, shrinkImage } from '../imageResize'
import type { ImportPrefill } from '../recipeImport'
import { activeLearnedGrams, canonical, uid } from '../kitchen'
import { OWN_SIDE_PREFIX } from '../data/beilagen'
import { type Owner, buildMarks, expandSteps, moveOwners, newStepMemory, ownersOfRows, ownersOfSteps, parseSteps, toSideRecipe } from '../sideEdit'
import { Sheet } from './Sheet'
import { type SideDraft, SideEditor } from './SideEditor'
import {
  BREAKFAST_LABEL, CUISINE_ICON, CUISINE_LABEL, INGREDIENT_CATS, SHOP_ICON, SHOP_LABEL, SIDE_SLOTS, SOURCE_LABEL, TYPE_LABEL,
  type BreakfastType, type Cuisine, type CustomIngredient, type CustomRecipe, type DishType, type ShopCat, type SideRecipe,
} from '../types'

interface Row {
  id: string
  /** Text, wie er eingefügt wurde (zur Orientierung) */
  raw: string
  amount: string
  unit: string
  match: string | null
  /** Treffer ist nicht ganz sicher */
  guess: boolean
  alts: string[]
  ignore?: boolean
  /** gehört zu dieser Beilage (`SideDraft.key`), sonst zum Hauptgericht */
  side?: Owner
  /** Auswahlfeld offen */
  picking: boolean
  /** gelerntes Gewicht gerade ändern */
  reweigh?: boolean
  q: string
  /** Formular „Als neue Zutat anlegen“ */
  create: null | {
    name: string
    cat: ShopCat
    kcal: string
    protein: string
    grams: string
    /** Abschnitt von Hand gewählt – dann nicht mehr nach dem Namen umstellen */
    catChosen?: boolean
    /** Hinweis, woher der Vorschlag kommt */
    hint?: string
  }
}

const num = (s: string): number | null => {
  const t = s.trim().replace(',', '.')
  if (!t) return null
  const v = Number(t)
  return Number.isFinite(v) && v >= 0 ? v : NaN
}
const fmt = (v: number | null) => (v == null ? '' : String(Math.round(v * 100) / 100).replace('.', ','))

function rowFrom(l: ReturnType<typeof parseIngredientText>[number]): Row {
  return {
    id: uid(),
    raw: l.raw,
    amount: fmt(l.amount),
    unit: l.amount == null ? '' : l.unit,
    match: l.match ?? null,
    guess: !!l.match && l.confidence < CONFIDENT,
    alts: l.alternatives,
    ignore: l.ignore,
    picking: !l.match && !l.ignore,
    q: l.text,
    create: null,
  }
}

/** „Wie viel wiegt 1 Stk Drachenfrucht ungefähr?“ – mit Vorschlag; nach „Übernehmen“ lässt sich die Zeile umrechnen */
function WeightAsk({ name, ask, onConfirm, onCancel }: { name: string; ask: WeightQuestion; onConfirm: (grams: number) => void; onCancel?: () => void }) {
  const [value, setValue] = useState(fmt(ask.suggestion))
  const id = useId()
  const grams = num(value)
  const ok = validGrams(grams)
  const liquid = ask.measure === 'ml'
  return (
    <div className="ed-weight">
      <label htmlFor={id}>{liquid ? `Wie viel ml sind 1 ${ask.unit} ${name} ungefähr?` : `Wie viel wiegt 1 ${ask.unit} ${name} ungefähr?`}</label>
      <div className="ed-weight-line">
        <input id={id} className="ed-input ed-amt" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!ok} />
        <span>{ask.measure}</span>
        {onCancel && (
          <button className="btn ghost" onClick={onCancel}>
            Abbrechen
          </button>
        )}
        <button className="btn primary grow" disabled={!ok} onClick={() => ok && onConfirm(grams)}>
          Übernehmen
        </button>
      </div>
      <p className="muted small">{ok ? 'Ein grober Wert reicht. Gusto merkt ihn sich für alle Rezepte.' : 'Bitte eine Zahl über 0 bis 5000 eingeben.'}</p>
    </div>
  )
}

/** eigene Beilagen, die mit dem Rezept gespeichert bzw. nicht mehr angeboten werden */
export interface SideChanges {
  save: SideRecipe[]
  drop: string[]
}

/** Anfangszustand: Zutaten, Schritte und Beilagen aus dem gespeicherten Rezept oder dem Import */
function startDraft(initial: CustomRecipe | undefined, prefill: ImportPrefill | undefined, shared: ReadonlySet<string>) {
  if (!initial) {
    const found = prefill?.sides ?? []
    const sides: SideDraft[] = found.map((s) => ({ key: uid(), slot: s.slot, title: s.title, share: false }))
    const ownerIn = (key: 'ingredients' | 'steps', i: number): Owner => sides[found.findIndex((s) => s[key].includes(i))]?.key
    const steps = expandSteps(prefill?.steps ?? [])
    return {
      sides,
      rows: (prefill?.lines ?? []).map((l, i): Row => ({ ...rowFrom(l), side: ownerIn('ingredients', i) })),
      steps: steps.map((x) => x.text),
      owners: steps.map((x) => ownerIn('steps', x.from)),
    }
  }
  const marks = initial.sideMarks ?? []
  const sides: SideDraft[] = marks.map((m) => ({ key: uid(), slot: m.slot, title: m.label ?? '', share: !!m.is && shared.has(m.is), is: m.is }))
  const keyOf = (i: number | undefined): Owner => (i == null ? undefined : sides[i].key)
  const rowOwners = ownersOfRows(marks, initial.ingredients)
  const stepOwners = ownersOfSteps(marks, initial.steps.length)
  const steps = expandSteps(initial.steps)
  return {
    sides,
    rows: initial.ingredients.map((i, k): Row => ({
      id: uid(), raw: ingredientText(i), amount: fmt(i.amount), unit: i.unit, match: i.name, guess: false, alts: [], picking: false, q: '', create: null, side: keyOf(rowOwners[k]),
    })),
    steps: steps.map((x) => x.text),
    owners: steps.map((x) => keyOf(stepOwners[x.from])),
  }
}

interface Props {
  /** vorhandenes Rezept bearbeiten; ohne = neues */
  initial?: CustomRecipe
  /** aus dem Rezept-Import vorausgefüllt (neues Rezept, gespeichert wird erst auf Knopfdruck) */
  prefill?: ImportPrefill
  defaultMeal: CustomRecipe['meal']
  /** `samePhoto` = am Foto nichts geändert (es kann beim Öffnen gefehlt haben) */
  onSave: (r: Omit<CustomRecipe, 'id' | 'created'> & { id?: string }, sides: SideChanges, samePhoto: boolean) => void
  onCreateIngredient: (c: CustomIngredient) => void
  /** bestätigtes Gewicht von 1 Einheit (g bzw. ml) – gilt danach für alle Rezepte */
  onLearnWeight: (name: string, unit: string, grams: number) => void
  /** eigene Zutaten mit ihrem Abschnitt – daraus lernt der Vorschlag für neue Zutaten (src/categoryGuess.ts) */
  learnedCats?: readonly Learned[]
  /** eigene Beilagen, die schon für andere Gerichte zur Wahl stehen */
  ownSides?: readonly SideRecipe[]
  onClose: () => void
}

/** übliche Portionen, solange keine eingetragen sind */
const SERVINGS: Record<CustomRecipe['meal'], number> = { dinner: 2, breakfast: 1, dessert: 4 }

export function RecipeEditor({ initial, prefill, defaultMeal, onSave, onCreateIngredient, onLearnWeight, learnedCats = [], ownSides = [], onClose }: Props) {
  const [title, setTitle] = useState(initial?.title ?? prefill?.title ?? '')
  const [meal, setMeal] = useState<CustomRecipe['meal']>(initial?.meal ?? prefill?.meal ?? defaultMeal)
  const [cuisine, setCuisine] = useState<Cuisine>(initial?.cuisine ?? prefill?.cuisine ?? 'de')
  const [type, setType] = useState<DishType>(initial?.type ?? prefill?.type ?? 'haupt')
  const [bType, setBType] = useState<BreakfastType>(initial?.breakfast?.type ?? 'herzhaft')
  const [fridgeDays, setFridgeDays] = useState(String(initial?.breakfast?.fridgeDays ?? 3))
  const [freezer, setFreezer] = useState(initial?.breakfast?.freezer ?? false)
  const [container, setContainer] = useState(initial?.breakfast?.container ?? 'Glas')
  const [morning, setMorning] = useState(initial?.breakfast?.morning ?? '')
  const [time, setTime] = useState(String(initial?.time ?? prefill?.time ?? 30))
  const [servings, setServings] = useState(String(initial?.servings ?? prefill?.servings ?? SERVINGS[defaultMeal]))
  const servingsTouched = useRef(!!initial || !!prefill)
  const source = initial?.source ?? prefill?.source
  const [paste, setPaste] = useState('')
  const [start] = useState(() => startDraft(initial, prefill, new Set(ownSides.map((s) => s.id))))
  const [rows, setRows] = useState<Row[]>(start.rows)
  const [stepsText, setStepsText] = useState(start.steps.join('\n'))
  const [sides, setSides] = useState<SideDraft[]>(start.sides)
  /** je Schritt aus `parseSteps(stepsText)`, zu welcher Beilage er gehört */
  const [owners, setOwners] = useState<Owner[]>(start.owners)
  const [unsure, setUnsure] = useState<string[]>([])
  /** ausgeschnittene und bearbeitete Schritte, siehe `moveOwners` */
  const stepMemory = useRef(newStepMemory())
  const [image, setImage] = useState<string | undefined>(initial?.image ?? prefill?.image)
  const [imgError, setImgError] = useState('')

  // Vorschaubild aus dem Import wie ein eigenes Foto verkleinern (Platz im Speicher); klappt das nicht, bleibt es, wie es ist
  const [startImage] = useState(initial?.image)
  const prefillImage = !initial ? prefill?.image : undefined
  useEffect(() => {
    if (!prefillImage) return
    let alive = true
    shrinkDataUrl(prefillImage)
      .then((small) => alive && setImage((cur) => (cur === prefillImage ? small : cur)))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [prefillImage])


  const patch = (id: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)))
  // in dieser Sitzung neu angelegte Zutaten zählen sofort mit (zwei Garnelen-Zeilen im selben Rezept)
  const [createdHere, setCreatedHere] = useState<Learned[]>([])

  /** Formular „neue Zutat“: Abschnitt nach dem Namen vorschlagen (gelernt → Stichwort → ähnlich), sonst Obst & Gemüse */
  function createFor(name: string, prev?: Row['create']): NonNullable<Row['create']> {
    if (prev?.catChosen) return { ...prev, name }
    const g = guessCategory(name, [...learnedCats, ...createdHere])
    const cat = g?.cat ?? prev?.cat ?? 'gemuese'
    const d = CAT_DEFAULTS[cat]
    return { grams: '100', ...prev, name, cat, kcal: String(d.kcal), protein: String(d.protein), hint: guessHint(g) }
  }

  function addPasted() {
    const parsed = parseIngredientText(paste)
    if (!parsed.length) return
    setRows((rs) => [...rs, ...parsed.map(rowFrom)])
    setPaste('')
  }

  function chooseMatch(row: Row, name: string) {
    patch(row.id, { match: name, guess: false, picking: false, create: null })
  }

  function createIngredient(row: Row) {
    const c = row.create
    if (!c) return
    const name = c.name.trim()
    if (!name) return
    if (!CATALOG[name]) {
      const unit = baseUnitOf(row.unit)
      const ci: CustomIngredient = {
        name,
        cat: c.cat,
        kcal: Math.max(0, num(c.kcal) || 0),
        protein: Math.max(0, num(c.protein) || 0),
        unit,
        gramsPerPiece: unit === 'Stk' ? Math.max(1, num(c.grams) || 100) : undefined,
      }
      onCreateIngredient(ci)
      setCreatedHere((xs) => [...xs, { name, cat: c.cat }])
    }
    patch(row.id, { match: name, guess: false, picking: false, create: null })
  }

  const amountOf = (r: Row) => num(r.amount)
  const rowOk = (r: Row) => !!r.ignore || (!!r.match && !!CATALOG[r.match] && !Number.isNaN(amountOf(r)) && (amountOf(r) == null || unitWorks(r.match, r.unit)))
  const live = rows.filter((r) => !r.ignore && r.match && CATALOG[r.match])
  const ingredients = live.filter(rowOk).map((r) => ({ name: r.match!, amount: amountOf(r), unit: amountOf(r) == null ? '' : r.unit }))
  const srv = Math.max(1, Math.round(Number(servings) || 1))
  /** nur das Gewicht der Einheit fehlt noch */
  const needsWeight = (r: Row) => !r.ignore && !!r.match && !!CATALOG[r.match] && amountOf(r) != null && !Number.isNaN(amountOf(r)) && !!weightQuestion(r.match, r.unit)
  const notOk = rows.filter((r) => !rowOk(r))
  const weights = notOk.filter(needsWeight).length
  const open = notOk.length - weights
  const steps = parseSteps(stepsText)

  /** Schritte-Text geändert: die Zuordnung zu den Beilagen wandert mit */
  function changeSteps(text: string) {
    const next = parseSteps(text)
    const moved = moveOwners(steps, owners, next, stepMemory.current)
    setStepsText(text)
    setOwners(moved.owners)
    setUnsure((old) => [...new Set([...old.filter((t) => next.includes(t)), ...moved.unsure])])
  }

  function addSide(): string {
    const key = uid()
    setSides([...sides, { key, slot: SIDE_SLOTS.find((s) => sides.every((x) => x.slot !== s))!, title: '', share: false }])
    return key
  }

  function removeSide(key: string) {
    setSides(sides.filter((s) => s.key !== key))
    setRows((rs) => rs.map((r) => (r.side === key ? { ...r, side: undefined } : r)))
    setOwners(owners.map((o) => (o === key ? undefined : o)))
    stepMemory.current = newStepMemory()
    if (sides.length === 1) setUnsure([])
  }

  const missing: string[] = []
  if (!title.trim()) missing.push('Titel')
  if (!ingredients.length && !notOk.length) missing.push('Zutaten')
  if (open) missing.push(open === 1 ? '1 Zutat zuordnen' : `${open} Zutaten zuordnen`)
  if (weights) missing.push(weights === 1 ? '1 Gewicht bestätigen' : `${weights} Gewichte bestätigen`)
  if (!steps.length) missing.push('Schritte')
  if (meal === 'dinner' && sides.length) {
    const used = rows.filter((r) => !r.ignore)
    for (const s of sides) {
      const name = s.title.trim()
      if (!name) missing.push('Name der Beilage')
      if (used.length && !used.some((r) => r.side === s.key)) missing.push(name ? `Zutaten für ${name} antippen` : 'Zutaten der Beilage antippen')
    }
    if (used.length && used.every((r) => r.side)) missing.push('mindestens 1 Zutat fürs Hauptgericht')
    if (steps.length && owners.every((o) => o)) missing.push('mindestens 1 Schritt fürs Hauptgericht')
  }
  const canSave = missing.length === 0

  /** Einteilung fürs Speichern, dazu die Beilagen für andere Gerichte */
  function sidesToSave() {
    const changes: SideChanges = { save: [], drop: [] }
    if (meal !== 'dinner') return { marks: [], changes }
    const minutes = Math.max(1, Math.round(Number(time) || 30))
    const known = (id: string | undefined) => ownSides.some((s) => s.id === id)
    const ingOwners = live.map((r) => r.side)
    const heads = sides.map((s) => {
      if (s.share) {
        const id = s.is ?? `${OWN_SIDE_PREFIX}${uid()}`
        changes.save.push(toSideRecipe(id, s, { servings: srv, time: minutes }, ingredients.filter((_, i) => ingOwners[i] === s.key), steps.filter((_, i) => owners[i] === s.key)))
        return { ...s, is: id }
      }
      if (s.is && known(s.is)) {
        changes.drop.push(s.is)
        return { ...s, is: undefined }
      }
      return s
    })
    return { marks: buildMarks(heads, ingredients, ingOwners, owners), changes }
  }

  function save() {
    if (!canSave) return
    const { marks, changes } = sidesToSave()
    onSave({
      id: initial?.id,
      title: title.trim(),
      meal,
      cuisine: meal === 'breakfast' ? 'de' : cuisine,
      type: meal === 'dinner' ? type : 'haupt',
      time: Math.max(1, Math.round(Number(time) || 30)),
      servings: srv,
      ingredients,
      steps,
      image,
      ...(source ? { source } : {}),
      ...(marks.length ? { sideMarks: marks } : {}),
      breakfast:
        meal === 'breakfast'
          ? {
              type: bType,
              fridgeDays: Math.max(1, Math.round(Number(fridgeDays) || 3)),
              freezer,
              container: container.trim() || 'Glas',
              morning: morning.trim(),
            }
          : undefined,
    }, changes, image === startImage)
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return
    setImgError('')
    try {
      setImage(await shrinkImage(file))
    } catch (e) {
      setImgError(e instanceof Error ? e.message : 'Das Foto konnte nicht verwendet werden.')
    }
  }

  return (
    <Sheet label={initial ? 'Rezept bearbeiten' : prefill ? 'Importiertes Rezept' : 'Eigenes Rezept'} className="editor" onClose={onClose}>
      <button className="sheet-close dark" onClick={onClose} aria-label="Schließen"><Icon name="close" /></button>
      <div className="sheet-body">
        <h2>{initial ? 'Rezept bearbeiten' : prefill ? 'Importiertes Rezept' : 'Eigenes Rezept'}</h2>
        {prefill && !initial && (
          <p className="muted small">Bitte prüfen: Zutaten zuordnen, Angaben anpassen, dann speichern.</p>
        )}
        {prefill?.kindNote && !initial && <p className="ed-warn">{prefill.kindNote}</p>}
        {source && (
          <p className="muted small ed-source">
            Quelle: {SOURCE_LABEL[source.kind]}
            {source.url && (
              <>
                {' · '}
                <a href={source.url} target="_blank" rel="noreferrer noopener">Original ansehen</a>
              </>
            )}
          </p>
        )}

        <label className="ed-label" htmlFor="ed-title">Titel</label>
        <input id="ed-title" className="ed-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Omas Gulasch" maxLength={120} />

        <div className="ed-label">Mahlzeit</div>
        <div className="segmented six">
          <button
            className={meal === 'dinner' ? 'on' : ''} aria-pressed={meal === 'dinner'}
            onClick={() => {
              setMeal('dinner')
              if (!servingsTouched.current) setServings('2')
            }}
          >
            Abendessen
          </button>
          <button
            className={meal === 'breakfast' ? 'on' : ''} aria-pressed={meal === 'breakfast'}
            onClick={() => {
              setMeal('breakfast')
              if (!servingsTouched.current) setServings('1')
            }}
          >
            Frühstück
          </button>
          <button
            className={meal === 'dessert' ? 'on' : ''} aria-pressed={meal === 'dessert'}
            onClick={() => {
              setMeal('dessert')
              if (!servingsTouched.current) setServings('4')
            }}
          >
            Nachspeise
          </button>
        </div>
        {meal === 'dessert' && <p className="muted small">Steht unter „🍮 Nachspeisen“ und kommt zusätzlich zum Abendessen. Die Zutaten landen auf der Einkaufsliste, sobald du sie für einen Tag einplanst.</p>}

        {meal !== 'breakfast' ? (
          <>
            <div className="ed-label">Küche</div>
            <div className="ed-chips">
              {(Object.keys(CUISINE_LABEL) as Cuisine[]).map((c) => (
                <button key={c} className={`chip ${cuisine === c ? 'on' : ''}`} aria-pressed={cuisine === c} onClick={() => setCuisine(c)}>
                  {CUISINE_ICON[c]} {CUISINE_LABEL[c]}
                </button>
              ))}
            </div>
            {meal === 'dinner' && <>
            <div className="ed-label">Art</div>
            <div className="ed-chips">
              {(Object.keys(TYPE_LABEL) as DishType[]).map((t) => (
                <button key={t} className={`chip ${type === t ? 'on' : ''}`} aria-pressed={type === t} onClick={() => setType(t)}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
            </>}
          </>
        ) : (
          <>
            <div className="ed-label">Frühstückstyp</div>
            <div className="ed-chips">
              {(Object.keys(BREAKFAST_LABEL) as BreakfastType[]).map((t) => (
                <button key={t} className={`chip ${bType === t ? 'on' : ''}`} aria-pressed={bType === t} onClick={() => setBType(t)}>
                  {BREAKFAST_LABEL[t]}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="ed-grid">
          <label>
            Zeit (Min.)
            <input className="ed-input" inputMode="numeric" value={time} onChange={(e) => setTime(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label>
            Portionen
            <input
              className="ed-input"
              inputMode="numeric"
              value={servings}
              onChange={(e) => {
                servingsTouched.current = true
                setServings(e.target.value.replace(/\D/g, ''))
              }}
            />
          </label>
          {meal === 'breakfast' && (
            <>
              <label>
                Haltbar (Tage)
                <input className="ed-input" inputMode="numeric" value={fridgeDays} onChange={(e) => setFridgeDays(e.target.value.replace(/\D/g, ''))} />
              </label>
              <label>
                Behälter
                <input className="ed-input" value={container} onChange={(e) => setContainer(e.target.value)} placeholder="Glas" />
              </label>
            </>
          )}
        </div>
        {meal === 'breakfast' && (
          <>
            <div className="ed-chips">
              <button className={`chip ${freezer ? 'on' : ''}`} aria-pressed={freezer} onClick={() => setFreezer(!freezer)}>
                Einfrierbar
              </button>
            </div>
            <label className="ed-label" htmlFor="ed-morning">Morgens / auf der Arbeit</label>
            <input id="ed-morning" className="ed-input" value={morning} onChange={(e) => setMorning(e.target.value)} placeholder="z. B. 90 Sek. in der Mikrowelle erwärmen" />
          </>
        )}

        <div className="ed-label">Foto (optional)</div>
        <div className="ed-photo">
          {image ? <img src={image} alt="Rezeptfoto" /> : <div className="ed-photo-empty">📷</div>}
          <div className="ed-photo-btns">
            <label className="btn ghost">
              Aufnehmen
              <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            <label className="btn ghost">
              Galerie
              <input type="file" accept="image/*" hidden onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {image && (
              <button className="btn ghost" onClick={() => setImage(undefined)}>
                Entfernen
              </button>
            )}
          </div>
        </div>
        {imgError && <p className="ed-warn">{imgError}</p>}

        <h3>Zutaten</h3>
        <label className="ed-label" htmlFor="ed-paste">Zutaten einfügen</label>
        <textarea
          id="ed-paste"
          className="ed-input ed-text"
          rows={4}
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder={'400 g Hackfleisch, 2 Zwiebeln, 1 EL Tomatenmark …\noder eine Zutat pro Zeile'}
        />
        <button className="btn ghost wide" disabled={!paste.trim()} onClick={addPasted}>
          Zutaten erkennen
        </button>

        {rows.length > 0 && (
          <ul className="ed-rows">
            {rows.map((r) => {
              const ok = rowOk(r)
              const known = !!r.match && !!CATALOG[r.match]
              const counted = known && amountOf(r) != null && !Number.isNaN(amountOf(r))
              const unitBad = counted && !unitWorks(r.match!, r.unit)
              const learned = counted ? activeLearnedGrams(r.match!, r.unit) : undefined
              const measure = known && PRODUCTS[canonical(r.match!)]?.unit === 'ml' ? 'ml' : 'g'
              const ask = unitBad ? weightQuestion(r.match!, r.unit) : r.reweigh && learned != null ? { unit: r.unit, measure, suggestion: learned } as const : null
              const results = r.picking ? (r.q.trim() ? searchIngredients(r.q) : r.alts) : []
              return (
                <li key={r.id} className={`ed-row ${r.ignore ? 'ign' : !known ? 'bad' : unitBad || r.guess ? 'warn' : 'good'}`}>
                  <div className="ed-row-head">
                    <span className="ed-raw">{r.raw}</span>
                    <button className="icon-btn tiny" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} aria-label={`${r.raw} entfernen`}>
                      ✕
                    </button>
                  </div>
                  {r.ignore ? (
                    <div className="ed-status">Wasser – kommt nicht auf die Einkaufsliste</div>
                  ) : (
                    <>
                      <div className="ed-line">
                        <input
                          className="ed-input ed-amt"
                          inputMode="decimal"
                          value={r.amount}
                          onChange={(e) => patch(r.id, { amount: e.target.value })}
                          placeholder="Menge"
                          aria-label="Menge"
                        />
                        <select className="ed-input ed-unit" value={r.unit} onChange={(e) => patch(r.id, { unit: e.target.value })} aria-label="Einheit">
                          <option value="">–</option>
                          {UNITS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                        <span className="ed-arrow">→</span>
                        <button className="ed-match" onClick={() => patch(r.id, { picking: !r.picking, q: r.picking ? r.q : r.match ? '' : r.q })}>
                          {known ? r.match : 'Zutat wählen'}
                          <i>{ok && !r.guess ? ' ✓' : ' ▾'}</i>
                        </button>
                      </div>
                      {!known && <div className="ed-status bad">Unbekannt – bitte zuordnen</div>}
                      {known && r.guess && <div className="ed-status warn">Bitte prüfen – ist das richtig?</div>}
                      {ask && (
                        <WeightAsk
                          key={`${r.match}|${ask.unit}`}
                          name={r.match!}
                          ask={ask}
                          onConfirm={(g) => {
                            onLearnWeight(r.match!, ask.unit, g)
                            patch(r.id, { reweigh: false })
                          }}
                          onCancel={unitBad ? undefined : () => patch(r.id, { reweigh: false })}
                        />
                      )}
                      {unitBad && !ask && <div className="ed-status warn">„{r.unit}“ lässt sich für {r.match} nicht umrechnen. Bitte eine andere Einheit wählen.</div>}
                      {!ask && learned != null && (
                        <button className="ed-learned" onClick={() => patch(r.id, { reweigh: true })}>
                          1 {r.unit} ≈ {fmt(learned)} {measure} · <u>ändern</u>
                        </button>
                      )}
                      {Number.isNaN(amountOf(r)) && <div className="ed-status warn">Menge ist keine Zahl.</div>}

                      {r.picking && (
                        <div className="ed-pick">
                          <input
                            className="ed-input"
                            value={r.q}
                            onChange={(e) => patch(r.id, { q: e.target.value })}
                            placeholder="Zutat suchen …"
                            aria-label="Zutat suchen"
                          />
                          <div className="ed-results">
                            {results.map((n) => (
                              <button key={n} className="chip" onClick={() => chooseMatch(r, n)}>
                                {n}
                              </button>
                            ))}
                            {!results.length && r.q.trim() && <span className="muted small">Nichts Passendes im Katalog.</span>}
                          </div>
                          {!r.create && (
                            <button
                              className="btn ghost wide"
                              onClick={() => patch(r.id, { create: createFor(titleCase(r.q.trim() || r.raw.replace(/^[\d.,/½¼¾\s]+\S*\s/, ''))) })}
                            >
                              Als neue Zutat anlegen
                            </button>
                          )}
                          {r.create && (
                            <div className="ed-create">
                              <label>
                                Name
                                <input className="ed-input" value={r.create.name} onChange={(e) => patch(r.id, { create: createFor(e.target.value, r.create) })} />
                              </label>
                              <label>
                                Einkaufsliste – Abschnitt
                                <select
                                  className="ed-input"
                                  value={r.create.cat}
                                  onChange={(e) => {
                                    const cat = e.target.value as ShopCat
                                    const d = CAT_DEFAULTS[cat]
                                    patch(r.id, { create: { ...r.create!, cat, kcal: String(d.kcal), protein: String(d.protein), catChosen: true, hint: undefined } })
                                  }}
                                >
                                  {INGREDIENT_CATS.map((c) => (
                                    <option key={c} value={c}>
                                      {SHOP_ICON[c]} {SHOP_LABEL[c]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              {r.create.hint && <p className="muted small">{r.create.hint}</p>}
                              {baseUnitOf(r.unit) === 'Stk' && (
                                <>
                                  <label>
                                    Gewicht pro Stück (g)
                                    <input className="ed-input" inputMode="decimal" value={r.create.grams} onChange={(e) => patch(r.id, { create: { ...r.create!, grams: e.target.value } })} />
                                  </label>
                                  <p className="muted small">Ein grober Wert reicht – die App rechnet damit die Einkaufsmenge.</p>
                                </>
                              )}
                              <div className="row-btns">
                                <button className="btn ghost" onClick={() => patch(r.id, { create: null })}>
                                  Abbrechen
                                </button>
                                <button className="btn primary grow" disabled={!r.create.name.trim()} onClick={() => createIngredient(r)}>
                                  Zutat anlegen
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <h3>Schritte</h3>
        <textarea
          className="ed-input ed-text"
          rows={5}
          value={stepsText}
          onChange={(e) => changeSteps(e.target.value)}
          placeholder={'Ein Schritt pro Zeile oder nummeriert:\n1. Zwiebeln anbraten\n2. Hack dazugeben …'}
          aria-label="Schritte"
        />
        {steps.length > 0 && <p className="muted small">{steps.length} {steps.length === 1 ? 'Schritt' : 'Schritte'} erkannt</p>}

        {meal === 'dinner' && (
          <SideEditor
            sides={sides}
            ingredients={rows.filter((r) => !r.ignore).map((r) => {
              const a = amountOf(r)
              return { id: r.id, text: r.match ? ingredientText({ name: r.match, amount: Number.isNaN(a) ? null : a, unit: r.unit }) : r.raw, owner: r.side }
            })}
            steps={steps.map((text, i) => ({ id: i, text, owner: owners[i] }))}
            unsure={sides.length ? unsure : []}
            onSides={setSides}
            onAdd={addSide}
            onRemove={removeSide}
            onIngredient={(id, side) => patch(id, { side })}
            onStep={(at, side) => {
              setOwners(owners.map((o, i) => (i === at ? side : o)))
              setUnsure(unsure.filter((t) => t !== steps[at]))
            }}
          />
        )}
      </div>
      <div className="sheet-footer">
        {!canSave && <p className="ed-missing">Noch offen: {missing.join(' · ')}</p>}
        <div className="row-btns">
          <button className="btn ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn primary grow" disabled={!canSave} onClick={save}>
            {initial ? 'Speichern' : 'Rezept speichern'}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
