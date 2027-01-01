import { CATALOG, SHOP_ALIAS } from '../data/catalog'
import { INGREDIENT_IMAGES, ingredientImage } from '../ingredientImage'
import { shopSection } from '../shopSection'
import type { ShopSection } from '../types'

/**
 * Gezeichnetes Bild einer Zutat auf getönter Fläche (Einkauf, Vorrat, Rezept, Kochmodus). Die Bilder entstehen
 * nach docs/zutatenbilder.md; unbekannte Zutaten zeigen eine Einkaufstüte. Schmuck: der Name steht immer als Text daneben.
 */
export function IngredientImage({ name, cat, size = 42 }: { name: string; cat?: ShopSection; size?: number }) {
  const section = cat ?? (CATALOG[name] ? shopSection(name, CATALOG[name]) : undefined)
  const inner = Math.round(size * 0.84)
  return (
    <span className={`ing-img sec-${section ?? 'vorrat'}`} style={{ width: size, height: size }} aria-hidden="true">
      <img src={ingredientImage(INGREDIENT_IMAGES[name] ? name : SHOP_ALIAS[name] ?? name)} alt="" width={inner} height={inner} loading="lazy" draggable={false} />
    </span>
  )
}
