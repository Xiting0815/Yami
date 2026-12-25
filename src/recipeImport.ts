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
import { RECIPE_BY_ID } from './data/recipes'
import { SIDE_TITLE_MAX, expandSteps } from './sideEdit'
import { CUISINE_LABEL, type Cuisine, type CustomRecipe, type DishType, type Recipe, type RecipeSource, SIDE_SLOTS, type SideSlot, SOURCE_LABEL, type SourceKind, isImported } from './types'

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

/** erkannte Beilage: Stellen in `ingredients` und `steps` des Rezepts, ab 0 */
export interface ImportSide {
  title: string
  slot: SideSlot
  ingredients: number[]
  steps: number[]
}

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
  /** fehlt, wenn der Dienst keine erkannt hat (oder noch keine erkennt) */
  sides?: ImportSide[]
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
  /** als eigenes Rezept gespeichert (Id) – ausgeblendet, entfernt erst nach dem Rückgängig-Fenster (`settleSaved`) */
  savedAs?: string
  savedAt?: number
}

/** Antwort eines Skripts mit return_response: `{context, response}`; ältere Wege liefern direkt das Objekt */
export function scriptResponse(res: unknown): Record<string, unknown> {
  const r = res as { response?: unknown } | null
  const inner = r && typeof r === 'object' && 'response' in r ? r.response : r
  return inner && typeof inner === 'object' ? (inner as Record<string, unknown>) : {}
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')

/**
 * Beilagen der Antwort prüfen. `ing`/`steps`: neue Stelle je Zeile der ROHEN Liste (undefined = Zeile entfällt). Eine kaputte Beilage
 * fällt weg; teilen sich zwei eine Zeile oder bliebe dem Hauptgericht nichts, alle.
 */
function validImportSides(x: unknown, ing: (number | undefined)[], steps: (number | undefined)[]): ImportSide[] {
  const out: ImportSide[] = []
  const refs = (v: unknown, map: (number | undefined)[]): number[] | null => {
    if (!Array.isArray(v) || !v.every((i) => Number.isInteger(i) && i >= 0 && i < map.length)) return null
    return [...new Set((v as number[]).flatMap((i) => map[i] ?? []))].sort((a, b) => a - b)
  }
  for (const s of Array.isArray(x) ? x : []) {
    if (!s || typeof s !== 'object') continue
    const title = str(s.title).trim().slice(0, SIDE_TITLE_MAX)
    const i = refs(s.ingredients, ing)
    const st = refs(s.steps ?? [], steps)
    if (!title || !SIDE_SLOTS.includes(s.slot) || !i?.length || !st || out.some((o) => o.slot === s.slot)) continue
    out.push({ title, slot: s.slot, ingredients: i, steps: st })
  }
  const fits = (key: 'ingredients' | 'steps', map: (number | undefined)[]) => {
    const all = out.flatMap((s) => s[key])
    return new Set(all).size === all.length && all.length < map.filter((i) => i != null).length
  }
  return fits('ingredients', ing) && fits('steps', steps) ? out : []
}

/** Textzeilen ohne leere und kaputte, dazu je alter Stelle die neue */
function cleanLines(list: unknown[]): { lines: string[]; at: (number | undefined)[] } {
  const lines: string[] = []
  const at = list.map((x) => (typeof x === 'string' && x.trim() ? lines.push(x.trim()) - 1 : undefined))
  return { lines, at }
}

/** Antwort des Dienstes prüfen (fehlerhafte Felder ergeben null) */
export function validServiceRecipe(x: unknown): ServiceRecipe | null {
  const r = x as Partial<ServiceRecipe> | null
  if (!r || typeof r !== 'object' || typeof r.title !== 'string' || !r.title.trim()) return null
  if (!Array.isArray(r.ingredients) || !Array.isArray(r.steps)) return null
  const ing = cleanLines(r.ingredients)
  const steps = cleanLines(r.steps)
  const sides = validImportSides(r.sides, ing.at, steps.at)
  const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? Math.round(v) : null)
  return {
    title: r.title.trim().slice(0, 120),
    servings: n(r.servings, 50),
    minutes: n(r.minutes, 24 * 60),
    cuisine: str(r.cuisine),
    kind: str(r.kind),
    ingredients: ing.lines,
    steps: steps.lines,
    source_url: typeof r.source_url === 'string' && /^https?:\/\//i.test(r.source_url) ? r.source_url : null,
    source_kind: str(r.source_kind),
    image: typeof r.image === 'string' && r.image.startsWith('data:image/') ? r.image : null,
    ...(typeof r.notes === 'string' && r.notes.trim() ? { notes: r.notes.trim() } : {}),
    ...(sides.length ? { sides } : {}),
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
export function importErrorText(e: unknown, script: string): string {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: unknown } | null)?.code
  if (code === 'not_found' || code === 'service_not_found' || /not[ _]found/i.test(msg))
    return `In Home Assistant fehlt das Skript ${script} (siehe import-service/README.md).`
  if (/nicht verbunden|network|socket/i.test(msg)) return 'Keine Verbindung zu Home Assistant.'
  return msg || 'Unbekannter Fehler.'
}

