import { exportBackup } from '../../backup'
import { photos } from '../../photoStore'
import type { AppState, HaSettings } from '../../store'
import { settleDue } from '../upkeep'
import type { ActionContext } from './context'
import { addAvoid, removeAvoid } from '../../avoid'

/** Einstellungen: Gelerntes zurücksetzen, Sicherung, Home-Assistant */
export function profileActions({ state, setState, cal, ui, flash, snapshot }: ActionContext) {
  const { today } = cal

  function resetLearning() {
    const snap = snapshot()
    setState((s) => ({ ...s, tasteSince: today, rejects: [], ratings: {}, ratingDismissed: [], portionFeedback: {}, sideLog: [] }))
    flash('Gelerntes zurückgesetzt', snap)
  }

  function exportData() {
    // Stand mit heutigem Datum speichern, damit die Datei selbst die letzte Sicherung kennt
    exportBackup({ ...state, lastBackup: today })
      .then((saved) => {
        if (!saved) return
        // Fotospeicher gerade nicht lesbar: die Datei ist da, zählt aber nicht als vollständige Sicherung
        const missing = state.customRecipes.filter((r) => r.photo && !r.image).length
        if (missing) return flash(`Sicherung ohne ${missing} ${missing === 1 ? 'Foto' : 'Fotos'} erstellt. Schließ Gusto, öffne es wieder und sichere noch einmal.`)
        setState((s) => ({ ...s, lastBackup: today }))
        flash('Sicherung erstellt ✓')
      })
      .catch(() => flash('Sicherung fehlgeschlagen – bitte nochmal versuchen'))
  }

  function importData(file: AppState) {
    const s = { ...file, customRecipes: photos.unpack(file.customRecipes) }
    const snap = snapshot()
    // wie beim Start: vergangene Gerichte gelten als gekocht
    const d = settleDue(s, today)
    // der Token steht nie in der Sicherung: bei gleicher Adresse den vorhandenen behalten
    const keepHa = s.ha && state.ha && s.ha.url === state.ha.url && !s.ha.token ? { ...s.ha, token: state.ha.token } : s.ha
    // Familien-Abgleich: Gerät und Stand bleiben; der Abgleich-Stand beginnt neu → die Sicherung ergänzt den Haushalt nur, überschreibt nichts
    const ha = keepHa && state.ha ? { ...keepHa, device: state.ha.device, me: keepHa.me ?? state.ha.me } : keepHa
    setState({ ...s, ha, sync: undefined, plan: d.plan, breakfast: d.breakfast, pantry: d.pantry, wasted: d.wasted, lastBackup: s.lastBackup ?? today })
    ui.setShowProfile(false)
    flash('Sicherung geladen ✓', snap)
  }

  /** „Esse ich nicht“: Zutat hinzufügen (zählt auch als beantwortete Lern-Frage) */
  function addAvoided(term: string) {
    const t = term.trim()
    if (!t) return
    const snap = snapshot()
    setState((s) => ({ ...s, avoid: addAvoid(s.avoid, t), avoidAsked: addAvoid(s.avoidAsked, t) }))
    flash(`${t} steht jetzt auf „Esse ich nicht“`, snap)
  }

  function removeAvoided(term: string) {
    const snap = snapshot()
    setState((s) => ({ ...s, avoid: removeAvoid(s.avoid, term) }))
    flash(`${term} wieder erlaubt`, snap)
  }

  /** Lern-Frage beantwortet: Ja → auf die Liste; Nein → gemerkt, nicht wieder fragen */
  function answerAvoid(term: string, yes: boolean) {
    const snap = snapshot()
    setState((s) => ({ ...s, avoidAsked: addAvoid(s.avoidAsked, term), ...(yes ? { avoid: addAvoid(s.avoid, term) } : {}) }))
    flash(yes ? `${term} steht jetzt auf „Esse ich nicht“` : 'Gemerkt – ich frage nicht wieder', snap)
  }

  function setHa(h: HaSettings | undefined) {
    setState((s) => ({ ...s, ha: h }))
  }

  return { resetLearning, exportData, importData, setHa, addAvoided, removeAvoided, answerAvoid }
}
