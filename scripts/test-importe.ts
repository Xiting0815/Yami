// Tests: einmalige Korrekturen an importierten Rezepten (src/data/recipe-fixes.ts) samt Geräte-Schritten
//   npx vite-node scripts/test-importe.ts
import { unmatched } from '../src/cookSteps'
import { parseIngredientText, unitWorks } from '../src/customIngredients'
import { INGREDIENT_FIXES, RECIPE_FIXES, fixImports, fixedRecipe, recipeTextHash } from '../src/data/recipe-fixes'
import { FIX_DEVICES } from '../src/data/recipe-fixes-devices'
import { RECIPE_BY_ID, registerCustom } from '../src/data/recipes'
import { RENAMED } from '../src/data/catalog'
import { validateSetting } from '../src/deviceText'
import { sanitize } from '../src/store'
import { extract, hashOf } from '../src/sync'
import { type CustomIngredient, type CustomRecipe, type Recipe, isImported } from '../src/types'
import { deviceTextFindings } from './device-text-rules'

let fails = 0
const ok = (c: boolean, m: string) => { if (!c) fails++; console.log(`${c ? '✓' : '✗'} ${m}`) }

// Zutaten, die beim Import als eigene angelegt wurden und in den Korrekturen vorkommen (Abschnitt und Einheit wie dort)
const own = (cat: CustomIngredient['cat'], unit: string, names: string): CustomIngredient[] => names.split('|').map((name) => ({ name, cat, unit, kcal: 100, protein: 3, ...(unit === 'Stk' ? { gramsPerPiece: 100 } : {}) }))
const OWN = [
  ...own('nudeln', 'g', 'Ramen|Udon-Nudeln|Cavatappi'), ...own('gemuese', 'Stk', 'Spitzpaprika'), ...own('gemuese', 'Bund', 'Suppengrün'),
  ...own('saucen', 'g', 'Miso Paste|Erdnussbutter|Helle Sojasauce|Dunkle Sojasauce|Süsse Chilisauce|Crispy Chiliöl|Teriyaki Sauce|Sriracha|Hoisinsoße|Sambal Oelek|Süß-Sauer-Soße|Knoblauchpaste|Ingwerpaste|Gelbe Currypaste|Mango Chutney|Shacha-Sauce'),
  ...own('gewuerze', 'g', 'MSG|Piment|Pizzagewürz|Kartoffelstärke|Café de Paris Gewürz|Garam Masala'), ...own('konserven', 'g', 'Tomatensoße mit Kräutern'),
  ...own('molkerei', 'ml', 'Kochsahne'), ...own('molkerei', 'Pck', 'Petrella Kräuterkäse'), ...own('tk', 'Pck', 'Bibigo Soup Dumplings'), ...own('vorrat', 'ml', 'Sprudelwasser'),
  ...own('backen', 'g', 'Vanillepaste'), ...own('backen', 'Pck', 'Sahnesteif'), ...own('backen', 'Stk', 'Weiße Kuvertüre'), ...own('suesses', 'Glas', 'Spekulatiuscreme'), ...own('suesses', 'g', 'Butterkekse'), ...own('suesses', 'Pck', 'Weiße Schokoladenraspel|Weiße Schokostückchen'), ...own('gemuese', 'g', 'Erdbeeren'),
  ...INGREDIENT_FIXES.map(({ was: _w, ...c }) => c),
]
const LEARNED = { 'Sojasprossen': { Stk: 100 } }

