/** Dezenter Hinweis zum Home-Assistant-Abgleich (Einkaufsliste, Woche): läuft gerade / zuletzt wann */
export function haStatusText(lastSync: string | undefined, syncing: boolean, now: Date = new Date()): string {
  if (syncing) return 'Gleicht mit Home Assistant ab …'
  if (!lastSync) return 'Home Assistant: noch nicht abgeglichen'
  const d = new Date(lastSync)
  if (isNaN(d.getTime())) return 'Home Assistant: noch nicht abgeglichen'
  const min = Math.floor((now.getTime() - d.getTime()) / 60000)
  if (min < 1) return 'Mit Home Assistant abgeglichen: gerade eben'
  if (min < 60) return `Mit Home Assistant abgeglichen: vor ${min} Min.`
  const t = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  if (d.toDateString() === now.toDateString()) return `Mit Home Assistant abgeglichen: heute, ${t} Uhr`
  const y = new Date(now)
  y.setDate(y.getDate() - 1)
  if (d.toDateString() === y.toDateString()) return `Mit Home Assistant abgeglichen: gestern, ${t} Uhr`
  return `Mit Home Assistant abgeglichen: ${d.toLocaleDateString('de-DE')}, ${t} Uhr`
}
