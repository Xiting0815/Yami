/**
 * Speicherplatz der App auf diesem Gerät (localStorage). Der Browser gibt rund 5 Mio. Zeichen her, Schlüssel und Werte
 * zusammengezählt, für alle Seiten derselben Adresse. Am meisten brauchen die Fotos eigener Rezepte (je höchstens 80.000 Zeichen).
 * Ist der Platz voll, wirft `setItem`: Der alte Stand bleibt, neue Änderungen wären nach dem Schließen weg. Darum eine Vorwarnung
 * ab `WARN_SHARE` und eine Meldung, sobald Speichern fehlschlägt (src/app/StorageBanner.tsx).
 */
import { MAX_PHOTO_CHARS } from './imageResize'

export const STORAGE_LIMIT = 5 * 1024 * 1024
export const WARN_SHARE = 0.8

type Readable = Pick<Storage, 'length' | 'key' | 'getItem'>

const local = (): Storage | undefined => {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

/** belegte Zeichen */
export function measureStorage(kv: Readable | undefined = local()): number {
  if (!kv) return 0
  let n = 0
  for (let i = 0; i < kv.length; i++) {
    const k = kv.key(i)
    if (k != null) n += k.length + (kv.getItem(k)?.length ?? 0)
  }
  return n
}

/** was ein Rezept außer dem Foto ungefähr braucht */
const RECIPE_CHARS = 2000

/** für wie viele Rezepte mit Foto der Platz ungefähr noch reicht (nach der Größe der bisherigen Fotos) */
export function recipesLeft(used: number, recipes: { image?: string }[]): number {
  const photos = recipes.flatMap((r) => (r.image?.startsWith('http') ? [] : r.image ? [r.image.length] : []))
  const each = (photos.length ? photos.reduce((a, b) => a + b, 0) / photos.length : MAX_PHOTO_CHARS) + RECIPE_CHARS
  return Math.max(0, Math.floor((STORAGE_LIMIT - used) / each))
}

export type StorageWarning = 'bald' | 'voll' | null
export const storageWarning = (used: number, failed: boolean): StorageWarning => (failed ? 'voll' : used >= STORAGE_LIMIT * WARN_SHARE ? 'bald' : null)

/** „1,0 von 5 MB belegt (20 %)“ */
export const storageText = (used: number): string =>
  `${(used / 1024 / 1024).toFixed(1).replace('.', ',')} von 5 MB belegt (${Math.min(100, Math.round((used / STORAGE_LIMIT) * 100))}\u00a0%)`

// ───────────── Speichern mit Rückmeldung ─────────────

let failed = false
const listeners = new Set<() => void>()
export const saveFailed = (): boolean => failed
/** meldet, wenn Speichern fehlschlägt oder wieder klappt; ergibt die Abmeldung */
export function onSaveFailed(f: () => void): () => void {
  listeners.add(f)
  return () => void listeners.delete(f)
}

export function tryStore(key: string, value: string, kv: Pick<Storage, 'setItem'> | undefined = local()): boolean {
  let done = false
  try {
    if (kv) {
      kv.setItem(key, value)
      done = true
    }
  } catch {
    /* voll oder gesperrt: unten gemeldet */
  }
  if (failed === done) {
    failed = !done
    listeners.forEach((f) => f())
  }
  return done
}
