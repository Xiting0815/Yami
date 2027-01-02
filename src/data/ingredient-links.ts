/**
 * Selbst angelegte Zutat → bekannte Zutat („Tiger Garnelen“ → „Garnelen roh TK“).
 *
 * Ohne Zuordnung zählt eine eigene Zutat nur für Rezepte, die genau diesen Namen benutzen. Zugeordnet wird vorsichtig:
 * 1. feste Liste (ALIASES) für Namen, die man im Laden liest, 2. derselbe Name ohne Zusätze wie „TK“, „frisch“, „Bio“,
 * und nur, wenn genau eine eingebaute Zutat passt. Im Zweifel keine Zuordnung.
 */

interface Alias { names: string[]; to: string; /** Gewicht eines Stücks in g */ piece?: number }

const ALIASES: Alias[] = [
  {
    names: [
      'Garnelen', 'Garnelen roh', 'Tiger Garnelen', 'Tigergarnelen', 'Black Tiger Garnelen', 'Black Tiger', 'Riesengarnelen', 'Riesen Garnelen',
      'Riesengarnelenschwänze', 'Garnelenschwänze', 'King Prawns', 'Tiger Prawns', 'Prawns', 'Shrimps', 'Gambas',
    ],
    to: 'Garnelen roh TK',
    piece: 20,
  },
]

/** Zusätze, die an der Zutat nichts ändern */
const EXTRA_WORDS = new Set(['tk', 'tiefgefroren', 'tiefgefrorene', 'tiefgekuhlt', 'tiefgekuhlte', 'gefroren', 'gefrorene', 'frisch', 'frische', 'frischer', 'frisches', 'bio', 'roh', 'rohe'])

const words = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w && !EXTRA_WORDS.has(w))
const keyOf = (s: string) => words(s).sort().join(' ')

const ALIAS_BY_KEY = new Map<string, Alias>()
for (const a of ALIASES) for (const n of a.names) ALIAS_BY_KEY.set(keyOf(n), a)

/** passende eingebaute Zutat (aus `known`), sonst undefined */
export function knownFor(name: string, known: string[]): { to: string; piece?: number } | undefined {
  const k = keyOf(name)
  if (!k) return undefined
  const a = ALIAS_BY_KEY.get(k)
  if (a && known.includes(a.to)) return { to: a.to, piece: a.piece }
  const hits = known.filter((n) => keyOf(n) === k)
  return hits.length === 1 ? { to: hits[0] } : undefined
}
