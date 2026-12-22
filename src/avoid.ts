/**
 * „Esse ich nicht“: Zutaten, die eine Person nicht isst (Startwert „Lachs“).
 *
 * - Pro Person gespeichert (AppState.avoid) und im Personen-Dokument geteilt (`avoid:<Zutat>`, siehe src/sync.ts).
 *   Beim Planen gilt die Vereinigung aller Listen im Haushalt (`setActiveAvoid`, gesetzt in useAppModel).
 * - Zuordnung über Namen und Varianten: „Lachs“ trifft Lachsfilet, Räucherlachs, „Lachs (vakuumiert)“, Penne al Salmone –
 *   aber nicht Seelachs (Ausnahme). Wortanfang, Wortende (zusammengesetzte Wörter) oder genau das Wort.
 * - Hauptsache (Titel, größte Fleisch-/Fischmenge oder ≥ 25 % des Gewichts) → das Gericht wird nie vorgeschlagen,
 *   im Rezepte-Tab bleibt es mit Hinweis. Nebenzutat → Ersatz (siehe `avoidChanges` in src/kitchen/swap.ts).
 * Rein (ohne React), testbar.
 */
import { CATALOG, isMeatOrFishCat } from './data/catalog'
import { gramsOf } from './data/nutrition-calc'
import type { Recipe } from './types'

/** Startwert für alle (bestehende Stände bekommen ihn einmal, wenn das Feld neu ist – siehe store.ts) */
export const AVOID_DEFAULT = ['Lachs']
export const AVOID_MAX = 30

/** Wörter, die eine gemiedene Zutat NICHT treffen (Seelachs ist Köhler, kein Lachs) */
const EXCEPT: Record<string, string[]> = {
  lachs: ['seelachs', 'lachsschinken'],
  leber: ['leberkäse'],
}
/** andere Schreibweisen derselben Zutat (Rezepttitel aus anderen Küchen) */
const SYNONYMS: Record<string, string[]> = {
  lachs: ['salmon', 'salmone', 'salmón', 'saumon'],
  garnelen: ['gambas', 'shrimps', 'scampi'],
  tintenfisch: ['calamari', 'calamares', 'pulpo', 'sepia'],
  pilze: ['champignons', 'steinpilze', 'pfifferlinge', 'shiitake', 'funghi'],
  koriander: ['cilantro'],
}

const norm = (s: string) => s.toLowerCase().normalize('NFC').trim()
const words = (s: string) => norm(s).split(/[^a-zäöüßàáâèéêìíîòóôùúûñç]+/).filter(Boolean)
/** Endungen, mit denen ein Wort noch dieselbe Zutat ist (Garnele → Garnelen, Ei → Eier) */
const ENDINGS = ['', 'n', 'en', 's', 'e', 'er', 'es']

function wordHits(word: string, p: string): boolean {
  if (word === p) return true
  // Öl aus der Zutat ist nicht die Zutat (Oliven ≠ Olivenöl, Sesam ≠ Sesamöl)
  if (word.endsWith('öl') && !p.endsWith('öl')) return false
  // Wortanfang: Lachsfilet, Lachs-Tatar
  if (word.startsWith(p) && (p.length >= 4 || ENDINGS.includes(word.slice(p.length)))) return true
  // Wortende (zusammengesetzt): Räucherlachs, Frühlingszwiebeln
  if (p.length >= 4) for (const e of ENDINGS) if (word.endsWith(p + e) && word.length > p.length + e.length) return true
  return false
}

/** Trifft die gemiedene Zutat `term` diesen Text (Zutatenname oder Titel)? */
export function avoidMatches(text: string, term: string): boolean {
  const t = norm(term)
  if (!t) return false
  const n = norm(text)
  const except = EXCEPT[t] ?? []
  if (t.includes(' ')) return ` ${n} `.includes(` ${t}`) && !except.some((e) => n.includes(e))
  const pats = [t, ...(SYNONYMS[t] ?? [])]
  return words(text).some((w) => !except.some((e) => w.includes(e)) && pats.some((p) => wordHits(w, p)))
}

/** Liste prüfen: Text, ohne Doppelte (Groß/klein egal), höchstens 30 */
export function sanitizeAvoid(x: unknown): string[] {
  if (!Array.isArray(x)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const v of x) {
    if (typeof v !== 'string') continue
    const s = v.trim().replace(/\s+/g, ' ').slice(0, 40)
    if (s.length < 2 || seen.has(norm(s))) continue
    seen.add(norm(s))
    out.push(s)
  }
  return out.slice(0, AVOID_MAX)
}

/** Liste ergänzen (ohne Doppelte) */
export function addAvoid(list: string[], term: string): string[] {
  return sanitizeAvoid([...list, term])
}
/** Eintrag entfernen (Groß/klein egal) */
export function removeAvoid(list: string[], term: string): string[] {
  return list.filter((t) => norm(t) !== norm(term))
}

// ───────────── aktive Liste (Haushalt) ─────────────

