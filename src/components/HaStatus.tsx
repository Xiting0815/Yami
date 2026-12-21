import { useEffect, useState } from 'react'
import { haStatusText } from '../haStatus'

/** „Gleicht ab …“ / „abgeglichen: vor 3 Min.“ – dezent, aktualisiert sich jede Minute */
export function HaStatus({ lastSync, syncing }: { lastSync?: string; syncing: boolean }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 60_000)
    return () => window.clearInterval(t)
  }, [])
  return (
    <p className={`ha-status ${syncing ? 'busy' : ''}`} role="status">
      {haStatusText(lastSync, syncing)}
    </p>
  )
}
