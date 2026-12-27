/**
 * Fotos eigener Rezepte in IndexedDB (viel größer als localStorage: dort sind es rund 5 MB, auf dem iPhone nur halb so viele Zeichen).
 *
 * Im Speicher der App stehen die Fotos weiter als `image` im Rezept, Abgleich, Sicherung und Rückgängig merken davon nichts.
 * Nur beim Sichern in localStorage wird `image` durch den Verweis `photo` (Prüfsumme) ersetzt, und zwar erst, wenn das Foto
 * nachweislich in IndexedDB liegt (geschrieben, zurückgelesen, verglichen). Bis dahin oder ohne IndexedDB bleibt es im Text.
 *
 * Fehlt ein Foto beim Laden, behält das Rezept den Verweis `photo` statt `image`. Der Abgleich holt es dann aus dem Haushalt
 * (photoSync.ts); für ihn ist ein Rezept mit Foto und eins mit Verweis dasselbe, es entsteht also keine Änderung.
 */
import { hashText } from './hash'

/** nicht mehr benutzte Fotos erst nach dieser Zeit entfernen */
const UNUSED_MS = 7 * 86400_000
/** so lange wartet der Start höchstens (Safari lässt IndexedDB gelegentlich hängen) */
const START_WAIT_MS = 4000
const MAX_FAILS = 3

/** `unused` = seit wann (ms) der gespeicherte Stand nicht mehr darauf verweist */
export interface PhotoRow { key: string; data: string; unused?: number }
export interface PhotoDb {
  all(): Promise<PhotoRow[]>
  /** alle in einem Schritt: ganz oder gar nicht */
  put(rows: PhotoRow[]): Promise<void>
  get(key: string): Promise<PhotoRow | undefined>
  remove(keys: string[]): Promise<void>
}
type WithPhoto = { image?: string; photo?: string }

const isPhoto = (x: unknown): x is string => typeof x === 'string' && x.startsWith('data:image/')

export class PhotoStore {
  /** Foto → Schlüssel, nur was sicher in der Datenbank liegt */
  private keys = new Map<string, string>()
  private data = new Map<string, string>()
  private pending = new Map<string, Promise<boolean>>()
  private fails = 0
  ready = false

  constructor(private db: PhotoDb) {}

  /** vorhandene Fotos lesen */
  async open(): Promise<void> {
    for (const r of await this.db.all()) this.remember(r.key, r.data)
    this.ready = true
  }

  private remember(key: string, data: string) {
    this.keys.set(data, key)
    this.data.set(key, data)
  }

  /** nach mehreren Fehlschlägen wieder versuchen (App kommt in den Vordergrund) */
  retry() {
    this.fails = 0
  }

  /** Fotos ablegen und prüfen; ergibt, ob sich etwas getan hat (neu abgelegt oder Fotospeicher erst jetzt lesbar) */
  async store(images: string[]): Promise<boolean> {
    if (this.fails >= MAX_FAILS) return false
    if (!this.ready) {
      try {
        await this.open()
      } catch {
        this.fails++
        return false
      }
      await this.store(images)
      return true
    }
    const fresh = [...new Set(images)].filter((d) => !this.keys.has(d) && !this.pending.has(d))
    if (!fresh.length) return false
    const job = this.write(fresh)
    for (const d of fresh) this.pending.set(d, job)
    const done = await job
    for (const d of fresh) this.pending.delete(d)
    return done
  }

  private async write(images: string[]): Promise<boolean> {
    try {
      const rows = images.map((data) => ({ key: hashText(data), data }))
      await this.db.put(rows)
      let all = true
      for (const r of rows) {
        if ((await this.db.get(r.key))?.data === r.data) this.remember(r.key, r.data)
        else all = false
      }
      this.fails = all ? 0 : this.fails + 1
      return true
    } catch {
      this.fails++
      return false
    }
  }

  /** fürs Speichern: sicher abgelegte Fotos durch den Verweis ersetzen */
  pack<T extends WithPhoto>(list: T[]): T[] {
    return list.map((r) => {
      const key = r.image ? this.keys.get(r.image) : undefined
      return key ? { ...r, image: undefined, photo: key } : r
    })
  }

  /** nach dem Laden: Verweise wieder durch die Fotos ersetzen; ein fehlendes Foto behält den Verweis */
  unpack<T extends WithPhoto>(list: T[]): T[] {
    let changed = false
    const out = list.map((r) => {
      const image = r?.photo && !r.image ? this.data.get(r.photo) : undefined
      if (!image) return r
      changed = true
      const { photo: _photo, ...rest } = r
      return { ...rest, image } as T
    })
    return changed ? out : list
  }

