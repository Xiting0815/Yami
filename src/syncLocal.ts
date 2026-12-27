/**
 * Lokaler Zustand der Familien-Synchronisierung (nur auf diesem Gerät; Logik in src/sync.ts).
 * Bewusst ohne Import aus store.ts, damit store.ts das hier beim Laden prüfen kann.
 */
import type { PortionFeedback, Rating, RejectEvent } from './learning'
import type { WeekWish } from './weekSuggest'
import type { BfWishKey } from './breakfastSuggest'
import { sanitizeAvoid } from './avoid'
import { SIDE_SLOTS, type SideSlot } from './types'

/** Metadaten eines geteilten Eintrags: Zeitpunkt der letzten Änderung, wer, (Plan) wer das Gericht ausgesucht hat */
export interface ItemMeta {
  t: number
  by: string
  /** nur Plan: wer das Gericht dieses Tages gewählt hat („von Kim“) */
  o?: string
}

/** zuletzt abgeglichener Stand eines Eintrags: Metadaten + Prüfsumme des Werts (d = gelöscht/Grabstein) */
export interface BaseEntry extends ItemMeta {
  h: string
  d?: 1
  /** nur Plan: Rezept-Id (erkennt „anderes Gericht“ → neue Herkunft) */
  r?: string
}

/** Lernsignale einer anderen Person (aus ihrem Personen-Dokument) */
export interface PersonSignals {
  ratings: Record<string, Rating>
  rejects: RejectEvent[]
  portionFeedback: Record<string, PortionFeedback>
  bakeRatings: Record<string, Rating>
  baked: { date: string; recipeId: string }[]
  /** Frühstück (nur die Person selbst): Bewertung nach dem Vorbereiten, Schlüssel `Prep-Tag:Rezept-Id` */
  bfRatings: Record<string, Rating>
  /** Frühstück: „bis mittags satt?“ −1 zu wenig · 0 passt · 1 zu viel, Schlüssel `Prep-Tag:Rezept-Id` */
  bfSatiety: Record<string, PortionFeedback>
  /** Wochenvorschlag: geänderte Wünsche je Woche (Schlüssel = Samstag der Woche): `wish` zugeschaltet, `off` abgewählt */
  wishLog: WishEntry[]
  /** Wochenvorschlag: getauschte Vorschläge (Tag + Gericht) */
  swaps: SwapEntry[]
  /** Frühstück vorschlagen: gegenüber der Vorbelegung geänderte Chips je Woche (Schlüssel = Samstag der Woche) */
  bfWishLog: BfWishEntry[]
  /** Frühstück vorschlagen: getauschte Vorschläge (Tag + Rezept) */
  bfSwaps: SwapEntry[]
  /** „Esse ich nicht“: Zutaten, die diese Person nicht isst (beim Planen gilt die Vereinigung) */
  avoid: string[]
  /** „Esse ich nicht“-Frage schon beantwortet (nur für die eigenen Geräte der Person) */
  avoidAsked: string[]
}

export interface WishEntry {
  week: string
  /** gegenüber der Vorbelegung zugeschaltete Chips */
  wish: WeekWish
  /** gegenüber der Vorbelegung abgewählte Chips */
  off?: WeekWish
}
export interface SwapEntry {
  day: string
  id: string
}
export const WISH_LOG_MAX = 26
export const SWAPS_MAX = 60
/** Frühstück vorschlagen: geänderte Chips einer Woche (`on` zugeschaltet, `off` abgewählt) */
export interface BfWishEntry {
  week: string
  on: BfWishKey[]
  off: BfWishKey[]
}
const BF_WISH_IDS = ['suess', 'herzhaft', 'warm', 'kalt', 'ei', 'ofen', 'schnell']
const bfKeys = (x: unknown): BfWishKey[] => [...new Set((Array.isArray(x) ? x : []).filter((k): k is BfWishKey => BF_WISH_IDS.includes(k as string)))]

