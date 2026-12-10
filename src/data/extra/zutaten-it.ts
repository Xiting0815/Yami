import { prod } from '../define'
import type { ExtraIngredients } from './types'

/** Neue Zutaten für zusätzliche Rezepte (Gruppe it). Nur dieser Gruppe vorbehalten. */
export const zutatenIt: ExtraIngredients = {
  catalog: {
    gemuese: ['Cime di Rapa', 'Radicchio'],
    molkerei: ['Pizzoccheri'],
    fleisch: ['Lammkotelett', 'Cotechino'],
  },
  products: {
    'Cime di Rapa': prod(500, 'g', 3.99, 5, 2, 'Bund'),
    Radicchio: prod(1, 'Stk', 1.79, 10, 4, 'Kopf'),
    Pizzoccheri: prod(500, 'g', 3.49, 365, 365, 'Pck'),
    Lammkotelett: prod(400, 'g', 9.99, 4, 2, 'Pck'),
    Cotechino: prod(500, 'g', 5.99, 60, 3, 'Pck'),
  },
  // je 100 g/ml: kcal, Eiweiß, Fett, Kohlenhydrate, Ballaststoffe
  nutrition: {
    'Cime di Rapa': [22, 2.9, 0.5, 2, 2.6],
    Radicchio: [23, 1.4, 0.3, 3.5, 3],
    Pizzoccheri: [350, 12, 2, 70, 7],
    Lammkotelett: [270, 17, 22, 0, 0],
    Cotechino: [330, 17, 29, 1, 0],
  },
  grams: { Radicchio: { Stk: 250 } },
  season: { 'Cime di Rapa': [10, 11, 12, 1, 2, 3], Radicchio: [10, 11, 12, 1, 2, 3] },
}
