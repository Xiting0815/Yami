/**
 * Rezept-Import (Link oder Text → Import-Dienst im Heimnetz → Rezept-Editor).
 *
 * Gusto erreicht den Dienst nur über Home Assistant: `script.gusto_rezept_import` (Felder url, text → {ok, id} oder
 * {ok: false, fehler}) und `script.gusto_rezept_status` (Feld id → Stand des Auftrags). Formen: import-service/README.md.
 *
 * Laufende Importe liegen nur auf diesem Gerät (localStorage, `gusto-imports`) – kein Teil des App-Zustands,
 * nicht in Sicherung oder Familien-Abgleich (wie `gusto-cook-steps`).
 */
import { type ParsedLine, parseIngredientText } from './customIngredients'
import { CUISINE_LABEL, type Cuisine, type DishType, type RecipeSource, SOURCE_LABEL, type SourceKind } from './types'

// ───────────── Teilen: Link aus Text herauslösen ─────────────

const URL_RE = /https?:\/\/[^\s<>"']+/i

/** ersten Link aus einem Text holen (Satzzeichen am Ende gehören nicht dazu) */
export function extractLink(text: string | null | undefined): string | null {
  const m = (text ?? '').match(URL_RE)
  if (!m) return null
  let u = m[0].replace(/[.,;:!?»“”'’]+$/, '')
  // schließende Klammer nur behalten, wenn im Link auch eine geöffnet wurde
  while (u.endsWith(')') && (u.match(/\(/g)?.length ?? 0) < (u.match(/\)/g)?.length ?? 0)) u = u.slice(0, -1)
  return u
}

export interface ImportInput {
  url: string
  text: string
}

/**
 * Geteilte Felder (Android: title/text/url) bzw. Eingabefeld → was an den Dienst geht.
 * Android-Apps schicken den Link oft im Feld „text“ („Schau dir das an https://…“). Bleibt nach dem Link
 * kaum Text übrig, geht nur der Link; sonst auch der Text (z. B. kopierte Bildunterschrift mit Rezept).
 */
export function importInput(p: { title?: string | null; text?: string | null; url?: string | null }): ImportInput | null {
  const text = (p.text ?? '').trim()
  const url = extractLink(p.url) ?? extractLink(text) ?? extractLink(p.title) ?? ''
  const rest = text.replace(URL_RE, ' ').replace(/\s+/g, ' ').trim()
  // „Titel https://…“ oder nur ein Satz drumherum: kein eigener Rezepttext
  const keepText = url ? rest.length >= 80 || /\n/.test(text.replace(URL_RE, '').trim()) : !!text
  const out = { url, text: keepText ? text : '' }
  return out.url || out.text ? out : null
}

/** Text des Eingabefelds → Eingabe (ein Feld für Link oder Text) */
export const fieldInput = (value: string) => importInput({ text: value })

/** Inhalt fürs Eingabefeld aus den Start-Parametern (Teilen / Verknüpfung) */
export function shareFieldValue(params: URLSearchParams): string {
  const inp = importInput({ title: params.get('title'), text: params.get('text'), url: params.get('url') })
  if (!inp) return ''
  if (inp.text) return inp.url && !inp.text.includes(inp.url) ? `${inp.url}\n${inp.text}` : inp.text
  return inp.url
}

/** Start-Aktion aus der Adresse: Teilen, App-Verknüpfung oder nichts */
export type StartAction = { kind: 'import'; value: string } | { kind: 'tab'; tab: 'woche' | 'liste' } | null

export function startAction(search: string): StartAction {
  const p = new URLSearchParams(search)
  const a = p.get('aktion')
  if (a === 'woche' || a === 'liste') return { kind: 'tab', tab: a }
  if (a === 'import') return { kind: 'import', value: shareFieldValue(p) }
  // Chrome ersetzt bei Share-Target (GET) die Abfrage der Ziel-Adresse – darum auch ohne `teilen` erkennen
  if (p.has('teilen') || p.has('url') || p.has('text') || p.has('title')) return { kind: 'import', value: shareFieldValue(p) }
  return null
}

/** Adresse ohne die Start-Parameter (Neuladen importiert nicht erneut) */
export function cleanStartUrl(href: string): string | null {
  const u = new URL(href)
  let changed = false
  for (const k of ['teilen', 'aktion', 'title', 'text', 'url']) {
    if (u.searchParams.has(k)) {
      u.searchParams.delete(k)
      changed = true
    }
  }
  return changed ? u.pathname + (u.searchParams.toString() ? `?${u.searchParams}` : '') + u.hash : null
}

// ───────────── Antwort des Dienstes ─────────────

/** Rezept, wie der Dienst es liefert (feste Form, siehe README) */
export interface ServiceRecipe {
  title: string
  servings: number | null
  minutes: number | null
  cuisine: string
  kind: string
  ingredients: string[]
  steps: string[]
  source_url: string | null
  source_kind: string
  image: string | null
  notes?: string
}

export type JobStatus = 'wartet' | 'läuft' | 'fertig' | 'fehler'

/** ein Import auf diesem Gerät */
export interface ImportJob {
  id: string
  /** was geholt wird (Link oder Textanfang) – zur Anzeige */
  label: string
  started: number
  /** letzte Änderung (Status oder Abfrage) */
  updated: number
  status: JobStatus
  /** Schritt laut Dienst („Ton anhören“ …) */
  step: string
  /** Aufträge davor */
  ahead?: number
  recipe?: ServiceRecipe
  error?: string
  /** Fehlversuche beim Nachfragen in Folge (Netz/HA) */
  misses?: number
}

/** Antwort eines Skripts mit return_response: `{context, response}`; ältere Wege liefern direkt das Objekt */
export function scriptResponse(res: unknown): Record<string, unknown> {
  const r = res as { response?: unknown } | null
  const inner = r && typeof r === 'object' && 'response' in r ? r.response : r
  return inner && typeof inner === 'object' ? (inner as Record<string, unknown>) : {}
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')

/** Antwort des Dienstes prüfen (fehlerhafte Felder ergeben null) */
export function validServiceRecipe(x: unknown): ServiceRecipe | null {
  const r = x as Partial<ServiceRecipe> | null
  if (!r || typeof r !== 'object' || typeof r.title !== 'string' || !r.title.trim()) return null
  if (!Array.isArray(r.ingredients) || !Array.isArray(r.steps)) return null
  const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? Math.round(v) : null)
  return {
    title: r.title.trim().slice(0, 120),
    servings: n(r.servings, 50),
    minutes: n(r.minutes, 24 * 60),
    cuisine: str(r.cuisine),
    kind: str(r.kind),
    ingredients: r.ingredients.filter((i): i is string => typeof i === 'string' && i.trim() !== '').map((i) => i.trim()),
    steps: r.steps.filter((s): s is string => typeof s === 'string' && s.trim() !== '').map((s) => s.trim()),
    source_url: typeof r.source_url === 'string' && /^https?:\/\//i.test(r.source_url) ? r.source_url : null,
    source_kind: str(r.source_kind),
    image: typeof r.image === 'string' && r.image.startsWith('data:image/') ? r.image : null,
    ...(typeof r.notes === 'string' && r.notes.trim() ? { notes: r.notes.trim() } : {}),
  }
}

/** Antwort von `gusto_rezept_status` in den Auftrag übernehmen */
export function applyStatus(job: ImportJob, res: unknown, now: number): ImportJob {
  const r = scriptResponse(res)
  const status = r.status
  if (status === 'fertig') {
    const recipe = validServiceRecipe(r.recipe)
    if (!recipe) return { ...job, status: 'fehler', step: 'Fertig', error: 'Die Antwort enthielt kein brauchbares Rezept.', updated: now, misses: 0 }
    return { ...job, status: 'fertig', step: 'Fertig', recipe, error: undefined, ahead: undefined, updated: now, misses: 0 }
  }
  if (status === 'fehler') return { ...job, status: 'fehler', step: str(r.schritt) || job.step, error: str(r.fehler) || 'Import fehlgeschlagen.', updated: now, misses: 0 }
  if (status === 'wartet' || status === 'läuft') {
    const ahead = typeof r.vor_dir === 'number' && r.vor_dir > 0 ? r.vor_dir : undefined
    const step = str(r.schritt) || job.step
    const same = job.status === status && job.step === step && job.ahead === ahead && !job.misses
    return same ? job : { ...job, status, step, ahead, updated: now, misses: 0 }
  }
  // {ok: false, fehler} ohne Status: Dienst oder HA gerade nicht erreichbar → später erneut fragen
  return { ...job, misses: (job.misses ?? 0) + 1, error: str(r.fehler) || job.error }
}

/** HA-Zugang, wie ihn haClient bietet (im Test gefälscht) */
export interface ImportApi {
  callService(domain: string, service: string, data?: Record<string, unknown>, target?: Record<string, unknown>, returnResponse?: boolean): Promise<unknown>
}

/** Text einer Ausnahme beim Skript-Aufruf → verständliche Meldung */
export function importErrorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  if (/not found|nicht gefunden|unknown|service_not_found/i.test(msg))
    return 'In Home Assistant fehlt das Skript gusto_rezept_import (siehe import-service/README.md).'
  if (/nicht verbunden|network|socket/i.test(msg)) return 'Keine Verbindung zu Home Assistant.'
  return msg || 'Unbekannter Fehler.'
}

/** Import starten. Ergibt den neuen Auftrag; wirft Error mit deutscher Meldung. */
export async function startImport(api: ImportApi, input: ImportInput, now: number): Promise<ImportJob> {
  let res: unknown
  try {
    res = await api.callService('script', 'gusto_rezept_import', { url: input.url, text: input.text }, undefined, true)
  } catch (e) {
    throw new Error(importErrorText(e))
  }
  const r = scriptResponse(res)
  const id = typeof r.id === 'string' && r.id ? r.id : null
  if (!id) throw new Error(str(r.fehler) || 'Der Import-Dienst hat keinen Auftrag angelegt.')
  return { id, label: jobLabel(input), started: now, updated: now, status: 'wartet', step: 'In der Warteschlange' }
}

/** einen Auftrag abfragen (Fehler beim Aufruf zählen als Fehlversuch, der Auftrag bleibt offen) */
export async function pollJob(api: ImportApi, job: ImportJob, now: number): Promise<ImportJob> {
  try {
    const res = await api.callService('script', 'gusto_rezept_status', { id: job.id }, undefined, true)
    return applyStatus(job, res, now)
  } catch (e) {
    return { ...job, misses: (job.misses ?? 0) + 1, error: importErrorText(e) }
  }
}

export const isPending = (j: ImportJob) => j.status === 'wartet' || j.status === 'läuft'

/** so oft in Folge nicht erreichbar (bei 5 s ≈ 10 Minuten) → als Fehler zeigen */
export const MAX_MISSES = 120

/** nach zu vielen Fehlversuchen aufgeben */
export function giveUp(job: ImportJob, now: number): ImportJob {
  if (!isPending(job) || (job.misses ?? 0) < MAX_MISSES) return job
  return { ...job, status: 'fehler', error: job.error || 'Import-Dienst nicht erreichbar.', updated: now }
}

function jobLabel(input: ImportInput): string {
  if (input.url) {
    try {
      const u = new URL(input.url)
      return u.hostname.replace(/^www\./, '')
    } catch {
      return input.url.slice(0, 40)
    }
  }
  const t = input.text.replace(/\s+/g, ' ').trim()
  return t.length > 40 ? `${t.slice(0, 40)}…` : t
}

/** Zeile in der Kachel: was gerade passiert */
export function jobLine(j: ImportJob): string {
  if (j.status === 'fertig') return `Rezept fertig: ${j.recipe?.title ?? ''}`.trim()
  if (j.status === 'fehler') return j.error || 'Import fehlgeschlagen.'
  if (j.status === 'wartet') return j.ahead ? `Wartet – ${j.ahead} ${j.ahead === 1 ? 'Auftrag' : 'Aufträge'} davor` : 'Wartet auf den Import-Dienst'
  return `Rezept wird geholt … ${j.step ? `(${j.step})` : ''}`.trim()
}

// ───────────── Aufräumen & Speicher ─────────────

const DAY = 24 * 3600 * 1000
/** Fehler bleiben 3 Tage sichtbar, fertige (noch nicht gespeicherte) 14 Tage, offene höchstens 7 Tage (so lange kennt der Dienst sie) */
export function cleanupJobs(jobs: ImportJob[], now: number): ImportJob[] {
  return jobs.filter((j) => {
    if (j.status === 'fehler') return now - j.updated < 3 * DAY
    if (j.status === 'fertig') return now - j.updated < 14 * DAY
    return now - j.started < 7 * DAY
  })
}

const KEY = 'gusto-imports'

/** Speicher, im Test ersetzbar */
export interface KV {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
}
const defaultKv = (): KV | undefined => {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

const STATUSES: JobStatus[] = ['wartet', 'läuft', 'fertig', 'fehler']

export function sanitizeJobs(x: unknown): ImportJob[] {
  if (!Array.isArray(x)) return []
  const out: ImportJob[] = []
  for (const j of x as Partial<ImportJob>[]) {
    if (!j || typeof j !== 'object' || typeof j.id !== 'string' || !j.id || !STATUSES.includes(j.status as JobStatus)) continue
    if (typeof j.started !== 'number' || !Number.isFinite(j.started)) continue
    const recipe = j.status === 'fertig' ? validServiceRecipe(j.recipe) : null
    if (j.status === 'fertig' && !recipe) continue
    out.push({
      id: j.id,
      label: str(j.label),
      started: j.started,
      updated: typeof j.updated === 'number' && Number.isFinite(j.updated) ? j.updated : j.started,
      status: j.status as JobStatus,
      step: str(j.step),
      ...(typeof j.ahead === 'number' ? { ahead: j.ahead } : {}),
      ...(recipe ? { recipe } : {}),
      ...(typeof j.error === 'string' && j.error ? { error: j.error } : {}),
      ...(typeof j.misses === 'number' && j.misses > 0 ? { misses: j.misses } : {}),
    })
  }
  return out
}

export function loadJobs(kv: KV | undefined = defaultKv()): ImportJob[] {
  try {
    return sanitizeJobs(JSON.parse(kv?.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

export function saveJobs(jobs: ImportJob[], kv: KV | undefined = defaultKv()): void {
  try {
    kv?.setItem(KEY, JSON.stringify(jobs))
  } catch {
    // Speicher voll (Fotos): ohne Foto nochmal versuchen
    try {
      kv?.setItem(KEY, JSON.stringify(jobs.map((j) => (j.recipe ? { ...j, recipe: { ...j.recipe, image: null } } : j))))
    } catch {
      // dann eben nicht merken
    }
  }
}

// ───────────── Dienst-Rezept → Editor ─────────────

/** Vorbelegung des Rezept-Editors aus einem Import */
export interface ImportPrefill {
  title: string
  meal: 'dinner' | 'breakfast'
  cuisine: Cuisine
  type: DishType
  time: number
  servings: number
  /** Zutaten, schon durch die Zuordnung gelaufen (unbekannte ohne `match`) */
  lines: ParsedLine[]
  steps: string[]
  image?: string
  source: RecipeSource
}

const CUISINE_MAP: Record<string, Cuisine> = { fr: 'de', tr: 'gr', mx: 'us', in: 'as', other: 'de' }

export function mapCuisine(c: string): Cuisine {
  if (c in CUISINE_LABEL) return c as Cuisine
  return CUISINE_MAP[c] ?? 'de'
}

/** Art des Dienstes (haupt/suppe/…) + Titel → Gusto-Art */
export function mapType(kind: string, title: string): DishType {
  const t = title.toLowerCase()
  if (kind === 'suppe' || /suppe|brühe|consommé/.test(t)) return /eintopf/.test(t) ? 'eintopf' : 'suppe'
  if (/lasagne|auflauf|gratin|überbacken|moussaka|parmigiana/.test(t)) return 'auflauf'
  if (/eintopf|gulasch|chili|ragout|stew|linsen|erbsensuppe|pichelsteiner/.test(t)) return 'eintopf'
  if (/spaghetti|pasta|nudel|penne|tagliatelle|rigatoni|fusilli|linguine|maccheroni|orecchiette|gnocchi|tortellini|ravioli|carbonara/.test(t)) return 'pasta'
  if (kind === 'snack') return 'brotzeit'
  return 'haupt'
}

const SOURCE_KINDS = Object.keys(SOURCE_LABEL) as SourceKind[]

export function prefillFromImport(r: ServiceRecipe, household = 2): ImportPrefill {
  const meal = r.kind === 'fruehstueck' ? 'breakfast' : 'dinner'
  const kind: SourceKind = SOURCE_KINDS.includes(r.source_kind as SourceKind) ? (r.source_kind as SourceKind) : r.source_url ? 'web' : 'text'
  return {
    title: r.title,
    meal,
    cuisine: mapCuisine(r.cuisine),
    type: mapType(r.kind, r.title),
    time: r.minutes ?? 30,
    // keine Angabe im Original → Haushaltsgröße
    servings: r.servings ?? Math.max(1, household),
    // jede Zeile einzeln: der Dienst liefert schon eine Zutat je Zeile
    lines: r.ingredients.flatMap((l) => parseIngredientText(l)),
    steps: r.steps,
    ...(r.image ? { image: r.image } : {}),
    source: r.source_url ? { kind, url: r.source_url } : { kind },
  }
}
