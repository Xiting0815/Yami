/**
 * Küchenlogik – Lagerung im Vorrat: 🧊 Kühlschrank / 🔒 vakuumiert / ❄️ eingefroren.
 *
 * Gilt für Fleisch, Fisch und Wurst (Kategorie „fleisch“, ohne lebende Muscheln). Obst und Gemüse kann im Vorrat frisch
 * oder eingefroren liegen (`storesFor`), beim Einkaufen gilt es weiter als frisch (`canStore`): Was bis zum Kochtag nicht
 * frisch bleibt, kommt auf den Zusatzeinkauf (Mi). Molkerei & Co. bleiben im Kühlschrank.
 *
 * HALTBARKEIT (zentral, hier und nur hier)
 *   Kühlschrank  = Produkt-Haltbarkeit (products.ts `shelf`)
 *   vakuumiert   = Kühlschrank × Faktor, gedeckelt (Hack/Fisch ×2 bis 5 Tage, Geflügel ×2,5 bis 7, rohes Fleisch ×3
 *                  bis 10, Wurst/Geräuchertes ×2 bis 42)
 *   eingefroren  = Gefrierfach-Tabelle nach Gruppe (Hack 3 Monate, Fleisch 6 Monate …), ab dem Einfrieren
 *   aufgetaut    = danach wieder Kühlschrank, aber kurz: Hack/Fisch/Geflügel/Innereien 1 Tag, sonst 2 Tage
 *
 * Alte Vorratsposten ohne Feld `store` liegen im Kühlschrank. Ein eingefrorener Posten deckt auch spätere Kochtage
 * (Ablaufdatum = Gefrier-Haltbarkeit) – Einkaufsplanung, Fehlmengen, „läuft ab“ und Wegwerfen rechnen damit von selbst.
 *
 * LERNEN   Was ihr beim Einräumen wählt, merkt sich Gusto je Produkt und je Gruppe (neuere Wahl zählt mehr) →
 *          künftiger Standard, solange er den nächsten Kochtag erreicht (sonst ❄️). Geteilt im Haushalt (`stor:`).
 */
import { CATALOG, isMeatOrFishCat } from '../data/catalog'
import { PRODUCTS } from '../data/products'
import { RECIPE_BY_ID } from '../data/recipes'
import type { BakePlan, ShopCat, WeekPlan } from '../types'
import { bakeEntriesOf } from '../bakePlan'
import { type PantryLot, addDaysIso, allNeedsOf, daysUntil, minIso } from './base'
import { consume } from './pantry'
import { type EntryMods, entryMods, entryRecipe } from './swap'

export type LotStore = 'fridge' | 'vacuum' | 'frozen'
export const STORES: LotStore[] = ['fridge', 'vacuum', 'frozen']
export const STORE_ICON: Record<LotStore, string> = { fridge: '🧊', vacuum: '🔒', frozen: '❄️' }
export const STORE_LABEL: Record<LotStore, string> = { fridge: 'Kühlschrank', vacuum: 'vakuumiert', frozen: 'eingefroren' }

/** gelernt: Produkt bzw. `@Gruppe` → Gewicht je Lagerung (neuere Wahl zählt mehr) */
export type StorePrefs = Record<string, Partial<Record<LotStore, number>>>

export const storeOf = (lot: Pick<PantryLot, 'store'>): LotStore => lot.store ?? 'fridge'

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']

type Group = 'gemuese' | 'hack' | 'fisch' | 'gefluegel' | 'innereien' | 'wurst' | 'fleisch'

/** lebend gekauft – roh nicht einfrieren */
const NOT_FREEZABLE = new Set(['Miesmuscheln', 'Venusmuscheln'])
const FISH = /filet$|lachs|kabeljau|dorade|zander|scholle|krabben|garnele|matjes|forelle|thunfisch|tintenfisch|sardine/i
const POULTRY = /hähnchen|huhn|pute|ente|gans|gänse/i
const MINCED = /hack|brät|gyros|mett\b|salsiccia/i
const OFFAL = /leber|niere|herz|bäckchen/i
const SAUSAGE = /wurst|würstchen|bacon|speck|schinken|salami|pancetta|guanciale|mortadella|cabanossi|kasseler|leberkäse|mettenden|geräuchert|rollmops/i

