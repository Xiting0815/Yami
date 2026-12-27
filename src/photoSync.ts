/**
 * Fotos eigener Rezepte im Haushalt: eigene HA-Liste, je Foto ein Eintrag `yami:v1:foto:<Prüfsumme>` mit der Daten-URL (große in
 * Teilen wie die Dokumente in sync.ts). Im Rezept steht nur der Verweis `photo`.
 *
 * Getrennt, weil HA eine To-do-Liste immer ganz schickt: Bis 27.12.2026 lief bei jedem Abgleich jedes Foto mit (90 % der Daten).
 * Diese Liste wird nur gelesen, wenn hier ein Foto fehlt, beim ersten Mal und einmal in der Woche zur Kontrolle.
 *
 * Ein Foto ändert sich nie (neues Foto = neuer Schlüssel), darum braucht es hier kein Zusammenführen. Entfernt wird nichts.
 */
import { type HaApi, type RemoteTodo, listTodo } from './haSync'
import { HaError } from './homeassistant'
import { hashText } from './hash'
import type { PhotoStore } from './photoStore'
import { type AppState, isPhotoData } from './store'
import { CHUNK, attachPhotos, encodeDoc, photosOf, planWrite, readTexts, runOps } from './sync'
import { emptySync } from './syncLocal'

export const PHOTO_LIST = 'todo.yami_fotos'
const CHECK_MS = 7 * 86400_000
/** ein Foto, das nicht in der Liste stand, wieder suchen: erst bald (es wird vielleicht gerade hochgeladen), dann immer seltener */
const MISS_MS = [5 * 60_000, 3600_000, 86400_000]
/** so viele neue Fotos gehen vor dem Rezept hinaus, dann findet das andere Gerät beides zusammen vor */
const FEW = 3
/** geht in mehreren Teilen hinaus: vorher lesen, damit ein abgerissener Versuch fortgesetzt statt verdoppelt wird */
const isBig = ([, data]: [string, string]) => data.length > CHUNK

export interface PhotoDeps {
  api: HaApi
  getState: () => AppState
  setState: (fn: (s: AppState) => AppState) => void
  now: number
  store?: PhotoStore
}

export function readPhotos(todos: RemoteTodo[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const [name, list] of readTexts(todos).texts) {
    const key = name.startsWith('foto:') ? name.slice(5) : ''
    const data = list.find((d) => isPhotoData(d) && hashText(d) === key)
    if (data) out.set(key, data)
  }
  return out
}

/** Neue Fotos vor dem Abgleich der Rezepte hochladen. Klappt es nicht, holt `syncPhotos` es nach. */
export async function pushFewPhotos(d: PhotoDeps): Promise<void> {
  const s = d.getState()
  if (!s.sync?.photosAt) return
  const up = new Set(s.sync.photosUp)
  const fresh = [...photosOf(s.customRecipes)].filter(([k]) => !up.has(k))
  if (!fresh.length || fresh.length > FEW || fresh.some(isBig)) return
  await upload(d, fresh, []).catch(() => undefined)
}

/** Fehlende Fotos holen und eigene hochladen. Ergibt einen Fehlertext; wirft nur bei Netzwerkfehlern. */
export async function syncPhotos(d: PhotoDeps): Promise<string | undefined> {
  if (d.store && d.getState().customRecipes.some((r) => r.photo && !r.image)) d.setState((s) => withList(s, d.store!.unpack(s.customRecipes)))
  const s = d.getState()
  const list = d.store ? d.store.unpack(s.customRecipes) : s.customRecipes
  const { photosAt = 0, photosUp = [], photosMiss = [], photosTries = 0 } = s.sync ?? emptySync()
  const mine = photosOf(list)
  const wanted = [...new Set(list.flatMap((r) => (r.photo && !r.image ? [r.photo] : [])))]
  if (!mine.size && !wanted.length) return undefined
  let up = new Set(photosUp)
  const age = d.now - photosAt
  const missing = [...mine].filter(([k]) => !up.has(k))
  const newWish = wanted.some((k) => !photosMiss.includes(k))
  const read = age > CHECK_MS || missing.length > FEW || missing.some(isBig) || newWish || (wanted.length > 0 && age > MISS_MS[Math.min(photosTries, MISS_MS.length - 1)])
  try {
    let todos: RemoteTodo[] = []
    if (read) {
      todos = await listTodo(d.api, PHOTO_LIST)
      const there = readPhotos(todos)
      up = new Set(there.keys())
      const found = new Map(wanted.flatMap((k) => (there.has(k) ? [[k, there.get(k)!] as const] : [])))
      // erst sicher ablegen, dann zeigen
      if (found.size) await d.store?.store([...found.values()])
      d.setState((cur) => ({
        ...withList(cur, attachPhotos(cur.customRecipes, found)),
        sync: { ...(cur.sync ?? emptySync()), photosAt: d.now, photosUp: [...up], photosMiss: wanted.filter((k) => !found.has(k)), photosTries: newWish ? 0 : photosTries + 1 },
      }))
      await dropDoubles(d.api, todos, there)
    }
    await upload(d, [...mine].filter(([k]) => !up.has(k)), todos)
    return undefined
  } catch (e) {
    if (e instanceof HaError && e.kind === 'network') throw e
    return `Fotos: Die Liste ${PHOTO_LIST} ließ sich nicht abgleichen (${e instanceof Error ? e.message : String(e)})`
  }
}

const withList = (s: AppState, list: AppState['customRecipes']): AppState => (list === s.customRecipes ? s : { ...s, customRecipes: list })

/** Zwei Geräte luden gleichzeitig hoch, oder die Antwort von HA ging verloren: Überzähliges entfernen. Alle Geräte behalten dieselbe `uid`. */
async function dropDoubles(api: HaApi, todos: RemoteTodo[], there: Map<string, string>): Promise<void> {
  const byTitle = new Map<string, RemoteTodo[]>()
  for (const t of todos) byTitle.set(t.summary, [...(byTitle.get(t.summary) ?? []), t])
  const extra: string[] = []
  for (const [key, data] of there)
    for (const p of encodeDoc(`foto:${key}`, data)) {
      const all = byTitle.get(p.summary) ?? []
      const keep = all.filter((t) => t.description === p.description).map((t) => t.uid).sort()[0]
      if (keep) extra.push(...all.filter((t) => t.uid !== keep).map((t) => t.uid))
    }
  try {
    await runOps(api, PHOTO_LIST, extra.map((uid) => ({ op: 'remove', uid })))
  } catch (e) {
    // das andere Gerät war schneller
    if (e instanceof HaError && e.kind === 'network') throw e
  }
}

/** Fotos einzeln schreiben und jedes sofort merken: Wird die App dabei geschlossen, geht es beim nächsten Mal dort weiter */
async function upload(d: PhotoDeps, fresh: [string, string][], todos: RemoteTodo[]): Promise<void> {
  if (!fresh.length) return
  const { entries } = readTexts(todos)
  for (const [key, data] of fresh) {
    const name = `foto:${key}`
    await runOps(d.api, PHOTO_LIST, planWrite(entries.get(name) ?? [], todos, encodeDoc(name, data)))
    d.setState((s) => ({ ...s, sync: { ...(s.sync ?? emptySync()), photosUp: [...new Set([...(s.sync?.photosUp ?? []), key])] } }))
  }
}
