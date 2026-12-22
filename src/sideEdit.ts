/**
 * Beilagen eigener Rezepte einteilen: welche Zutat und welcher Schritt zu welcher Beilage gehört. Rein, ohne React und Speicher.
 *
 * Im Editor gehört jede Zeile höchstens einer Beilage („Besitzer“, siehe `Owner`). Gespeichert wird daraus eine `SideMark` wie bei
 * den eingebauten Rezepten. Steht eine Zutat auch beim Hauptgericht (Butter zweimal), nennt die Markierung Menge und Einheit ihrer
 * Zeile, sonst nur den Namen. Zwei Zeilen mit gleichem Namen, gleicher Menge und Einheit sind austauschbar.
 *
 * Schritte sind im Editor ein Textfeld: `moveOwners` nimmt die Zuordnung bei jeder Änderung mit. Was nicht sicher zuzuordnen ist,
 * gehört danach zum Hauptgericht und wird gemeldet (`unsure`).
 */
import { SIDE_SLOTS, type Ingredient, type SideMark, type SideRecipe, type SideSlot } from './types'

/** wem eine Zeile gehört: Kennung der Beilage, sonst dem Hauptgericht */
export type Owner = string | undefined

export const SIDE_TITLE_MAX = 80

// ───────────── Schritte aus Text ─────────────

/** Schrittliste aus Text: eine Zeile je Schritt, Nummerierung ("1.", "2)", "Schritt 3:") entfällt */
export function parseSteps(text: string): string[] {
  let lines = text.split(/\r?\n/)
  // alles in einer Zeile mit "1. … 2. …" → trennen
  if (lines.filter((l) => l.trim()).length === 1 && /(^|\s)1[.)]\s.*\s2[.)]\s/.test(text)) lines = text.split(/\s+(?=\d{1,2}[.)]\s)/)
  return lines
    .map((l) => l.replace(/^\s*(schritt\s*\d+\s*[:.)-]?|\d{1,2}\s*[.):]|[-–•*])\s*/i, '').trim())
    .filter(Boolean)
}

/** Schritte so zerlegen, wie das Textfeld sie liest; `from` = Stelle in der ursprünglichen Liste */
export function expandSteps(steps: string[]): { text: string; from: number }[] {
  const split = (s: string, depth = 0): string[] => {
    const parts = parseSteps(s)
    return depth > 4 || (parts.length === 1 && parts[0] === s) ? parts : parts.flatMap((p) => split(p, depth + 1))
  }
  return steps.flatMap((s, from) => split(s).map((text) => ({ text, from })))
}

// ───────────── Besitzer wandern mit ─────────────

const squash = (s: string) => s.replace(/\s+/g, '')

/** dieselbe Zeile, nur bearbeitet? Gemeinsamer Anfang und Schluss machen mindestens die Hälfte des kürzeren Textes aus */
function edited(a: string, b: string): boolean {
  const min = Math.min(a.length, b.length)
  let head = 0
  while (head < min && a[head] === b[head]) head++
  let tail = 0
  while (tail < min - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  return head + tail >= min / 2
}

/** gleiche Zeilen beider Listen einander zuordnen (längste gemeinsame Folge) */
function anchors(a: string[], b: string[]): [number, number][] {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  const out: [number, number][] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) out.push([i++, j++])
    else if (len[i + 1][j] >= len[i][j + 1]) i++
    else j++
  }
  return out
}

/** so kurze Texte sind beim Tippen zufällig gleich – sie werden nicht wiedererkannt */
const REMEMBER_MIN = 10

/** Gedächtnis während einer Bearbeitung */
export interface StepMemory {
  /** entfernte Schritte (ausgeschnitten, vielleicht gleich wieder eingefügt) */
  cut: Map<string, Owner>
  /** Schritte, bevor an ihnen weitergeschrieben wurde */
  seen: Map<string, Owner>
}
export const newStepMemory = (): StepMemory => ({ cut: new Map(), seen: new Map() })

