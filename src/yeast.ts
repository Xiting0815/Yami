/**
 * Hefe: frische Hefe ↔ Trockenhefe. Jedes Rezept mit frischer Hefe zeigt die Trockenhefe-Menge mit an (und umgekehrt),
 * der Vorrat nimmt die jeweils andere Form mit Umrechnung (src/data/substitutes.ts, SUBSTITUTE_STRENGTH), und die
 * Einkaufsliste kauft die Form, die der Haushalt gerade nutzt (gelernt, siehe yeastPreference).
 *
 * Umrechnung: 1 Würfel frische Hefe (42 g) ≙ 2 Päckchen Trockenhefe à 7 g – also 3 : 1 nach Gewicht.
 * 1 Päckchen (7 g) reicht für 500 g Mehl.
 */
import type { Recipe } from './types'

export const FRESH_YEAST = 'Hefe frisch'
export const DRY_YEAST = 'Trockenhefe'
/** 3 g frische Hefe ≙ 1 g Trockenhefe */
export const YEAST_RATIO = 3
/** Päckchen Trockenhefe */
export const SACHET_G = 7
/** Würfel frische Hefe */
export const CUBE_G = 42

type Form = typeof FRESH_YEAST | typeof DRY_YEAST

/** Welche Hefe ist das? Auch für eigene Rezepte („frische Hefe“, „Hefe“, „Trockenhefe“) */
export function yeastForm(name: string): Form | undefined {
  const n = name.trim().toLowerCase()
  if (/trocken\s*hefe|hefe\s*\(?trocken/.test(n)) return DRY_YEAST
  if (/^(frische\s+)?hefe(\s+frisch)?$|^frischhefe$|^hefewürfel$/.test(n)) return FRESH_YEAST
  return undefined
}

export const isYeast = (name: string) => yeastForm(name) != null

/** Menge in Gramm (Rezept-Einheit → g), undefined bei unbekannter Einheit */
function gramsOf(form: Form, amount: number, unit: string): number | undefined {
  if (unit === 'g') return amount
  if (unit === 'kg') return amount * 1000
  if (form === DRY_YEAST && unit === 'Pck') return amount * SACHET_G
  if (form === DRY_YEAST && unit === 'TL') return amount * 3
  if (form === FRESH_YEAST && (unit === 'Würfel' || unit === 'Stk')) return amount * CUBE_G
  return undefined
}

const comma = (n: number) => String(n).replace('.', ',')

/**
 * Trockenhefe-Menge für `freshG` frische Hefe, sinnvoll gerundet (lieber etwas mehr als zu wenig, ganze Gramm):
 * 21 g → „1 Pck. (7 g)“, 10 g → „4 g (½ Pck.)“, 15 g → „5 g“, 1 g → „1 Msp. (ca. 0,3 g)“.
 */
export function dryYeastText(freshG: number): string {
  const g = freshG / YEAST_RATIO
  if (g < 0.9) return `1 Msp. (ca. ${comma(Math.max(0.1, Math.round(g * 10) / 10))} g)`
  const r = Math.max(1, Math.round(g + 0.4))
  if (r % SACHET_G === 0) return `${r / SACHET_G} Pck. (${r} g)`
  const half = r / SACHET_G - Math.floor(r / SACHET_G)
  if (Math.abs(half - 0.5) <= 0.08) {
    const whole = Math.floor(r / SACHET_G)
    return `${r} g (${whole ? whole : ''}½ Pck.)`
  }
  return `${r} g`
}

/** Frische-Hefe-Menge für `dryG` Trockenhefe: 7 g → „½ Würfel (21 g)“, 14 g → „1 Würfel (42 g)“, sonst „15 g“ */
export function freshYeastText(dryG: number): string {
  const r = Math.max(1, Math.round(dryG * YEAST_RATIO))
  if (r % CUBE_G === 0) return `${r / CUBE_G} Würfel (${r} g)`
  if (r % CUBE_G === CUBE_G / 2) {
    const whole = Math.floor(r / CUBE_G)
    return `${whole ? whole : ''}½ Würfel (${r} g)`
  }
  return `${r} g`
}

/**
 * Die andere Hefe als Option zur Zutat (schon auf Portionen/Rezeptmenge umgerechnet):
 * „oder 1 Pck. (7 g) Trockenhefe“ bzw. „oder ½ Würfel (21 g) frische Hefe“. Keine Hefe/unbekannte Einheit → undefined.
 */
export function yeastAlt(name: string, amount: number | null, unit: string): string | undefined {
  const form = yeastForm(name)
  if (!form || amount == null || amount <= 0) return undefined
  const g = gramsOf(form, amount, unit)
  if (g == null) return undefined
  return form === FRESH_YEAST ? `oder ${dryYeastText(g)} Trockenhefe` : `oder ${freshYeastText(g)} frische Hefe`
}

/** Hefe im Rezept (erste Hefe-Zutat) */
export function recipeYeast(recipe: Pick<Recipe, 'ingredients'>): Form | undefined {
  for (const i of recipe.ingredients) {
    const f = yeastForm(i.name)
    if (f) return f
  }
  return undefined
}

/**
 * Hinweis einmal pro Rezept, beim ersten Schritt, der die Hefe nennt: „Trockenhefe: direkt unters Mehl mischen“
 * (bei Rezepten mit Trockenhefe umgekehrt: frische Hefe in lauwarmer Flüssigkeit auflösen). Ohne Hefe → undefined.
 */
export function yeastStepHint(recipe: Pick<Recipe, 'ingredients'>, steps: string[]): { step: number; text: string } | undefined {
  const form = recipeYeast(recipe)
  if (!form) return undefined
  const step = steps.findIndex((t) => /hefe/i.test(t))
  if (step < 0) return undefined
  const dissolve = /auflös|bröckel|bröseln/i.test(steps[step])
  const text =
    form === FRESH_YEAST
      ? dissolve
        ? 'Mit Trockenhefe: nicht auflösen, sondern direkt unters Mehl mischen (Flüssigkeit trotzdem lauwarm).'
        : 'Mit Trockenhefe: direkt unters Mehl mischen.'
      : 'Mit frischer Hefe: zerbröckelt in etwas lauwarmer Flüssigkeit auflösen, dann wie beschrieben weiter.'
  return { step, text }
}

// ───────────── Einkauf: welche Hefe kauft der Haushalt? (gelernt) ─────────────

/** Halbwertszeit (Tage), mit der ältere Käufe/Antworten weniger zählen */
const HALF_LIFE = 90

interface YeastSignals {
  pantry: { name: string; amount: number }[]
  /** abgehakte Einkäufe je Liste (Schlüssel enthält das Datum der Liste) */
  bought: Record<string, Record<string, { amount: number; at?: string }> | undefined>
  /** „Liste prüfen“ je Einkaufstag: Artikel → habe ich / brauche ich */
  trips?: Record<string, { answers?: Record<string, 'have' | 'need'> }>
}

const dayNum = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86400000)
}
const isoIn = (s: string) => /\d{4}-\d{2}-\d{2}/.exec(s)?.[0]

