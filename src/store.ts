import { useEffect, useRef, useState } from 'react'
import { RECIPE_BY_ID, registerCustom } from './data/recipes'
import { CATALOG, RENAMED } from './data/catalog'
import { fixImports } from './data/recipe-fixes'
import { registerLearnedGrams, sanitizeLearnedGrams, type LearnedGrams } from './data/learned-weights'
import { PRODUCTS } from './data/products'
import { rememberStaples, sanitizeMemos, sanitizeSpices, type SpiceStatus, type StapleMemos } from './staples'
import {
  BREAKFAST_LABEL, CUISINE_LABEL, SHOP_LABEL, SIDE_SLOTS, SOURCE_LABEL, TYPE_LABEL,
  type BreakfastType, type Cuisine, type CustomIngredient, type CustomRecipe, type DishType, type Ingredient, type BakePlan, type PlanEntry, type RecipeSource, type SideRecipe, type SourceKind, type ShopSection, type Snack, type WeekPlan,
} from './types'
import { STORES, WASTED_MAX, addDaysIso, toBase, uid, type BoughtMap, type PantryLot, type PriceOverrides, type StorePrefs, type WastedItem } from './kitchen'
import type { MoveEvent, PortionFeedback, Rating, RejectEvent } from './learning'
import { type BfWishEntry, type SideLogEntry, type SwapEntry, type SyncLocal, type WishEntry, sanitizeBfWishLog, sanitizeSideLog, sanitizeSwaps, sanitizeSync, sanitizeWishLog } from './syncLocal'
import { type BakeHint, sanitizeBakeHints, sanitizeBakePlan } from './bakePlan'
import { type Appearance, isAppearance } from './theme'
import { type BfPrep, sanitizePreps } from './breakfastPrep'
import { AVOID_DEFAULT, sanitizeAvoid } from './avoid'
import { cleanChoice } from './sides'
import { photos, photosReady } from './photoStore'
import { tryStore } from './storageUse'
import { OWN_SIDE_PREFIX } from './data/beilagen'
import { SIDE_SLOT_ICON, SIDE_TITLE_MAX, dativOf, readMarks, remapMarks } from './sideEdit'

export interface Filters {
  cuisines: Cuisine[]
  types: DishType[]
  vegetarian: boolean
  /** maximale Zubereitungszeit in Minuten, 0 = egal */
  maxTime: number
  /** nur günstige Gerichte (≤ 2,50 € pro Portion) */
  cheap: boolean
  /** nur Gerichte, für die (fast) nichts eingekauft werden muss */
  pantryOnly: boolean
}

export const EMPTY_FILTERS: Filters = { cuisines: [], types: [], vegetarian: false, maxTime: 0, cheap: false, pantryOnly: false }

export interface CustomItem {
  id: string
  name: string
  cat: ShopSection
}

/** Home-Assistant-Verbindung (Token bleibt nur auf diesem Gerät, kommt nie in die Sicherung) */
export interface HaSettings {
  url: string
  token: string
  enabled: boolean
  /** Einkaufsliste (todo-Entität) */
  todo: string
  /** Kalender für den Plan */
  calendar: string
  /** Kalender für Erinnerungen (HA schickt zum Beginn eine Mitteilung) */
  reminders: string
  /** Yami-Schlüssel (Zutat) → HA-Todo-uid */
  items: Record<string, string>
  /** Schlüssel, die beim letzten Abgleich in HA als erledigt standen (erkennt „in Yami wieder abgewählt“) */
  done?: string[]
  /** Kalendereinträge: Schlüssel → uid (falls bekannt) und Signatur */
  events: Record<string, { uid?: string; sig: string }>
  lastSync?: string
  error?: string
  /** Familie teilen: Plan, Einkauf, Vorrat … über eine HA-To-do-Liste mit anderen Geräten abgleichen */
  share?: boolean
  /** To-do-Liste für den Familien-Abgleich */
  syncList: string
  /** wer dieses Gerät benutzt („Wer bist du?“) – nur lokal */
  me?: string
  /** zufällige Kennung dieses Geräts (nur lokal, nicht in der Sicherung) */
  device: string
  /**
   * Sofort-Benachrichtigung aufs Handy (z. B. `notify.mobile_app_s25ultra`, nur dieses Gerät/diese Person). Leer = über
   * den Erinnerungs-Kalender (kommt dann mit ca. 15–20 Min. Verzögerung über die HA-Automation).
   */
  notify?: string
  /** schon geschickte Sofort-Hinweise (Schlüssel, nur lokal) – nichts doppelt */
  pushed?: string[]
  /**
   * Auf einem anderen Gerät ist „Familie teilen“ aktiv (Schreibstab in der Sync-Liste), hier aber nicht → dieses Gerät
   * schreibt weder Google Tasks noch den Abendessen-Kalender (sonst überschreibt es sie mit altem Stand). Nur lokal.
   */
  otherShare?: { person: string; t: number }
}

/** Familien-Abgleich läuft (verbunden, eingeschaltet, Person gewählt) */
export function sharingActive(h: HaSettings | undefined): h is HaSettings & { me: string } {
  return !!h && h.enabled && !!h.url && !!h.token && !!h.share && !!h.me
}

export const SYNC_LIST_DEFAULT = 'todo.yami_sync'

export const HA_DEFAULTS = { todo: 'todo.einkaufen', calendar: 'calendar.familie', reminders: 'calendar.yami_erinnerungen' }
/** frühere Standardziele – werden beim Laden auf die neuen umgestellt (Google Tasks „Einkaufen“, Google-Kalender „Familie“) */
const HA_OLD_DEFAULTS = { todo: 'todo.einkaufsliste', calendar: 'calendar.yami' }

/**
 * Ziele ändern: die gemerkten Zuordnungen (Einträge/Termine) gehören zur alten Liste bzw. zum alten Kalender
 * und werden für das geänderte Ziel verworfen, sonst würde Yami fremde Einträge ändern oder löschen.
 */
export function withHaTargets(h: HaSettings, next: Partial<Pick<HaSettings, 'todo' | 'calendar' | 'reminders'>>): HaSettings {
  const out: HaSettings = { ...h, ...next }
  if (next.todo && next.todo !== h.todo) {
    out.items = {}
    out.done = undefined
  }
  const drop = (prefix: string) => Object.fromEntries(Object.entries(out.events).filter(([k]) => !k.startsWith(prefix)))
  if (next.calendar && next.calendar !== h.calendar) out.events = drop('dinner:')
  if (next.reminders && next.reminders !== h.reminders) out.events = drop('rem:')
  return out
}

export function newHa(url = '', token = ''): HaSettings {
  return { url, token, enabled: false, ...HA_DEFAULTS, items: {}, events: {}, syncList: SYNC_LIST_DEFAULT, device: uid() + uid() }
}

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/