/** Frühstücks-Wunsch-Verlauf prüfen: kaputte Einträge/Werte fallen weg, je Woche nur der letzte, ohne leere, höchstens 26 */
export function sanitizeBfWishLog(x: unknown): BfWishEntry[] {
  if (!Array.isArray(x)) return []
  const byWeek = new Map<string, BfWishEntry>()
  for (const e of x) {
    if (!obj(e) || typeof e.week !== 'string' || !ISO.test(e.week)) continue
    const on = bfKeys(e.on)
    const off = bfKeys(e.off).filter((k) => !on.includes(k))
    if (on.length || off.length) byWeek.set(e.week, { week: e.week, on, off })
  }
  return [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week)).slice(-WISH_LOG_MAX)
}
const WISH_CUISINE_IDS = ['de', 'it', 'as', 'gr', 'us', 'es']
const WISH_KIND_IDS = ['fleisch', 'fisch', 'suppe', 'pasta', 'auflauf', 'veggie']

function wishOf(w: Record<string, unknown>): WeekWish {
  const cuisines = (Array.isArray(w.cuisines) ? w.cuisines : []).filter((c): c is WeekWish['cuisines'][number] => WISH_CUISINE_IDS.includes(c as string))
  const kinds = (Array.isArray(w.kinds) ? w.kinds : []).filter((k): k is WeekWish['kinds'][number] => WISH_KIND_IDS.includes(k as string))
  return { cuisines: [...new Set(cuisines)], kinds: [...new Set(kinds)] }
}

/** Wunsch-Verlauf prüfen: kaputte Einträge fallen weg, je Woche nur der letzte, höchstens 26 */
export function sanitizeWishLog(x: unknown): WishEntry[] {
  if (!Array.isArray(x)) return []
  const byWeek = new Map<string, WishEntry>()
  for (const e of x) {
    if (!obj(e) || typeof e.week !== 'string' || !ISO.test(e.week) || !obj(e.wish)) continue
    const off = obj(e.off) ? wishOf(e.off) : undefined
    byWeek.set(e.week, { week: e.week, wish: wishOf(e.wish), ...(off && (off.cuisines.length || off.kinds.length) ? { off } : {}) })
  }
  return [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week)).slice(-WISH_LOG_MAX)
}

/** Tausch-Verlauf prüfen: ohne Doppelte, höchstens 60 */
export function sanitizeSwaps(x: unknown): SwapEntry[] {
  if (!Array.isArray(x)) return []
  const seen = new Set<string>()
  const out: SwapEntry[] = []
  for (const e of x) {
    if (!obj(e) || typeof e.day !== 'string' || !ISO.test(e.day) || typeof e.id !== 'string' || !e.id) continue
    const k = `${e.day}|${e.id}`
    if (seen.has(k)) continue
    seen.add(k)
    out.push({ day: e.day, id: e.id })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day)).slice(-SWAPS_MAX)
}

/** Platz der Beilage, Salat dazu oder Dressing zum Salat */
export type SideKind = SideSlot | 'salad' | 'dressing'

/** Angetippte Beilage, Salat oder Dressing (Haushalt, `side:<Tag>|<Platz>|<Rezept-Id>`; Lernen in src/sideLearning.ts) */
export interface SideLogEntry {
  /** Tag des Abendessens */
  day: string
  /** Gericht, beim Dressing der Salat */
  recipeId: string
  kind: SideKind
  /** Beilagen-, Salat- oder Dressing-Id, `ohne` oder `original` */
  pick: string
  /** wann angetippt (ms); fehlt = Mittag des Tages */
  t?: number
}
export const SIDE_LOG_MAX = 300

export const sideLogKey = (e: SideLogEntry) => `${e.day}|${e.kind}|${e.recipeId}`
export const sideLogTime = (e: SideLogEntry) => e.t ?? Date.parse(`${e.day}T12:00:00Z`)

/**
 * Beilagen-Protokoll prüfen: kaputte Einträge fallen weg, je Abendessen und Platz nur der neueste, höchstens 300. Unbekannte
 * Gerichte und Beilagen bleiben stehen (beim Lernen übersprungen): das andere Gerät kann sie schon kennen.
 */
