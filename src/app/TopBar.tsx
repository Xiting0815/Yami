import { weekLabel } from '../store'
import type { AppModel } from './useAppModel'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'

const TITLE = { woche: 'Deine Woche', liste: 'Einkauf', vorrat: 'Vorrat', rezepte: 'Rezepte' } as const

/** Wochenwechsel: eigene Zeile über dem Wochenplan, beim Wischen kompakt in der Kopfzeile */
export function WeekNav({ m }: { m: AppModel }) {
  return (
    <div className="weeknav">
      <button className="icon-btn" onClick={() => m.act.changeWeek(-1)} aria-label="Vorige Woche"><Icon name="chevronLeft" size={20} /></button>
      <span className="week-label">
        <b>{weekLabel(m.cal.weekStart)}</b>
      </span>
      <button className="icon-btn" onClick={() => m.act.changeWeek(1)} aria-label="Nächste Woche"><Icon name="chevron" size={20} /></button>
    </div>
  )
}

/** Kopfzeile: Logo, Titel der Seite (beim Wischen der Wochenwechsel), Einstellungen */
export function TopBar({ m }: { m: AppModel }) {
  const { tab, setShowProfile } = m.ui
  return (
    <header className="topbar">
      <Logo />
      {tab === 'wischen' ? <WeekNav m={m} /> : <h1 className="top-title">{TITLE[tab]}</h1>}
      <button className="icon-btn profile-btn" onClick={() => setShowProfile(true)} aria-label="Einstellungen" title="Einstellungen">
        <Icon name="settings" />
      </button>
    </header>
  )
}
