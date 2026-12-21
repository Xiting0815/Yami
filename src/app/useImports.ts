import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { HaSettings } from '../store'
import { haClient } from '../useHa'
import { shrinkDataUrl } from '../imageResize'
import {
  type ImportJob, type ImportApi, JOBS_KEY, cleanStartUrl, cleanupJobs, fieldInput, giveUp, isPending, loadJobs, pollJob, prefillFromImport, settleSaved,
  startAction, startImport, updateStoredJobs, visibleJobs,
} from '../recipeImport'
import type { CustomRecipe } from '../types'
import type { Flash } from './useToast'
import type { Ui } from './useUi'

/** so oft fragt Gusto nach, solange die App offen ist */
const POLL_MS = 5000

const haActive = (ha?: HaSettings) => !!ha && ha.enabled && !!ha.url && !!ha.token

/** bis zu `ms` auf die HA-Verbindung warten (beim Start baut useHomeAssistant sie gerade auf) */
async function waitReady(ms: number): Promise<boolean> {
  const end = Date.now() + ms
  while (!haClient.ready && Date.now() < end) await new Promise((r) => setTimeout(r, 300))
  return haClient.ready
}

/** Foto eines fertigen Imports auf die Größe eigener Fotos bringen (≈ 60 KB); misslingt das, ohne Foto */
async function smallerImage(job: ImportJob): Promise<ImportJob> {
  const img = job.recipe?.image
  if (!img || !job.recipe) return job
  try {
    return { ...job, recipe: { ...job.recipe, image: await shrinkDataUrl(img) } }
  } catch {
    return { ...job, recipe: { ...job.recipe, image: null } }
  }
}

interface Input {
  ha?: HaSettings
  ui: Ui
  flash: Flash
  household: number
  customRecipes: CustomRecipe[]
}

/**
 * Rezept-Import: Start-Parameter (Teilen, App-Verknüpfungen), laufende Aufträge (nur dieses Gerät), Nachfragen alle 5 s,
 * Meldung „Rezept fertig – ansehen“ und Öffnen im Rezept-Editor.
 * Aufträge liegen in `gusto-imports`; jede Änderung lädt frisch und schreibt zurück (zweites Fenster, z. B. PWA + Browser).
 */