// ───── jede Korrektur für sich ─────
const ids = Object.keys(RECIPE_FIXES)
const raw = (id: string): CustomRecipe => ({
  id, title: 'Import', meal: RECIPE_FIXES[id].breakfast ? 'breakfast' : 'dinner', cuisine: 'as', type: 'haupt', time: 30, servings: 2, ingredients: [], steps: [], created: '2026-12-21',
  ...(RECIPE_FIXES[id].breakfast ? { breakfast: { type: 'herzhaft', fridgeDays: 3, freezer: false, container: 'Glas', morning: '' } } : {}),
})
const all = sanitize({ customIngredients: OWN, learnedPieceGrams: LEARNED, customRecipes: ids.map((id) => fixedRecipe(raw(id), RECIPE_FIXES[id])) })
const bad: string[] = []
for (const id of ids) {
  const f = RECIPE_FIXES[id]
  const c = all.customRecipes.find((r) => r.id === id)
  const r = RECIPE_BY_ID[id]
  const err = (m: string) => bad.push(`${id} (${f.title ?? c?.title}): ${m}`)
  if (!/^[a-z0-9]{8,}$/.test(f.was)) err('Prüfsumme fehlt (npx vite-node scripts/importe-offen.ts <Datei>)')
  if (!c || !r) { err('fehlt'); continue }
  const names = f.ingredients.split('|').map((l) => l.replace(/^[SG]:/, '').replace(/^[\d.]+ \S+ /, ''))
  const lost = names.filter((n) => !c.ingredients.some((i) => i.name === n))
  if (lost.length) err(`unbekannte Zutat: ${lost.join(', ')}`)
  for (const i of c.ingredients) if (i.amount != null && !unitWorks(i.name, i.unit)) err(`Einheit: ${i.amount} ${i.unit} ${i.name}`)
  if (f.meal !== 'dessert' && (!r.deviceSteps || !Object.keys(FIX_DEVICES[id] ?? {}).length)) err('ohne Geräte-Schritte')
  for (const k of Object.keys(FIX_DEVICES[id] ?? {})) if (Number(k) >= c.steps.length) err(`Gerät für Schritt ${k}, den es nicht gibt`)
  for (const x of deviceTextFindings({ [id]: r.deviceSteps ?? [] })) err(`Schritt ${x.step}: ${x.msg}`)
  r.deviceSteps?.forEach((d, k) => d.settings?.forEach((z) => {
    for (const e of validateSetting(z)) err(`Schritt ${k + 1}: ${e}`)
    if (z.minutes && z.minutes > c.time) err(`Schritt ${k + 1}: Gerät ${z.minutes} Min. > Gesamtzeit ${c.time} Min.`)
  }))
  for (const [art, steps] of [['Geräte', r.steps], ['klassisch', c.steps]] as const) {
    const loose = unmatched({ ...r, steps } as Recipe).filter((i) => i.amount != null).map((i) => i.name)
    if (loose.length) err(`Zutat ohne Schritt (${art}): ${loose.join(', ')}`)
  }
  if (!!f.sides !== !!c.sideMarks?.length) err('Beilage nicht erkannt')
}
for (const b of bad) console.log(`✗ ${b}`)
ok(!bad.length, `${ids.length} Korrekturen: Zutaten bekannt, Mengen umrechenbar, Geräte und Texte passen`)
ok(all.customRecipes.every(isImported), 'alle zählen als importiert')

