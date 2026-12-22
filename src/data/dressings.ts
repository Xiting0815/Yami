/**
 * Dressings zum Salat, alle selbstgemacht (keine Fertigsaucen).
 *
 * So legst du ein Dressing an: Mengen für 2 Portionen, Zutaten aus dem Supermarkt. Der erste Schritt rührt es an und nennt jede
 * Zutat, der letzte mischt es „kurz vor dem Essen“ mit dem Salat. Gemüse, das zum Salat gehört, steht beim Salat und nicht hier.
 * Welche Salate ein Dressing wählen lassen und welches vorausgewählt ist, steht am Salat: `blattsalat(…, { dressing: '<id>' }, …)`
 * in src/data/extra/salate/blattsalate.ts. Prüfung: `npm run check-data`.
 */
import type { DeviceStep, Dressing } from '../types'
import { splitIngredients } from './define'

const dressing = (id: string, title: string, ingredients: string, steps: DeviceStep[]): Dressing => ({
  id, title, servings: 2, ingredients: splitIngredients(ingredients), steps,
})

export const DRESSINGS: Dressing[] = [
  dressing('schmand', 'Schmand-Dressing wie bei Oma',
    '100 g Schmand | 3 EL Milch | 1 EL Weißweinessig | 1 TL Zucker | Salz | Pfeffer',
    [
      { text: 'Schmand, Milch, Weißweinessig und Zucker glatt rühren und mit Salz und Pfeffer abschmecken. Es soll süß-säuerlich schmecken.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('essig-oel', 'Essig-Öl-Dressing',
    '3 EL Sonnenblumenöl | 1.5 EL Weißweinessig | 0.5 TL Senf mittelscharf | 0.5 TL Zucker | Salz | Pfeffer',
    [
      { text: 'Weißweinessig, Senf, Zucker, Salz und Pfeffer verrühren, bis sich der Zucker gelöst hat. Das Sonnenblumenöl unterschlagen.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
]

export const DRESSING_BY_ID: Record<string, Dressing> = Object.fromEntries(DRESSINGS.map((d) => [d.id, d]))