export function useImports({ ha, ui, flash, household, customRecipes }: Input) {
  const [jobs, setJobsRaw] = useState<ImportJob[]>(() => updateStoredJobs((cur) => cleanupJobs(cur, Date.now())).jobs)
  const jobsRef = useRef(jobs)
  jobsRef.current = jobs
  /** sofort (nicht erst beim Rendern): frisch laden, ändern, speichern, anzeigen */
  const setJobs = useCallback((fn: (cur: ImportJob[]) => ImportJob[]): ImportJob[] => {
    const { jobs: next, changed } = updateStoredJobs(fn, undefined, jobsRef.current)
    // unverändert: nur übernehmen, wenn ein anderes Fenster inzwischen etwas geändert hat
    if (!changed && JSON.stringify(next) === JSON.stringify(jobsRef.current)) return jobsRef.current
    jobsRef.current = next
    setJobsRaw(next)
    return next
  }, [])
  const live = useRef({ ui, flash, household })
  live.current = { ui, flash, household }
  const active = haActive(ha)

  // anderes Fenster hat geändert → übernehmen
  useEffect(() => {
    const on = (e: StorageEvent) => e.key === JOBS_KEY && setJobsRaw(loadJobs())
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  // gespeichert: nach dem Rückgängig-Fenster entfernen; nach „Rückgängig“ wieder zeigen
  const recipeIds = useMemo(() => new Set(customRecipes.map((c) => c.id)), [customRecipes])
  const hasSaved = jobs.some((j) => j.savedAs)
  useEffect(() => {
    if (!hasSaved) return
    const run = () => void setJobs((cur) => settleSaved(cur, recipeIds, Date.now()))
    run()
    const id = window.setInterval(run, 3000)
    return () => window.clearInterval(id)
  }, [hasSaved, recipeIds, setJobs])

  /** Rezept im Editor öffnen (vorausgefüllt) – nie über einen schon offenen Editor */
  const open = useCallback((job: ImportJob) => {
    if (!job.recipe) return
    const { ui: u, household: h, flash: f } = live.current
    if (u.editor) {
      f('Erst das offene Rezept speichern oder schließen – der Import wartet unter Rezepte.')
      return
    }
    u.setImportOpen(null)
    u.setEditor({ prefill: prefillFromImport(job.recipe, h), importId: job.id })
  }, [])

  // Start: Teilen / App-Verknüpfung auswerten, danach die Parameter aus der Adresse nehmen
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const a = startAction(window.location.search)
    const clean = cleanStartUrl(window.location.href)
    if (clean) window.history.replaceState(window.history.state, '', clean)
    if (!a) return
    if (a.kind === 'tab') ui.setTab(a.tab)
    else ui.setImportOpen({ value: a.value })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Nachfragen, solange etwas läuft (auch nach dem nächsten Öffnen der App)
  const pending = jobs.some(isPending)
  const busy = useRef(false)
  useEffect(() => {
    if (!pending || !active) return
    const tick = async () => {
      if (busy.current || document.hidden || !haClient.ready) return
      busy.current = true
      try {
        for (const j of jobsRef.current.filter(isPending)) {
          let next = giveUp(await pollJob(haClient as ImportApi, j, Date.now()), Date.now())
          if (next === j) continue
          if (next.status === 'fertig') next = await smallerImage(next)
          let seen = false
          // nur übernehmen, wenn kein anderes Fenster den Auftrag inzwischen abgeschlossen hat
          setJobs((cur) => {
            const now = cur.find((x) => x.id === j.id)
            if (!now || !isPending(now)) return cur
            seen = true
            return cleanupJobs(cur.map((x) => (x.id === j.id ? next : x)), Date.now())
          })
          // (setJobs wendet die Änderung sofort an – `seen` ist hier schon gesetzt)
          if (!seen || document.hidden) continue
          const { flash: f, ui: u } = live.current
          if (next.status === 'fertig' && next.recipe) {
            if (u.editor) f(`Rezept fertig: ${next.recipe.title} – unter Rezepte ansehen`)
            else f(`Rezept fertig: ${next.recipe.title}`, undefined, [{ label: 'Ansehen', onPick: () => open(next) }])
          } else if (next.status === 'fehler') f(`Import fehlgeschlagen: ${next.error ?? 'unbekannter Fehler'}`)
        }
      } finally {
        busy.current = false
      }
    }
    void tick()
    const id = window.setInterval(() => void tick(), POLL_MS)
    const onVis = () => !document.hidden && void tick()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [pending, active, open, setJobs])

  /** Import starten (Eingabefeld: Link oder Text). Ergibt eine Fehlermeldung oder null. */
  const start = useCallback(
    async (value: string): Promise<string | null> => {
      const input = fieldInput(value)
      if (!input) return 'Bitte einen Link oder Rezepttext eingeben.'
      if (!active) return 'Home Assistant ist nicht verbunden.'
      if (!(await waitReady(10_000))) return 'Keine Verbindung zu Home Assistant. Später noch einmal versuchen.'
      try {
        const job = await startImport(haClient as ImportApi, input, Date.now())
        setJobs((cur) => [...cur.filter((j) => j.id !== job.id), job])
        live.current.ui.setImportOpen(null)
        live.current.flash('Rezept wird geholt … Gusto meldet sich, wenn es fertig ist.')
        return null
      } catch (e) {
        return e instanceof Error ? e.message : 'Import fehlgeschlagen.'
      }
    },
    [active, setJobs],
  )

  /** Auftrag verwerfen (✕) */
  const remove = useCallback((id: string) => void setJobs((cur) => (cur.some((j) => j.id === id) ? cur.filter((j) => j.id !== id) : cur)), [setJobs])

  /** als Rezept gespeichert: ausblenden; endgültig weg erst nach dem Rückgängig-Fenster (`settleSaved`) */
  const markSaved = useCallback(
    (id: string, recipeId: string) => void setJobs((cur) => cur.map((j) => (j.id === id ? { ...j, savedAs: recipeId, savedAt: Date.now() } : j))),
    [setJobs],
  )

  return { jobs: visibleJobs(jobs, recipeIds), haReady: active, start, open, remove, markSaved }
}

export type Imports = ReturnType<typeof useImports>
