import type { AppState } from '../../store'
import type { SetAppState, Snapshot } from '../types'
import type { Calendar } from '../useCalendar'
import type { Flash } from '../useToast'
import type { Ui } from '../useUi'

/**
 * Alles, was die Aktionen brauchen – bei jedem Rendern neu, damit sie nie mit altem Stand arbeiten.
 * Undo-Muster: `const snap = snapshot()` vor der Änderung, danach `flash(text, snap)`.
 */
export interface ActionContext {
  state: AppState
  setState: SetAppState
  cal: Calendar
  ui: Ui
  flash: Flash
  /** alle offenen „Rückgängig“ verwerfen (Wochenwechsel) */
  dropUndo: () => void
  snapshot: () => Snapshot
}
