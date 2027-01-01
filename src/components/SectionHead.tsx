import type { ReactNode } from 'react'

/** Überschrift eines Seitenabschnitts: farbiger Strich, Titel, Linie, rechts Anzahl oder Aktion */
export function SectionHead({ title, tone, children }: { title: ReactNode; tone?: 'lila' | 'green'; children?: ReactNode }) {
  return (
    <div className={`sec-head ${tone ?? ''}`}>
      <h2>{title}</h2>
      {children}
    </div>
  )
}
