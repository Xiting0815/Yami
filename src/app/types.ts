import type { Dispatch, SetStateAction } from 'react'
import type { CustomRecipe, Recipe } from '../types'
import type { AppState } from '../store'
import type { ImportPrefill } from '../recipeImport'

export type Tab = 'woche' | 'wischen' | 'liste' | 'vorrat' | 'rezepte'

/** Wischen & Rezepte: Abendessen oder Frühstück */
export type Meal = 'dinner' | 'breakfast'

export type SetAppState = Dispatch<SetStateAction<AppState>>

export interface SheetState {
  recipe: Recipe
  /** Tag, für den das Rezept angesehen wird (Wochenplan/Wischen) */
  day?: string
  mode: 'view' | 'take' | 'pick'
}

/** Rezept-Editor: leer = neues Rezept */
export interface EditorState {
  recipe?: CustomRecipe
  /** neues Rezept: vorgewählte Mahlzeit („+ Eigene Nachspeise“) */
  meal?: 'dessert'
  /** aus einem Import vorausgefüllt */
  prefill?: ImportPrefill
  /** Import-Auftrag, aus dem das Rezept stammt (nach dem Speichern erledigt) */
  importId?: string
}

/**
 * Stand vor (bzw. direkt nach) einer Aktion. „Rückgängig“ rechnet nur die Änderung dieser Aktion zurück
 * (src/undo.ts) – spätere Änderungen, Tab und Ansicht bleiben.
 */
export interface Snapshot {
  state: AppState
  rejected: string[]
  swipeDay: string
}
