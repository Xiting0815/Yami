import { blattsalat } from '../../define'
import type { ExtraGroup } from '../types'

/**
 * Salate mit Dressing-Wahl, nur als „+ Salat dazu“ zum Abendessen (nicht im Reiter „Salate“, kein Ergebnis im Vorrat).
 *
 * So legst du einen an: `blattsalat(id, titel, { time, dressing }, zutaten, schritte)`, Mengen für 2 Portionen ohne Dressing.
 * `dressing` ist die Vorauswahl aus src/data/dressings.ts, wählbar sind immer alle und „ohne“. Mindestens 3 Schritte; keiner nennt
 * ein Dressing, das bringt eigene Schritte mit. Die Schritte stehen einmal in `STEPS`, weil sie kein Gerät brauchen und für beide
 * Fassungen gelten. Dazu ein englischer Bild-Suchbegriff in `imageQueries`.
 */
const STEPS: Record<string, string[]> = {
  'kopfsalat-zwiebeln': [
    'Den Kopfsalat in einzelne Blätter teilen, die äußeren Blätter und den Strunk wegwerfen. Die Blätter in kaltem Wasser waschen und trocken schleudern.',
    'Die Blätter in mundgerechte Stücke zupfen.',
    'Die Zwiebel fein würfeln und mit dem Kopfsalat in eine Schüssel geben.',
  ],
  'gurkensalat-zwiebeln': [
    'Die Salatgurke waschen und in dünne Scheiben hobeln. Mit ½ TL Salz mischen und 15 Minuten Wasser ziehen lassen.',
    'Die Zwiebel fein würfeln und den Dill hacken.',
    'Die Gurkenscheiben leicht ausdrücken und die Flüssigkeit abgießen. Mit Zwiebel und Dill in eine Schüssel geben.',
  ],
}

export const blattsalate: ExtraGroup = {
  recipes: [
    // wie bei Oma: nur Kopfsalat und Zwiebeln
    blattsalat('kopfsalat-zwiebeln', 'Kopfsalat mit Zwiebeln', { time: 15, dressing: 'schmand' },
      '1 Stk Kopfsalat | 0.5 Stk Zwiebel', STEPS['kopfsalat-zwiebeln']),
    blattsalat('gurkensalat-zwiebeln', 'Gurkensalat mit Zwiebeln', { time: 25, dressing: 'schmand' },
      '1 Stk Salatgurke | 0.5 Stk Zwiebel | 0.5 Bund Dill | Salz', STEPS['gurkensalat-zwiebeln']),
  ],
  catalog: {},
  products: {},
  nutrition: {},
  grams: {},
  deviceSteps: Object.fromEntries(Object.entries(STEPS).map(([id, steps]) => [id, steps.map((text) => ({ text }))])),
  imageQueries: {
    'kopfsalat-zwiebeln': 'butterhead lettuce salad bowl',
    'gurkensalat-zwiebeln': 'german cucumber salad dill cream',
  },
}
