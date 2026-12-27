// Neue Importe finden, die noch nicht nachbearbeitet sind (Anleitung: docs/importe.md)
//   npx vite-node scripts/importe-offen.ts <Datei mit dem Inhalt von todo.yami_sync (JSON aus ha_get_todo)>
import { readFileSync } from 'fs'
import { RECIPE_FIXES, recipeTextHash } from '../src/data/recipe-fixes'
import { type Items, mergeItems, parseRemote } from '../src/sync'
import { type CustomIngredient, type CustomRecipe, isImported } from '../src/types'

const file = process.argv.slice(2).find((a) => a.endsWith('.txt') || a.endsWith('.json'))
if (!file) { console.error('Datei fehlt'); process.exit(2) }
const { items } = JSON.parse(readFileSync(file, 'utf8')) as { items: { summary: string; uid: string; description?: string }[] }
const remote = parseRemote(items as Parameters<typeof parseRemote>[0])
// Rezepte stehen einzeln (`rezept:<Id>`, bis 27.12.2026 samt Foto `recipe:<Id>`), eigene Zutaten in `zutaten`; davor lag alles in `recipes`
const isRecipes = (n: string) => n === 'recipes' || /^(rezept|recipe):/.test(n)
const mine = (n: string) => n === 'zutaten' || isRecipes(n)
const half = [...remote.partial, ...remote.broken].filter(mine)
const names = [...remote.docs.keys()].filter(mine)
if (!names.some(isRecipes)) { console.log('NICHT LESBAR: Die Rezepte werden gerade geschrieben oder sind unvollständig. Später erneut versuchen.'); process.exit(3) }
if (half.length) console.log(`Noch unvollständig, diesmal ausgelassen: ${half.join(', ')}`)
const live = Object.entries(names.reduce<Items>((all, n) => mergeItems(all, remote.docs.get(n)!, Date.now()), {})).filter(([, x]) => !x.d)
const recipes = live.filter(([k]) => k.startsWith('recipe:')).map(([, x]) => x.v as CustomRecipe)
const open = recipes.filter((r) => isImported(r) && !(r.id in RECIPE_FIXES))
console.log(`${recipes.length} Rezepte, ${recipes.filter(isImported).length} importiert, ${open.length} offen`)
for (const r of open) {
  console.log(`\n## ${r.id} · was: '${recipeTextHash(r)}'\n${r.title} [${r.meal}/${r.cuisine}/${r.type}, ${r.time} Min., ${r.servings} Portionen]`)
  for (const i of r.ingredients) console.log(`- ${i.amount ?? '?'} ${i.unit} ${i.name}`)
  r.steps.forEach((s, i) => console.log(`${i}. ${s}`))
  if (r.sideMarks?.length) console.log(`Beilagen: ${JSON.stringify(r.sideMarks)}`)
}
if (open.length) {
  const used = new Set(open.flatMap((r) => r.ingredients.map((i) => i.name)))
  console.log('\nEigene Zutaten darin:')
  for (const [k, x] of live) if (k.startsWith('ing:') && used.has((x.v as CustomIngredient).name)) console.log(JSON.stringify(x.v))
}