/** Import starten. Ergibt den neuen Auftrag; wirft Error mit deutscher Meldung. */
export async function startImport(api: ImportApi, input: ImportInput, now: number): Promise<ImportJob> {
  let res: unknown
  try {
    res = await api.callService('script', 'gusto_rezept_import', { url: input.url, text: input.text }, undefined, true)
  } catch (e) {
    throw new Error(importErrorText(e, 'gusto_rezept_import'))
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
    return { ...job, misses: (job.misses ?? 0) + 1, error: importErrorText(e, 'gusto_rezept_status') }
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
/** Fehler bleiben 3 Tage sichtbar, fertige (noch nicht gespeicherte) und offene höchstens 7 Tage (so lange kennt der Dienst sie) */
export function cleanupJobs(jobs: ImportJob[], now: number): ImportJob[] {
  const kept = jobs.filter((j) => {
    if (j.status === 'fehler') return now - j.updated < 3 * DAY
    if (j.status === 'fertig') return now - j.updated < 7 * DAY
    return now - j.started < 7 * DAY
  })
  return limitImages(kept)
}

/** höchstens so viele fertige Aufträge behalten ihr Foto (Platz im localStorage neben dem App-Zustand) */
export const MAX_IMAGES = 5

/** nur die neuesten fertigen Aufträge behalten das Foto, ältere ohne */
export function limitImages(jobs: ImportJob[], max = MAX_IMAGES): ImportJob[] {
  const withImg = jobs.filter((j) => j.recipe?.image).sort((a, b) => b.updated - a.updated)
  if (withImg.length <= max) return jobs
  const drop = new Set(withImg.slice(max).map((j) => j.id))
  return jobs.map((j) => (drop.has(j.id) && j.recipe ? { ...j, recipe: { ...j.recipe, image: null } } : j))
}

/** nach so langer Zeit gilt „gespeichert“ als endgültig (Rückgängig ist längst vorbei) */
export const SAVED_SETTLE_MS = 60_000

/**
 * Gespeicherte Aufträge: existiert das Rezept noch und ist das Rückgängig-Fenster vorbei → Auftrag weg.
 * Gibt es das Rezept nicht (mehr) – „Rückgängig“ –, wird der Auftrag wieder sichtbar.
 */
export function settleSaved(jobs: ImportJob[], recipeIds: Set<string>, now: number): ImportJob[] {
  let changed = false
  const out: ImportJob[] = []
  for (const j of jobs) {
    if (!j.savedAs) {
      out.push(j)
      continue
    }
    const exists = recipeIds.has(j.savedAs)
    if (exists && now - (j.savedAt ?? 0) >= SAVED_SETTLE_MS) {
      changed = true
      continue
    }
    if (!exists && now - (j.savedAt ?? 0) >= 2000) {
      // Rezept nicht (mehr) da: Speichern wurde zurückgenommen
      changed = true
      const { savedAs: _s, savedAt: _t, ...rest } = j
      out.push(rest)
      continue
    }
    out.push(j)
  }
  return changed ? out : jobs
}

/** in der Kachel zeigen: alles außer gespeicherten Aufträgen, deren Rezept existiert */
export const visibleJobs = (jobs: ImportJob[], recipeIds: Set<string>) => jobs.filter((j) => !j.savedAs || !recipeIds.has(j.savedAs))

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
      ...(typeof j.savedAs === 'string' && j.savedAs ? { savedAs: j.savedAs, savedAt: typeof j.savedAt === 'number' ? j.savedAt : 0 } : {}),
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

/**
 * Ändern über mehrere Fenster hinweg (Browser-Tab + PWA): frisch laden, Änderung anwenden, speichern.
 * So überschreibt ein Fenster nicht, was das andere inzwischen eingetragen hat.
 */
export function updateStoredJobs(
  fn: (cur: ImportJob[]) => ImportJob[],
  kv: KV | undefined = defaultKv(),
  fallback: ImportJob[] = [],
): { jobs: ImportJob[]; changed: boolean } {
  const cur = kv ? loadJobs(kv) : fallback
  const next = fn(cur)
  if (next !== cur) saveJobs(next, kv)
  return { jobs: next, changed: next !== cur }
}

export const JOBS_KEY = KEY

// ───────────── Dienst-Rezept → Editor ─────────────

/** Vorbelegung des Rezept-Editors aus einem Import */
export interface ImportPrefill {
  title: string
  meal: CustomRecipe['meal']
  cuisine: Cuisine
  type: DishType
  time: number
  servings: number
  /** Zutaten, schon durch die Zuordnung gelaufen (unbekannte ohne `match`) */
  lines: ParsedLine[]
  steps: string[]
  /** erkannte Beilagen: Stellen in `lines` und `steps` */
  sides?: ImportSide[]
  image?: string
  source: RecipeSource
  /** Art im Original, die Gusto nicht als eigenes Rezept führt (Beilage, Salat …) → Hinweis im Editor */
  kindNote?: string
}

const KIND_NOTE: Record<string, string> = {
  beilage: 'eine Beilage',
  salat: 'ein Salat',
  backen: 'Gebäck',
  snack: 'ein Snack',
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

const DESSERT = /nachtisch|nachspeise|dessert|tiramis|panna ?cotta|mousse|grießbrei|milchreis|(?<!yorkshire[- ])pudding|crumble|eiscreme|parfait|rote grütze/i

/** Art des Dienstes (dessert/fruehstueck/…) + Titel → Mahlzeit; die KI meldet Nachspeisen manchmal als Hauptgericht oder Snack */
export function mapMeal(kind: string, title: string): CustomRecipe['meal'] {
  if (kind === 'fruehstueck') return 'breakfast'
  return kind === 'dessert' || ((kind === 'haupt' || kind === 'snack') && DESSERT.test(title)) ? 'dessert' : 'dinner'
}

const SOURCE_KINDS = Object.keys(SOURCE_LABEL) as SourceKind[]

export function prefillFromImport(r: ServiceRecipe, household = 2): ImportPrefill {
  const meal = mapMeal(r.kind, r.title)
  const kind: SourceKind = SOURCE_KINDS.includes(r.source_kind as SourceKind) ? (r.source_kind as SourceKind) : r.source_url ? 'web' : 'text'
  // jede Zeile einzeln: der Dienst liefert schon eine Zutat je Zeile. Wird eine doch geteilt („Salz und Pfeffer“), gehören
  // alle Teile dahin, wo die Zeile hingehörte – `from` merkt sich, woher sie kommen
  const lines = r.ingredients.flatMap((l, from) => parseIngredientText(l).map((line) => ({ line, from })))
  const steps = expandSteps(r.steps)
  const where = (rows: { from: number }[], refs: number[]) => rows.flatMap((x, i) => (refs.includes(x.from) ? [i] : []))
  const sides = (r.sides ?? [])
    .map((s) => ({ ...s, ingredients: where(lines, s.ingredients), steps: where(steps, s.steps) }))
    .filter((s) => s.ingredients.length)
  return {
    title: r.title,
    meal,
    cuisine: mapCuisine(r.cuisine),
    type: mapType(r.kind, r.title),
    time: r.minutes ?? 30,
    // keine Angabe im Original → Haushaltsgröße
    servings: r.servings ?? Math.max(1, household),
    lines: lines.map((x) => x.line),
    // Hinweis aus dem Original (z. B. Haltbarkeit) als letzter Schritt – der Editor hat kein eigenes Feld dafür
    steps: [...steps.map((x) => x.text), ...(r.notes ? [`Hinweis: ${r.notes}`] : [])],
    ...(sides.length ? { sides } : {}),
    ...(r.image ? { image: r.image } : {}),
    source: r.source_url ? { kind, url: r.source_url } : { kind },
    ...(KIND_NOTE[r.kind] && meal === 'dinner' ? { kindNote: `Im Original ${KIND_NOTE[r.kind]} – wird als Abendessen geplant. Bitte prüfen.` } : {}),
  }
}

/** Importierte Rezepte, neueste zuerst (Reihenfolge der Liste ist die Sortierung bei leerer Suche) */
export function importedRecipes(custom: CustomRecipe[]): Recipe[] {
  return custom
    .filter(isImported)
    .slice()
    .sort((a, b) => Date.parse(b.created) - Date.parse(a.created) || 0)
    .map((c) => RECIPE_BY_ID[c.id])
    .filter((r): r is Recipe => !!r)
}
