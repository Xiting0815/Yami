import type { Recipe } from '../types'

const EMOJI: Record<Recipe['type'], string> = {
  haupt: '🍽️',
  pasta: '🍝',
  eintopf: '🍲',
  suppe: '🥣',
  auflauf: '🧀',
  brotzeit: '🥨',
}

const HUE: Record<Recipe['cuisine'], number> = { de: 28, it: 4, as: 340, gr: 205, us: 15, es: 45 }

/** Bild ist Schmuck: der Titel steht überall als Text daneben (sonst liest der Bildschirmleser ihn doppelt) */
export function RecipeImage({ recipe, className }: { recipe: Recipe; className?: string }) {
  if (recipe.image) {
    return <img className={className} src={recipe.image} alt="" loading="lazy" draggable={false} />
  }
  const bt = recipe.breakfast?.type
  const h = bt || recipe.wefr ? 45 : HUE[recipe.cuisine]
  const emoji = bt ? (bt === 'herzhaft' ? '🍳' : bt === 'warm' ? '🥣' : '🫙') : recipe.wefr ? (recipe.wefr === 'herzhaft' ? '🍳' : '🥞') : recipe.kind === 'bbq' ? '🔥' : recipe.kind === 'tapas' ? '🫒' : recipe.kind === 'salat' ? '🥗' : recipe.bbq === 'rub' || recipe.tapas === 'sauce' ? '🫙' : EMOJI[recipe.type]
  return (
    <div
      className={`${className ?? ''} img-fallback`}
      style={{ background: `linear-gradient(135deg, hsl(${h} 75% 62%), hsl(${h + 25} 70% 45%))` }}
      aria-hidden="true"
    >
      <span>{emoji}</span>
    </div>
  )
}