function sanitizeHa(x: unknown): HaSettings | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined
  const h = x as Record<string, unknown>
  const str = (v: unknown, d: string) => (typeof v === 'string' ? v.trim().slice(0, 500) : d)
  const ent = (v: unknown, d: string) => (typeof v === 'string' && ENTITY.test(v.trim()) ? v.trim() : d)
  const items: Record<string, string> = {}
  if (h.items && typeof h.items === 'object' && !Array.isArray(h.items))
    for (const [k, v] of Object.entries(h.items)) if (typeof v === 'string' && v) items[k] = v
  const events: HaSettings['events'] = {}
  if (h.events && typeof h.events === 'object' && !Array.isArray(h.events))
    for (const [k, v] of Object.entries(h.events)) {
      const e = v as { uid?: unknown; sig?: unknown } | null
      if (e && typeof e.sig === 'string') events[k] = { sig: e.sig, ...(typeof e.uid === 'string' && e.uid ? { uid: e.uid } : {}) }
    }
  const base: HaSettings = {
    url: str(h.url, ''),
    token: str(h.token, ''),
    enabled: h.enabled === true,
    todo: ent(h.todo, HA_DEFAULTS.todo),
    calendar: ent(h.calendar, HA_DEFAULTS.calendar),
    reminders: ent(h.reminders, HA_DEFAULTS.reminders),
    items,
    done: Array.isArray(h.done) ? h.done.filter((k): k is string => typeof k === 'string') : undefined,
    events,
    lastSync: typeof h.lastSync === 'string' ? h.lastSync : undefined,
    error: typeof h.error === 'string' ? h.error : undefined,
    syncList: ent(h.syncList, SYNC_LIST_DEFAULT),
    device: typeof h.device === 'string' && /^[a-z0-9]{6,32}$/.test(h.device) ? h.device : uid() + uid(),
  }
  if (h.share === true) base.share = true
  if (typeof h.notify === 'string' && ENTITY.test(h.notify.trim()) && h.notify.trim().startsWith('notify.')) base.notify = h.notify.trim()
  if (Array.isArray(h.pushed)) base.pushed = h.pushed.filter((k): k is string => typeof k === 'string' && k.length <= 200).slice(-60)
  if (typeof h.me === 'string' && h.me.trim()) base.me = h.me.trim().slice(0, 30)
  const os = h.otherShare as { person?: unknown; t?: unknown } | undefined
  if (os && typeof os === 'object' && typeof os.person === 'string' && typeof os.t === 'number' && Number.isFinite(os.t)) base.otherShare = { person: os.person.slice(0, 30), t: os.t }
  // alte Standardziele auf die neuen umstellen (selbst gewählte Ziele bleiben)
  const move: Partial<Pick<HaSettings, 'todo' | 'calendar'>> = {}
  if (base.todo === HA_OLD_DEFAULTS.todo) move.todo = HA_DEFAULTS.todo
  if (base.calendar === HA_OLD_DEFAULTS.calendar) move.calendar = HA_DEFAULTS.calendar
  return Object.keys(move).length ? withHaTargets(base, move) : base
}

export interface AppState {
  plan: WeekPlan
  /** abgehakte Einträge je Einkauf (`trip:<Tag>`; alte Wochenlisten: Montag) */
  checked: Record<string, string[]>
  custom: Record<string, CustomItem[]>
  filters: Filters
  defaultServings: number
  pantry: PantryLot[]
  /** Einkäufe je Woche, damit Abhaken den Vorrat füllt (und Rückgängig ihn wieder leert) */
  bought: Record<string, BoughtMap>
  prices: PriceOverrides
  /** Frühstücke: Tag → Eintrag (1 Portion) */
  breakfast: WeekPlan
  /** gewählte Frühstücke je Woche (Schlüssel = Samstag, Wochenbeginn) */
  breakfastPicks: Record<string, string[]>
  /** Prep-Tag (ISO) je Woche (Schlüssel = Samstag); fehlt er, gilt der gelernte Wochentag, sonst der Sonntag der Woche */
  prepDays: Record<string, string>
  /** Wochen (Samstag), deren Prep-Tag ein später Einstieg war („heute vorbereiten“) – zählen nicht für den gelernten Wochentag */
  prepLate: string[]
  /** abgehakte Prep-Schritte je Woche */
  prepChecked: Record<string, string[]>
  /** erledigte Frühstücks-Vorbereitungen („Fertig vorbereitet“): Portionen im Vorrat, entnommene Zutaten (persönlich) */
  bfPreps: BfPrep[]
  /** Frühstücks-Bewertung nach dem Vorbereiten: `Prep-Tag:Rezept-Id` → 👍/🔁/👎 (eigenes Profil, Personen-Dokument) */
  bfRatings: Record<string, Rating>
  /** „Hat es bis mittags satt gemacht?“: `Prep-Tag:Rezept-Id` → −1 zu wenig · 0 passt · 1 zu viel (eigenes Profil) */
  bfSatiety: Record<string, PortionFeedback>
  /** weggeklickte Sättigungsfragen (`Prep-Tag:Rezept-Id`, nur lokal) */
  bfSatietyDismissed: string[]
  /** weggewischte Karten (zum Lernen), höchstens die letzten 400 */
  rejects: RejectEvent[]
  /** Bewertungen nach dem Essen: `Tag:Rezept-Id` → 👍/🔁/👎 (gehört zum Gericht; ältere Stände nur `Tag`, siehe sanitize) */
  ratings: Record<string, Rating>
  /** Tage, deren Bewertungsfrage weggeklickt wurde */
  ratingDismissed: string[]
  /** Menge nach dem Essen: `Tag:Rezept-Id` → −1 zu wenig · 0 passt · 1 zu viel (lernt den Portionsfaktor des Haushalts) */
  portionFeedback: Record<string, PortionFeedback>
  /** Abendessen von Hand verschoben/getauscht (nur lokal, fürs Lernen: mehrmals nach hinten → leichtes Minus) */
  moves: MoveEvent[]
  /** Wochenvorschlag: gewählte Wünsche je Woche (höchstens 26; eigenes Profil, Personen-Dokument `wish:<Woche>`) */
  wishLog: WishEntry[]
  /** Wochenvorschlag: getauschte Vorschläge (höchstens 60; eigenes Profil, Personen-Dokument `swap:<Tag>|<Id>`) */
  swaps: SwapEntry[]
  /** Frühstück vorschlagen: gegenüber der Vorbelegung geänderte Chips je Woche (höchstens 26; Personen-Dokument `bwish:<Woche>`) */
  bfWishLog: BfWishEntry[]
  /** Frühstück vorschlagen: getauschte Vorschläge (höchstens 60; Personen-Dokument `bswap:<Tag>|<Id>`) */
  bfSwaps: SwapEntry[]
  /** angetippte Beilagen, Salate und Dressings (höchstens 300; Haushalt, geteilt) – Vorauswahl siehe src/sideLearning.ts */
  sideLog: SideLogEntry[]
  /** gelernte Vorlieben gelten erst ab diesem Datum (nach „Zurücksetzen“) */
  tasteSince?: string
  /** Start-Checkliste: fehlt = läuft noch, 'done' = erledigt, 'dismissed' = ausgeblendet */
  onboarding?: 'done' | 'dismissed'
  /** Checkliste Schritt 4: Einkaufsliste wurde angesehen, während etwas geplant war */
  onboardingListSeen?: boolean
  /** Frühstückszeile in der Wochenansicht aufgeklappt */
  bfOpen?: boolean
  /** Rezeptansicht: klassische Schritte statt der Geräte-Schritte (pro Gerät/Nutzer gemerkt) */
  showClassicSteps?: boolean
  /** Darstellung: Wie Handy (Standard, fehlt) · Hell · Dunkel – persönlich, wird nicht mit der Familie geteilt */
  appearance?: Appearance
  /** Datum (ISO) der letzten Sicherungsdatei */
  lastBackup?: string
  /** weggeworfene Vorratsposten (höchstens die letzten 300) */
  wasted: WastedItem[]
  /** Wochen (Samstag, ISO), deren Rückblick-Karte weggeklickt wurde */
  reviewDismissed: string[]
  /** selbst angelegte Rezepte (Id beginnt mit "my-") */
  customRecipes: CustomRecipe[]
  /** selbst angelegte Zutaten, die nicht im Katalog stehen */
  customIngredients: CustomIngredient[]
  /** eigene Beilagen, die für alle Gerichte zur Wahl stehen („auch für andere Gerichte anbieten“ im Rezept-Editor; Haushalt, geteilt) */
  customSides: SideRecipe[]
  /** gelernte Gewichte: Zutat → Einheit → Gramm bzw. ml (im Rezept-Editor bestätigt, siehe src/data/learned-weights.ts) */
  learnedPieceGrams: LearnedGrams
  /** Zutaten, die du in den Vorrat getippt hast: Name → wie oft (lernt, wofür dir Rezepte fehlen) */
  pantryRequests: Record<string, number>
  /** zuletzt von Hand eingetragene Menge je Zutat, in der Einheit des Produkts (gelernt: wird beim nächsten Eintragen vorgeschlagen) */
  pantryAmounts: Record<string, number>
  /** Gewürze: Name → „da“ oder „alle“ (nur Gewürze, die du führst) */
  spices: Record<string, SpiceStatus>
  /** Mengen-Grundzutaten (Öl, Brühe …), die du führst, mit der zuletzt gehabten Form (gelernt: was gekauft wird) */
  staples: StapleMemos
  /** Home Assistant (optional) */
  ha?: HaSettings
  /** „gegessen“: Stücke Selbstgebackenes, Salat-Portionen, Grill-/Tapas-Abende – nur fürs Lernen (höchstens die letzten 400) */
  snacks: Snack[]
  /** gebackene Rezepte (Backen & Desserts) mit Datum – fürs Lernen (höchstens die letzten 200) */
  baked: { date: string; recipeId: string }[]
  /** Bewertung nach „Fertig gebacken“: Schlüssel `Datum:Rezept-ID` → 👍/🔁/👎 (fürs Lernen) */
  bakeRatings: Record<string, Rating>
  /** Backen einplanen: Tag → Backwaren (geteilt mit der Familie, siehe src/bakePlan.ts und src/sync.ts) */
  bakePlan: BakePlan
  /** Backvorschläge: angenommen/weggeklickt je Art – daraus lernt Yami, wie oft es vorschlagen darf (nur lokal) */
  bakeHints: BakeHint[]
  /** Familien-Abgleich: Stand des letzten Abgleichs, andere Personen, Hinweise (nur lokal; siehe src/sync.ts) */
  sync?: SyncLocal
  /** Einkäufe: Einkaufstag (ISO) → Entwurf/freigegeben und „Habe ich“-Antworten (geteilt, siehe src/tripState.ts) */
  trips: Record<string, TripState>
  /** Haupteinkaufstag (JS-Wochentag, 6 = Samstag); fehlt = Samstag (geteilt) */
  shopDay?: number
  /** Abschnitts-Reihenfolge der Einkaufsliste (Haushalt, geteilt); fehlt = Ladenreihenfolge `SHOP_ORDER` (Kaufland) */
  shopOrder?: string[]
  /** gelernter Einkaufstag, zu dem schon gefragt wurde („übernehmen?“) – nur lokal */
  shopDayAsked?: number
  /** „Im Vorrat führen?“ beantwortet: Zutat → ja/nein – nur lokal */
  stockAsk: Record<string, 'yes' | 'no'>
  /** gelernt: wie ihr Fleisch/Fisch einräumt (Kühlschrank/vakuumiert/eingefroren) je Produkt und `@Gruppe` – geteilt (siehe kitchen/storage.ts) */
  storePrefs: StorePrefs
  /** gelöschte Vorratsposten mit Grund (vergessen/aufgebraucht/weggeworfen) – geteilt, lernt „oft vergessen“ (höchstens 300) */
  removals: PantryRemoval[]
  /** automatische Verschiebungen, weil etwas fehlt – geteilt (höchstens 40) */
  shifts: ShiftRecord[]
  /**
   * „Esse ich nicht“: Zutaten, die diese Person nicht isst (src/avoid.ts). Eigenes Profil, Personen-Dokument `avoid:<Zutat>`;
   * beim Planen gilt die Vereinigung aller Personen. Startwert „Lachs“ (auch für ältere Stände ohne das Feld).
   */
  avoid: string[]
  /** „Soll ich … auf ‚Esse ich nicht‘ setzen?“ schon gefragt (Ja oder Nein → nie wieder) – Personen-Dokument `avoidno:<Zutat>` */
  avoidAsked: string[]
}

