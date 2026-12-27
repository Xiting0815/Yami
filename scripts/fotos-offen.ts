// Feste Rezepte ohne Foto auflisten und mit den Gemini-Paketen abgleichen (Ablauf: docs/fotos.md)
//   npx vite-node scripts/fotos-offen.ts
import { existsSync, readFileSync } from 'fs'
import images from '../src/data/images.json'
import { RAW_BASICS, RAW_BREAKFASTS, RAW_RECIPES, RAW_WEEKEND_BREAKFASTS } from '../src/data/recipes'

const map = images as Record<string, { file: string } | null>
const recipes = [...new Map([...RAW_RECIPES, ...RAW_BREAKFASTS, ...RAW_WEEKEND_BREAKFASTS, ...RAW_BASICS].map((r) => [r.id, r])).values()]
const open = recipes.filter((r) => { const m = map[r.id]; return !m || !existsSync(`public/${m.file}`) })
const listed = [...readFileSync('scripts/gemini-pakete.md', 'utf8').matchAll(/^\d+\. \*\*(.+?)\*\*/gm)].map((m) => m[1])

console.log(`${recipes.length} feste Rezepte, ${open.length} ohne Foto`)
for (const r of open) console.log(`- ${r.id}: ${r.title}`)
const missing = open.filter((r) => !listed.includes(r.id)).map((r) => r.id)
const done = listed.filter((id) => !open.some((r) => r.id === id))
const twice = listed.filter((id, i) => listed.indexOf(id) !== i)
if (missing.length) console.log(`\nOhne Fototext: ${missing.join(', ')}`)
if (done.length) console.log(`\nIm Paket, aber schon mit Foto oder unbekannt: ${done.join(', ')}`)
if (twice.length) console.log(`\nDoppelt in den Paketen: ${twice.join(', ')}`)
if (missing.length || done.length || twice.length) process.exit(1)
console.log('\nPakete vollständig und aktuell')
