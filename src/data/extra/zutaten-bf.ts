import { prod } from '../define'
import type { ExtraIngredients } from './types'

/** Wraps und Bagels fürs Arbeitsfrühstück (src/data/breakfasts.ts): neue Zutat Bagels. */
export const zutatenBf: ExtraIngredients = {
  catalog: { backwaren: ['Bagels'] },
  products: { Bagels: prod(4, 'Stk', 2.29, 7, 3, 'Pck') },
  nutrition: { Bagels: [270, 10, 1.6, 53, 2.5] },
  grams: { Bagels: { Stk: 90 } },
  convert: {},
}
