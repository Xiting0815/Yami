import { useCallback, useEffect, useRef, useState } from 'react'
import type { HaSettings } from '../store'
import { haClient } from '../useHa'
import {
  type ImportJob, type ImportApi, cleanStartUrl, cleanupJobs, fieldInput, giveUp, isPending, loadJobs, pollJob, prefillFromImport, saveJobs,
  startAction, startImport,
} from '../recipeImport'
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

/**
 * Rezept-Import: Start-Parameter (Teilen, App-Verknüpfungen), laufende Aufträge (nur dieses Gerät), Nachfragen alle 5 s,
 * Meldung „Rezept fertig – ansehen“ und Öffnen im Rezept-Editor.
 */
export function useImports({ ha, ui, flash, household }: { ha?: HaSettings; ui: Ui; flash: Flash; household: number }) {
  const [jobs, setJobsRaw] = useState<ImportJob[]>(() => cleanupJobs(loadJobs(), Date.now()))
  const jobsRef = useRef(jobs)
  jobsRef.current = jobs
  const setJobs = useCallback((fn: (cur: ImportJob[]) => ImportJob[]) => {
    setJobsRaw((cur) => {
      const next = fn(cur)
      if (next !== cur) saveJobs(next)
      return next
    })
  }, [])
  const live = useRef({ ui, flash, household })
  live.current = { ui, flash, household }
  const active = haActive(ha)

  /** Rezept im Editor öffnen (vorausgefüllt) */
  const open = useCallback((job: ImportJob) => {
    if (!job.recipe) return
    const { ui: u, household: h } = live.current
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
          const next = giveUp(await pollJob(haClient as ImportApi, j, Date.now()), Date.now())
          if (next === j) continue
          setJobs((cur) => cur.map((x) => (x.id === j.id ? next : x)))
          const { flash: f } = live.current
          if (next.status === 'fertig' && next.recipe) f(`Rezept fertig: ${next.recipe.title}`, undefined, [{ label: 'Ansehen', onPick: () => open(next) }])
          else if (next.status === 'fehler') f(`Import fehlgeschlagen: ${next.error ?? 'unbekannter Fehler'}`)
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

  /** Auftrag aus der Liste nehmen (verworfen oder als Rezept gespeichert) */
  const remove = useCallback((id: string) => setJobs((cur) => (cur.some((j) => j.id === id) ? cur.filter((j) => j.id !== id) : cur)), [setJobs])

  return { jobs, haReady: active, start, open, remove }
}

export type Imports = ReturnType<typeof useImports>