/** roh eingefroren unbrauchbar: Salate, Gurke, Radieschen, rohe Kartoffeln */
const NOT_FREEZABLE_VEG = /salat|rucola|gurke|radieschen|rettich|chicor|kartoffel|sprossen/i

export function groupOf(name: string, cat: ShopCat | undefined = CATALOG[name]): Group {
  if (cat === 'gemuese') return 'gemuese'
  if (MINCED.test(name)) return 'hack'
  if (SAUSAGE.test(name)) return 'wurst'
  if (POULTRY.test(name)) return 'gefluegel'
  if (FISH.test(name) && !/schwein|rind|kalb|lamm|pute|hähnchen/i.test(name)) return 'fisch'
  if (OFFAL.test(name) && !/ochsen|kalbsbäckchen/i.test(name)) return 'innereien'
  return 'fleisch'
}

/** Lagerung wählbar (Fleisch, Fisch, Wurst) – sonst immer Kühlschrank/Schrank */
export function canStore(name: string): boolean {
  return isMeatOrFishCat(CATALOG[name]) && !NOT_FREEZABLE.has(name) && !!PRODUCTS[name]
}

/**
 * Lagerungen, die im Vorrat zur Wahl stehen: Fleisch/Fisch alle drei, Obst und Gemüse frisch oder eingefroren, sonst keine.
 * `cat` angeben, wenn die Zutat gerade erst angelegt wird und noch nicht im Katalog steht.
 */
export function storesFor(name: string, cat: ShopCat | undefined = CATALOG[name]): LotStore[] {
  if (isMeatOrFishCat(cat)) return NOT_FREEZABLE.has(name) ? [] : STORES
  return cat === 'gemuese' && !NOT_FREEZABLE_VEG.test(name) ? ['fridge', 'frozen'] : []
}

const FREEZER: Record<Group, number> = { gemuese: 300, hack: 90, fisch: 90, gefluegel: 180, innereien: 90, wurst: 60, fleisch: 180 }
const VACUUM: Record<Group, [factor: number, cap: number]> = { gemuese: [1, 0], hack: [2, 5], fisch: [2, 5], gefluegel: [2.5, 7], innereien: [2, 3], wurst: [2, 42], fleisch: [3, 10] }

/** Tage im Gefrierfach */
export function freezerDays(name: string, cat?: ShopCat): number {
  return FREEZER[groupOf(name, cat)]
}

/** Tage vakuumiert im Kühlschrank (nie kürzer als unvakuumiert) */
export function vacuumDays(name: string): number {
  const shelf = PRODUCTS[name]?.shelf ?? 2
  const [f, cap] = VACUUM[groupOf(name)]
  return Math.max(shelf, Math.min(cap, Math.round(shelf * f)))
}

/** ganze große Vögel: tauen im Kühlschrank 2–3 Tage auf, ein Vorabend reicht nicht */
const BIG_BIRD = /^(gans|pute|ente|truthahn)\b.*\bganz/i
/** so viele Tage vor dem Kochtag aus dem Gefrierfach nehmen */
export const thawLead = (name: string): number => (BIG_BIRD.test(name) ? 3 : 1)

/** Tage im Kühlschrank nach dem Herausnehmen aus dem Gefrierfach (ganzer Vogel: 2 Tage auftauen + 2 Tage) */
export function thawedDays(name: string): number {
  if (BIG_BIRD.test(name)) return 4
  const shelf = PRODUCTS[name]?.shelf ?? 1
  const g = groupOf(name)
  return Math.max(1, Math.min(shelf, g === 'fleisch' || g === 'wurst' ? 2 : 1))
}

/** Haltbarkeit (Tage) ab Einkauf/Einfrieren je Lagerung */
export function shelfFor(name: string, store: LotStore): number {
  if (store === 'frozen') return freezerDays(name)
  if (store === 'vacuum') return vacuumDays(name)
  return PRODUCTS[name]?.shelf ?? 3
}

