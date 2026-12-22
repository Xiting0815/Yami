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
  dressing('senf-honig', 'Senf-Honig-Dressing',
    '3 EL Sonnenblumenöl | 1.5 EL Weißweinessig | 1 EL Senf mittelscharf | 2 TL Honig | Salz | Pfeffer',
    [
      { text: 'Weißweinessig, Senf, Honig, Salz und Pfeffer verrühren. Das Sonnenblumenöl nach und nach unterschlagen.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('joghurt-kraeuter', 'Joghurt-Kräuter-Dressing',
    '150 g Joghurt natur | 1 EL Olivenöl | 0.5 Stk Zitrone | 0.5 Bund Schnittlauch | 0.5 Bund Petersilie | 0.5 TL Zucker | Salz | Pfeffer',
    [
      { text: 'Die Zitrone auspressen, Schnittlauch und Petersilie fein schneiden. Mit Joghurt, Olivenöl und Zucker verrühren und mit Salz und Pfeffer abschmecken.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('balsamico', 'Balsamico-Dressing',
    '3 EL Olivenöl | 1.5 EL Balsamico-Essig | 0.5 TL Senf mittelscharf | 0.5 TL Honig | Salz | Pfeffer',
    [
      { text: 'Balsamico-Essig, Senf, Honig, Salz und Pfeffer verrühren. Das Olivenöl unterschlagen.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('caesar', 'Caesar-Dressing mit Parmesan',
    '2 EL Mayonnaise | 30 g Parmigiano Reggiano | 2 Stk Sardellenfilet | 1 Zehe Knoblauch | 0.5 Stk Zitrone | 1 TL Senf mittelscharf | 2 EL Olivenöl | Salz | Pfeffer',
    [
      { text: 'Die Sardellenfilets und den Knoblauch sehr fein hacken, die Zitrone auspressen und den Parmigiano Reggiano fein reiben. Mit Mayonnaise, Senf und Olivenöl verrühren, bei Bedarf mit 1 EL Wasser verdünnen und mit Salz und Pfeffer abschmecken.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('zitrone-olivenoel', 'Zitronen-Olivenöl-Dressing',
    '3 EL Olivenöl | 0.5 Stk Zitrone | 0.5 TL Honig | Salz | Pfeffer',
    [
      { text: 'Die Zitrone auspressen. Den Saft mit Honig, Salz und Pfeffer verrühren und das Olivenöl unterschlagen.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('american', 'American Dressing',
    '3 EL Mayonnaise | 1 EL Tomatenketchup | 2 EL Joghurt natur | 1 TL Weißweinessig | 0.5 TL Paprikapulver edelsüß | 1 Prise Zucker | Salz | Pfeffer',
    [
      { text: 'Mayonnaise, Tomatenketchup, Joghurt, Weißweinessig, Paprikapulver und Zucker glatt rühren und mit Salz und Pfeffer abschmecken.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
  dressing('italienisch', 'Italienisches Dressing',
    '3 EL Olivenöl | 1.5 EL Rotweinessig | 1 Zehe Knoblauch | 1 TL Oregano getrocknet | 0.5 TL Zucker | Salz | Pfeffer',
    [
      { text: 'Den Knoblauch fein hacken. Mit Rotweinessig, Oregano, Zucker, Salz und Pfeffer verrühren und das Olivenöl unterschlagen.' },
      { text: 'Das Dressing kurz vor dem Essen mit dem Salat mischen.' },
    ]),
]

export const DRESSING_BY_ID: Record<string, Dressing> = Object.fromEntries(DRESSINGS.map((d) => [d.id, d]))