/**
 * Welche Hefe auf die Einkaufsliste kommt, wenn keine (genug) da ist – gelernt aus dem gemeinsamen Vorrat, den Käufen
 * und den „Habe ich“-Antworten (alles in der Familie geteilt): jede Beobachtung zählt, ältere weniger (Halbwertszeit
 * 90 Tage); die jüngste zählt doppelt („zuletzt gekauft gewinnt“). Ohne Beobachtung bzw. bei Gleichstand: frische Hefe.
 */
export function yeastPreference(s: YeastSignals, today: string): Form {
  const score: Record<Form, number> = { [FRESH_YEAST]: 0, [DRY_YEAST]: 0 }
  let latest: { day: string; form: Form } | undefined
  const add = (name: string, day: string | undefined) => {
    const form = yeastForm(name)
    if (!form || !day || day > today) return
    score[form] += Math.pow(0.5, (dayNum(today) - dayNum(day)) / HALF_LIFE)
    if (!latest || day >= latest.day) latest = { day, form }
  }
  for (const [key, m] of Object.entries(s.bought)) for (const [name, b] of Object.entries(m ?? {})) if (b.amount > 0) add(name, b.at ?? isoIn(key))
  for (const [date, t] of Object.entries(s.trips ?? {})) for (const [name, v] of Object.entries(t.answers ?? {})) if (v === 'have') add(name, isoIn(date))
  for (const l of s.pantry) if (l.amount > 1e-6) add(l.name, today)
  if (latest) score[latest.form] += 1
  return score[DRY_YEAST] > score[FRESH_YEAST] + 1e-9 ? DRY_YEAST : FRESH_YEAST
}