/** Tage, die sicher reichen (Sicherheitsabstand wie bei der Einkaufsplanung: ab 5 Tagen 1, ab 10 Tagen 2 Tage) */
const keep = (days: number) => (days >= 10 ? days - 2 : days >= 5 ? days - 1 : days)

/** gelernte Reihenfolge (nur Lagerungen mit Gewicht), Produkt zählt doppelt, Gruppe einfach */
export function learnedStores(prefs: StorePrefs | undefined, name: string): LotStore[] {
  if (!prefs) return []
  const own = prefs[name] ?? {}
  // Gemüse ist zu verschieden für eine gemeinsame Gewohnheit (Erbsen gefroren heißt nicht Tomaten gefroren)
  const g = groupOf(name)
  const grp = g === 'gemuese' ? {} : prefs[`@${g}`] ?? {}
  const score = (s: LotStore) => 2 * (own[s] ?? 0) + (grp[s] ?? 0)
  return STORES.filter((s) => score(s) > 0.05).sort((a, b) => score(b) - score(a))
}

/**
 * Standard-Lagerung beim Einräumen. `last` = letzter Kochtag, für den der Posten reichen muss (fehlt = nichts geplant).
 * ❄️, wenn der Kühlschrank den Tag nicht erreicht; sonst Kühlschrank. Gelerntes gewinnt, solange es reicht –
 * eingefroren wird aber nicht, wenn der Kühlschrank ohnehin bis zum Kochtag hält (außer ohne geplanten Kochtag).
 */
export function suggestStore(name: string, day: string, last: string | undefined, prefs?: StorePrefs, hint?: LotStore): LotStore {
  if (!canStore(name)) return 'fridge'
  const need = last ? Math.max(0, daysUntil(last, day)) : null
  const reaches = (s: LotStore) => need == null || keep(shelfFor(name, s)) >= need
  const base: LotStore = hint === 'frozen' || !reaches('fridge') ? 'frozen' : 'fridge'
  for (const s of learnedStores(prefs, name)) {
    if (!reaches(s)) continue
    if (s === 'frozen' && need != null && reaches('fridge')) continue
    return s
  }
  return base
}

/** letzter Kochtag, den der Kühlschrank ab `day` noch sicher erreicht (für „Teil frisch“ beim Einfrieren) */
export function freshUntil(name: string, day: string, days: string[]): string | undefined {
  const k = keep(PRODUCTS[name]?.shelf ?? 0)
  return days.filter((d) => daysUntil(d, day) <= k).sort().pop()
}

/** Wahl merken (Produkt und Gruppe, Gemüse nur je Produkt; ältere Wahl verblasst ×0,8) */
export function learnStore(prefs: StorePrefs, name: string, store: LotStore, cat: ShopCat | undefined = CATALOG[name]): StorePrefs {
  if (!storesFor(name, cat).includes(store)) return prefs
  const bump = (m: Partial<Record<LotStore, number>> | undefined) => {
    const out: Partial<Record<LotStore, number>> = {}
    for (const s of STORES) {
      const v = (s === store ? 1 : 0) + (m?.[s] ?? 0) * 0.8
      if (v > 0.05) out[s] = Math.round(v * 1000) / 1000
    }
    return out
  }
  const group = groupOf(name, cat)
  if (group === 'gemuese') return { ...prefs, [name]: bump(prefs[name]) }
  const g = `@${group}`
  return { ...prefs, [name]: bump(prefs[name]), [g]: bump(prefs[g]) }
}

/** neuer Posten mit Lagerung: Haltbarkeit ab `day` (fridge = ohne Feld, wie alte Posten) */
export function withStore<T extends PantryLot>(lot: T, store: LotStore, day: string): T {
  const { store: _s, thawed: _t, fresh: _f, ...rest } = lot
  return { ...(rest as T), expires: addDaysIso(day, shelfFor(lot.name, store)), ...(store !== 'fridge' ? { store } : {}) }
}