let ACTIVE: string[] = []
let ACTIVE_KEY = ''
/** Liste, die beim Planen gilt (Vereinigung aller Personen) – wird in useAppModel bei jedem Rendern gesetzt */
export function setActiveAvoid(list: string[]): void {
  const clean = sanitizeAvoid(list)
  const key = clean.map(norm).sort().join('|')
  if (key === ACTIVE_KEY) return
  ACTIVE = clean
  ACTIVE_KEY = key
}
export const activeAvoid = (): string[] => ACTIVE
/** ändert sich, wenn sich die aktive Liste ändert (für useMemo) */
export const activeAvoidKey = (): string => ACTIVE_KEY

/** Vereinigung: eigene Liste und die der anderen Personen im Haushalt */
export function unionAvoid(mine: string[], others: (string[] | undefined)[] = []): string[] {
  return sanitizeAvoid([...mine, ...others.flatMap((o) => o ?? [])])
}

// ───────────── Rezept betroffen? ─────────────

const SEAFOOD = /Garnelen|Thunfisch|Sardellen|Corned|Tintenfisch/
/** Fleisch/Fisch (für die Hauptzutat) */
export const isProteinIngredient = (name: string) => isMeatOrFishCat(CATALOG[name]) || SEAFOOD.test(name)

const gramsOfIng = (i: Recipe['ingredients'][number]) => (i.amount != null ? gramsOf(i.name, i.amount, i.unit) ?? 50 : 20)

/** Hauptzutat eines Gerichts: größte Fleisch-/Fischmenge (fehlt = vegetarisch) */
export function mainIngredientOf(r: Recipe): string | undefined {
  let best: string | undefined
  let bestG = 0
  for (const i of r.ingredients) {
    if (!isProteinIngredient(i.name)) continue
    const g = gramsOfIng(i)
    if (g > bestG) {
      bestG = g
      best = i.name
    }
  }
  return best
}

export interface AvoidHit {
  term: string
  /** Zutatenname im Rezept (fehlt = nur der Titel trifft) */
  name?: string
  /** Hauptsache des Gerichts → nie vorschlagen */
  main: boolean
}

/** ab diesem Gewichtsanteil gilt eine Zutat als Hauptsache */
const MAIN_SHARE = 0.25

const hitCache = new WeakMap<Recipe, { key: string; hits: AvoidHit[] }>()

/** Welche gemiedenen Zutaten stecken im Rezept – als Hauptsache oder als Nebenzutat? */
export function avoidHits(r: Recipe | undefined, list: string[] = ACTIVE): AvoidHit[] {
  if (!r || !list.length) return []
  const key = list === ACTIVE ? ACTIVE_KEY : list.map(norm).join('|')
  const c = hitCache.get(r)
  if (c && c.key === key) return c.hits
  const hits: AvoidHit[] = []
  const total = r.ingredients.reduce((s, i) => s + (i.amount != null ? gramsOf(i.name, i.amount, i.unit) ?? 0 : 0), 0)
  const main = mainIngredientOf(r)
  for (const term of list) {
    const ings = r.ingredients.filter((i) => avoidMatches(i.name, term))
    // zusammengesetzt: Zutaten nur aus Beilage oder Salat machen das Gericht nicht aus, und ein Titel, der die weggetauschte
    // Beilage nennt („… mit Rotkohl“), zählt nicht mehr
    const added = (name: string) => !!r.composed?.added.includes(name)
    const inTitle = avoidMatches(r.title, term) && !(ings.every((i) => added(i.name)) && r.composed?.gone.some((n) => avoidMatches(n, term)))
    if (!ings.length) {
      if (inTitle) hits.push({ term, main: true })
      continue
    }
    for (const i of ings) {
      const g = i.amount != null ? gramsOf(i.name, i.amount, i.unit) ?? 0 : 0
      const big = total > 0 && g / total >= MAIN_SHARE
      hits.push({ term, name: i.name, main: !added(i.name) && (inTitle || i.name === main || big) })
    }
  }
  hitCache.set(r, { key, hits })
  return hits
}

/** Gericht nie vorschlagen (gemiedene Zutat ist die Hauptsache) */
export function isAvoided(r: Recipe | undefined, list: string[] = ACTIVE): boolean {
  return avoidHits(r, list).some((h) => h.main)
}

/** gemiedene Zutaten, die das Gericht ausmachen (für „🚫 enthält Lachs“) */
export function avoidMainTerms(r: Recipe | undefined, list: string[] = ACTIVE): string[] {
  return [...new Set(avoidHits(r, list).filter((h) => h.main).map((h) => h.term))]
}

/** Text „🚫 enthält Lachs“ (leer = nicht betroffen) */
export function avoidLabel(r: Recipe | undefined, list: string[] = ACTIVE): string | undefined {
  const t = avoidMainTerms(r, list)
  return t.length ? `🚫 enthält ${t.join(', ')}` : undefined
}

/** aus einem Zutatennamen den Begriff für „Esse ich nicht“ machen: Lachsfilet → Lachs, Scholle küchenfertig → Scholle */
export function avoidTermOf(name: string): string {
  const first = name.split(/[\s(,]/)[0] ?? name
  const m = first.match(/^(.{3,}?)filets?$/i)
  return m ? m[1] : first
}