/** Warum ein Vorratsposten gelöscht wurde („Warum?“ nach dem Löschen) – lernt „oft vergessen“ und den Verbrauch */
export type RemovalReason = 'forgot' | 'used' | 'wasted'

export interface PantryRemoval {
  /** Id des gelöschten Postens (ein Grund je Posten – neu wählen überschreibt) */
  id: string
  /** ISO-Datum des Löschens */
  date: string
  name: string
  amount: number
  unit: string
  reason: RemovalReason
}
export const REMOVALS_MAX = 300

/** Yami hat ein Gericht verschoben, weil etwas fehlt (src/shortage.ts) – gemerkt gegen Ping-Pong und für „Rückgängig“ */
export interface ShiftRecord {
  id: string
  recipeId: string
  from: string
  to: string
  /** Gericht, das dafür von `to` auf `from` getauscht wurde (fehlt = `to` war frei) */
  other?: string
  /** was gefehlt hat */
  missing: string[]
  /** ISO-Datum der Verschiebung */
  date: string
  /** zurückgenommen (bleibt gemerkt: dasselbe Gericht wird dann nicht noch einmal automatisch verschoben) */
  undone?: true
}
export const SHIFTS_MAX = 40

/** Stand eines Einkaufs (Schlüssel = Einkaufstag) */
export interface TripState {
  /** freigegeben (ms) – erst dann geht die Liste an Home Assistant (Google Tasks) */
  released?: number
  /** Artikel, die bei der Freigabe auf der Liste standen (danach Hinzugekommenes = „neu seit Freigabe“) */
  sent?: string[]
  /** „Liste prüfen“: Artikel → habe ich / brauche ich */
  answers?: Record<string, 'have' | 'need'>
  /** „Habe ich – andere Menge“: Artikel → Menge, die noch da war (lernt „meist noch ~200 g da“, siehe usualHave) */
  have?: Record<string, number>
}

export const TRIPS_MAX = 60

/** Einkaufs-Stände prüfen (Speicher, Sicherung, Abgleich) */
export function sanitizeTrips(x: unknown): Record<string, TripState> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {}
  const out: Record<string, TripState> = {}
  for (const [d, v] of Object.entries(x as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).slice(-TRIPS_MAX)) {
    if (!ISO.test(d) || !v || typeof v !== 'object' || Array.isArray(v)) continue
    const t = v as Record<string, unknown>
    const st: TripState = {}
    if (isNum(t.released) && t.released > 0) st.released = t.released
    if (Array.isArray(t.sent)) st.sent = t.sent.filter((k): k is string => typeof k === 'string').slice(0, 300)
    if (t.answers && typeof t.answers === 'object' && !Array.isArray(t.answers)) {
      const a = Object.fromEntries(Object.entries(t.answers as Record<string, unknown>).filter(([k, v]) => k.length <= 80 && (v === 'have' || v === 'need'))) as TripState['answers']
      if (Object.keys(a!).length) st.answers = a
    }
    if (t.have && typeof t.have === 'object' && !Array.isArray(t.have)) {
      const h = Object.fromEntries(Object.entries(t.have as Record<string, unknown>).filter(([k, v]) => k.length <= 80 && isNum(v) && v > 0 && v < 1e6))
      if (Object.keys(h).length) st.have = h as Record<string, number>
    }
    if (Object.keys(st).length) out[d] = st
  }
  return out
}

