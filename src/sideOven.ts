/**
 * Beilage und Hauptgericht brauchen dasselbe Gerät mit anderer Einstellung? Dann eine andere Fassung der Beilage nehmen
 * (`SideRecipe.alt`, src/data/beilagen.ts), sonst einen Hinweis geben. Rein, genutzt vom Zusammenbau in src/sides.ts.
 *
 * GERÄTE-FASSUNG  Verglichen werden CombiSteamer, Combair und Airfryer; auf dem Kochfeld ist immer Platz. Teile, die nebeneinander
 *   laufen: das Gericht ohne seine Beilagen, jede verbliebene Original-Beilage, jede neue Beilage. Innerhalb eines Teils laufen die
 *   Schritte nacheinander, das ist nie ein Konflikt. Aus den Minuten danach folgt, wie lange vor dem Essen ein Gerät gebraucht wird:
 *   Nur was sich überschneidet, zählt (15 Minuten Kohl dämpfen, dann 45 Minuten schmoren → der CombiSteamer ist danach frei).
 *   Ohne Minuten (Zartgaren, Warmhalten) gilt das Gerät als durchgehend belegt. Teilen lässt sich ein Gerät nur beim Dämpfen mit
 *   gleicher Temperatur (mehrere Ebenen). Bräter und Blech zugleich gehen nicht, der Airfryer hat nur einen Korb. Salate zählen
 *   nicht, sie werden vorher fertig. Ist nichts frei: die Fassung, die sich am kürzesten überschneidet, mit Hinweis.
 * KLASSISCHE FASSUNG  Ein Ofen, Temperaturen nur im Text: Weicht eine mehr als 10 °C von der Beilage ab, gibt es einen Hinweis.
 */
import { REST_ADVICE } from './data/side-rest'
import type { Device, DeviceStep, SideRecipe, StepBlock } from './types'

export interface OvenUse {
  device: Device
  /** 'Ofen' = nur aus dem Text bekannt, Betriebsart unklar */
  mode: string
  temp?: number
  /** Minuten vor dem Essen: von `to` bis `from` belegt */
  from: number
  to: number
}

const OVEN_NAME: Partial<Record<Device, string>> = { steamer: 'CombiSteamer', combair: 'Combair', airfryer: 'Airfryer' }
const CLASSIC_TOLERANCE = 10

/** Belegung der drei Geräte durch nacheinander laufende Schritte. `strict`: nur Gerätezeit zählt als „danach“ (Gericht), sonst auch das Kochfeld */
export function ovenUses(steps: DeviceStep[], strict: boolean): OvenUse[] {
  const out: OvenUse[] = []
  let after = 0
  const all = steps.flatMap((s) => (s.settings ?? []).filter((x) => !x.alt))
  for (let i = all.length - 1; i >= 0; i--) {
    const x = all[i]
    const oven = !!OVEN_NAME[x.device]
    const { device, mode, temp } = x
    if (oven && x.minutes != null) out.push({ device, mode, temp, from: after, to: after + x.minutes })
    // nur Vorheizen: gehört zum späteren Schritt mit derselben Einstellung
    else if (oven && !out.some((u) => u.device === device && u.mode === mode && u.temp === temp)) out.push({ device, mode, temp, from: after, to: Infinity })
    if (oven || !strict) after += x.minutes ?? 0
  }
  return out
}

/** Ofentemperaturen in einem klassischen Schritt; null = kein Ofen. Kern- und Öltemperaturen zählen nicht */
function ovenTemps(text: string): number[] | null {
  if (/Frittieröl|heißen Öl|Öl [^.]*erhitzen[^.]*ausbacken/i.test(text)) return null
  const temps = [...text.matchAll(/\b(?:bei|auf|im)\s+((?:[^.\d]{0,30}\s)?)(\d{2,3}) °C(?! Kern)/gi)].filter((m) => !/Kern|innen|Fühler/i.test(m[1])).map((m) => Number(m[2]))
  return temps.length || /\b(?:Back)?ofen\b|\bCombair\b/i.test(text) ? temps : null
}

/** Belegung durch ein Gericht ohne Geräte-Schritte (eigene Rezepte): der Ofen ist der Combair */
export const textUses = (steps: string[]): OvenUse[] =>
  steps.flatMap((s) => {
    const t = ovenTemps(s)
    return !t ? [] : (t.length ? t : [undefined]).map((temp): OvenUse => ({ device: 'combair', mode: 'Ofen', temp, from: 0, to: Infinity }))
  })

