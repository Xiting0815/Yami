// Jede Zutat aus Katalog und Import-Korrekturen hat ein Bild (Ablauf: docs/zutatenbilder.md)
//   npx vite-node scripts/test-zutatenbilder.ts
import { existsSync, readdirSync } from 'fs'
import { CATALOG } from '../src/data/catalog'
import { RECIPE_FIXES } from '../src/data/recipe-fixes'
import { ingredientImage, INGREDIENT_IMAGES } from '../src/ingredientImage'

const ausImporten = Object.values(RECIPE_FIXES).flatMap((f) => f.ingredients.split('|').map((z) => z.replace(/^[SG]:/, '').replace(/^[\d.]+ \S+ /, '').trim()))
const zutaten = [...new Set([...Object.keys(CATALOG), ...ausImporten])].filter(Boolean)
const fehler: string[] = []
const ohne = zutaten.filter((z) => !INGREDIENT_IMAGES[z])
if (ohne.length) fehler.push(`${ohne.length} Zutaten ohne Bild: ${ohne.join(' | ')}`)
const dateien = new Set(readdirSync('public/img/zutaten').map((f) => f.replace('.webp', '')))
const weg = [...new Set(Object.values(INGREDIENT_IMAGES))].filter((k) => !dateien.has(k))
if (weg.length) fehler.push(`Bilddatei fehlt: ${weg.join(', ')} (scripts/zutatenbilder/bauen.mjs laufen lassen)`)
if (!existsSync(`public/${ingredientImage('gibt es nicht')}`)) fehler.push('Ersatzbild fehlt')
for (const f of fehler) console.log(`✗ ${f}`)
if (fehler.length) process.exit(1)
console.log(`✓ ${zutaten.length} Zutaten, alle mit Bild (${dateien.size} Bilder)`)