/** gelöschte Posten mit Grund prüfen (Speicher, Sicherung, Abgleich) */
export function sanitizeRemovals(x: unknown): PantryRemoval[] {
  if (!Array.isArray(x)) return []
  const seen = new Set<string>()
  const out: PantryRemoval[] = []
  for (const r of x as Partial<PantryRemoval>[]) {
    if (!r || typeof r.id !== 'string' || !r.id || seen.has(r.id) || typeof r.name !== 'string' || !r.name || r.name.length > 80) continue
    if (typeof r.date !== 'string' || !ISO.test(r.date) || typeof r.unit !== 'string' || !isNum(r.amount) || r.amount < 0) continue
    if (r.reason !== 'forgot' && r.reason !== 'used' && r.reason !== 'wasted') continue
    seen.add(r.id)
    out.push({ id: r.id, date: r.date, name: r.name, amount: r.amount, unit: r.unit, reason: r.reason })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(-REMOVALS_MAX)
}

/** automatische Verschiebungen prüfen */
export function sanitizeShifts(x: unknown): ShiftRecord[] {
  if (!Array.isArray(x)) return []
  const seen = new Set<string>()
  const out: ShiftRecord[] = []
  for (const r of x as Partial<ShiftRecord>[]) {
    if (!r || typeof r.id !== 'string' || !r.id || seen.has(r.id) || typeof r.recipeId !== 'string' || !RECIPE_BY_ID[r.recipeId]) continue
    if (typeof r.from !== 'string' || !ISO.test(r.from) || typeof r.to !== 'string' || !ISO.test(r.to) || typeof r.date !== 'string' || !ISO.test(r.date)) continue
    seen.add(r.id)
    out.push({
      id: r.id, recipeId: r.recipeId, from: r.from, to: r.to, date: r.date,
      missing: Array.isArray(r.missing) ? r.missing.filter((n): n is string => typeof n === 'string').slice(0, 8) : [],
      ...(typeof r.other === 'string' && RECIPE_BY_ID[r.other] ? { other: r.other } : {}),
      ...(r.undone === true ? { undone: true as const } : {}),
    })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(-SHIFTS_MAX)
}

const validWeekday = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6

/** höchstens so viele gegessene Stücke werden gespeichert */
export const SNACKS_MAX = 400

/**
 * Felder früherer App-Stände (Kalorienziel, Wiegen), die es nicht mehr gibt: werden beim Laden (Speicher, Sicherung)
 * verworfen. Ein älterer Stand mit diesen Feldern lädt ganz normal.
 */
export const LEGACY_KEYS = ['profile', 'weighIns', 'adjustDecidedAt', 'profileCreated'] as const

const KEY = 'yami-state-v1'

const INITIAL: AppState = {
  plan: {},
  checked: {},
  custom: {},
  filters: EMPTY_FILTERS,
  defaultServings: 2,
  pantry: [],
  bought: {},
  prices: {},
  breakfast: {},
  breakfastPicks: {},
  prepDays: {},
  prepLate: [],
  prepChecked: {},
  bfPreps: [],
  bfRatings: {},
  bfSatiety: {},
  bfSatietyDismissed: [],
  // immer gespeichert → daran erkennt load() einen Stand von vor der Start-Checkliste
  onboardingListSeen: false,
  rejects: [],
  ratings: {},
  ratingDismissed: [],
  portionFeedback: {},
  moves: [],
  wishLog: [],
  swaps: [],
  bfWishLog: [],
  bfSwaps: [],
  sideLog: [],
  wasted: [],
  reviewDismissed: [],
  customRecipes: [],
  customIngredients: [],
  customSides: [],
  learnedPieceGrams: {},
  pantryRequests: {},
  pantryAmounts: {},
  spices: {},
  staples: {},
  snacks: [],
  baked: [],
  bakeRatings: {},
  bakePlan: {},
  bakeHints: [],
  trips: {},
  stockAsk: {},
  storePrefs: {},
  removals: [],
  shifts: [],
  avoid: AVOID_DEFAULT,
  avoidAsked: [],
}

const hasData = (s: AppState, saved: Record<string, unknown>) =>
  !!saved.profile || [s.plan, s.breakfast, s.breakfastPicks].some((o) => o && Object.values(o).some((v) => (Array.isArray(v) ? v.length : v)))

const ISO = /^\d{4}-\d{2}-\d{2}$/
/** Schlüssel `Tag:Rezept-Id` (Bewertung/Portion eines Abendessens) */
const DISH_KEY = /^\d{4}-\d{2}-\d{2}:.+/
const MAX_IMAGE = 300_000
/** Foto eines eigenen Rezepts als Daten-URL, wie es gespeichert und abgeglichen wird */
export const isPhotoData = (x: unknown): x is string => typeof x === 'string' && x.startsWith('data:image/') && x.length <= MAX_IMAGE

function validIngredient(x: unknown): x is CustomIngredient {
  const c = x as Partial<CustomIngredient> | null
  return (
    !!c && typeof c.name === 'string' && c.name.trim() !== '' && c.name.length <= 60 && typeof c.cat === 'string' && c.cat in SHOP_LABEL &&
    Number.isFinite(c.kcal) && Number.isFinite(c.protein) && typeof c.unit === 'string' && c.unit !== '' &&
    (c.gramsPerPiece == null || (Number.isFinite(c.gramsPerPiece) && c.gramsPerPiece > 0))
  )
}

/** Zutatenzeile eines eigenen Rezepts bzw. einer eigenen Beilage; null = unbekannt oder kaputt */
function validRow(x: unknown): Ingredient | null {
  const i = x as Partial<Ingredient> | null
  return !!i && typeof i.name === 'string' && !!CATALOG[i.name] && typeof i.unit === 'string' && (i.amount === null || Number.isFinite(i.amount))
    ? { name: i.name, amount: i.amount as number | null, unit: i.unit }
    : null
}

/** Eigenes Rezept prüfen; Zutaten, die es nicht (mehr) gibt, entfallen */
function validRecipe(x: unknown): CustomRecipe | null {
  const c = x as Partial<CustomRecipe> | null
  if (!c || typeof c.id !== 'string' || !c.id.startsWith('my-') || typeof c.title !== 'string' || !c.title.trim()) return null
  if (c.meal !== 'dinner' && c.meal !== 'breakfast' && c.meal !== 'dessert') return null
  if (!c.cuisine || !(c.cuisine in CUISINE_LABEL) || !c.type || !(c.type in TYPE_LABEL)) return null
  if (!Array.isArray(c.ingredients) || !Array.isArray(c.steps)) return null
  const rows = c.ingredients.map(validRow)
  const ingredients = rows.filter((i): i is Ingredient => !!i)
  if (!ingredients.length) return null
  const stepRows = c.steps.map((s: unknown) => (typeof s === 'string' && s.trim() ? s.trim() : null))
  // Beilagen: Verweise wandern mit, wenn eine Zeile wegfällt; bleibt nichts Sinnvolles übrig, ist es ein Rezept ohne Beilage
  const sideMarks = c.meal === 'dinner' ? remapMarks(readMarks(c.sideMarks), rows, rows, stepRows) : []
  const b = c.breakfast
  const breakfast =
    c.meal === 'breakfast'
      ? {
          type: b && b.type in BREAKFAST_LABEL ? (b.type as BreakfastType) : ('herzhaft' as BreakfastType),
          fridgeDays: b && Number.isFinite(b.fridgeDays) && b.fridgeDays > 0 ? b.fridgeDays : 3,
          freezer: !!b?.freezer,
          container: b && typeof b.container === 'string' && b.container ? b.container : 'Glas',
          morning: b && typeof b.morning === 'string' ? b.morning : '',
        }
      : undefined
  const image = isPhotoData(c.image) ? c.image : undefined
  const source = validSource(c.source)
  return {
    id: c.id,
    title: c.title.trim().slice(0, 120),
    meal: c.meal,
    cuisine: c.cuisine as Cuisine,
    type: c.type as DishType,
    time: Number.isFinite(c.time) && c.time! > 0 ? Math.round(c.time!) : 30,
    servings: Number.isFinite(c.servings) && c.servings! >= 1 ? Math.round(c.servings!) : c.meal === 'breakfast' ? 1 : c.meal === 'dessert' ? 4 : 2,
    ingredients,
    steps: stepRows.filter((s): s is string => s !== null),
    image,
    ...(!image && typeof c.photo === 'string' && /^[a-z0-9]{1,20}$/.test(c.photo) ? { photo: c.photo } : {}),
    breakfast,
    created: typeof c.created === 'string' && ISO.test(c.created) ? c.created : '1970-01-01',
    ...(source ? { source } : {}),
    ...(sideMarks.length ? { sideMarks } : {}),
  }
}

export const CUSTOM_SIDES_MAX = 100

/** eigene Beilagen prüfen (Zutaten müssen schon registriert sein) */
function validSides(x: unknown[]): SideRecipe[] {
  const out: SideRecipe[] = []
  const int = (v: unknown, min: number, max: number, d: number) => (isNum(v) ? Math.min(max, Math.max(min, Math.round(v))) : d)
  for (const s of x as (Partial<SideRecipe> | null)[]) {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || !s.id.startsWith(OWN_SIDE_PREFIX) || s.id.length > 60 || out.some((o) => o.id === s.id)) continue
    const title = typeof s.title === 'string' ? s.title.trim().slice(0, SIDE_TITLE_MAX) : ''
    if (!title || !s.slot || !SIDE_SLOTS.includes(s.slot) || !Array.isArray(s.ingredients) || !Array.isArray(s.steps)) continue
    const ingredients = s.ingredients.map(validRow).filter((i): i is Ingredient => !!i)
    if (!ingredients.length) continue
    out.push({
      id: s.id, title, dativ: typeof s.dativ === 'string' && s.dativ.trim() ? s.dativ.trim().slice(0, SIDE_TITLE_MAX + 1) : dativOf(title),
      slot: s.slot, icon: SIDE_SLOT_ICON[s.slot], servings: int(s.servings, 1, 50, 2), lead: int(s.lead, 1, 24 * 60, 30), ingredients,
      steps: s.steps.flatMap((t) => (t && typeof t.text === 'string' && t.text.trim() ? [{ text: t.text.trim() }] : [])),
    })
  }
  return out.slice(-CUSTOM_SIDES_MAX)
}

/** Herkunft eines importierten Rezepts: bekannte Art, Link nur http(s) */
export function validSource(x: unknown): RecipeSource | undefined {
  const s = x as Partial<RecipeSource> | null
  if (!s || typeof s !== 'object' || typeof s.kind !== 'string' || !(s.kind in SOURCE_LABEL)) return undefined
  const url = typeof s.url === 'string' && /^https?:\/\/\S+$/i.test(s.url) && s.url.length <= 2000 ? s.url : undefined
  return url ? { kind: s.kind as SourceKind, url } : { kind: s.kind as SourceKind }
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Vorratsposten (auch „entnommen“-Einträge im Plan) prüfen; fehlende Id wird ergänzt, Zahlen als Text umgewandelt */
function validLot(x: unknown): PantryLot | null {
  const l = x as Partial<PantryLot> | null
  if (!l || typeof l !== 'object' || typeof l.name !== 'string' || !l.name || typeof l.unit !== 'string') return null
  const amount = typeof l.amount === 'string' ? parseFloat(l.amount) : l.amount
  if (!isNum(amount) || amount <= 1e-6 || typeof l.expires !== 'string' || !ISO.test(l.expires)) return null
  // Lagerung: fehlt = Kühlschrank (alte Posten); aufgetaut nur mit gültigem Datum
  const store = l.store === 'vacuum' || l.store === 'frozen' ? { store: l.store } : {}
  const thawed = !store.store && typeof l.thawed === 'string' && ISO.test(l.thawed) ? { thawed: l.thawed } : {}
  const fresh = store.store === 'frozen' && typeof l.fresh === 'string' && ISO.test(l.fresh) ? { fresh: l.fresh } : {}
  return { id: typeof l.id === 'string' && l.id ? l.id : uid(), name: l.name, amount, unit: l.unit, expires: l.expires, ...store, ...thawed, ...fresh }
}

/** gemerkte Mengen: nur sinnvolle Zahlen */
export function sanitizePantryAmounts(x: unknown): Record<string, number> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {}
  return Object.fromEntries(Object.entries(x).filter(([k, v]) => k.length <= 60 && isNum(v) && v > 0 && v <= 100000).slice(-300)) as Record<string, number>
}

/** gelernte Lagerung: nur bekannte Arten mit endlichen Gewichten */
export function sanitizeStorePrefs(x: unknown): StorePrefs {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {}
  const out: StorePrefs = {}
  for (const [k, v] of Object.entries(x as Record<string, unknown>).slice(-300)) {
    if (k.length > 60 || !v || typeof v !== 'object' || Array.isArray(v)) continue
    const m: StorePrefs[string] = {}
    for (const st of STORES) {
      const n = (v as Record<string, unknown>)[st]
      if (typeof n === 'number' && Number.isFinite(n) && n > 0) m[st] = Math.min(n, 100)
    }
    if (Object.keys(m).length) out[k] = m
  }
  return out
}

function validEntry(e: PlanEntry, defaultServings: number): PlanEntry {
  const servings = isNum(e.servings) && e.servings >= 1 ? Math.min(12, Math.round(e.servings)) : defaultServings
  const status = e.status === 'cooked' || e.status === 'skipped' ? e.status : undefined
  const consumed = Array.isArray(e.consumed) ? e.consumed.map(validLot).filter((l): l is PantryLot => !!l) : undefined
  const prep = typeof e.prep === 'string' && e.prep ? e.prep : undefined
  // Ersatz für dieses Gericht: nur bekannte Zutaten (Produkt vorhanden), höchstens ein paar
  const swap = e.swap && typeof e.swap === 'object' && !Array.isArray(e.swap)
    ? Object.fromEntries(Object.entries(e.swap).filter(([a, b]) => typeof b === 'string' && a !== b && !!PRODUCTS[a] && !!PRODUCTS[b]).slice(0, 6))
    : undefined
  return {
    recipeId: e.recipeId, servings, ...(status ? { status } : {}), ...(consumed ? { consumed } : {}), ...(prep ? { prep } : {}),
    ...(swap && Object.keys(swap).length ? { swap } : {}),
    // Beilagen, Salat, Dressing: nur was es gibt und zum Gericht passt (Unbekanntes = Original); eine eigene Beilage, die noch
    // nicht angekommen ist, bleibt stehen (kommt beim Abgleich in einem anderen Dokument)
    ...cleanChoice(RECIPE_BY_ID[e.recipeId], e, true),
  }
}

const renameKey = (n: string) => RENAMED[n] ?? n

function renamedRow(i: Ingredient): Ingredient {
  if (!i || !(i.name in RENAMED)) return i
  const name = renameKey(i.name)
  const prod = PRODUCTS[name]
  const amount = i.amount != null && prod && i.unit !== prod.unit ? toBase(name, i.amount, i.unit, prod) : i.amount
  return amount == null && i.amount != null ? { ...i, name } : { ...i, name, amount, unit: i.amount != null && prod && amount != null ? prod.unit : i.unit }
}

/** eigenes Rezept mit umbenannten Zutaten; die Beilagen-Markierung nennt Zutaten beim Namen und zieht mit um */
function withRenamed(r: CustomRecipe): CustomRecipe {
  const ingredients = r.ingredients.map(renamedRow)
  const { sideMarks, ...rest } = r
  if (!sideMarks || !Array.isArray(r.steps)) return { ...rest, ingredients }
  return { ...rest, ingredients, sideMarks: remapMarks(readMarks(sideMarks), r.ingredients, ingredients, r.steps) }
}

/** Umbenennungen zusammengeführter Zutaten (RENAMED) in einem gespeicherten Stand nachziehen */
export function migrateNames(state: AppState): AppState {
  const keys = (o: Record<string, unknown>) => Object.keys(o).some((k) => k in RENAMED)
  const rekey = <T,>(o: Record<string, T>, merge: (a: T, b: T) => T): Record<string, T> => {
    if (!keys(o)) return o
    const out: Record<string, T> = {}
    for (const [k, v] of Object.entries(o)) {
      const nk = renameKey(k)
      out[nk] = nk in out ? merge(out[nk], v) : v
    }
    return out
  }
  const next = { ...state }
  // Vorrat: Menge in die Einheit des neuen Produkts umrechnen (z. B. 400 g Kalbfleisch Schnitzel → Stück)
  if (Array.isArray(next.pantry) && next.pantry.some((l) => l && l.name in RENAMED)) {
    next.pantry = next.pantry.map((l) => {
      if (!l || !(l.name in RENAMED)) return l
      const name = renameKey(l.name)
      const prod = PRODUCTS[name]
      const amount = prod && l.unit !== prod.unit ? toBase(name, l.amount, l.unit, prod) : l.amount
      return amount == null ? { ...l, name } : { ...l, name, amount, unit: prod ? prod.unit : l.unit }
    })
  }
  // Vorrat in einer früheren Einheit (z. B. Ciabatta in Stück → jetzt Scheiben) in die Einheit des Produkts umrechnen
  if (Array.isArray(next.pantry))
    next.pantry = next.pantry.map((l) => {
      const prod = l && typeof l.name === 'string' ? PRODUCTS[l.name] : undefined
      if (!prod || typeof l.unit !== 'string' || l.unit === prod.unit || typeof l.amount !== 'number') return l
      const amount = toBase(l.name, l.amount, l.unit, prod)
      return amount == null ? l : { ...l, amount, unit: prod.unit }
    })
  if (Array.isArray(next.wasted)) next.wasted = next.wasted.map((w) => (w && w.name in RENAMED ? { ...w, name: renameKey(w.name) } : w))
  if (Array.isArray(next.customRecipes))
    next.customRecipes = next.customRecipes.map((r) =>
      r && Array.isArray(r.ingredients) && r.ingredients.some((i) => i && i.name in RENAMED)
        ? withRenamed(r)
        : r,
    )
  if (Array.isArray(next.customSides))
    next.customSides = next.customSides.map((s) => (s && Array.isArray(s.ingredients) && s.ingredients.some((i) => i && i.name in RENAMED) ? { ...s, ingredients: s.ingredients.map(renamedRow) } : s))
  // selbst eingetragene Preise und Abhak-Stände gelten für die alte Packung/Einheit – bei umbenannten Zutaten verwerfen
  if (next.prices && typeof next.prices === 'object' && keys(next.prices)) next.prices = Object.fromEntries(Object.entries(next.prices).filter(([k]) => !(k in RENAMED)))
  next.learnedPieceGrams = rekey(next.learnedPieceGrams, (a, b) => ({ ...b, ...a }))
  if (next.pantryRequests && typeof next.pantryRequests === 'object') next.pantryRequests = rekey(next.pantryRequests, (a, b) => a + b)
  if (next.bought && typeof next.bought === 'object')
    next.bought = Object.fromEntries(
      Object.entries(next.bought).map(([w, m]) => [w, m && typeof m === 'object' ? Object.fromEntries(Object.entries(m).filter(([k]) => !(k in RENAMED))) : m]),
    )
  if (next.checked && typeof next.checked === 'object')
    next.checked = Object.fromEntries(
      Object.entries(next.checked).map(([w, ks]) => [w, Array.isArray(ks) ? ks.filter((k) => !(typeof k === 'string' && k in RENAMED)) : ks]),
    )
  if (next.ha && typeof next.ha === 'object' && next.ha.items) next.ha = { ...next.ha, items: rekey(next.ha.items, (a) => a) }
  return next
}

const isMondayKey = (k: unknown): k is string => typeof k === 'string' && ISO.test(k) && parseIso(k).getDay() === 1
/** alter Wochenschlüssel (Montag) → Samstag davor: die Sa–Fr-Woche mit denselben Arbeitstagen Mo–Fr */
const newWeekKey = (k: string) => (isMondayKey(k) ? addDaysIso(k, -2) : k)

/**
 * Wochenschlüssel von Montag (Mo–So-Woche, bis Dez. 2026) auf Samstag (Sa–Fr-Woche) umstellen: Frühstücks-Wahl,
 * Prep-Tag, später Einstieg, abgehakte Prep-Schritte, Vorbereitungen, weggeklickte Rückblicke.
 * Jede alte Woche geht auf den Samstag davor – dieselben Arbeitstage Mo–Fr und derselbe Prep-Sonntag liegen in der
 * neuen Woche. Erkennung am Wochentag (neue Schlüssel sind nie Montage) → idempotent, gilt auch für alte Sicherungen.
 * Gibt es beide Schlüssel schon, gewinnt der neue; Listen werden vereinigt.
 */
export function migrateWeekKeys(state: AppState): AppState {
  const rekey = <T,>(o: Record<string, T>, merge: (newer: T, older: T) => T): Record<string, T> => {
    if (!o || typeof o !== 'object' || !Object.keys(o).some(isMondayKey)) return o
    const out: Record<string, T> = {}
    for (const [k, v] of Object.entries(o)) if (!isMondayKey(k)) out[k] = v
    for (const [k, v] of Object.entries(o)) if (isMondayKey(k)) out[newWeekKey(k)] = newWeekKey(k) in out ? merge(out[newWeekKey(k)], v) : v
    return out
  }
  const union = <T,>(a: T[], b: T[]) => (Array.isArray(a) && Array.isArray(b) ? [...new Set([...a, ...b])] : a)
  const list = (xs: unknown) => (Array.isArray(xs) && xs.some(isMondayKey) ? [...new Set(xs.map((k) => (typeof k === 'string' ? newWeekKey(k) : k)))] : xs)
  const next = { ...state }
  next.breakfastPicks = rekey(next.breakfastPicks, (a) => a)
  next.prepDays = rekey(next.prepDays, (a) => a)
  next.prepChecked = rekey(next.prepChecked, union)
  next.prepLate = list(next.prepLate) as string[]
  next.reviewDismissed = list(next.reviewDismissed) as string[]
  if (Array.isArray(next.bfPreps) && next.bfPreps.some((p) => isMondayKey(p?.week)))
    next.bfPreps = next.bfPreps.map((p) => (p && isMondayKey(p.week) ? { ...p, week: newWeekKey(p.week) } : p))
  return next
}

/** Stand aus beliebigen Daten (localStorage oder Sicherungsdatei) machen: falsche Typen verwerfen, Rezepte ohne Eintrag entfernen */
export function sanitize(parsed: unknown): AppState {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    registerCustom([], [])
    return INITIAL
  }
  // Felder mit falschem Typ (z. B. "plan": null) verwerfen statt die App abstürzen zu lassen
  const saved: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(parsed)) {
    const ref = (INITIAL as unknown as Record<string, unknown>)[k]
    if (ref === undefined || v == null) {
      if (v != null) saved[k] = v
      continue
    }
    if (Array.isArray(ref) ? Array.isArray(v) : typeof ref === typeof v && !Array.isArray(v)) saved[k] = v
  }
  if (typeof saved.lastBackup !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saved.lastBackup)) delete saved.lastBackup
  // frühere Felder (Kalorienziel, Wiegen) verwerfen – sie würden sonst unbemerkt weitergespeichert
  const { profile: _profile, weighIns: _weighIns, adjustDecidedAt: _adjust, profileCreated: _created, ...current } = saved
  const state: AppState = { ...INITIAL, ...(current as Partial<AppState>), filters: { ...EMPTY_FILTERS, ...(saved.filters as object) } }
  // Neue Küchen („Griechisch“, „Amerikanisch“, „Spanisch“): wer alle bisherigen Küchen gewählt hatte, soll sie ebenfalls sehen
  if (Array.isArray(state.filters.cuisines)) {
    let cs = state.filters.cuisines
    if (cs.includes('de') && cs.includes('it') && cs.includes('as') && !cs.includes('gr')) cs = [...cs, 'gr']
    if (cs.includes('de') && cs.includes('it') && cs.includes('as') && cs.includes('gr') && !cs.includes('us')) cs = [...cs, 'us']
    // „Spanisch“: wer alle übrigen Küchen gewählt hatte, bekommt sie dazu
    if (cs.includes('de') && cs.includes('it') && cs.includes('as') && cs.includes('gr') && cs.includes('us') && !cs.includes('es')) cs = [...cs, 'es']
    if (cs !== state.filters.cuisines) state.filters = { ...state.filters, cuisines: cs }
  }
  // gelernte Gewichte zuerst: schon das Umbenennen und Umrechnen des Vorrats rechnet damit
  state.learnedPieceGrams = sanitizeLearnedGrams(state.learnedPieceGrams)
  registerLearnedGrams(state.learnedPieceGrams)
  // Importe aus Dez. 2026 einmalig korrigieren (nur unveränderte) – vor dem Umbenennen, die Prüfsumme gilt für den alten Text
  Object.assign(state, fixImports(state))
  // zusammengeführte Zutaten (z. B. „Tomaten reif“ → „Tomate“) umbenennen, bevor eigene Rezepte geprüft werden
  Object.assign(state, migrateNames(state))
  // Planungswoche Sa–Fr: alte Montags-Schlüssel umrechnen (vor den Prüfungen unten)
  Object.assign(state, migrateWeekKeys(state))
  // Eigene Zutaten und Rezepte prüfen und eintragen, bevor der Plan geprüft wird (der Plan darf auf sie zeigen)
  state.customIngredients = state.customIngredients.filter((c) => validIngredient(c) && !(c.name in RENAMED))
  registerCustom(state.customIngredients, [], state.learnedPieceGrams)
  const seen = new Set<string>()
  state.customRecipes = state.customRecipes
    .map(validRecipe)
    .filter((r): r is CustomRecipe => !!r && !seen.has(r.id) && !!seen.add(r.id))
  // eigene Beilagen ebenfalls vor dem Plan: sonst gälte ihre Wahl dort als unbekannt
  state.customSides = validSides(state.customSides)
  registerCustom(state.customIngredients, state.customRecipes, state.learnedPieceGrams, state.customSides)
  // Vorrat & Plan-Einträge Stück für Stück prüfen (kaputte Posten würden sonst beim Abziehen/Rechnen abstürzen oder NaN liefern)
  state.pantry = state.pantry.map(validLot).filter((l): l is PantryLot => !!l)
  // Einträge zu Rezepten, die es nicht mehr gibt, entfernen
  const clean = (p: WeekPlan, servings: number) =>
    Object.fromEntries(
      Object.entries(p)
        .filter(([d, e]) => ISO.test(d) && e && typeof e === 'object' && RECIPE_BY_ID[e.recipeId])
        .map(([d, e]) => [d, validEntry(e!, servings)]),
    )
  if (!Number.isFinite(state.defaultServings) || state.defaultServings < 1) state.defaultServings = INITIAL.defaultServings
  state.defaultServings = Math.min(12, Math.round(state.defaultServings))
  state.plan = clean(state.plan, state.defaultServings)
  state.breakfast = clean(state.breakfast, 1)
  state.breakfastPicks = Object.fromEntries(
    Object.entries(state.breakfastPicks).map(([k, ids]) => [k, (Array.isArray(ids) ? ids : []).filter((id) => RECIPE_BY_ID[id])]),
  )
  state.prepDays = Object.fromEntries(
    Object.entries(state.prepDays).filter(([k, v]) => ISO.test(k) && typeof v === 'string' && ISO.test(v) && v < addDaysIso(k, 6) && v >= addDaysIso(k, 1)),
  )
  state.prepLate = Array.isArray(state.prepLate) ? [...new Set(state.prepLate.filter((k): k is string => typeof k === 'string' && !!state.prepDays[k]))] : []
  const validWaste = (w: unknown): w is WastedItem => {
    const x = w as Partial<WastedItem> | null
    return (
      !!x && typeof x.name === 'string' && typeof x.unit === 'string' && typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) &&
      Number.isFinite(x.amount) && Number.isFinite(x.value)
    )
  }
  state.wasted = state.wasted.filter(validWaste).slice(-WASTED_MAX)
  state.pantryRequests = Object.fromEntries(
    Object.entries(state.pantryRequests)
      .filter(([k, v]) => typeof v === 'number' && Number.isFinite(v) && v > 0 && k.length <= 60)
      .slice(-200),
  )
  state.pantryAmounts = sanitizePantryAmounts(state.pantryAmounts)
  state.spices = sanitizeSpices(state.spices)
  state.staples = rememberStaples(sanitizeMemos(state.staples), Array.isArray(state.pantry) ? state.pantry : [])
  state.rejects = state.rejects.filter((r) => !!r && typeof r.id === 'string' && typeof r.date === 'string' && ISO.test(r.date)).slice(-400)
  // Bewertung/Portion gehören zum Gericht: `Tag:Rezept-Id`; ältere Stände (nur `Tag`) → dem dort geplanten Gericht zuordnen
  const dishKeyed = <T,>(m: Record<string, T>) =>
    Object.fromEntries(
      Object.entries(m).map(([k, v]) => {
        const id = ISO.test(k) ? state.plan[k]?.recipeId : undefined
        return [id && !(`${k}:${id}` in m) ? `${k}:${id}` : k, v]
      }),
    ) as Record<string, T>
  const dishOk = (k: string) => ISO.test(k) || DISH_KEY.test(k)
  state.ratings = dishKeyed(Object.fromEntries(Object.entries(state.ratings).filter(([d, v]) => dishOk(d) && (v === 'up' || v === 'again' || v === 'down'))))
  state.ratingDismissed = state.ratingDismissed.filter((d) => typeof d === 'string')
  state.portionFeedback = dishKeyed(
    Object.fromEntries(
      Object.entries(state.portionFeedback)
        .filter(([d, v]) => dishOk(d) && (v === -1 || v === 0 || v === 1))
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-120),
    ),
  )
  state.moves = state.moves
    .filter((x) => !!x && typeof x.recipeId === 'string' && [x.date, x.from, x.to].every((d) => typeof d === 'string' && ISO.test(d)))
    .map((x) => ({ date: x.date, recipeId: x.recipeId, from: x.from, to: x.to }))
    .slice(-100)
  state.wishLog = sanitizeWishLog(state.wishLog)
  state.swaps = sanitizeSwaps(state.swaps)
  state.bfWishLog = sanitizeBfWishLog(state.bfWishLog)
  state.bfSwaps = sanitizeSwaps(state.bfSwaps)
  state.sideLog = sanitizeSideLog(state.sideLog)
  state.bought = Object.fromEntries(
    Object.entries(state.bought)
      .filter(([, m]) => m && typeof m === 'object' && !Array.isArray(m))
      .map(([w, m]) => [w, Object.fromEntries(Object.entries(m).filter(([, b]) => !!b && typeof b.lotId === 'string' && isNum(b.amount)))]),
  )
  state.checked = Object.fromEntries(Object.entries(state.checked).map(([w, ks]) => [w, Array.isArray(ks) ? ks.filter((k) => typeof k === 'string') : []]))
  state.custom = Object.fromEntries(
    Object.entries(state.custom).map(([w, xs]) => [
      w,
      Array.isArray(xs) ? xs.filter((c) => !!c && typeof c.id === 'string' && typeof c.name === 'string' && c.cat in SHOP_LABEL) : [],
    ]),
  )
  state.prices = Object.fromEntries(Object.entries(state.prices).filter(([, p]) => !!p && isNum(p.pack) && p.pack > 0 && isNum(p.price) && p.price >= 0))
  if (typeof state.showClassicSteps !== 'boolean') delete state.showClassicSteps
  if (!isAppearance(state.appearance) || state.appearance === 'system') delete state.appearance
  state.ha = sanitizeHa(saved.ha)
  if (!state.ha) delete state.ha
  state.sync = sanitizeSync(saved.sync)
  if (!state.sync) delete state.sync
  state.reviewDismissed = state.reviewDismissed.filter((k) => typeof k === 'string').slice(-60)
  // Backen & Desserts: Gegessenes (fürs Lernen; frühere kcal/Eiweiß-Angaben fallen weg), Gebackenes, Bewertungen
  state.snacks = state.snacks
    .filter((x) => !!x && typeof x.date === 'string' && ISO.test(x.date) && typeof x.name === 'string' && x.name !== '')
    .map((x): Snack => ({ date: x.date, name: x.name.slice(0, 80), ...(typeof x.recipeId === 'string' && x.recipeId ? { recipeId: x.recipeId } : {}) }))
    .slice(-SNACKS_MAX)
  state.baked = state.baked
    .filter((x) => !!x && typeof x.date === 'string' && ISO.test(x.date) && typeof x.recipeId === 'string' && !!RECIPE_BY_ID[x.recipeId])
    .map((x) => ({ date: x.date, recipeId: x.recipeId }))
    .slice(-200)
  state.bakeRatings = Object.fromEntries(
    Object.entries(state.bakeRatings)
      .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}:.+/.test(k) && !!RECIPE_BY_ID[k.slice(11)] && (v === 'up' || v === 'again' || v === 'down'))
      .slice(-200),
  )
  // Frühstück: Vorbereitungen, Bewertungen, Sättigung
  state.bfPreps = sanitizePreps(state.bfPreps)
  const prepKeyOk = (k: string) => /^\d{4}-\d{2}-\d{2}:.+/.test(k) && !!RECIPE_BY_ID[k.slice(11)]
  state.bfRatings = Object.fromEntries(Object.entries(state.bfRatings).filter(([k, v]) => prepKeyOk(k) && (v === 'up' || v === 'again' || v === 'down')).slice(-200))
  state.bfSatiety = Object.fromEntries(Object.entries(state.bfSatiety).filter(([k, v]) => prepKeyOk(k) && (v === -1 || v === 0 || v === 1)).slice(-200))
  state.bfSatietyDismissed = state.bfSatietyDismissed.filter((k) => typeof k === 'string').slice(-60)
  state.bakePlan = sanitizeBakePlan(state.bakePlan)
  state.bakeHints = sanitizeBakeHints(state.bakeHints)
  // Einkäufe (Entwurf/freigegeben, „Habe ich“), Einkaufstag
  state.trips = sanitizeTrips(state.trips)
  if (!validWeekday(state.shopDay)) delete state.shopDay
  if (!validWeekday(state.shopDayAsked)) delete state.shopDayAsked
  if (!(Array.isArray(state.shopOrder) && state.shopOrder.length > 0 && state.shopOrder.length <= 20 && state.shopOrder.every((c) => typeof c === 'string' && c in SHOP_LABEL))) delete state.shopOrder
  state.removals = sanitizeRemovals(state.removals)
  state.shifts = sanitizeShifts(state.shifts)
  state.stockAsk = Object.fromEntries(Object.entries(state.stockAsk).filter(([k, v]) => k.length <= 60 && (v === 'yes' || v === 'no')).slice(-200))
  state.storePrefs = sanitizeStorePrefs(state.storePrefs)
  // „Esse ich nicht“: fehlt das Feld (Stand von vorher), gilt der Startwert „Lachs“ (über INITIAL); eine leere Liste bleibt leer
  state.avoid = sanitizeAvoid(state.avoid)
  state.avoidAsked = sanitizeAvoid(state.avoidAsked)
  state.bought = Object.fromEntries(
    Object.entries(state.bought).map(([w, m]) => [w, Object.fromEntries(Object.entries(m).map(([k, b]) => [k, typeof b.at === 'string' && ISO.test(b.at) ? b : { lotId: b.lotId, amount: b.amount }]))]),
  )
  // Stand von vor der Start-Checkliste: wer die App schon benutzt hat, bekommt sie nicht mehr
  if (!state.onboarding && !('onboardingListSeen' in saved) && hasData(state, saved)) state.onboarding = 'done'
  return state
}

