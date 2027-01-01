import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { BasicKind, BbqGroup, Cuisine, CustomRecipe, Recipe, SalatGroup, TapasGroup } from '../types'
import {
  BBQ_GROUP_ICON, BBQ_GROUP_LABEL, CUISINE_LABEL, KIND_LABEL, SALAT_GROUP_LABEL, TAPAS_GROUP_ICON, TAPAS_GROUP_LABEL,
  isBakery, isBbq, isSalat, isStockDish, isTapa,
} from '../types'
import { bbqSection } from '../bbq'
import { salatSection } from '../salate'
import { type TapasIdea, TAPAS_MAX, TAPAS_MIN, shortTitle, tapasSection } from '../tapas'
import { isBbqSeason, seasonOf } from '../data/season'
import { yieldText } from '../bake'
import { BASICS, BREAKFASTS, RECIPES, WEEKEND_BREAKFASTS } from '../data/recipes'
import { importedRecipes } from '../recipeImport'
import { BREAKFAST_LABEL, WEFR_STYLE_ICON, WEFR_STYLE_LABEL, isImported, isWefr } from '../types'
import type { Filters } from '../store'
import { matches, formatTime } from '../filter'
import { festiveOf, formatEuro, recipeCost } from '../kitchen'
import { formatAmount } from '../shopping'
import { FilterBar, activeFilterCount, useActiveChipInView } from './FilterBar'
import { Icon } from './Icon'
import { SectionHead } from './SectionHead'
import { RecipeImage } from './RecipeImage'
import { searchIngredients } from '../customIngredients'
import { avoidLabel } from '../avoid'
import { areaHits, norm, sortedHits } from '../recipeSearch'

interface Props {
  filters: Filters
  onFilters: (f: Filters) => void
  onOpen: (r: Recipe) => void
  /** Kosten pro Portion je Rezept */
  perPortion: Map<string, number>
  meal: 'dinner' | 'breakfast'
  onMeal: (m: 'dinner' | 'breakfast') => void
  /** eigene Rezepte (ändert sich beim Anlegen/Löschen → Liste neu aufbauen) */
  custom: CustomRecipe[]
  onNew: (meal?: 'dessert') => void
  /** „Aus Link/Text importieren“ (Rezept-Import) */
  onImport?: () => void
  /** gelernte Vorliebe für Backen & Desserts (sortiert die Liste, ❤️ bei deutlicher Vorliebe) */
  bakePref?: (r: Recipe) => { score: number; reason?: string }
  /** Tapas-Auswahl für den Tapas-Abend (Rezept-IDs) */
  tapasPick?: string[]
  onTapasPick?: (ids: string[]) => void
  /** „Tapas-Abend planen“ (Tag wählen) */
  onPlanTapas?: () => void
  /** gelernte „Tapas-Abend-Ideen“ */
  tapasIdeas?: TapasIdea[]
}

/** Bereich der Rezeptliste (außer Frühstück/Abendessen) */
type Area = 'dessert' | 'bake' | 'bbq' | 'tapas' | 'salat' | 'imported'
/** alle Ansichten des Rezepte-Tabs (für die Suche über alle Bereiche) */
type View = Area | 'dinner' | 'breakfast' | 'wefr' | 'basics'
const VIEW_LABEL: Record<View, string> = {
  dessert: 'Nachspeisen', dinner: 'Abendessen', breakfast: 'Frühstück (Arbeit)', wefr: 'Wochenend-Frühstück', bake: 'Backen', bbq: 'BBQ', tapas: 'Tapas', salat: 'Salate', imported: 'Importiert', basics: 'Grundrezepte',
}

/** Überschriften der Regale je Küche */
const SHELF_TITLE: Record<Cuisine, string> = { de: 'Deftig deutsch', it: 'Aus Italien', as: 'Ramen & Asien', gr: 'Aus Griechenland', us: 'Amerikanisch', es: 'Aus Spanien' }

const isDessert = (r: Recipe) => r.kind === 'dessert'
const isBaked = (r: Recipe) => isBakery(r) && !isDessert(r)
const BAKE_KINDS: BasicKind[] = ['kuchen', 'brot', 'gebaeck']
const BBQ_GROUPS: BbqGroup[] = ['smoker', 'grill', 'dutch', 'burger', 'beilage', 'rub']
const TAPAS_GROUPS: TapasGroup[] = ['fisch', 'fleisch', 'gemuese', 'ei', 'brot', 'sauce']
const SALAT_GROUPS: SalatGroup[] = ['nudel', 'kartoffel', 'reis', 'bohnen', 'gemuese']


