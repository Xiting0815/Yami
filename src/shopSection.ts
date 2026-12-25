import { SHOP_ORDER, type ShopCat, type ShopSection } from './types'

/**
 * „Nudeln, Reis & Mehl“ ist eine echte Kategorie (`ShopCat 'nudeln'`). Zutaten, die noch unter Konserven, Butter & Käse oder
 * Vorrat stehen (ältere Katalog-Einträge, Zusatzdateien, eigene Zutaten aus früheren Ständen), landen auf der Liste trotzdem dort –
 * die Ableitung über den Namen bleibt als Rückfall:
 * – Trockenpasta und -nudeln (frische Pasta wie Gnocchi, Spätzle, Tortellini, Maultaschen liegt im Kühlregal → „Butter & Käse“)
 * – alle Mehle (…mehl, außer Paniermehl), Grieß, Polenta
 * – Reis (steht im Kaufland neben den Nudeln)
 * – Paniermehl (liegt beim Mehl)
 * Zucker, Backpulver, Stärke usw. gehören unter „Backzutaten“ – auch eigene Zutaten, die noch unter „Gewürze“ gespeichert sind (der
 * Abschnitt hieß bis Dez. 2026 „Gewürze & Backzutaten“).
 * Haferflocken bleiben bei „Konserven“ (Müsli-/Frühstücksregal, nicht neben den Nudeln).
 */
const DRY_PASTA = new Set([
  'Nudeln', 'Spaghetti', 'Penne', 'Fusilli', 'Rigatoni', 'Linguine', 'Tagliatelle', 'Fettuccine', 'Bandnudeln',
  'Orecchiette', 'Ziti', 'Bucatini', 'Ditalini', 'Cannelloni', 'Lasagneplatten', 'Kritharaki', 'Suppennudeln',
  'Reisbandnudeln', 'Mie-Nudeln',
])
const BESIDE_FLOUR = new Set(['Paniermehl', 'Polenta', 'Reis'])
const BAKING = /zucker$|backpulver|natron$|stärke$|puddingpulver|^vanille|gelatine|agar|aroma$|kakao|trockenhefe|dicksaft$|streusel$|kuvertüre|sahnesteif|tortenguss/i
/** nur diese Katalog-Kategorien kommen für den Abschnitt in Frage (Gemüse, Fleisch, TK … nie) */
const FROM: ReadonlySet<ShopCat> = new Set<ShopCat>(['konserven', 'molkerei', 'vorrat'])

export function isNoodleOrFlour(name: string): boolean {
  return DRY_PASTA.has(name) || BESIDE_FLOUR.has(name) || /(?<!Panier)mehl(?!\p{L})/u.test(name) || /grieß$/.test(name) || /reis$/.test(name)
}

/** Abschnitt einer Zutat auf der Einkaufsliste (Katalog-Kategorie; Rückfall „Nudeln, Reis & Mehl“ über den Namen) */
export function shopSection(name: string, cat: ShopCat): ShopSection {
  if ((FROM.has(cat) || cat === 'gewuerze') && BAKING.test(name)) return 'backen'
  return FROM.has(cat) && isNoodleOrFlour(name) ? 'nudeln' : cat
}

/**
 * Reihenfolge der Abschnitte: Standard (`SHOP_ORDER`) oder die Haushalts-Einstellung `AppState.shopOrder`.
 * Unbekannte Einträge fallen weg; „Vorrat prüfen“ bleibt immer zuletzt. Fehlende Abschnitte (z. B. die neuen „Saucen &
 * International“, „Backzutaten“, „Süßes & Aufstriche“, „Fisch & Meeresfrüchte“ in einer früher gespeicherten Reihenfolge) kommen direkt hinter
 * ihren Vorgänger aus der Standardreihenfolge – ohne Vorgänger vor den nächsten vorhandenen Nachfolger.
 */
export function shopOrderOf(override?: readonly string[]): ShopSection[] {
  const std = SHOP_ORDER.filter((c) => c !== 'vorrat')
  if (!override?.length) return [...SHOP_ORDER]
  const known = new Set<string>(std)
  const out = [...new Set(override)].filter((c): c is ShopSection => known.has(c))
  for (let i = 0; i < std.length; i++) {
    const c = std[i]
    if (out.includes(c)) continue
    const prev = std.slice(0, i).reverse().find((p) => out.includes(p))
    if (prev) {
      out.splice(out.indexOf(prev) + 1, 0, c)
      continue
    }
    const next = std.slice(i + 1).find((n) => out.includes(n))
    if (next) out.splice(out.indexOf(next), 0, c)
    else out.push(c)
  }
  return [...out, 'vorrat']
}

/** Sortierschlüssel für Einkaufslisten: Abschnitt (in Ladenreihenfolge), dann Name */
export function compareShop(order: readonly ShopSection[]) {
  const rank = (c: ShopSection) => order.indexOf(c)
  return (a: { cat: ShopSection; name: string }, b: { cat: ShopSection; name: string }) =>
    rank(a.cat) - rank(b.cat) || a.name.localeCompare(b.name, 'de')
}
