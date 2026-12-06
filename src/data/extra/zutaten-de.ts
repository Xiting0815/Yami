import { prod } from '../define'
import type { ExtraIngredients } from './types'

/**
 * Deutsch: neue Zutaten für Festtagsgerichte (Weihnachtsgans mit Klößen und Rotkohl).
 * Klöße und Apfelrotkohl werden fertig gekauft (Kühlregal bzw. Glas).
 */
export const zutatenDe: ExtraIngredients = {
  catalog: {
    fleisch: ['Gans ganz'],
    molkerei: ['Kartoffelklöße fertig'],
    konserven: ['Apfelrotkohl', 'Portwein', 'Preiselbeeren'],
    vorrat: ['Beifuß getrocknet'],
  },
  spices: ['Beifuß getrocknet'],
  products: {
    // frisch oder TK (TK: 2 Tage vorher im Kühlschrank auftauen)
    'Gans ganz': prod(1, 'Stk', 39.99, 3, 1, 'Stk'),
    'Kartoffelklöße fertig': prod(1, 'Pck', 2.49, 21, 3, 'Pck'),
    Apfelrotkohl: prod(1, 'Glas', 2.19, 365, 5, 'Glas'),
    Portwein: prod(500, 'ml', 5.99, 730, 180, 'Flasche'),
    Preiselbeeren: prod(400, 'g', 2.49, 365, 60, 'Glas'),
    'Beifuß getrocknet': prod(15, 'g', 1.99, 730, 730, 'Dose'),
  },
  nutrition: {
    'Gans ganz': [320, 16, 28, 0, 0],
    'Kartoffelklöße fertig': [140, 3, 0.5, 30, 2],
    Apfelrotkohl: [60, 1, 1, 12, 2],
    Portwein: [150, 0, 0, 12, 0],
    Preiselbeeren: [150, 0.3, 0.2, 36, 2],
    'Beifuß getrocknet': [250, 10, 5, 40, 20],
  },
  grams: {
    'Gans ganz': { Stk: 4000 },
    'Kartoffelklöße fertig': { Pck: 500 },
    Apfelrotkohl: { Glas: 720 },
    Preiselbeeren: { EL: 20 },
    'Beifuß getrocknet': { TL: 1 },
  },
}