// ───── anwenden: nur unverändert, nur einmal ─────
const PILZ: CustomRecipe = {
  id: 'my-gioe2k36', title: 'Pilzpfanne wie vom Weihnachtsmarkt', meal: 'dinner', cuisine: 'de', type: 'haupt', time: 30, servings: 2, created: '2026-12-21', image: 'data:image/jpeg;base64,xx',
  ingredients: [
    { name: 'Champignons', amount: 400, unit: 'g' }, { name: 'Zwiebel', amount: 1, unit: 'Stk' }, { name: 'Butter', amount: 30, unit: 'g' },
    ...['Salz', 'Pfeffer', 'Paprikapulver edelsüß', 'Cayennepfeffer', 'Schnittlauch'].map((name) => ({ name, amount: null, unit: '' })),
    { name: 'Crème fraîche', amount: 100, unit: 'g' }, { name: 'Mayonnaise', amount: 60, unit: 'g' }, { name: 'Knoblauch', amount: 1, unit: 'Zehe' },
    ...['Salz', 'Pfeffer', 'Petersilie'].map((name) => ({ name, amount: null, unit: '' })),
  ],
  steps: ['Zutaten für die Pilzpfanne vorbereiten.', 'Zutaten für den Knoblauchdip vorbereiten.'],
}
ok(recipeTextHash(PILZ) === RECIPE_FIXES[PILZ.id].was, 'Prüfsumme passt zum importierten Text')
const a = sanitize({ customRecipes: [PILZ] })
ok(a.customRecipes[0].steps.length === RECIPE_FIXES[PILZ.id].steps.length && a.customRecipes[0].image === PILZ.image, 'unveränderter Import wird korrigiert, das Foto bleibt')
const b = sanitize(JSON.parse(JSON.stringify(a)))
ok(hashOf(extract(a)) === hashOf(extract(b)), 'zweiter Lauf ändert nichts')
const edited = { ...PILZ, ingredients: PILZ.ingredients.map((i) => (i.name === 'Champignons' ? { ...i, amount: 500 } : i)) }
ok(sanitize({ customRecipes: [edited] }).customRecipes[0].steps.length === 2, 'selbst geändertes Rezept bleibt, wie es ist')
sanitize({ customRecipes: [{ ...a.customRecipes[0], servings: 4 }] })
ok(!!RECIPE_BY_ID[PILZ.id].deviceSteps, 'Portionen geändert: Geräte-Schritte bleiben')
sanitize({ customRecipes: [{ ...a.customRecipes[0], steps: ['Alles braten.'] }] })
ok(!RECIPE_BY_ID[PILZ.id].deviceSteps && RECIPE_BY_ID[PILZ.id].steps[0] === 'Alles braten.', 'Schritte geändert: der eigene Text gilt')

// ───── eigene Zutaten ─────
const c = fixImports({ customRecipes: [], customIngredients: [...own('gemuese', 'Stk', 'Naan-Brot|Spitzkohl'), ...own('gemuese', 'ml', 'Nudelwasser'), { ...own('backwaren', 'Stk', 'Weizentortillas')[0], gramsPerPiece: 70 }] }).customIngredients
ok(c.find((x) => x.name === 'Naan-Brot')?.cat === 'backwaren' && c.find((x) => x.name === 'Spitzkohl')?.gramsPerPiece === 900, 'falscher Abschnitt und falsches Gewicht korrigiert')
ok(!c.some((x) => x.name === 'Nudelwasser') && c.find((x) => x.name === 'Weizentortillas')?.gramsPerPiece === 70, 'Nudelwasser weg, selbst geändertes Gewicht bleibt')
const d = sanitize({ customIngredients: [...own('fleisch', 'g', 'Salccica'), ...own('tk', 'g', 'Handvoll Edamame')], customRecipes: [{ ...PILZ, id: 'my-x', ingredients: [{ name: 'Salccica', amount: 450, unit: 'g' }, { name: 'Handvoll Edamame', amount: 50, unit: 'g' }] }] })
ok(d.customRecipes[0].ingredients.map((i) => i.name).join() === 'Salsiccia,Edamame' && !d.customIngredients.some((x) => x.name in RENAMED), 'falsch geschriebene Zutaten umbenannt')
registerCustom([], [])

// ───── künftige Importe lesen ─────
const p = (t: string) => { const x = parseIngredientText(t)[0]; return x.ignore ? 'ignoriert' : `${x.amount} ${x.unit} ${x.match}` }
ok(p('2 bis 3 Knoblauchzehen') === '2 Zehe Knoblauch', '„2 bis 3 Knoblauchzehen“')
ok(p('450 g Salccica') === '450 g Salsiccia' && p('200 g Shiitake Pilze') === '200 g Shiitake', 'Schreibweisen')
ok(p('eine Handvoll Zuckerschoten') === '30 g Zuckerschoten', 'Handvoll')
ok(p('150 ml Nudelwasser') === 'ignoriert', 'Nudelwasser ist keine Zutat')

console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : '\nAlle Tests OK')
if (fails) process.exit(1)
