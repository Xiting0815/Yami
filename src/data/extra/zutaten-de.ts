import { prod } from '../define'
import type { ExtraIngredients } from './types'

/**
 * Deutsch: neue Zutaten für Festtagsgerichte (Weihnachtsgans mit Klößen und Rotkohl).
 * Klöße und Apfelrotkohl werden fertig gekauft (Kühlregal bzw. Glas).
 */
export const zutatenDe: ExtraIngredients = {
  catalog: {
    gemuese: ['Schwarzwurzeln', 'Beifuß'],
    konserven: ['Apfelrotkohl', 'Portwein', 'Preiselbeeren', 'Backpflaumen'],
    gewuerze: ['Beifuß getrocknet'],
    molkerei: ['Kartoffelklöße fertig'],
    fleisch: ['Gans ganz', 'Eisbein gepökelt', 'Kalbsgulasch', 'Hirschgulasch', 'Weißwurst'],
    fisch: ['Heringsfilet frisch'],
  },
  spices: ['Beifuß getrocknet'],
  products: {
    // frisch oder TK (TK: 2 Tage vorher im Kühlschrank auftauen)
    'Gans ganz': prod(1, 'Stk', 39.99, 3, 1, 'Stk'),
    'Kartoffelklöße fertig': prod(1, 'Pck', 2.49, 21, 3, 'Pck'),
    Apfelrotkohl: prod(1, 'Glas', 2.19, 365, 5, 'Glas'),
    Portwein: prod(500, 'ml', 5.99, 730, 180, 'Flasche'),
    Preiselbeeren: prod(400, 'g', 2.49, 365, 60, 'Glas'),
    // Zweige als Bund, frisch oder getrocknet (im Winter meist getrocknet)
    Beifuß: prod(6, 'Zweig', 1.99, 14, 14, 'Bund'),
    'Beifuß getrocknet': prod(15, 'g', 1.99, 730, 730, 'Dose'),
    // Regionalgerichte: vom Metzger bzw. Fischhändler (kurz haltbar)
    'Eisbein gepökelt': prod(1, 'Stk', 6.99, 7, 2, 'Stück'),
    Kalbsgulasch: prod(500, 'g', 9.99, 3, 1, 'Pck'),
    Hirschgulasch: prod(500, 'g', 11.99, 3, 1, 'Pck'),
    'Heringsfilet frisch': prod(400, 'g', 5.99, 2, 1, 'Pck'),
    Weißwurst: prod(4, 'Stk', 3.49, 5, 2, 'Pck'),
    Schwarzwurzeln: prod(500, 'g', 3.99, 7, 4, 'Bund'),
    Backpflaumen: prod(250, 'g', 2.49, 365, 60, 'Pck'),
  },
  nutrition: {
    'Gans ganz': [320, 16, 28, 0, 0],
    'Kartoffelklöße fertig': [140, 3, 0.5, 30, 2],
    Apfelrotkohl: [60, 1, 1, 12, 2],
    Portwein: [150, 0, 0, 12, 0],
    Preiselbeeren: [150, 0.3, 0.2, 36, 2],
    Beifuß: [60, 3, 1, 6, 4],
    'Beifuß getrocknet': [250, 10, 5, 40, 20],
    'Eisbein gepökelt': [150, 12, 11, 0, 0],
    Kalbsgulasch: [110, 21, 3, 0, 0],
    Hirschgulasch: [120, 22, 3, 0, 0],
    'Heringsfilet frisch': [200, 18, 14, 0, 0],
    Weißwurst: [260, 12, 23, 1, 0],
    Schwarzwurzeln: [20, 1.4, 0.4, 3, 3.3],
    Backpflaumen: [240, 2.2, 0.5, 55, 9],
  },
  grams: {
    'Gans ganz': { Stk: 4000 },
    'Kartoffelklöße fertig': { Pck: 500 },
    Apfelrotkohl: { Glas: 720 },
    Preiselbeeren: { EL: 20 },
    Beifuß: { Zweig: 3 },
    'Beifuß getrocknet': { TL: 1 },
    'Eisbein gepökelt': { Stk: 900 },
    Weißwurst: { Stk: 100 },
  },
  season: { Schwarzwurzeln: [10, 11, 12, 1, 2, 3] },
}