/** Schlüssel eines Standes (zum Erkennen einer Sicherungsdatei) */
export const STATE_KEYS = Object.keys(INITIAL)

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      if (Array.isArray(saved?.customRecipes)) saved.customRecipes = photos.unpack(saved.customRecipes)
      return sanitize(saved)
    }
  } catch {
    /* privates Fenster o. Ä. – mit leerem Zustand starten */
  }
  return INITIAL
}

/** gespeicherter Stand als Text (für den Umzug der Fotos vor dem Start) */
export function savedText(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** sichern; Fotos, die schon im Fotospeicher liegen, nur als Verweis */
const save = (s: AppState) => tryStore(KEY, JSON.stringify({ ...s, customRecipes: photos.pack(s.customRecipes) }))

export function useAppState() {
  const [state, setState] = useState<AppState>(load)
  const latest = useRef(state)
  latest.current = state
  // eigene Zutaten/Rezepte vor dem Rendern in die Verzeichnisse eintragen (auch nach Rückgängig/Import); idempotent
  registerCustom(state.customIngredients, state.customRecipes, state.learnedPieceGrams, state.customSides)
  // Lernen: welche Grundzutaten (und in welcher Form) im Vorrat geführt werden, merkt sich die App
  useEffect(() => {
    setState((s) => {
      const m = rememberStaples(s.staples, s.pantry)
      return m === s.staples ? s : { ...s, staples: m }
    })
  }, [state.pantry])
  useEffect(() => {
    // klappt es nicht (Speicher voll), läuft die App weiter und meldet es oben (StorageBanner)
    save(state)
    void movePhotos()
  }, [state])
  const showPhotos = () =>
    setState((s) => {
      const customRecipes = photos.unpack(s.customRecipes)
      return customRecipes === s.customRecipes ? s : { ...s, customRecipes }
    })
  // neue Fotos auslagern, danach ohne sie sichern; war der Fotospeicher erst jetzt lesbar, fehlende Fotos nachreichen
  const movePhotos = async () => {
    if (!(await photos.store(latest.current.customRecipes.flatMap((r) => (r.image ? [r.image] : []))))) return
    save(latest.current)
    showPhotos()
  }
  useEffect(() => {
    void photosReady.then((ok) => ok && showPhotos())
    const onVis = () => {
      if (document.hidden) return
      photos.retry()
      void movePhotos()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return [state, setState] as const
}

// ───────────── Datum ─────────────

export function isoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Planungswoche: Samstag bis Freitag (Haupteinkauf samstags). Wochenschlüssel überall = Samstag (ISO).
 * Ältere Stände benutzten den Montag – siehe migrateWeekKeys.
 */
export const WEEK_START = 6

/** erster Tag (Samstag) der Planungswoche, in der `d` liegt */
export function weekStartOf(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - ((x.getDay() - WEEK_START + 7) % 7))
  return x
}

/** Wochenschlüssel (Samstag, ISO) zu einem Tag */
export const weekKeyOf = (iso: string): string => isoDate(weekStartOf(parseIso(iso)))

/** Montag der Mo–So-Woche – nur für alte Wochenschlüssel (Migration, alte Einkaufslisten) */
export function mondayOf(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = (x.getDay() + 6) % 7 // Mo = 0
  x.setDate(x.getDate() - dow)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function weekDays(monday: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => isoDate(addDays(monday, i)))
}

const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
const WD_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']

/** Arbeitstag Mo–Fr (Lernen: schnell unter der Woche, aufwendig am Wochenende; Verschieben) */
export function isWorkday(iso: string): boolean {
  const d = parseIso(iso).getDay()
  return d >= 1 && d <= 5
}

export function weekdayName(iso: string, short = false): string {
  const d = parseIso(iso)
  return (short ? WD_SHORT : WD)[d.getDay()]
}

export function shortDate(iso: string): string {
  const d = parseIso(iso)
  return `${d.getDate()}.${d.getMonth() + 1}.`
}

/** „Sa 5.12. – Fr 11.12.“ (Wochenkopf, Rückblick) */
export function weekLabel(start: Date): string {
  const end = addDays(start, 6)
  const d = (x: Date) => `${WD_SHORT[x.getDay()]} ${x.getDate()}.${x.getMonth() + 1}.`
  return `${d(start)} – ${d(end)}`
}