/** Minuten, in denen zwei Teile dasselbe Gerät mit Einstellungen brauchen, die sich nicht vertragen (0 = kein Konflikt) */
export function clash(a: OvenUse, b: OvenUse): number {
  if (a.device !== b.device || (a.mode === 'Dämpfen' && b.mode === 'Dämpfen' && a.temp === b.temp)) return 0
  return Math.max(0, Math.min(a.to, b.to) - Math.max(a.from, b.from))
}

export interface SideVersion {
  steps: DeviceStep[]
  lead: number
  hint?: StepBlock['hint']
}

const versionsOf = (s: SideRecipe): SideVersion[] => [
  { steps: s.steps, lead: s.lead },
  ...(s.alt ?? []).map((a) => ({ steps: s.steps.map((x, i) => a.steps[i] ?? x), lead: a.lead ?? s.lead })),
]

/** „Dämpfen 100 °C, 7 Minuten“ */
const useText = (u: OvenUse) =>
  [[u.mode === 'Ofen' ? '' : u.mode, u.temp != null ? `${u.temp} °C` : ''].filter(Boolean).join(' '), u.to === Infinity ? '' : `${u.to - u.from} Minuten`].filter(Boolean).join(', ')
const list = (x: number[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} und ${x[x.length - 1]}` : `${x[0]}`)

/**
 * Für jede neue Beilage die Fassung wählen, mit der sich möglichst wenig überschneidet (bei Gleichstand die übliche).
 * `busy`: Belegung durch Gericht und verbliebene Original-Beilagen. `classic`: übrige klassische Schritte.
 */
export function fitSides(recipeId: string, sides: SideRecipe[], busy: OvenUse[], classic: string[]): SideVersion[] {
  let best: { list: SideVersion[]; found: (OvenUse | undefined)[]; cost: number } | undefined
  const walk = (chosen: SideVersion[], rank: number) => {
    if (chosen.length < sides.length) {
      versionsOf(sides[chosen.length]).forEach((v, i) => walk([...chosen, v], rank + i))
      return
    }
    const uses = chosen.map((v) => ovenUses(v.steps, false))
    let cost = rank
    const found = uses.map((mine, k) => {
      const others = [...busy, ...uses.slice(0, k).flat()].map((o) => ({ o, n: Math.max(0, ...mine.map((u) => clash(u, o))) })).filter((x) => x.n > 0)
      // jede Überschneidung wiegt schwerer als jede Rangfolge
      for (const x of others) cost += 100 + Math.min(x.n, 900)
      return others.sort((a, b) => b.n - a.n)[0]?.o
    })
    if (!best || cost < best.cost) best = { list: chosen, found, cost }
  }
  walk([], 0)

  const temps = classic.map(ovenTemps).filter((t): t is number[] => !!t)
  return best!.list.map((v, k) => {
    const o = best!.found[k]
    const other = o && useText(o)
    const device = o && `Der ${OVEN_NAME[o.device]} wird auch für einen anderen Schritt gebraucht${other ? ` (${other})` : ''}. Beides nacheinander einplanen.`
    const mine = [...ovenUses(sides[k].steps, false), ...(sides[k].steps.some((s) => s.settings?.length) ? [] : textUses(sides[k].steps.map((s) => s.text)))].find((u) => u.device === 'combair')
    const text = mine && classicHint(recipeId, mine, temps)
    return device || text ? { ...v, hint: { ...(device ? { device } : {}), ...(text ? { classic: text } : {}) } } : v
  })
}

function classicHint(recipeId: string, side: OvenUse, main: number[][]): string | undefined {
  const temps = [...new Set(main.flat())].sort((a, b) => a - b)
  if (!main.length || (side.temp != null && temps.length && temps.every((t) => Math.abs(t - side.temp!) <= CLASSIC_TOLERANCE))) return undefined
  const advice = REST_ADVICE[recipeId]
  const fits = advice && (advice.max == null || (side.to !== Infinity && side.to - side.from <= advice.max))
  const need = temps.length && side.temp != null ? `: Das Gericht braucht ${list(temps)} °C, die Beilage ${side.temp} °C` : ''
  return `Der Ofen ist belegt${need}. ${fits ? advice.text : 'Beides nacheinander einplanen.'}`
}