/** Kacheln je Schritt: erst so viele zeigen, weitere beim Herunterscrollen (≈ 300 Kacheln auf einmal ließen das Handy stocken) */
const CHUNK = 60

/** Saison-Vorrang in der Backen-Liste (Plätzchenzeit 15. Nov. – 26. Dez.): größer als jede gelernte Vorliebe */
const SEASON_BOOST = 1000

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function RecipeBrowser({ filters, onFilters, onOpen, perPortion, meal, onMeal, custom, onNew, onImport, bakePref, tapasPick = [], onTapasPick, onPlanTapas, tapasIdeas = [] }: Props) {
  const [q, setQ] = useState('')
  // Liste/Treffer rechnen mit der „nachlaufenden“ Suche: das Eingabefeld bleibt beim Tippen flüssig
  const dq = useDeferredValue(q)
  // gelernte Vorliebe je Rezept nur einmal ausrechnen (Sortierung und ❤️ an jeder Kachel fragen sie mehrfach)
  const pref = useMemo(() => {
    const cache = new Map<string, { score: number; reason?: string }>()
    return (r: Recipe) => {
      let v = cache.get(r.id)
      if (!v) cache.set(r.id, (v = bakePref?.(r) ?? { score: 0 }))
      return v
    }
  }, [bakePref])
  const [mine, setMine] = useState(false)
  // Frühstück: Arbeit (Meal-Prep Mo–Fr) oder Wochenende (Sa/So frisch zu Hause)
  const [weekend, setWeekend] = useState(false)
  // Grundrezepte (Fonds, Anstellgut): eigene Ansicht, unabhängig von Frühstück/Abendessen und Filtern
  const [basics, setBasics] = useState(false)
  // Nachspeisen: eingebaute und eigene/importierte zusammen
  const [dessert, setDessert] = useState(false)
  // Backen: eigene Ansicht (null = zu); 'alle' = Kuchen, Brot und Plätzchen
  const [bake, setBake] = useState<BasicKind | 'alle' | null>(null)
  // BBQ-Sparte: eigene Ansicht (null = zu); 'alle' = alle Gruppen inkl. Rubs & Saucen
  const [bbq, setBbq] = useState<BbqGroup | 'alle' | null>(null)
  // Tapas (Auswahl für den Tapas-Abend) und „Salate & Beilagen“: eigene Ansichten (null = zu)
  const [tapas, setTapas] = useState<TapasGroup | 'alle' | null>(null)
  const [salat, setSalat] = useState<SalatGroup | 'bbq' | 'alle' | null>(null)
  // Importiert: alle eigenen Rezepte mit Herkunft, egal welcher Art
  const [imported, setImported] = useState(false)
  const area: Area | null = dessert ? 'dessert' : bake ? 'bake' : bbq ? 'bbq' : tapas ? 'tapas' : salat ? 'salat' : imported ? 'imported' : null
  /** einen Bereich öffnen (die anderen schließen); null = Frühstück/Abendessen */
  const openArea = (a: Area | null) => {
    setDessert(a === 'dessert')
    setBake(a === 'bake' ? 'alle' : null)
    setBbq(a === 'bbq' ? 'alle' : null)
    setTapas(a === 'tapas' ? 'alle' : null)
    setSalat(a === 'salat' ? 'alle' : null)
    setImported(a === 'imported')
    if (a) {
      setBasics(false)
      setMine(false)
    }
  }
  const list = useMemo(() => {
    const base = imported
      ? importedRecipes(custom)
      : tapas
      ? tapasSection(tapas === 'alle' ? undefined : tapas)
      : salat
      ? salatSection(salat === 'alle' ? undefined : salat)
      : bbq
      ? bbqSection(bbq === 'alle' ? undefined : bbq)
      : dessert
      ? BASICS.filter(isDessert)
      : bake
      ? BASICS.filter((r) => isBaked(r) && (bake === 'alle' || r.kind === bake))
      : basics
        ? BASICS.filter((r) => r.kind === 'grundrezept')
        : meal === 'breakfast'
          ? weekend ? WEEKEND_BREAKFASTS : BREAKFASTS
          : RECIPES.filter((r) => matches(r, filters, perPortion.get(r.id)))
    const pool = base.filter((r) => basics || area || !mine || r.custom)
    const createdOf = new Map(custom.map((c) => [c.id, c.created]))
    const wefrView = meal === 'breakfast' && weekend && !basics
    // Backen: was du gern bäckst und isst, kommt nach vorn (gelernt)
    // Saisongebäck (Plätzchen) steht in seiner Zeit ganz oben, danach folgt die gelernte Vorliebe
    const day = todayIso()
    // BBQ/Tapas/Salate: gelernte Vorliebe (geplant, gemacht, bewertet) sortiert – Rubs & Saucen ans Ende der Gesamtliste.
    // Frühstück/Abendessen: beim Suchen entscheidet bei gleich guter Übereinstimmung die gelernte Vorliebe.
    const score = (r: Recipe) =>
      wefrView
        ? pref(r).score
        : imported
        ? Date.parse(createdOf.get(r.id) ?? '') || 0
        : area
        ? (pref(r).score) + (festiveOf(r, day)?.active ? SEASON_BOOST : 0) -
          ((bbq === 'alle' && !isBbq(r)) || (tapas === 'alle' && !isTapa(r)) ? SEASON_BOOST : 0)
        : dq.trim()
          ? pref(r).score
          : 0
    // Titel-Treffer vor Zutaten-Treffern; Tippfehler („Tortila“, „Spagetti“) über ähnlich geschriebene Titel/Zutaten
    return sortedHits(pool, dq, score, () => searchIngredients(dq, 6))
  }, [dq, filters, perPortion, meal, mine, custom, basics, dessert, bake, bbq, tapas, salat, imported, area, pref, weekend])
  const picked = tapasPick.map((id) => BASICS.find((r) => r.id === id)).filter((r): r is Recipe => !!r)
  const togglePick = (id: string) =>
    onTapasPick?.(tapasPick.includes(id) ? tapasPick.filter((x) => x !== id) : tapasPick.length >= TAPAS_MAX ? tapasPick : [...tapasPick, id])
  // Suche über alle Bereiche: Treffer in anderen Bereichen als Hinweis („3 in Backen · 2 in Tapas“), antippen wechselt dorthin
  const importedCount = useMemo(() => custom.filter(isImported).length, [custom])
  const view: View = area ?? (basics ? 'basics' : meal === 'breakfast' && weekend ? 'wefr' : meal)
  const elsewhere = useMemo(() => {
    const t = dq.trim()
    if (!t) return []
    const areas: { key: View; pool: Recipe[] }[] = [
      { key: 'dinner', pool: RECIPES.filter((r) => matches(r, filters, perPortion.get(r.id))) },
      { key: 'breakfast', pool: BREAKFASTS },
      { key: 'wefr', pool: WEEKEND_BREAKFASTS },
      { key: 'dessert', pool: BASICS.filter(isDessert) },
      { key: 'bake', pool: BASICS.filter(isBaked) },
      { key: 'bbq', pool: bbqSection(undefined) },
      { key: 'tapas', pool: tapasSection(undefined) },
      { key: 'salat', pool: salatSection(undefined) },
      { key: 'imported', pool: importedRecipes(custom) },
      { key: 'basics', pool: BASICS.filter((r) => r.kind === 'grundrezept') },
    ]
    return areaHits(areas, t, () => searchIngredients(t, 6))
      .filter((a) => a.key !== view)
      .sort((a, b) => b.count - a.count)
  }, [dq, filters, perPortion, custom, view])
  const goTo = (v: View) => {
    if (v === 'dinner' || v === 'breakfast' || v === 'wefr') {
      openArea(null)
      setBasics(false)
      setMine(false)
      setWeekend(v === 'wefr')
      onMeal(v === 'dinner' ? 'dinner' : 'breakfast')
    } else if (v === 'basics') {
      openArea(null)
      setMine(false)
      setBasics(true)
    } else openArea(v)
  }
  // Wortvorschläge beim Tippen (Zutaten, auch bei Tippfehlern)
  const words = useMemo(() => {
    const t = dq.trim()
    if (t.length < 3) return []
    return searchIngredients(t, 5).filter((n) => norm(n) !== norm(t))
  }, [dq])

  // Kachelgitter schrittweise: neue Liste → wieder mit dem ersten Schritt beginnen, Rest beim Scrollen nachladen
  const [shown, setShown] = useState({ list, n: CHUNK })
  const n = shown.list === list ? shown.n : CHUNK
  const more = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = more.current
    if (!el || n >= list.length || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) setShown({ list, n: n + CHUNK })
    }, { rootMargin: '1200px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [list, n])
  const visible = n >= list.length ? list : list.slice(0, n)
  const areaRow = useActiveChipInView<HTMLDivElement>(view)

  // Abendessen ohne Suche und Filter: erst kleine Regale (Saison, dann je Küche), darunter alle Gerichte.
  // Innerhalb eines Regals und für die Reihenfolge der Küchen zählt die gelernte Vorliebe.
  const shelves = useMemo(() => {
    if (view !== 'dinner' || mine || dq.trim() || activeFilterCount(filters)) return []
    const month = Number(todayIso().slice(5, 7))
    const byTaste = [...list].filter((r) => !avoidLabel(r)).sort((a, b) => pref(b).score - pref(a).score)
    const season = byTaste.filter((r) => { const x = seasonOf(r, month); return x.peak.length > 0 && !x.out.length })
    const out: { key: string; title: string; list: Recipe[]; all?: () => void }[] = []
    if (season.length >= 3) out.push({ key: 'saison', title: 'Gerade Saison', list: season.slice(0, 3) })
    const used = new Set(season.slice(0, 3).map((r) => r.id))
    for (const c of [...new Set(byTaste.map((r) => r.cuisine))]) {
      const of = byTaste.filter((r) => r.cuisine === c && !used.has(r.id))
      if (of.length >= 3) out.push({ key: c, title: SHELF_TITLE[c], list: of.slice(0, 3), all: () => onFilters({ ...filters, cuisines: [c] }) })
    }
    return out.slice(0, 4)
  }, [view, mine, dq, filters, list, pref, onFilters])

  return (
    <div className="browser">
      <label className="search-box">
        <Icon name="search" size={20} />
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gericht oder Zutat suchen" aria-label="Rezepte suchen" />
      </label>
      {words.length > 0 && (
        <div className="search-words" aria-label="Vorschläge">
          {words.map((w) => (
            <button key={w} className="chip" onClick={() => setQ(w)}>
              {w}
            </button>
          ))}
        </div>
      )}
      {elsewhere.length > 0 && (
        <div className={`search-elsewhere ${list.length === 0 ? 'only' : ''}`} role="group" aria-label="Treffer in anderen Bereichen">
          <span className="muted small">{list.length === 0 ? 'Hier nichts – aber gefunden in:' : 'Auch in:'}</span>
          {elsewhere.map((a) => (
            <button key={a.key} className="chip" onClick={() => goTo(a.key)} aria-label={`${a.count} Treffer in ${VIEW_LABEL[a.key]} – dorthin wechseln`}>
              <span><b>{a.count}</b> in {VIEW_LABEL[a.key]}</span>
            </button>
          ))}
        </div>
      )}
      <div className="chips-row areas" ref={areaRow} role="group" aria-label="Bereich">
        {([
          ['dinner', 'Abendessen', !area && meal === 'dinner', () => { openArea(null); onMeal('dinner') }],
          ['breakfast', 'Frühstück', !area && meal === 'breakfast', () => { openArea(null); onMeal('breakfast') }],
          ['bake', 'Backen', !!bake, () => openArea('bake')],
          ['bbq', 'BBQ', !!bbq, () => openArea('bbq')],
          ['tapas', 'Tapas', !!tapas, () => openArea('tapas')],
          ['salat', 'Salate', !!salat, () => openArea('salat')],
          ['dessert', 'Nachspeisen', dessert, () => openArea('dessert')],
          ['imported', `Importiert${importedCount ? ` (${importedCount})` : ''}`, imported, () => openArea('imported')],
        ] as const).map(([key, label, on, go]) => (
          <button key={key} className={`chip area ${on ? 'on' : ''}`} aria-pressed={on} onClick={go}>{label}</button>
        ))}
      </div>
      {imported ? (
        <div className="chips-row own-row">
          {onImport && (
            <button className="chip own-new" onClick={onImport}>
              Aus Link/Text importieren
            </button>
          )}
        </div>
      ) : tapas ? (
        <div className="chips-row own-row" role="group" aria-label="Tapas">
          {(['alle', ...TAPAS_GROUPS] as const).map((k) => (
            <button key={k} className={`chip ${tapas === k ? 'on' : ''}`} aria-pressed={tapas === k} onClick={() => setTapas(k)}>
              {k === 'alle' ? 'Alle' : TAPAS_GROUP_LABEL[k]}
            </button>
          ))}
        </div>
      ) : salat ? (
        <div className="chips-row own-row" role="group" aria-label="Salate & Beilagen">
          {(['alle', ...SALAT_GROUPS, 'bbq'] as const).map((k) => (
            <button key={k} className={`chip ${salat === k ? 'on' : ''}`} aria-pressed={salat === k} onClick={() => setSalat(k)}>
              {k === 'alle' ? 'Alle' : k === 'bbq' ? 'BBQ-Beilagen' : SALAT_GROUP_LABEL[k]}
            </button>
          ))}
        </div>
      ) : bbq ? (
        <div className="chips-row own-row" role="group" aria-label="BBQ & Grillen">
          {(['alle', ...BBQ_GROUPS] as const).map((k) => (
            <button key={k} className={`chip ${bbq === k ? 'on' : ''}`} aria-pressed={bbq === k} onClick={() => setBbq(k)}>
              {k === 'alle' ? 'Alle' : BBQ_GROUP_LABEL[k]}
            </button>
          ))}
        </div>
      ) : dessert ? (
        <div className="chips-row own-row">
          <button className="chip own-new" onClick={() => onNew('dessert')}>
            + Eigene Nachspeise
          </button>
          {onImport && (
            <button className="chip own-new" onClick={onImport}>
              Aus Link/Text importieren
            </button>
          )}
        </div>
      ) : bake ? (
        <div className="chips-row own-row" role="group" aria-label="Backen">
          {(['alle', ...BAKE_KINDS] as const).map((k) => (
            <button key={k} className={`chip ${bake === k ? 'on' : ''}`} aria-pressed={bake === k} onClick={() => setBake(k)}>
              {k === 'alle' ? 'Alle' : KIND_LABEL[k]}
            </button>
          ))}
        </div>
      ) : (
      <div className="chips-row own-row">
        {meal === 'breakfast' && !basics && (
          <>
            <button className={`chip ${!weekend ? 'on' : ''}`} aria-pressed={!weekend} onClick={() => setWeekend(false)}>Arbeit (Mo–Fr)</button>
            <button className={`chip ${weekend ? 'on' : ''}`} aria-pressed={weekend} onClick={() => { setWeekend(true); setMine(false) }}>Wochenende</button>
          </>
        )}
        <button className="chip own-new" onClick={() => onNew()}>
          + Eigenes Rezept
        </button>
        {onImport && (
          <button className="chip own-new" onClick={onImport}>
            Aus Link/Text importieren
          </button>
        )}
        <button className={`chip ${mine && !basics ? 'on' : ''}`} onClick={() => { setMine(!mine); setBasics(false); setWeekend(false) }} aria-pressed={mine && !basics}>
          Meine Rezepte{custom.length ? ` (${custom.length})` : ''}
        </button>
        <button className={`chip ${basics ? 'on' : ''}`} onClick={() => setBasics(!basics)} aria-pressed={basics}>
          Grundrezepte
        </button>
      </div>
      )}
      {imported ? (
        <p className="muted small">
          {list.length > 0
            ? `${list.length} importierte Rezepte · neueste zuerst.`
            : q.trim()
            ? 'Kein importiertes Rezept passt zur Suche.'
            : 'Noch keine importierten Rezepte. Teile einen Link aus Instagram, TikTok oder Chrome mit Gusto oder tippe auf „Aus Link/Text importieren“.'}
        </p>
      ) : tapas ? (
        <>
          <p className="muted small">
            {list.length} Rezepte · Wähle 4–6 Tapas (＋) und plane sie zusammen als Tapas-Abend – ersetzt das Abendessen, alle Zutaten kommen auf die Einkaufsliste.
          </p>
          {tapas === 'alle' && !q.trim() && tapasIdeas.length > 0 && (
            <section className="tapas-ideas" aria-label="Tapas-Abend-Ideen">
              <h3>Tapas-Abend-Ideen</h3>
              {tapasIdeas.map((idea) => (
                <div key={idea.label} className="tapas-idea">
                  <div className="tapas-idea-text">
                    <b>{idea.label}</b>: {idea.recipes.map((r) => shortTitle(r.title)).join(' · ')}
                    <small className="muted tapas-idea-why">{idea.reason}</small>
                  </div>
                  <button className="btn ghost" onClick={() => onTapasPick?.(idea.recipes.map((r) => r.id))}>Auswählen</button>
                </div>
              ))}
            </section>
          )}
        </>
      ) : salat ? (
        <p className="muted small">{list.length} Rezepte · für alle Küchen. „Einplanen für“ einen Tag als Zusatz zum Abendessen (Grillabend, Gäste, Mitbringsel) – Reste kommen in den Vorrat.</p>
      ) : bbq ? (
        <p className="muted small">
          {list.length} Rezepte · {isBbqSeason(todayIso()) ? 'Grillsaison. ' : ''}„Einplanen für“ einen Tag setzt die Zutaten auf die Einkaufsliste und ersetzt auf Wunsch das Abendessen. Große Stücke rechnen die ganze Ladung – Reste kommen vakuumiert in den Vorrat.
        </p>
      ) : dessert ? (
        <p className="muted small">{list.length} Nachspeisen · „Einplanen für“ einen Tag setzt die Zutaten auf die Einkaufsliste, das Abendessen bleibt. „Fertig“ legt die Portionen in den Vorrat.</p>
      ) : bake ? (
        <p className="muted small">{list.length} Rezepte · „Fertig gebacken“ legt alles in den Vorrat – dort tippst du „1 gegessen“.</p>
      ) : basics ? (
        <p className="muted small">{list.length} Grundrezepte · Fond auf Vorrat kochen und portionsweise einfrieren – Braten und Saucen nehmen ihn dann zuerst.</p>
      ) : meal === 'dinner' ? (
        <FilterBar filters={filters} onChange={onFilters} count={list.length} />
      ) : weekend ? (
        <p className="muted small">{list.length} Wochenend-Frühstücke · frisch am Samstag oder Sonntag, für 2. Einplanen in der Woche unter „Wochenend-Frühstück“ oder im Rezept.</p>
      ) : (
        <p className="muted small">{list.length} Meal-Prep-Frühstücke · einmal vorbereiten, die ganze Woche satt bis mittags</p>
      )}
      {mine && !basics && !area && list.length === 0 && (
        <p className="muted small">Noch kein eigenes Rezept{meal === 'breakfast' ? ' fürs Frühstück' : ' fürs Abendessen'}. Tipp auf „+ Eigenes Rezept“.</p>
      )}
      {shelves.map((sh, i) => (
        <section key={sh.key} className="shelf">
          <SectionHead title={sh.title} tone={i % 3 === 1 ? 'lila' : i % 3 === 2 ? 'green' : undefined}>
            {sh.all && <button className="link small" onClick={sh.all} aria-label={`Alle: ${sh.title}`}>Alle</button>}
          </SectionHead>
          <div className="grid">
            {sh.list.map((r) => (
              <button key={r.id} className="tile" onClick={() => onOpen(r)}>
                <RecipeImage recipe={r} className="tile-img" />
                <span className="tile-text">
                  <span className="tile-title">{r.title}</span>
                  <span className="muted small">{formatTime(r.time)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {shelves.length > 0 && <SectionHead title="Alle Gerichte"><span>{list.length}</span></SectionHead>}
      <div className="grid">
        {visible.map((r) =>
          isTapa(r) ? (
            <div key={r.id} className={`tile tapa-tile ${tapasPick.includes(r.id) ? 'picked' : ''}`}>
              <button className="tile-open" onClick={() => onOpen(r)}>
                <RecipeImage recipe={r} className="tile-img" />
                <div className="tile-text">
                  <div className="tile-title">{shortTitle(r.title)}</div>
                  {avoidLabel(r) && <div className="small avoid-tag">{avoidLabel(r)}</div>}
                  <div className="muted small">
                    {pref(r).reason && <Icon name="heart" size={13} />}
                    {TAPAS_GROUP_ICON[r.tapas!]} {formatTime(r.time)} · {r.serve === 'kalt' ? 'kalt' : r.serve === 'lauwarm' ? 'lauwarm' : 'heiß'}
                  </div>
                </div>
              </button>
              <button
                className="tapa-pick"
                aria-pressed={tapasPick.includes(r.id)}
                aria-label={tapasPick.includes(r.id) ? `${shortTitle(r.title)} abwählen` : `${shortTitle(r.title)} auswählen`}
                onClick={() => togglePick(r.id)}
              >
                {tapasPick.includes(r.id) ? `✓ ${tapasPick.indexOf(r.id) + 1}` : '＋'}
              </button>
            </div>
          ) : (
          <button key={r.id} className="tile" onClick={() => onOpen(r)}>
            <RecipeImage recipe={r} className="tile-img" />
            <div className="tile-text">
              <div className="tile-title">
                {r.custom && <span className="own-badge">Eigenes</span>}
                {r.title}
              </div>
              {avoidLabel(r) && <div className="small avoid-tag">{avoidLabel(r)}</div>}
              {isWefr(r) ? (
                <div className="muted small">
                  {pref(r).reason && <Icon name="heart" size={13} />}
                  {r.wefr ? `${WEFR_STYLE_ICON[r.wefr]} ${WEFR_STYLE_LABEL[r.wefr]} · ` : ''}{formatTime(r.time)} · für {(r.portions ?? 2)}
                </div>
              ) : isBbq(r) ? (
                <div className="muted small">
                  {pref(r).reason && <Icon name="heart" size={13} />}
                  {r.bbq ? BBQ_GROUP_LABEL[r.bbq] : KIND_LABEL.bbq} · {formatTime(r.time)} · für {r.portions ?? 2}
                </div>
              ) : isStockDish(r) && r.yields ? (
                <div className="muted small">
                  {festiveOf(r, todayIso())?.active && <span className="badge eco">{festiveOf(r, todayIso())?.label}</span>}{' '}
                  {pref(r).reason && <Icon name="heart" size={13} />}
                  {isSalat(r) ? `${CUISINE_LABEL[r.cuisine]} · ` : `${KIND_LABEL[r.kind!]} · `}{formatTime(r.time)} · {yieldText(r, r.servings)}
                </div>
              ) : r.basic && r.yields ? (
                <div className="muted small">
                  {r.bbq === 'rub' ? `${BBQ_GROUP_ICON.rub} ` : r.tapas === 'sauce' ? `${TAPAS_GROUP_ICON.sauce} ` : ''}Grundrezept · {formatTime(r.time)} · ergibt {formatAmount(r.yields.amount, r.yields.unit)} · ≈ {formatEuro(recipeCost(r, r.servings))}
                </div>
              ) : r.breakfast ? (
                <div className="muted small">{BREAKFAST_LABEL[r.breakfast.type]} · hält {r.breakfast.fridgeDays} T.{r.breakfast.freezer ? ' · ❄️' : ''}</div>
              ) : (
                <div className="muted small">
                  {formatTime(r.time)} · {formatEuro(perPortion.get(r.id) ?? 0)}
                  {r.vegetarian ? ' · veggie' : ''}
                </div>
              )}
            </div>
          </button>
          ),
        )}
      </div>
      {n < list.length && <div ref={more} className="grid-more" aria-hidden="true" style={{ height: 1 }} />}
      {tapas && picked.length > 0 && (
        <div className="tapas-bar" role="region" aria-label="Tapas-Auswahl">
          <div className="tapas-bar-text">
            <b>{picked.length} {picked.length === 1 ? 'Tapa' : 'Tapas'}</b>
            <small>
              {picked.length < 4 ? '4–6 sind ideal' : picked.length > 6 ? 'viel – 4–6 reichen' : 'passt für einen Abend'}
            </small>
          </div>
          <button className="btn ghost" onClick={() => onTapasPick?.([])}>Leeren</button>
          <button className="btn primary" disabled={picked.length < TAPAS_MIN} onClick={onPlanTapas}>Planen</button>
        </div>
      )}
    </div>
  )
}
