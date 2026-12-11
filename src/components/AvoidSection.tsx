import { useMemo, useState } from 'react'
import { RECIPE_BY_ID } from '../data/recipes'
import { avoidHits, avoidTermOf } from '../avoid'
import { searchIngredients } from '../customIngredients'

interface Props {
  /** eigene Liste */
  avoid: string[]
  /** Listen der anderen Personen im Haushalt (Familien-Abgleich) */
  others?: { name: string; avoid: string[] }[]
  onAdd: (term: string) => void
  onRemove: (term: string) => void
}

/** wie viele Gerichte eine gemiedene Zutat betrifft: nie vorgeschlagen bzw. mit Ersatz */
function impact(term: string): { main: number; side: number } {
  let main = 0
  let side = 0
  for (const r of Object.values(RECIPE_BY_ID)) {
    const h = avoidHits(r, [term])
    if (!h.length) continue
    if (h.some((x) => x.main)) main++
    else side++
  }
  return { main, side }
}

/** Einstellungen: „🚫 Esse ich nicht“ – Zutaten, die nie als Hauptsache vorgeschlagen und sonst ersetzt werden */
export function AvoidSection({ avoid, others = [], onAdd, onRemove }: Props) {
  const [q, setQ] = useState('')
  const has = (t: string) => avoid.some((a) => a.toLowerCase() === t.toLowerCase())
  const hits = useMemo(() => {
    const t = q.trim()
    if (t.length < 2) return []
    // Vorschläge: das Getippte selbst und passende Zutaten (Lachsfilet → „Lachs“)
    const names = [t, ...searchIngredients(t, 6).map(avoidTermOf), ...searchIngredients(t, 6)]
    return [...new Map(names.map((n) => [n.toLowerCase(), n])).values()].filter((n) => !has(n)).slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, avoid])
  const info = useMemo(() => new Map(avoid.map((t) => [t, impact(t)])), [avoid])
  const add = (t: string) => {
    onAdd(t)
    setQ('')
  }
  return (
    <section className="avoid">
      <h3>🚫 Esse ich nicht</h3>
      <p className="muted small">Gerichte, bei denen die Zutat die Hauptsache ist, schlägt Gusto nicht vor. Ist sie nur Nebenzutat, wird sie ersetzt (z. B. Kabeljau statt Lachs) – auch auf der Einkaufsliste.</p>
      {avoid.length > 0 ? (
        <div className="avoid-chips">
          {avoid.map((t) => (
            <span key={t} className="chip avoid-chip">
              {t}
              <button className="avoid-x" onClick={() => onRemove(t)} aria-label={`${t} entfernen`}>✕</button>
            </span>
          ))}
        </div>
      ) : (
        <p className="small">Noch nichts eingetragen.</p>
      )}
      {avoid.map((t) => {
        const i = info.get(t)
        if (!i) return null
        const parts = [i.main ? `${i.main} ${i.main === 1 ? 'Gericht' : 'Gerichte'} nicht vorgeschlagen` : '', i.side ? `${i.side} mit Ersatz` : '']
        return <p key={t} className="muted small avoid-impact">{t}: {parts.filter(Boolean).join(', ') || 'kommt in keinem Rezept vor'}</p>
      })}
      <div className="avoid-add">
        <input
          type="search"
          value={q}
          placeholder="Zutat hinzufügen, z. B. Pilze"
          aria-label="Zutat für „Esse ich nicht“"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && q.trim().length >= 2 && !has(q.trim())) add(q.trim())
          }}
        />
        {hits.length > 0 && (
          <div className="avoid-hits">
            {hits.map((h) => (
              <button key={h} className="chip" onClick={() => add(h)}>+ {h}</button>
            ))}
          </div>
        )}
      </div>
      {others.filter((o) => o.avoid.length).map((o) => (
        <p key={o.name} className="small"><b>{o.name}:</b> {o.avoid.join(', ')}</p>
      ))}
      {others.some((o) => o.avoid.length) && <p className="muted small">Beim Planen gilt alles, was eine Person im Haushalt nicht isst.</p>}
    </section>
  )
}