/**
 * Lagerung eines vorhandenen Postens ändern (heute = `day`):
 *   → eingefroren: Gefrier-Haltbarkeit ab heute
 *   eingefroren → Kühlschrank/vakuumiert: aufgetaut, kurze Haltbarkeit ab heute
 *   Kühlschrank ↔ vakuumiert: ab dem (geschätzten) Einkaufstag neu gerechnet, nie vor heute
 */
export function restore(lot: PantryLot, store: LotStore, day: string): PantryLot {
  const from = storeOf(lot)
  if (from === store) return lot
  const { store: _s, thawed: _t, fresh: _f, ...rest } = lot
  const tag = store !== 'fridge' ? { store } : {}
  if (store === 'frozen') return { ...rest, ...tag, expires: addDaysIso(day, freezerDays(lot.name)) }
  if (from === 'frozen') return { ...rest, ...tag, thawed: day, expires: minIso(lot.expires, addDaysIso(day, thawedDays(lot.name))) }
  if (lot.thawed) return { ...rest, ...tag, thawed: lot.thawed }
  const bought = addDaysIso(lot.expires, -shelfFor(lot.name, from))
  const exp = addDaysIso(bought, shelfFor(lot.name, store))
  return { ...rest, ...tag, expires: exp < day ? day : exp }
}

/** „aufgetaut“: zurück in den Kühlschrank, Haltbarkeit ab Auftauen */
export const thaw = (lot: PantryLot, day: string): PantryLot => restore(lot, 'fridge', day)

/** Text im Vorrat: „❄️ eingefroren“, „🔒 vakuumiert“, „aufgetaut“ */
export function storeText(lot: PantryLot): string {
  const s = storeOf(lot)
  if (s === 'frozen' && lot.fresh) return `${STORE_ICON[s]} ${STORE_LABEL[s]} (Teil frisch bis ${WD[new Date(lot.fresh + 'T12:00:00').getDay()]})`
  if (s !== 'fridge') return `${STORE_ICON[s]} ${STORE_LABEL[s]}`
  return lot.thawed ? '💧 aufgetaut' : ''
}

/**
 * Was muss aufgetaut werden? Geht die offenen Abendessen und Backwaren ab `today` Tag für Tag durch, kocht sie vom
 * Vorrat (wie beim Abziehen) und meldet, an welchem Tag eingefrorene Posten gebraucht werden.
 */
export function thawNeeds(plan: WeekPlan, pantry: PantryLot[], today: string, days = 3, factor = 1, bakePlan: BakePlan = {}): { day: string; names: string[]; titles: string[] }[] {
  if (!pantry.some((l) => l.store === 'frozen')) return []
  const lots = pantry.map((l) => ({ ...l }))
  const out: { day: string; names: string[]; titles: string[] }[] = []
  const bakes = bakeEntriesOf(bakePlan, today)
  for (let i = 0; i <= days; i++) {
    const d = addDaysIso(today, i)
    const uses: ({ recipeId: string; servings: number } & EntryMods)[] = []
    const e = plan[d]
    if (e && !e.status && RECIPE_BY_ID[e.recipeId]) uses.push({ recipeId: e.recipeId, servings: e.servings * factor, ...entryMods(e) })
    for (const [bd, b] of bakes) if (bd === d) uses.push({ recipeId: b.recipeId, servings: b.servings })
    const names = new Set<string>()
    const titles = new Set<string>()
    for (const u of uses) {
      const r = entryRecipe(u)
      for (const n of allNeedsOf(r, u.servings))
        for (const t of consume(lots, n.name, n.amount, d))
          // „· Sa, So frisch“: dieser Teil liegt (noch) im Kühlschrank – nichts aufzutauen
          // Gemüse kommt gefroren in den Topf, dafür braucht es keine Erinnerung am Vorabend
          if (t.store === 'frozen' && canStore(t.name) && !(t.fresh && d <= t.fresh)) {
            names.add(t.name)
            titles.add(r.title)
          }
    }
    if (names.size) out.push({ day: d, names: [...names].sort((a, b) => a.localeCompare(b, 'de')), titles: [...titles] })
  }
  return out
}
