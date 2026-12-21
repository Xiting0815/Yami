import type { AppModel } from './useAppModel'

/**
 * Kurze Meldung unten, ggf. mit Auswahl-Knöpfen („Warum?“) und „Rückgängig“.
 * Die Live-Region bleibt immer im DOM (nur der Inhalt wechselt), damit Bildschirmleser jede Meldung ansagen;
 * `data-sheet-keep`: bleibt bedienbar, während ein Sheet den Hintergrund sperrt.
 */
export function ToastBar({ m }: { m: AppModel }) {
  const { toast, undo } = m
  return (
    <div className="toast-live" role="status" aria-live="polite" data-sheet-keep="">
      {toast?.choices?.length ? (
        <div key={toast.id} className="toast has-choices">
          <span className="toast-msg">{toast.msg}</span>
          <span className="toast-choices">
            {toast.choices.map((c) => (
              <button key={c.label} className={`toast-choice ${c.on ? 'on' : ''}`} aria-pressed={!!c.on} onClick={c.onPick}>
                {c.label}
              </button>
            ))}
            {toast.undo && (
              <button className="toast-undo" onClick={() => undo(toast)}>
                Rückgängig
              </button>
            )}
          </span>
        </div>
      ) : toast ? (
        <div key={toast.id} className={`toast ${toast.undo ? 'has-undo' : ''}`}>
          <span className="toast-msg">{toast.msg}</span>
          {toast.undo && (
            <button className="toast-undo" onClick={() => undo(toast)}>
              Rückgängig
            </button>
          )}
        </div>
      ) : null}
    </div>
  )
}