  /** Fotos entfernen, auf die der gespeicherte Stand seit einer Woche nicht mehr verweist (vorher geht „Rückgängig“, auch in anderen Fenstern) */
  async clean(used: Set<string>, now = Date.now()): Promise<void> {
    const rows = await this.db.all()
    const mark: PhotoRow[] = []
    const old: string[] = []
    for (const r of rows) {
      if (used.has(r.key)) {
        if (r.unused != null) mark.push({ key: r.key, data: r.data })
      } else if (r.unused == null) mark.push({ ...r, unused: now })
      else if (now - r.unused > UNUSED_MS) old.push(r.key)
    }
    if (mark.length) await this.db.put(mark)
    if (!old.length) return
    for (const k of old) {
      const d = this.data.get(k)
      if (d) this.keys.delete(d)
      this.data.delete(k)
    }
    await this.db.remove(old)
  }
}

// ───────────── IndexedDB ─────────────

const TABLE = 'fotos'
const request = <T,>(r: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  r.onsuccess = () => resolve(r.result)
  r.onerror = () => reject(r.error)
})
const finished = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve()
  tx.onerror = tx.onabort = () => reject(tx.error)
})

export function idbPhotos(): PhotoDb {
  let conn: Promise<IDBDatabase> | undefined
  const open = () =>
    (conn ??= new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('gusto', 1)
      r.onupgradeneeded = () => r.result.createObjectStore(TABLE, { keyPath: 'key' })
      r.onsuccess = () => {
        // iOS trennt die Verbindung im Hintergrund → beim nächsten Zugriff neu öffnen
        r.result.onclose = () => { conn = undefined }
        resolve(r.result)
      }
      r.onerror = () => { conn = undefined; reject(r.error) }
    }))
  const tx = async (mode: IDBTransactionMode): Promise<IDBTransaction> => {
    try {
      return (await open()).transaction(TABLE, mode)
    } catch {
      conn = undefined
      return (await open()).transaction(TABLE, mode)
    }
  }
  return {
    all: async () => request((await tx('readonly')).objectStore(TABLE).getAll() as IDBRequest<PhotoRow[]>),
    get: async (key) => request((await tx('readonly')).objectStore(TABLE).get(key) as IDBRequest<PhotoRow | undefined>),
    put: async (rows) => {
      const t = await tx('readwrite')
      for (const r of rows) t.objectStore(TABLE).put(r)
      await finished(t)
    },
    remove: async (keys) => {
      const t = await tx('readwrite')
      for (const k of keys) t.objectStore(TABLE).delete(k)
      await finished(t)
    },
  }
}

export const photos = new PhotoStore(idbPhotos())
/** erfüllt, sobald die Fotos gelesen sind (auch nach START_WAIT_MS); `false` = kein IndexedDB */
export let photosReady: Promise<boolean> = Promise.resolve(false)

/** Vor dem ersten Bild der App: Fotos lesen, Fotos aus dem alten Stand umziehen. `saved` = Text aus localStorage */
export async function startPhotos(saved: string | null): Promise<void> {
  photosReady = photos.open().then(() => true, () => false)
  const run = async () => {
    if (!(await photosReady)) return
    let list: unknown
    try {
      list = saved ? (JSON.parse(saved) as { customRecipes?: unknown }).customRecipes : undefined
    } catch {
      return
    }
    if (!Array.isArray(list)) return
    const recipes = (list as (WithPhoto | null)[]).filter((r): r is WithPhoto => !!r && typeof r === 'object')
    await photos.store(recipes.map((r) => r.image).filter(isPhoto))
    // Aufräumen eilt nicht. Der gespeicherte Stand zählt, nicht der geprüfte: auch verworfene Rezepte behalten ihr Foto
    void photos.clean(new Set(recipes.flatMap((r) => (r.photo ? [r.photo] : r.image ? [hashText(r.image)] : [])))).catch(() => undefined)
    // Browser bitten, die Daten bei knappem Platz nicht zu löschen (fragt den Nutzer in Chrome und Safari nicht)
    void navigator.storage?.persist?.().catch(() => false)
  }
  await Promise.race([run().catch(() => undefined), new Promise((r) => setTimeout(r, START_WAIT_MS))])
}