export interface Moved {
  owners: Owner[]
  /** Schritte, deren Zuordnung nicht sicher mitwandern konnte (gehören jetzt zum Hauptgericht) */
  unsure: string[]
}

/**
 * Zuordnung nach einer Änderung des Textfelds: gleiche und bearbeitete Schritte behalten sie, geteilte geben sie an beide Teile
 * weiter (steht ein Teil schon vorher als ganzer Schritt da, ist der andere neu geschrieben und wird gemeldet), zusammengefügte behalten sie nur, wenn beide Teile derselben Beilage gehörten. Neue Schritte gehören zum Hauptgericht.
 * `memory` merkt sich entfernte und bearbeitete Schritte: ausgeschnitten und woanders eingefügt gehört ein Schritt wieder zur selben Beilage.
 */
export function moveOwners(before: string[], owners: Owner[], after: string[], memory: StepMemory = newStepMemory()): Moved {
  const out: Owner[] = after.map(() => undefined)
  const unsure = new Set<number>()
  const usedOld = new Set<number>()
  const fresh = new Set<number>()

  const gap = (o: number[], n: number[]) => {
    if (!o.length || !n.length) {
      n.forEach((j) => fresh.add(j))
      return
    }
    // geteilt oder zusammengefügt: derselbe Text, nur anders umbrochen
    if (squash(o.map((i) => before[i]).join('')) === squash(n.map((j) => after[j]).join(''))) {
      const spans: { from: number; to: number; i: number }[] = []
      let at = 0
      for (const i of o) {
        const to = at + squash(before[i]).length
        spans.push({ from: at, to, i })
        at = to
      }
      at = 0
      for (const j of n) {
        const to = at + squash(after[j]).length
        const parts = spans.filter((s) => s.from < to && s.to > at)
        const own = [...new Set(parts.map((s) => owners[s.i]))]
        if (own.length === 1) out[j] = own[0]
        else unsure.add(j)
        at = to
      }
      const own = owners[o[0]]
      if (o.length === 1 && own && n.some((j) => memory.seen.get(after[j]) === own))
        for (const j of n) if (memory.seen.get(after[j]) !== own) {
          out[j] = undefined
          unsure.add(j)
        }
      o.forEach((i) => usedOld.add(i))
      return
    }
    // bearbeitet: der Reihe nach das erste passende Gegenstück
    let next = 0
    for (const j of n) {
      const k = o.findIndex((i, x) => x >= next && edited(before[i], after[j]))
      if (k >= 0) {
        out[j] = owners[o[k]]
        usedOld.add(o[k])
        if (before[o[k]].length >= REMEMBER_MIN) memory.seen.set(before[o[k]], owners[o[k]])
        next = k + 1
      } else fresh.add(j)
    }
    // an der Stelle eines Beilagen-Schritts steht jetzt etwas ganz anderes
    if (o.length === n.length) n.forEach((j, x) => fresh.has(j) && !usedOld.has(o[x]) && owners[o[x]] && unsure.add(j))
  }

  let i = 0
  let j = 0
  const range = (from: number, to: number) => Array.from({ length: to - from }, (_, k) => from + k)
  for (const [a, b] of [...anchors(before, after), [before.length, after.length] as [number, number]]) {
    if (a > i || b > j) gap(range(i, a), range(j, b))
    if (a < before.length) {
      out[b] = owners[a]
      usedOld.add(a)
    }
    i = a + 1
    j = b + 1
  }

  // Zeilen gleichen Textes mit verschiedenen Besitzern: ändert sich ihre Zahl, ist nicht mehr klar, welche welche ist
  const ownersOf = (text: string) => new Set(before.flatMap((t, k) => (t === text ? [owners[k]] : [])))
  const count = (list: string[], text: string) => list.filter((t) => t === text).length
  after.forEach((text, k) => {
    if (fresh.has(k) || unsure.has(k) || ownersOf(text).size < 2 || count(before, text) === count(after, text)) return
    if (out[k]) unsure.add(k)
    out[k] = undefined
  })

  // verschoben: in derselben Änderung oder über die Zwischenablage
  before.forEach((text, k) => {
    if (usedOld.has(k) || text.length < REMEMBER_MIN) return
    if (ownersOf(text).size === 1) memory.cut.set(text, owners[k])
    else memory.cut.delete(text)
  })
  for (const k of fresh) {
    const own = memory.cut.get(after[k])
    if (!own || count(after, after[k]) > 1) continue
    out[k] = own
    unsure.delete(k)
  }
  return { owners: out, unsure: [...unsure].sort((a, b) => a - b).map((k) => after[k]) }
}

