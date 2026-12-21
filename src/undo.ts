/**
 * „Rückgängig“ für genau eine Aktion (Drei-Wege-Abgleich).
 *
 * `before` = Stand vor der Aktion, `after` = Stand direkt danach, `current` = Stand jetzt (evtl. mit späteren Änderungen).
 * Zurückgenommen wird nur, was die Aktion selbst geändert hat; was danach passiert ist, bleibt:
 * - Objekte: je Schlüssel einzeln.
 * - Listen: Einträge mit `id` (oder sonst gleichem Inhalt) einzeln – von der Aktion hinzugefügte verschwinden,
 *   entfernte kommen an ihre alte Stelle zurück, geänderte (gleiche `id`) werden einzeln zurückgerechnet.
 * - Einzelwerte: zurück auf `before`, solange sie seit der Aktion nicht wieder geändert wurden (sonst gilt die spätere Änderung).
 */
export function revertChange<T>(before: T, after: T, current: T): T {
  if (Object.is(after, current) || deepEqual(after, current)) return before
  if (deepEqual(before, after)) return current
  if (Array.isArray(before) && Array.isArray(after) && Array.isArray(current)) return revertList(before, after, current) as T
  if (isPlain(before) && isPlain(after) && isPlain(current)) {
    const out: Record<string, unknown> = { ...current }
    for (const k of new Set([...Object.keys(before), ...Object.keys(after), ...Object.keys(current)])) {
      const r = revertChange(before[k], after[k], current[k])
      if (r === undefined) delete out[k]
      else out[k] = r
    }
    return out as T
  }
  // Wert wurde nach der Aktion nochmal geändert → die spätere Änderung gilt
  return current
}

type Plain = Record<string, unknown>
const isPlain = (v: unknown): v is Plain => typeof v === 'object' && v !== null && !Array.isArray(v)

const idOf = (v: unknown): string | undefined => (isPlain(v) && (typeof v.id === 'string' || typeof v.id === 'number') ? String(v.id) : undefined)
/** `id` taugt als Schlüssel nur, wenn sie in der Liste eindeutig ist (Lern-Ereignisse wiederholen dieselbe Rezept-Id) */
const uniqueIds = (xs: unknown[]) => {
  const seen = new Set<string>()
  for (const x of xs) {
    const id = idOf(x)
    if (id === undefined) continue
    if (seen.has(id)) return false
    seen.add(id)
  }
  return true
}

function revertList(before: unknown[], after: unknown[], current: unknown[]): unknown[] {
  const byId = uniqueIds(before) && uniqueIds(after) && uniqueIds(current)
  /** Schlüssel eines Listeneintrags: eindeutige `id`, sonst der ganze Inhalt */
  const keyOf = (v: unknown): string => {
    const id = byId ? idOf(v) : undefined
    return id !== undefined ? `id:${id}` : `v:${stableJson(v)}`
  }
  const count = (xs: unknown[]) => {
    const m = new Map<string, unknown[]>()
    for (const x of xs) {
      const k = keyOf(x)
      m.set(k, [...(m.get(k) ?? []), x])
    }
    return m
  }
  const b = count(before)
  const a = count(after)
  // von der Aktion hinzugefügt (je Schlüssel: wie oft mehr als vorher)
  const added = new Map<string, number>()
  for (const [k, xs] of a) {
    const n = xs.length - (b.get(k)?.length ?? 0)
    if (n > 0) added.set(k, n)
  }
  let out: unknown[] = []
  for (const x of current) {
    const k = keyOf(x)
    const n = added.get(k) ?? 0
    if (n > 0) {
      added.set(k, n - 1)
      continue
    }
    // gleiche id, von der Aktion geändert → einzeln zurückrechnen
    if (k.startsWith('id:')) {
      const bx = b.get(k)?.[0]
      const ax = a.get(k)?.[0]
      if (bx !== undefined && ax !== undefined && !deepEqual(bx, ax)) {
        out.push(revertChange(bx, ax, x))
        continue
      }
    }
    out.push(x)
  }
  // von der Aktion entfernt → an der alten Stelle wieder einsetzen (nach dem nächsten vorherigen Eintrag, der noch da ist)
  const have = count(out)
  const restored = new Map<string, number>()
  const restoreNeed = new Map<string, number>()
  for (const [k, xs] of b) {
    const n = xs.length - (a.get(k)?.length ?? 0)
    if (n > 0) restoreNeed.set(k, n)
  }
  before.forEach((x, i) => {
    const k = keyOf(x)
    const need = restoreNeed.get(k) ?? 0
    if (need <= 0) return
    restoreNeed.set(k, need - 1)
    // schon wieder da (z. B. später erneut hinzugefügt)? Dann nicht doppelt
    const present = (have.get(k)?.length ?? 0) - (restored.get(k) ?? 0)
    const expected = a.get(k)?.length ?? 0
    if (present > expected) return
    let at = 0
    for (let j = i - 1; j >= 0; j--) {
      const pk = keyOf(before[j])
      const idx = out.findIndex((y) => keyOf(y) === pk)
      if (idx >= 0) {
        at = idx + 1
        break
      }
    }
    out = [...out.slice(0, at), x, ...out.slice(at)]
    restored.set(k, (restored.get(k) ?? 0) + 1)
  })
  return out
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a)) {
    const bb = b as unknown[]
    return a.length === bb.length && a.every((x, i) => deepEqual(x, bb[i]))
  }
  const ka = Object.keys(a).filter((k) => (a as Plain)[k] !== undefined)
  const kb = Object.keys(b).filter((k) => (b as Plain)[k] !== undefined)
  return ka.length === kb.length && ka.every((k) => deepEqual((a as Plain)[k], (b as Plain)[k]))
}

function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`
  if (isPlain(v))
    return `{${Object.keys(v)
      .filter((k) => v[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`)
      .join(',')}}`
  return JSON.stringify(v) ?? 'undefined'
}
