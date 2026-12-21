import { type ImportJob, isPending, jobLine } from '../recipeImport'

interface Props {
  jobs: ImportJob[]
  onOpen: (job: ImportJob) => void
  onRemove: (id: string) => void
}

/** Rezepte-Tab: laufende und fertige Importe (nur auf diesem Gerät) */
export function ImportJobs({ jobs, onOpen, onRemove }: Props) {
  if (!jobs.length) return null
  return (
    <ul className="import-jobs" aria-label="Rezept-Importe">
      {jobs.map((j) => (
        <li key={j.id} className={`import-job ${j.status === 'fertig' ? 'done' : j.status === 'fehler' ? 'failed' : 'busy'}`}>
          <span className="import-job-icon" aria-hidden="true">
            {isPending(j) ? '⏳' : j.status === 'fertig' ? '✓' : '⚠️'}
          </span>
          <span className="import-job-text">
            <b>{jobLine(j)}</b>
            {j.label && <small className="muted">{j.label}</small>}
          </span>
          {j.status === 'fertig' && (
            <button className="btn primary" onClick={() => onOpen(j)}>
              Ansehen
            </button>
          )}
          {!isPending(j) && (
            <button className="icon-btn tiny" onClick={() => onRemove(j.id)} aria-label={j.status === 'fertig' ? 'Import verwerfen' : 'Meldung entfernen'}>
              ✕
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
