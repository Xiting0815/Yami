import { Icon } from './Icon'
import { useState } from 'react'
import { Sheet } from './Sheet'

interface Props {
  /** vorausgefüllt (geteilter Link oder Text) */
  initial: string
  /** Home Assistant eingerichtet? Der Import-Dienst ist nur darüber erreichbar. */
  haReady: boolean
  /** startet den Import; ergibt eine Fehlermeldung oder null */
  onStart: (value: string) => Promise<string | null>
  onOpenSettings: () => void
  onClose: () => void
}

/** „Rezept importieren“: Link (Instagram, TikTok, YouTube, Webseite) oder Rezepttext → Import-Dienst über Home Assistant */
export function ImportSheet({ initial, haReady, onStart, onOpenSettings, onClose }: Props) {
  const [value, setValue] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function start() {
    setBusy(true)
    setError('')
    const err = await onStart(value)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <Sheet label="Rezept importieren" className="import" onClose={onClose}>
      <button className="sheet-close dark" onClick={onClose} aria-label="Schließen"><Icon name="close" /></button>
      <div className="sheet-body">
        <h2>Rezept importieren</h2>
        <p className="muted small">
          Link zu Instagram, TikTok, YouTube oder einer Rezeptseite – oder den Rezepttext einfügen. Die KI zu Hause liest das Rezept
          heraus, das kann einige Minuten dauern. Danach öffnet sich das Rezept zum Prüfen.
        </p>
        {!haReady && (
          <div className="import-hint">
            <p>
              Der Import läuft über Home Assistant. Verbinde Gusto zuerst unter Einstellungen → Home Assistant.
            </p>
            <button className="btn ghost" onClick={onOpenSettings}>
              Einstellungen öffnen
            </button>
          </div>
        )}
        <label className="ed-label" htmlFor="imp-value">Link oder Text</label>
        <textarea
          id="imp-value"
          className="ed-input ed-text"
          rows={5}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={'https://www.instagram.com/reel/…\noder das Rezept als Text'}
        />
        {error && <p className="ed-warn" role="alert">{error}</p>}
      </div>
      <div className="sheet-footer">
        <div className="row-btns">
          <button className="btn ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn primary grow" disabled={!value.trim() || busy || !haReady} onClick={() => void start()}>
            {busy ? 'Wird gestartet …' : 'Rezept holen'}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
