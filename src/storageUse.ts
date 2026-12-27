/**
 * Speicherplatz der App auf diesem Gerät (localStorage). Chrome gibt rund 5 Mio. Zeichen her, Schlüssel und Werte
 * zusammengezählt, für alle Seiten derselben Adresse. Safari und alle Browser auf dem iPhone zählen 5 MB in Bytes und brauchen für
 * Gustos Texte 2 Byte je Zeichen, dort passt also nur die Hälfte. Fotos eigener Rezepte liegen in IndexedDB (src/photoStore.ts)
 * und zählen hier nur, solange sie nicht ausgelagert sind.
 * Ist der Platz voll, wirft `setItem`: Der alte Stand bleibt, neue Änderungen wären nach dem Schließen weg. Darum eine Vorwarnung
 * ab `WARN_SHARE` und eine Meldung, sobald Speichern fehlschlägt (src/app/StorageBanner.tsx).
 */
import { MAX_PHOTO_CHARS } from './imageResize'

export const STORAGE_LIMIT = 5 * 1024 * 1024
/** Safari bzw. iPhone/iPad (auch Chrome dort: „CriOS“) */
export const isWebKit = (ua: string) => /AppleWebKit/.test(ua) && !/Chrome|Chromium|Android/.test(ua)
/** Grenze dieses Geräts in Zeichen */
export const storageLimit = (ua = typeof navigator === 'undefined' ? '' : navigator.userAgent ?? '') => (isWebKit(ua) ? STORAGE_LIMIT / 2 : STORAGE_LIMIT)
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

/** was ein Rezept außer dem Foto ungefähr braucht (Text, Zutaten, Abgleich-Stand) */
const RECIPE_CHARS = 2500

/** für wie viele eigene Rezepte der Platz ungefähr noch reicht; `inline` = Fotos lassen sich nicht auslagern und zählen mit */
export function recipesLeft(used: number, inline: boolean, limit = storageLimit()): number {
  return Math.max(0, Math.floor((limit - used) / (RECIPE_CHARS + (inline ? MAX_PHOTO_CHARS : 0))))
}

export type StorageWarning = 'bald' | 'voll' | null
export const storageWarning = (used: number, failed: boolean, limit = storageLimit()): StorageWarning => (failed ? 'voll' : used >= limit * WARN_SHARE ? 'bald' : null)

/** belegter Anteil in Prozent, höchstens 100 */
export const storageShare = (used: number, limit = storageLimit()): number => Math.min(100, Math.round((used / limit) * 100))

/** „1,0 von 5 MB belegt (20 %)“ */
export const storageText = (used: number, limit = storageLimit()): string =>
  `${((used / limit) * 5).toFixed(1).replace('.', ',')} von 5 MB belegt (${storageShare(used, limit)}\u00a0%)`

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
