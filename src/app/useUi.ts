import { useEffect, useState } from 'react'
import type { BreakfastType } from '../types'
import { useBackStack } from '../useBackStack'
import { isoDate } from '../store'
import type { SideStep, SideTap } from '../sidePick'
import type { EditorState, Meal, SheetState, Tab } from './types'

/** erster Tag der Woche, der nicht schon vorbei ist (sonst der erste, Samstag) – Wischen startet nie an einem vergangenen Tag */
const firstOpenDay = (days: string[]) => {
  const t = isoDate(new Date())
  return days.find((d) => d >= t) ?? days[0]
}

/** Bildschirm-Zustand: Tab, Wischen, offene Sheets – plus Zurück-Taste */
export function useUi(days: string[], weekKey: string) {
  const [tab, setTab] = useState<Tab>('woche')
  const [swipeDay, setSwipeDay] = useState<string>(() => firstOpenDay(days))
  const [sheet, setSheetRaw] = useState<SheetState | null>(null)
  /** offene Ebenen der Beilagen-Auswahl über Rezept-Sheet bzw. Tages-Aktionen (oberste zuletzt, leer = zu) */
  const [sideSteps, setSideSteps] = useState<SideStep[]>([])
  /** Rezept-Sheet ohne Plan-Tag: dort Gewähltes, verfällt beim Schließen */
  const [picked, setPicked] = useState<(SideTap & { recipeId: string }) | null>(null)
  const setSheet = (v: SheetState | null) => {
    setSheetRaw(v)
    setSideSteps([])
    setPicked(null)
  }
  /** Kochmodus über dem Rezept-Sheet */
  const [cooking, setCooking] = useState(false)
  useEffect(() => {
    if (!sheet) setCooking(false)
  }, [sheet])
  const [showFilters, setShowFilters] = useState(false)
  /** weggewischte Karten dieser Woche (kommen ans Ende des Stapels) */
  const [rejected, setRejected] = useState<string[]>([])
  const [meal, setMeal] = useState<Meal>('dinner')
  const [bTypes, setBTypes] = useState<BreakfastType[]>([])
  const [bPantryOnly, setBPantryOnly] = useState(false)
  const [editor, setEditor] = useState<EditorState | null>(null)
  /** Sheet „Rezept importieren“: vorausgefüllter Link/Text (null = zu) */
  const [importOpen, setImportOpen] = useState<{ value: string } | null>(null)
  const [showPrep, setShowPrep] = useState(false)
  const [showProfile, setShowProfileRaw] = useState(false)
  /** Einstellungen direkt beim Home-Assistant-Abschnitt öffnen */
  const [profileFocus, setProfileFocus] = useState<'ha' | null>(null)
  const setShowProfile = (v: boolean, focus: 'ha' | null = null) => {
    setProfileFocus(v ? focus : null)
    setShowProfileRaw(v)
  }
  /** Wochenrückblick-Sheet: Samstag (Wochenschlüssel) der gezeigten Woche (null = zu) */
  const [reviewWeek, setReviewWeek] = useState<string | null>(null)
  /** Tag, dessen „⋯“-Aktionen offen sind */
  const [actionsDay, setActionsDayRaw] = useState<string | null>(null)
  const setActionsDay = (v: string | null) => {
    setActionsDayRaw(v)
    setSideSteps([])
  }
  /** „Was koche ich damit?“: Tag wählen (Sheet) und Wischen nach Vorrat sortieren */
  /** „Wie war’s?“-Sheet nach „Fertig gekocht“: Tag des Gerichts (null = zu) */
  const [rateDay, setRateDay] = useState<string | null>(null)
  /** „Wie war’s?“ nach „Fertig gebacken“ (Backen & Desserts) */
  const [rateBake, setRateBake] = useState<{ recipeId: string; date: string } | null>(null)
  /** „Wie war’s?“ nach „Fertig vorbereitet“ (Frühstück): Schlüssel `Prep-Tag:Rezept-Id` */
  const [rateBf, setRateBf] = useState<{ recipeId: string; date: string } | null>(null)
  /** Backen-Aktionen (Antippen in der Wochenansicht): Tag + Rezept, `move` = gleich den Tag zum Verschieben wählen */
  const [bakeSheet, setBakeSheet] = useState<{ day: string; recipeId: string; move?: boolean } | null>(null)
  /** Tapas-Auswahl im Rezepte-Tab (Mehrfachauswahl für den Tapas-Abend, bleibt beim Öffnen eines Rezepts erhalten) */
  const [tapasPick, setTapasPick] = useState<string[]>([])
  /** Sheet „Tapas-Abend einplanen“ (Tag wählen) */
  const [tapasPlanOpen, setTapasPlanOpen] = useState(false)
  /** Kochmodus „Tapas-Abend“: Tag des Abends (null = zu) */
  const [tapasDay, setTapasDay] = useState<string | null>(null)
  /** Aktionen zum Tapas-Abend (Antippen in der Wochenansicht): Tag, `move` = gleich den Tag zum Verschieben wählen */
  const [tapasSheet, setTapasSheet] = useState<{ day: string; move?: boolean } | null>(null)
  /** Sheet „Woche vorschlagen“ (Worauf habt ihr Lust?) */
  const [weekWishOpen, setWeekWishOpen] = useState(false)
  /** Sheet „Frühstück vorschlagen“ */
  const [bfWishOpen, setBfWishOpen] = useState(false)
  /** Auswahl „☕ Wochenend-Frühstück“ (Kacheln): gewählter Tag Sa/So (null = zu) */
  const [wefrSheet, setWefrSheet] = useState<{ day: string } | null>(null)
  const [pantryChooser, setPantryChooser] = useState(false)
  const [pantryMode, setPantryMode] = useState(false)

  useEffect(() => {
    setRejected([])
    // Wochenwechsel (auch automatisch, wenn die App über das Wochenende offen bleibt): der Wisch-Tag gehört zur gezeigten
    // Woche – sonst landet „nehmen“ in der alten Woche, ohne dass ein Tag markiert ist
    setSwipeDay((d) => (days.includes(d) ? d : firstOpenDay(days)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekKey])
  // Vorrats-Modus endet mit dem Tab-Wechsel
  useEffect(() => {
    if (tab !== 'wischen' || meal !== 'dinner') setPantryMode(false)
  }, [tab, meal])

  // ───── Zurück-Taste: erst Sheets schließen, dann zur Woche, erst dort die App verlassen ─────
  const layers: [boolean, () => void][] = [
    [tab !== 'woche', () => setTab('woche')],
    [showFilters, () => setShowFilters(false)],
    [!!actionsDay, () => setActionsDay(null)],
    [!!sheet, () => setSheet(null)],
    [!!editor, () => setEditor(null)],
    [!!importOpen, () => setImportOpen(null)],
    // Beilagen-Auswahl: je Ebene ein Schritt zurück (höchstens Übersicht → Beilage → Salat)
    ...[0, 1, 2].map((i): [boolean, () => void] => [sideSteps.length > i, () => setSideSteps((s) => s.slice(0, i))]),
    [cooking, () => setCooking(false)],
    [showPrep, () => setShowPrep(false)],
    [showProfile, () => setShowProfile(false)],
    [reviewWeek !== null, () => setReviewWeek(null)],
    [weekWishOpen, () => setWeekWishOpen(false)],
    [bfWishOpen, () => setBfWishOpen(false)],
    [!!wefrSheet, () => setWefrSheet(null)],
    [pantryChooser, () => setPantryChooser(false)],
    [rateDay !== null, () => setRateDay(null)],
    [rateBake !== null, () => setRateBake(null)],
    [rateBf !== null, () => setRateBf(null)],
    [!!bakeSheet, () => setBakeSheet(null)],
    [tapasPlanOpen, () => setTapasPlanOpen(false)],
    [!!tapasSheet, () => setTapasSheet(null)],
    [tapasDay !== null, () => setTapasDay(null)],
  ]
  const open = layers.filter(([on]) => on)
  useBackStack(open.length, (target) => open.slice(target).forEach(([, close]) => close()))

  return {
    tab, setTab,
    swipeDay, setSwipeDay,
    sheet, setSheet,
    sideSteps, setSideSteps,
    picked, setPicked,
    cooking, setCooking,
    showFilters, setShowFilters,
    rejected, setRejected,
    meal, setMeal,
    bTypes, setBTypes,
    bPantryOnly, setBPantryOnly,
    editor, setEditor,
    importOpen, setImportOpen,
    showPrep, setShowPrep,
    showProfile, setShowProfile, profileFocus,
    reviewWeek, setReviewWeek,
    actionsDay, setActionsDay,
    weekWishOpen, setWeekWishOpen,
    bfWishOpen, setBfWishOpen,
    wefrSheet, setWefrSheet,
    pantryChooser, setPantryChooser,
    rateDay, setRateDay,
    rateBake, setRateBake,
    rateBf, setRateBf,
    bakeSheet, setBakeSheet,
    tapasPick, setTapasPick,
    tapasPlanOpen, setTapasPlanOpen,
    tapasDay, setTapasDay,
    tapasSheet, setTapasSheet,
    pantryMode, setPantryMode,
  }
}

export type Ui = ReturnType<typeof useUi>
