/** Zeitangaben in einem Kochschritt („25 Minuten“, „25–30 Min.“, „1,5 Stunden“) → Minuten für den Timer, bei Spannen die kürzere. */
export function stepMinutes(text: string): number[] {
  const out: number[] = []
  for (const m of text.matchAll(/(\d+(?:[.,]\d+)?)(?:\s*(?:–|-|bis)\s*\d+(?:[.,]\d+)?)?\s*(Minuten|Minute|Min\b|Stunden|Stunde|Std\b)/g)) {
    const min = Math.round(parseFloat(m[1].replace(',', '.')) * (m[2].startsWith('St') ? 60 : 1))
    if (min >= 1 && min <= 24 * 60 && !out.includes(min)) out.push(min)
  }
  return out.slice(0, 3)
}

/** „18:42“ bzw. „1:05:00“ */
export function clockText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const mm = Math.floor((s % 3600) / 60)
  const p = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${p(mm)}:${p(s % 60)}` : `${mm}:${p(s % 60)}`
}
