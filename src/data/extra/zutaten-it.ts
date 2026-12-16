import { prod } from '../define'
import type { ExtraIngredients } from './types'

/** Neue Zutaten für zusätzliche Rezepte (Gruppe it). Nur dieser Gruppe vorbehalten. */
export const zutatenIt: ExtraIngredients = {
  catalog: {
    gemuese: ['Radicchio'],
    konserven: ['Weichweizengrieß'],
    fleisch: ['Lammkotelett'],
  },
  products: {
    Radicchio: prod(1, 'Stk', 1.79, 10, 4, 'Kopf'),
    Lammkotelett: prod(400, 'g', 9.99, 4, 2, 'Pck'),
    Weichweizengrieß: prod(500, 'g', 0.89, 365, 180, 'Pck'),
  },
  // je 100 g/ml: kcal, Eiweiß, Fett, Kohlenhydrate, Ballaststoffe
  nutrition: {
    Radicchio: [23, 1.4, 0.3, 3.5, 3],
    Lammkotelett: [270, 17, 22, 0, 0],
    Weichweizengrieß: [330, 10, 1, 69, 4],
  },
  grams: { Radicchio: { Stk: 250 } },
  season: { Radicchio: [10, 11, 12, 1, 2, 3] },
}