// ───────────── Markierung ↔ Zeilen ─────────────

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

/** Form der Markierungen prüfen (Speicher, Sicherung, Abgleich): bekannter Platz, je Platz eine, mit Namen und Zutaten */
export function readMarks(x: unknown): SideMark[] {
  const out: SideMark[] = []
  for (const m of Array.isArray(x) ? x : []) {
    if (!isObj(m) || !SIDE_SLOTS.includes(m.slot as SideSlot) || out.some((o) => o.slot === m.slot)) continue
    const label = typeof m.label === 'string' ? m.label.trim().slice(0, SIDE_TITLE_MAX) : ''
    if (!label || !Array.isArray(m.parts) || !Array.isArray(m.steps)) continue
    const parts = m.parts.filter(isObj).flatMap((p): SideMark['parts'] =>
      typeof p.name === 'string' && p.name
        ? [{ name: p.name, ...(typeof p.amount === 'number' && Number.isFinite(p.amount) ? { amount: p.amount } : {}), ...(typeof p.unit === 'string' ? { unit: p.unit } : {}) }]
        : [])
    const is = typeof m.is === 'string' && m.is && m.is.length <= 60 ? m.is : undefined
    out.push({ slot: m.slot as SideSlot, ...(is ? { is } : {}), label, parts, steps: m.steps.filter((s): s is number => Number.isInteger(s)) })
  }
  return out
}

/** je Zutat, zu welcher Markierung (Stelle in `marks`) sie gehört; Zeilen, die es so nicht mehr gibt, fallen weg */
export function ownersOfRows(marks: SideMark[], ingredients: (Ingredient | null)[]): (number | undefined)[] {
  const out: (number | undefined)[] = ingredients.map(() => undefined)
  const exact = (p: SideMark['parts'][number]) => p.unit != null || p.amount != null
  marks.forEach((m, k) => m.parts.filter(exact).forEach((p) => {
    const at = ingredients.findIndex((i, x) => out[x] == null && i?.name === p.name && (i.amount ?? undefined) === p.amount && (p.unit == null || i.unit === p.unit))
    if (at >= 0) out[at] = k
  }))
  marks.forEach((m, k) => m.parts.filter((p) => !exact(p)).forEach((p) => {
    ingredients.forEach((i, x) => {
      if (out[x] == null && i?.name === p.name) out[x] = k
    })
  }))
  return out
}

/** je Schritt, zu welcher Markierung er gehört */
export function ownersOfSteps(marks: SideMark[], count: number): (number | undefined)[] {
  const out: (number | undefined)[] = new Array(count).fill(undefined)
  marks.forEach((m, k) => m.steps.forEach((s) => {
    if (s >= 0 && s < count && out[s] == null) out[s] = k
  }))
  return out
}

export interface SideHead<K = Owner> {
  key: K
  slot: SideSlot
  title: string
  /** eigene Beilage in der Auswahl, die dieser entspricht */
  is?: string
}

/**
 * Markierungen aus der Einteilung bauen (`ingOwners`/`stepOwners` gleich lang wie die Listen). Beilagen ohne Namen oder Zutat fallen
 * weg; bliebe dem Hauptgericht keine Zutat oder kein Schritt, alle.
 */
