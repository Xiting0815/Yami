/**
 * Kochmodus: abgehakte Schritte je Rezept merken, damit sie nach „Zurück“ (Kochmodus zu, Rezept bleibt offen)
 * oder einem Neustart der App noch da sind. Gelöscht wird beim Abschluss („Fertig …“) oder nach einem Tag.
 * Nur auf diesem Gerät (localStorage, `gusto-cook-steps`), kein Teil des App-Zustands und nicht in der Sicherung.
 */
const KEY = 'gusto-cook-steps'
/** älter als das → gilt als neuer Kochvorgang */
const MAX_AGE_MS = 24 * 3600 * 1000

type Store = Record<string, { steps: number[]; at: number }>

/** Schlüssel je Rezept und Beilagen-Wahl (`choiceKey`): andere Beilage = andere Schritte. Original = nur die Rezept-Id (wie früher). */
export const cookKey = (recipeId: string, choice = ''): string => (choice ? `${recipeId}|${choice}` : recipeId)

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

function read(kv: KV | undefined): Store {
  try {
    const x = JSON.parse(kv?.getItem(KEY) ?? '{}')
    return x && typeof x === 'object' && !Array.isArray(x) ? (x as Store) : {}
  } catch {
    return {}
  }
}

function write(kv: KV | undefined, s: Store) {
  try {
    kv?.setItem(KEY, JSON.stringify(s))
  } catch {
    // voller oder gesperrter Speicher: dann eben nicht merken
  }
}

export function loadCookSteps(key: string, now = Date.now(), kv = defaultKv()): Set<number> {
  const e = read(kv)[key]
  if (!e || !Array.isArray(e.steps) || now - e.at > MAX_AGE_MS) return new Set()
  return new Set(e.steps.filter((n) => Number.isInteger(n) && n >= 0))
}

export function saveCookSteps(key: string, steps: Set<number>, now = Date.now(), kv = defaultKv()) {
  const s = read(kv)
  // Alte Einträge aufräumen
  for (const [k, v] of Object.entries(s)) if (!v || now - v.at > MAX_AGE_MS) delete s[k]
  if (steps.size) s[key] = { steps: [...steps].sort((a, b) => a - b), at: now }
  else delete s[key]
  write(kv, s)
}

/** Rezept abgeschlossen („Fertig gekocht/gebacken/vorbereitet“) → Haken vergessen, auch die mit anderen Beilagen */
export function clearCookSteps(recipeId: string, kv = defaultKv()) {
  const s = read(kv)
  const keys = Object.keys(s).filter((k) => k === recipeId || k.startsWith(`${recipeId}|`))
  if (!keys.length) return
  for (const k of keys) delete s[k]
  write(kv, s)
}
