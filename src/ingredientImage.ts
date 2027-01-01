import images from './data/ingredient-images.json'

/** Zutat → Kürzel des Bildes; erzeugt von scripts/zutatenbilder/bauen.mjs, nicht von Hand ändern */
export const INGREDIENT_IMAGES = images as Record<string, string>

/** Bildpfad zu einer Zutat (relativ zu `public/`); unbekannte Zutaten bekommen das Ersatzbild */
export const ingredientImage = (name: string): string => `img/zutaten/${INGREDIENT_IMAGES[name] ?? 'unbekannt'}.webp`
