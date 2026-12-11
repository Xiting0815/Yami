import { prod } from '../define'
import type { ExtraIngredients } from './types'

/**
 * Wochenend-Frühstück (src/data/breakfasts-we.ts): neue Zutaten für Eggs Benedict, Huevos rancheros, Pancakes,
 * Arme Ritter mit Kirschkompott und Bougatsa.
 */
export const zutatenWe: ExtraIngredients = {
  catalog: {
    backwaren: ['English Muffins', 'Maistortillas'],
    konserven: ['Schwarze Bohnen', 'Sauerkirschen'],
    molkerei: ['Filoteig'],
    vorrat: ['Ahornsirup'],
  },
  products: {
    'English Muffins': prod(4, 'Stk', 1.99, 10, 3, 'Pck'),
    Maistortillas: prod(8, 'Stk', 2.29, 14, 5, 'Pck'),
    // Abtropfgewicht je Dose bzw. Glas
    'Schwarze Bohnen': prod(250, 'g', 0.99, 365, 3, 'Dose'),
    Sauerkirschen: prod(350, 'g', 1.79, 365, 5, 'Glas'),
    // Kühlregal, angebrochen gut verpackt noch ein paar Tage
    Filoteig: prod(250, 'g', 2.49, 30, 4, 'Pck'),
    Ahornsirup: prod(250, 'ml', 4.99, 730, 180, 'Flasche'),
  },
  nutrition: {
    'English Muffins': [230, 8, 2, 44, 2.5],
    Maistortillas: [220, 6, 3, 44, 6],
    'Schwarze Bohnen': [90, 6, 0.5, 12, 7],
    Sauerkirschen: [75, 0.7, 0.2, 16, 1],
    Filoteig: [300, 8, 3, 60, 2],
    Ahornsirup: [260, 0, 0.1, 67, 0],
  },
  grams: {
    'English Muffins': { Stk: 60 },
    Maistortillas: { Stk: 30 },
    'Schwarze Bohnen': { Dose: 250 },
    Sauerkirschen: { Glas: 350 },
    Ahornsirup: { EL: 20, TL: 7 },
  },
  convert: {
    'Schwarze Bohnen': { Dose: 250 },
    Sauerkirschen: { Glas: 350 },
    Ahornsirup: { EL: 15, TL: 5 },
  },
}