export function buildMarks<K>(sides: SideHead<K>[], ingredients: Ingredient[], ingOwners: (K | undefined)[], stepOwners: (K | undefined)[]): SideMark[] {
  const marks = sides.flatMap(({ key, slot, title, is }): SideMark[] => {
    const rows = ingredients.flatMap((ing, i) => (ingOwners[i] === key ? [ing] : []))
    if (!title.trim() || !rows.length) return []
    const shared = (name: string) => ingredients.some((ing, i) => ing.name === name && ingOwners[i] !== key)
    const parts: SideMark['parts'] = []
    for (const r of rows) {
      if (shared(r.name)) parts.push(r.amount == null ? { name: r.name, unit: '' } : { name: r.name, amount: r.amount, unit: r.unit })
      else if (!parts.some((p) => p.name === r.name)) parts.push({ name: r.name })
    }
    return [{ slot, ...(is ? { is } : {}), label: title.trim().slice(0, SIDE_TITLE_MAX), parts, steps: stepOwners.flatMap((o, i) => (o === key ? [i] : [])) }]
  })
  const keys = new Set<unknown>(sides.map((s) => s.key))
  const free = (owners: (K | undefined)[]) => owners.some((o) => o == null || !keys.has(o))
  return free(ingOwners) && free(stepOwners) ? marks : []
}

/**
 * Markierungen auf geänderte Listen übertragen: `ings[i]` ist, was aus der Zutat `i` wurde (null = weg), `steps[i]` ebenso der
 * Schritt. Für Prüfung und Umbenennungen beim Laden.
 */
export function remapMarks(marks: SideMark[], before: (Ingredient | null)[], ings: (Ingredient | null)[], steps: (string | null)[]): SideMark[] {
  if (!marks.length) return []
  const rowOwners = ownersOfRows(marks, before)
  const stepOwners = ownersOfSteps(marks, steps.length)
  const kept = <T,>(list: (T | null)[], owners: (number | undefined)[]) => owners.filter((_, i) => list[i] != null)
  return buildMarks(
    marks.map((m, key) => ({ key, slot: m.slot, title: m.label ?? '', is: m.is })),
    ings.filter((i): i is Ingredient => i != null),
    kept(ings, rowOwners),
    kept(steps, stepOwners),
  )
}

// ───────────── eigene Beilage für andere Gerichte ─────────────

export const SIDE_SLOT_ICON: Record<SideSlot, string> = { saettigung: '🥔', gemuese: '🥬' }

/** Form für „mit …“. Sicher nur bei wenigen Wörtern, sonst bleibt der Name, wie er ist */
export const dativOf = (title: string): string => (/(klöße|knödel|puffer|taler|pilze)$/i.test(title) ? `${title}n` : title)

/** Minuten vor dem Essen, zu denen man anfängt: Zeiten aus den Schritten plus Vorbereitung, höchstens die Zeit des Rezepts */
export function leadOf(steps: string[], time: number): number {
  let sum = 0
  for (const s of steps)
    for (const m of s.matchAll(/(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|bis)\s*(\d+(?:[.,]\d+)?))?\s*(min|std|stunde)/gi)) sum += Number((m[2] ?? m[1]).replace(',', '.')) * (/^min/i.test(m[3]) ? 1 : 60)
  return Math.max(5, Math.min(Math.round(time), sum ? Math.round(sum) + 10 : 30))
}

/** Beilage eines eigenen Rezepts als wählbare Beilage; Mengen gelten für die Portionen des Rezepts */
export function toSideRecipe(id: string, side: Pick<SideHead, 'slot' | 'title'>, r: { servings: number; time: number }, ingredients: Ingredient[], steps: string[]): SideRecipe {
  const title = side.title.trim().slice(0, SIDE_TITLE_MAX)
  return {
    id, title, dativ: dativOf(title), slot: side.slot, icon: SIDE_SLOT_ICON[side.slot], servings: r.servings, lead: leadOf(steps, r.time),
    ingredients, steps: steps.map((text) => ({ text })),
  }
}