export function sanitizeSideLog(x: unknown): SideLogEntry[] {
  if (!Array.isArray(x)) return []
  const text = (v: unknown): v is string => typeof v === 'string' && v !== '' && v.length <= 80
  const byKey = new Map<string, SideLogEntry>()
  for (const e of x) {
    if (!obj(e) || typeof e.day !== 'string' || !ISO.test(e.day) || !text(e.recipeId) || !text(e.pick)) continue
    if (e.kind !== 'salad' && e.kind !== 'dressing' && !SIDE_SLOTS.includes(e.kind as SideSlot)) continue
    const c: SideLogEntry = { day: e.day, recipeId: e.recipeId, kind: e.kind as SideKind, pick: e.pick, ...(num(e.t) && e.t > 0 ? { t: e.t } : {}) }
    const old = byKey.get(sideLogKey(c))
    if (!old || sideLogTime(c) >= sideLogTime(old)) byKey.set(sideLogKey(c), c)
  }
  return [...byKey.values()].sort((a, b) => sideLogTime(a) - sideLogTime(b) || sideLogKey(a).localeCompare(sideLogKey(b))).slice(-SIDE_LOG_MAX)
}

/** Hinweis „Kim hat Montag geändert: Gulasch → Lasagne · Rückgängig“ */
export interface SyncNotice {
  id: string
  /** Zeitpunkt (ms) */
  at: number
  by: string
  text: string
  /** Rückgängig: Planeintrag dieses Tages auf den alten Wert setzen (value fehlt = Tag leeren) */
  undo?: { day: string; value?: unknown }
}

export interface SyncLocal {
  base: Record<string, BaseEntry>
  /** andere Personen des Haushalts: Name → Lernsignale */
  household: Record<string, PersonSignals>
  notices: SyncNotice[]
  /** Personen mit eigenem Dokument: Name → zuletzt geschrieben (ms) */
  peers: Record<string, number>
  /** wer zuletzt Einkaufsliste/Kalender in HA gepflegt hat (Schreibstab, siehe sync.ts) */
  main?: { device: string; person: string; t: number }
  /** letzter erfolgreicher Abgleich (ms) */
  pulledAt?: number
  /** schon einmal erfolgreich abgeglichen (danach zählen lokale Änderungen normal) */
  joined?: boolean
  /** Prüfsummen eigener Rezepte in `base` gelten schon für den Verweis `photo` statt des ganzen Fotos (seit 27.12.2026) */
  photoRefs?: boolean
  /** Fotoliste in HA (photoSync.ts): Schlüssel der Fotos, die dort sicher liegen */
  photosUp?: string[]
  /** zuletzt ganz gelesen (ms) */
  photosAt?: number
  /** dabei gesucht und nicht gefunden */
  photosMiss?: string[]
  /** wie oft danach schon vergeblich gesucht */
  photosTries?: number
}

export const emptySync = (): SyncLocal => ({ base: {}, household: {}, notices: [], peers: {} })

const ISO = /^\d{4}-\d{2}-\d{2}$/
const DISH = /^\d{4}-\d{2}-\d{2}:.+/
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const isRating = (v: unknown): v is Rating => v === 'up' || v === 'again' || v === 'down'

