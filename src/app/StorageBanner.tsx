import { useEffect, useState } from 'react'
import { photos } from '../photoStore'
import { measureStorage, onSaveFailed, recipesLeft, saveFailed, storageWarning } from '../storageUse'
import type { AppModel } from './useAppModel'

/** Hinweis „Speicher bald voll“ nach „Später“ so lange nicht mehr zeigen */
const SNOOZE_MS = 7 * 24 * 60 * 60_000
const SNOOZE_KEY = 'gusto-speicher-spaeter'

const snoozedUntil = () => {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY)) || 0
  } catch {
    return 0
  }
}

/** Oben in der App: Speicher auf diesem Gerät bald voll bzw. Speichern fehlgeschlagen (src/storageUse.ts) */
export function StorageBanner({ m }: { m: AppModel }) {
  const [used, setUsed] = useState(0)
  const [failed, setFailed] = useState(saveFailed)
  const [until, setUntil] = useState(snoozedUntil)
  useEffect(() => onSaveFailed(() => setFailed(saveFailed())), [])
  useEffect(() => {
    const id = window.setTimeout(() => setUsed(measureStorage()), 1000)
    return () => window.clearTimeout(id)
  }, [m.state])

  const warning = storageWarning(used, failed)
  if (!warning || (warning === 'bald' && until > Date.now())) return null
  const left = recipesLeft(used, !photos.ready)
  return (
    <div className={`update-banner storage ${warning}`} role={warning === 'voll' ? 'alert' : 'status'}>
      {warning === 'voll' ? (
        <span>⚠️ Gusto kann nichts mehr speichern. Neues geht beim Schließen der App verloren. Mach eine Sicherung und lösche eigene Rezepte, die du nicht mehr brauchst (mit Familien-Abgleich verschwinden sie auf allen Handys).</span>
      ) : (
        <span>💾 Der Speicher auf diesem Gerät ist bald voll. Er reicht noch für etwa {left} {left === 1 ? 'eigenes Rezept' : 'eigene Rezepte'}. Lösche eigene Rezepte, die du nicht mehr brauchst (mit Familien-Abgleich verschwinden sie auf allen Handys).</span>
      )}
      <div className="storage-btns">
        <button className="btn primary" onClick={m.act.exportData}>Sicherung</button>
        {warning === 'bald' && (
          <button
            className="btn ghost"
            onClick={() => {
              const t = Date.now() + SNOOZE_MS
              setUntil(t)
              try {
                localStorage.setItem(SNOOZE_KEY, String(t))
              } catch {
                /* dann erscheint der Hinweis beim nächsten Start wieder */
              }
            }}
          >
            Später
          </button>
        )}
      </div>
    </div>
  )
}