export function sanitizePerson(x: unknown): PersonSignals {
  const p = obj(x) ? x : {}
  const ratings: Record<string, Rating> = {}
  // Abendessen: `Tag:Rezept-Id` (gehört zum Gericht), ältere Stände nur `Tag`
  if (obj(p.ratings)) for (const [d, v] of Object.entries(p.ratings)) if ((ISO.test(d) || DISH.test(d)) && isRating(v)) ratings[d] = v
  const bakeRatings: Record<string, Rating> = {}
  if (obj(p.bakeRatings)) for (const [k, v] of Object.entries(p.bakeRatings)) if (/^\d{4}-\d{2}-\d{2}:.+/.test(k) && isRating(v)) bakeRatings[k] = v
  const portionFeedback: Record<string, PortionFeedback> = {}
  if (obj(p.portionFeedback)) for (const [d, v] of Object.entries(p.portionFeedback)) if ((ISO.test(d) || DISH.test(d)) && (v === -1 || v === 0 || v === 1)) portionFeedback[d] = v
  const rejects = Array.isArray(p.rejects)
    ? p.rejects.filter((r): r is RejectEvent => obj(r) && typeof r.id === 'string' && typeof r.date === 'string' && ISO.test(r.date)).map((r) => ({ id: r.id, date: r.date })).slice(-400)
    : []
  const baked = Array.isArray(p.baked)
    ? p.baked.filter((b): b is { date: string; recipeId: string } => obj(b) && typeof b.recipeId === 'string' && typeof b.date === 'string' && ISO.test(b.date)).map((b) => ({ date: b.date, recipeId: b.recipeId })).slice(-200)
    : []
  const bfRatings: Record<string, Rating> = {}
  if (obj(p.bfRatings)) for (const [k, v] of Object.entries(p.bfRatings)) if (/^\d{4}-\d{2}-\d{2}:.+/.test(k) && isRating(v)) bfRatings[k] = v
  const bfSatiety: Record<string, PortionFeedback> = {}
  if (obj(p.bfSatiety)) for (const [k, v] of Object.entries(p.bfSatiety)) if (/^\d{4}-\d{2}-\d{2}:.+/.test(k) && (v === -1 || v === 0 || v === 1)) bfSatiety[k] = v
  return { ratings, rejects, portionFeedback, bakeRatings, baked, bfRatings, bfSatiety, wishLog: sanitizeWishLog(p.wishLog), swaps: sanitizeSwaps(p.swaps), bfWishLog: sanitizeBfWishLog(p.bfWishLog), bfSwaps: sanitizeSwaps(p.bfSwaps), avoid: sanitizeAvoid(p.avoid), avoidAsked: sanitizeAvoid(p.avoidAsked) }
}

/** gespeicherten Sync-Zustand prüfen (kaputte Teile fallen weg, nie Absturz) */
export function sanitizeSync(x: unknown): SyncLocal | undefined {
  if (!obj(x)) return undefined
  const out = emptySync()
  if (obj(x.base))
    for (const [k, v] of Object.entries(x.base)) {
      if (!obj(v) || !num(v.t) || typeof v.by !== 'string' || typeof v.h !== 'string') continue
      out.base[k] = { t: v.t, by: v.by, h: v.h, ...(typeof v.o === 'string' && v.o ? { o: v.o } : {}), ...(typeof v.r === 'string' ? { r: v.r } : {}), ...(v.d === 1 ? { d: 1 as const } : {}) }
    }
  if (obj(x.household)) for (const [n, p] of Object.entries(x.household)) if (n && n.length <= 40) out.household[n] = sanitizePerson(p)
  if (Array.isArray(x.notices))
    out.notices = x.notices
      .filter((n): n is SyncNotice => obj(n) && typeof n.id === 'string' && num(n.at) && typeof n.by === 'string' && typeof n.text === 'string')
      .map((n) => ({ id: n.id, at: n.at, by: n.by, text: n.text, ...(obj(n.undo) && typeof n.undo.day === 'string' && ISO.test(n.undo.day) ? { undo: { day: n.undo.day, value: n.undo.value } } : {}) }))
      .slice(-20)
  if (obj(x.peers)) for (const [n, t] of Object.entries(x.peers)) if (num(t)) out.peers[n] = t
  if (obj(x.main) && typeof x.main.device === 'string' && typeof x.main.person === 'string' && num(x.main.t)) out.main = { device: x.main.device, person: x.main.person, t: x.main.t }
  if (num(x.pulledAt)) out.pulledAt = x.pulledAt
  if (x.joined === true) out.joined = true
  if (x.photoRefs === true) out.photoRefs = true
  const keys = (v: unknown) => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && /^[a-z0-9]{1,20}$/.test(k)) : undefined)
  if (num(x.photosAt)) Object.assign(out, { photosAt: x.photosAt, photosUp: keys(x.photosUp) ?? [], photosMiss: keys(x.photosMiss) ?? [], ...(num(x.photosTries) ? { photosTries: x.photosTries } : {}) })
  return out
}
