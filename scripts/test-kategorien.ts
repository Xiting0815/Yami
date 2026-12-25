// Kategorien „Saucen & International“, „Nudeln, Reis & Mehl“, „Backzutaten“, „Gewürze“, „Süßes & Aufstriche“, „Fisch & Meeresfrüchte“:
// Abschnitts-Vorschlag (Stichwort + gelernt), alte Laden-Reihenfolgen, Laden/Sichern, Grundzutaten unabhängig vom Abschnitt.
//   npx vite-node scripts/test-kategorien.ts
import { CATALOG, NON_VEG } from '../src/data/catalog'
import { PRODUCTS } from '../src/data/products'
import { BASICS, RECIPES, RECIPE_BY_ID, bakeFor, registerCustom } from '../src/data/recipes'
import { eatOne } from '../src/bake'
import { moveMeal } from '../src/app/actions/recipes'
import { importedRecipes } from '../src/recipeImport'
import { tripsOf } from '../src/tripState'
import { guessCategory, guessHint, keywordCategory, learnedCategory, type Learned } from '../src/categoryGuess'
import { canStore } from '../src/kitchen/storage'
import { cookBasic, isTracked } from '../src/kitchen'
import { shopOrderOf, shopSection } from '../src/shopSection'
import { isQtyStaple, isSpice, isStaple, stapleShopSection } from '../src/staples'
import { sanitize } from '../src/store'
import { INGREDIENT_CATS, SHOP_ICON, SHOP_LABEL, SHOP_ORDER, type CustomIngredient, type CustomRecipe, type ShopCat } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── Abschnitte ─────
ok(SHOP_ORDER.map((c) => SHOP_LABEL[c]).join(' → ') ===
  'Obst & Gemüse → Konserven → Saucen & International → Backwaren → Nudeln, Reis & Mehl → Backzutaten → Gewürze → Süßes & Aufstriche → Butter & Käse → Wurst & Fleisch → Fisch & Meeresfrüchte → Tiefkühl → Vorrat prüfen',
  'Ladenreihenfolge mit den neuen Abschnitten, „Vorrat prüfen“ zuletzt')
ok(SHOP_ORDER.every((c) => !!SHOP_LABEL[c] && !!SHOP_ICON[c]) && new Set(Object.values(SHOP_ICON)).size === SHOP_ORDER.length, 'jeder Abschnitt hat Text und eigenes Symbol')
ok((['nudeln', 'fisch', 'saucen', 'gewuerze'] as ShopCat[]).every((c) => INGREDIENT_CATS.includes(c)), 'neue Abschnitte sind für neue Zutaten wählbar (auch „Nudeln, Reis & Mehl“)')
ok(shopSection('Spaghetti', 'nudeln') === 'nudeln' && shopSection('Garnelen', 'fisch') === 'fisch' && shopSection('Zucker', 'gewuerze') === 'backen' && shopSection('Kartoffelstärke', 'gewuerze') === 'backen' && shopSection('Zimt gemahlen', 'gewuerze') === 'gewuerze' && shopSection('Spaghetti', 'molkerei') === 'nudeln', 'Abschnitt: echte Kategorie gilt, Namens-Rückfall für alte Einträge bleibt')

// ───── gespeicherte Laden-Reihenfolge von vorher ─────
const old = ['gemuese', 'konserven', 'backwaren', 'nudeln', 'molkerei', 'fleisch', 'tk', 'vorrat']
ok(shopOrderOf(old).join() === SHOP_ORDER.join(), `alte Standard-Reihenfolge → neue an ihren Plätzen: ${shopOrderOf(old).join()}`)
const own = shopOrderOf(['tk', 'fleisch', 'molkerei', 'nudeln', 'backwaren', 'konserven', 'gemuese'])
ok(own.join() === 'tk,fleisch,fisch,molkerei,nudeln,backen,gewuerze,suesses,backwaren,konserven,saucen,gemuese,vorrat', `eigene Reihenfolge: neue direkt hinter ihrem Vorgänger (${own.join()})`)
ok(shopOrderOf(['fisch', 'gemuese']).join() === 'fisch,tk,gemuese,konserven,saucen,backwaren,nudeln,backen,gewuerze,suesses,molkerei,fleisch,vorrat', 'Abschnitt ohne vorhandenen Vorgänger kommt vor seinen Nachfolger')
ok(shopOrderOf(['vorrat', 'xyz', 'tk', 'tk']).at(-1) === 'vorrat' && shopOrderOf(['vorrat', 'xyz', 'tk']).length === SHOP_ORDER.length, 'Vorrat zuletzt, Unbekanntes und Doppeltes fällt weg, nichts fehlt')

// ───── Laden & Sichern ─────
const ci = (name: string, cat: ShopCat): CustomIngredient => ({ name, cat, kcal: 100, protein: 10, unit: 'g' })
const loaded = sanitize({
  customIngredients: [ci('Riesengarnelen', 'fisch'), ci('Ramen-Nudeln', 'nudeln'), ci('Yuzu-Sauce', 'saucen'), ci('Sumach', 'gewuerze'), ci('Kaputt', 'quatsch' as ShopCat)],
  shopOrder: ['tk', 'fisch', 'gewuerze', 'nudeln'],
  custom: { '2026-W50': [{ id: 'a', name: 'Dorade', cat: 'fisch' }, { id: 'b', name: 'X', cat: 'quatsch' }] },
})
ok(loaded.customIngredients.map((c) => c.cat).join() === 'fisch,nudeln,saucen,gewuerze', 'sanitize: eigene Zutaten mit neuen Abschnitten (auch „nudeln“) bleiben, unbekannte fallen weg')
ok(loaded.shopOrder?.join() === 'tk,fisch,gewuerze,nudeln', 'sanitize: Reihenfolge mit neuen Abschnitten bleibt')
ok(loaded.custom['2026-W50']?.map((c) => c.name).join() === 'Dorade', 'sanitize: eigene Artikel unter „Fisch“ bleiben')
ok(CATALOG['Riesengarnelen'] === 'fisch' && !!PRODUCTS['Riesengarnelen'] && canStore('Riesengarnelen') && isTracked('Riesengarnelen'), 'eigene Fisch-Zutat: Produkt, im Vorrat mit Menge, Lagerung wählbar (einfrieren)')
ok(!!PRODUCTS['Sumach'] && !isStaple('Sumach') && isTracked('Sumach'), 'eigene Zutat unter „Gewürze“: normale Zutat mit Menge (kein Gewürz-Status ohne Packung)')
const fishRecipe: CustomRecipe = {
  id: 'my-garnelen', title: 'Garnelenpfanne', meal: 'dinner', cuisine: 'es', type: 'haupt', time: 20, servings: 2, created: '2026-12-01',
  ingredients: [{ name: 'Riesengarnelen', amount: 300, unit: 'g' }, { name: 'Knoblauch', amount: 2, unit: 'Zehe' }], steps: ['Braten'],
}
registerCustom(loaded.customIngredients, [fishRecipe])
ok(RECIPE_BY_ID['my-garnelen']?.vegetarian === false, 'Rezept mit Fisch-Zutat ist nicht vegetarisch')
// eigene Zutat unter „Vorrat prüfen“ bleibt Grundzutat (wie vorher)
registerCustom([ci('Trüffelöl', 'vorrat')], [])
ok(isStaple('Trüffelöl') && isQtyStaple('Trüffelöl') && !isTracked('Trüffelöl'), 'eigene Zutat unter „Vorrat prüfen“: weiter Grundzutat')
registerCustom([], [])

// ───── eigene Nachspeise ─────
{
  const D = '2026-12-26'
  const lotus: CustomRecipe = {
    id: 'my-lotus', title: 'Lotus-Creme', meal: 'dessert', cuisine: 'de', type: 'haupt', time: 20, servings: 6, created: '2026-12-25', source: { kind: 'web' },
    ingredients: [{ name: 'Mascarpone', amount: 250, unit: 'g' }, { name: 'Lotus Kekse', amount: 1, unit: 'Pck' }], steps: ['Schichten.'],
  }
  const kekse = { ...ci('Lotus Kekse', 'suesses'), unit: 'Pck' }
  const st = sanitize({ customIngredients: [kekse], customRecipes: [lotus], bakePlan: { [D]: [{ recipeId: 'my-lotus', amount: 1 }] } })
  const r = RECIPE_BY_ID['my-lotus']
  const NAME = 'Lotus-Creme (selbstgemacht)'
  ok(st.customRecipes[0]?.meal === 'dessert' && r.kind === 'dessert' && BASICS.includes(r) && !RECIPES.includes(r), 'Nachspeise: bei den Nachspeisen, kein Abendessen')
  ok(st.bakePlan[D]?.length === 1 && r.yields?.amount === 6 && bakeFor(NAME) === r && PRODUCTS[NAME]?.pack === 6 && PRODUCTS[NAME].price > 2, 'einplanbar, ergibt 6 Portionen für den Vorrat')
  const cooked = cookBasic(st.pantry, r, 1, D)
  const eaten = eatOne(cooked.pantry, cooked.lot!.id, D)
  ok(cooked.lot?.amount === 6 && eaten.pantry.find((l) => l.name === NAME)?.amount === 5 && eaten.snack?.recipeId === 'my-lotus', 'Fertig → 6 Portionen im Vorrat, „1 Portion gegessen“ zählt fürs Lernen')
  ok(importedRecipes(st.customRecipes).includes(r), 'steht auch unter „Importiert“')
  const buy = tripsOf(st, '2026-12-25').flatMap((t) => t.buy).find((b) => b.name === 'Lotus Kekse')
  ok(buy?.cat === 'suesses', `Zutaten auf der Einkaufsliste unter „Süßes & Aufstriche“ (${buy?.cat})`)
  // vom Abendessen zur Nachspeise: offener Eintrag zieht um, Gekochtes bleibt
  const base = { plan: { [D]: { recipeId: 'my-lotus', servings: 2 }, '2026-12-20': { recipeId: 'my-lotus', servings: 2, status: 'cooked' as const } }, breakfast: {}, breakfastPicks: {}, bakePlan: {} }
  const moved = moveMeal(base, 'my-lotus', 'dinner', 'dessert')
  ok(!moved.plan[D] && !!moved.plan['2026-12-20'] && moved.bakePlan[D]?.[0].recipeId === 'my-lotus', 'Abendessen → Nachspeise: Planung zieht um')
  const back = moveMeal(moved, 'my-lotus', 'dessert', 'dinner')
  ok(back.plan[D]?.recipeId === 'my-lotus' && !back.bakePlan[D], 'und zurück')
  // zweites Rezept mit dem Namen eines eingebauten Ergebnisses
  registerCustom([], [{ ...lotus, id: 'my-tira', title: 'Tiramisu', ingredients: [lotus.ingredients[0]] }])
  ok(bakeFor('Tiramisu (selbstgemacht)')?.id === 'tiramisu' && bakeFor('Tiramisu (eigenes Rezept)')?.id === 'my-tira', 'gleicher Name wie eingebaut: getrennt im Vorrat')
  registerCustom([], [])
  ok(!CATALOG[NAME] && !RECIPE_BY_ID['my-tira'] && !BASICS.some((b) => b.custom), 'abgemeldet: nichts bleibt zurück')
}

// ───── Grundzutaten unabhängig vom Abschnitt ─────
// Katalog umsortiert (Dez. 2026): Vorrats-Verhalten bleibt, nur der Abschnitt wechselt
const cat = (n: string) => CATALOG[n]
ok(cat('Sojasauce') === 'saucen' && isQtyStaple('Sojasauce') && !isTracked('Sojasauce') && stapleShopSection('Sojasauce') === 'saucen', 'Sojasauce unter „Saucen“: Grundzutat mit Menge, gekauft unter „Saucen & International“')
ok(cat('Pfeffer') === 'gewuerze' && isSpice('Pfeffer') && !isQtyStaple('Pfeffer') && stapleShopSection('Paprikapulver edelsüß') === 'gewuerze', 'Pfeffer/Paprikapulver unter „Gewürze“: bleiben Gewürz (da/alle)')
ok(cat('Weizenmehl') === 'nudeln' && isQtyStaple('Weizenmehl') && cat('Zucker') === 'backen' && isQtyStaple('Zucker') && stapleShopSection('Zucker') === 'backen', 'Mehl (Nudeln, Reis & Mehl) und Zucker (Backzutaten): Grundzutat mit Menge')
ok(cat('Gemüsebrühe Würfel') === 'saucen' && isQtyStaple('Gemüsebrühe Würfel') && stapleShopSection('Gemüsebrühe Würfel') === 'saucen', 'Brühe unter „Saucen“: Grundzutat, gekauft dort')
ok(cat('Fischfond') === 'saucen' && !isStaple('Fischfond') && isTracked('Fischfond'), 'Fond im Glas unter „Saucen“: wie vorher normale Zutat mit Menge (keine Grundzutat)')
ok(!isStaple('Spaghetti') && cat('Spaghetti') === 'nudeln' && cat('Gnocchi') === 'molkerei' && cat('Hefe frisch') === 'molkerei' && cat('Walnusskerne') === 'konserven', 'Trockenpasta → Nudeln; frische Pasta und Hefe im Kühlregal; Nüsse bei Konserven')
ok(cat('Lachsfilet') === 'fisch' && canStore('Lachsfilet') && cat('Garnelen roh TK') === 'tk', 'Fisch unter „Fisch & Meeresfrüchte“: Lagerung wählbar; TK-Garnelen bleiben Tiefkühl')
ok(Object.keys(CATALOG).filter((n) => cat(n) === 'vorrat').every((n) => isStaple(n)) && stapleShopSection('Olivenöl') === 'konserven', 'was noch unter „Vorrat“ steht (Öl, Essig, Honig): Grundzutat, gekauft bei den Konserven (wie bisher)')
{
  // nur im Test umsortieren: eine Grundzutat, die noch unter „Vorrat“ steht
  const keep = cat('Olivenöl')
  CATALOG['Olivenöl'] = 'saucen'
  try {
    ok(isQtyStaple('Olivenöl') && !isTracked('Olivenöl') && stapleShopSection('Olivenöl') === 'saucen', 'Olivenöl testweise nach „Saucen“: bleibt Grundzutat, Abschnitt aus der Kategorie')
  } finally {
    CATALOG['Olivenöl'] = keep
  }
}
ok(NON_VEG.has('Garnelenpaste') && !RECIPE_BY_ID['my-garnelen'], 'Vegetarisch-Liste unverändert, Test-Rezept wieder entfernt')

// ───── Stichwort-Raten ─────
const want: [string, ShopCat][] = [
  ['Riesengarnelen', 'fisch'], ['Garnelen geschält', 'fisch'], ['Shrimps', 'fisch'], ['Lachs', 'fisch'], ['Miesmuscheln', 'fisch'],
  ['Tintenfischringe', 'fisch'], ['Calamari', 'fisch'], ['Kabeljau', 'fisch'], ['Thunfisch frisch', 'fisch'], ['Wildlachsfilet', 'fisch'],
  ['Sojasauce hell', 'saucen'], ['Sojasoße', 'saucen'], ['Miso-Paste', 'saucen'], ['Rote Currypaste', 'saucen'], ['Austernsauce', 'saucen'],
  ['Hoisin', 'saucen'], ['Fischsauce', 'saucen'], ['Chiliöl', 'saucen'], ['Sriracha', 'saucen'], ['Kokosmilch', 'saucen'],
  ['Pesto rosso', 'saucen'], ['Dijon-Senf', 'saucen'], ['Ketchup', 'saucen'], ['Mayonnaise', 'saucen'], ['Garnelenpaste', 'saucen'],
  ['Udon-Nudeln', 'nudeln'], ['Pasta', 'nudeln'], ['Spaghetti integrale', 'nudeln'], ['Ramen', 'nudeln'], ['Basmatireis', 'nudeln'],
  ['Reis', 'nudeln'], ['Dinkelmehl Type 630', 'nudeln'], ['Couscous', 'nudeln'], ['Bulgur', 'nudeln'], ['Grieß', 'nudeln'], ['Polenta', 'nudeln'],
  ['Kurkuma gemahlen', 'gewuerze'], ['Knoblauchpulver', 'gewuerze'], ['Garam Masala', 'gewuerze'], ['Trockenhefe', 'backen'],
  ['Backpulver', 'backen'], ['Rohrzucker', 'backen'], ['Vanilleschote', 'backen'], ['Natron', 'backen'], ['Speisestärke', 'backen'],
  ['Schokoraspel', 'suesses'], ['Lotus Biscoff Kekse', 'suesses'], ['Butterkekse', 'suesses'], ['Erdbeermarmelade', 'suesses'], ['Kakaopulver', 'backen'], ['Vanillepuddingpulver', 'backen'], ['Löffelbiskuits', 'suesses'],
  ['Gemahlene Mandeln', 'backen'], ['Zuckerschoten', 'gemuese'], ['Schokoladeneis TK', 'tk'],
  ['Senfkörner', 'gewuerze'], ['Kardamom', 'gewuerze'], ['Currypulver', 'gewuerze'],
  ['Garnelen TK', 'tk'], ['Thunfisch in Öl', 'konserven'], ['Gewürzgurken', 'konserven'], ['Fischfond', 'konserven'],
  ['Zuckerschoten', 'gemuese'], ['Austernpilze', 'gemuese'], ['Lachsschinken', 'fleisch'], ['Petersilie gehackt', 'gemuese'],
  ['Gnocchi', 'molkerei'], ['Frische Hefe', 'molkerei'], ['Pfeffersteak', 'fleisch'], ['Reisessig', 'saucen'],
]
for (const [name, cat] of want) {
  const g = guessCategory(name)
  ok((g?.cat ?? 'gemuese') === cat, `Vorschlag „${name}“ → ${cat} (${g ? `${g.cat}, ${g.source}` : 'nichts'})`)
}
ok(keywordCategory('Preiselbeeren') === null && keywordCategory('Drachenfrucht') === null && keywordCategory('') === null, 'Unbekanntes: kein Stichwort (Formular bleibt bei Obst & Gemüse)')

// ───── Lernen aus den eigenen Zutaten ─────
const learned: Learned[] = [{ name: 'Garnelen', cat: 'fisch' }, { name: 'Kokosmilch', cat: 'konserven' }, { name: 'Glasnudeln', cat: 'saucen' }]
const lg = (n: string) => guessCategory(n, learned)
ok(lg('Riesengarnelen')?.cat === 'fisch' && lg('Riesengarnelen')?.source === 'gelernt' && lg('Riesengarnelen')?.from === 'Garnelen', 'gelernt: „Garnelen“ → „Riesengarnelen“ (gleiches Hauptwort hinten)')
ok(lg('Garnelen geschält')?.source === 'gelernt' && lg('Garnelen geschält')?.cat === 'fisch', 'gelernt: „Garnelen geschält“ (Füllwort zählt nicht)')
ok(lg('Kokosmilch light')?.cat === 'konserven' && lg('Kokosmilch light')?.source === 'gelernt', 'Gelerntes schlägt Stichwort: Kokosmilch unter Konserven bleibt dort')
ok(lg('Glasnudeln breit')?.cat === 'saucen', 'gelernte Einordnung gilt auch, wenn sie vom Stichwort abweicht')
ok(lg('Garnelenpaste')?.cat === 'saucen' && lg('Garnelenpaste')?.source === 'stichwort', 'kein Lernen über Wortanfang: „Garnelenpaste“ ist eine Paste, keine Garnele')
const rev = learnedCategory('Garnelen', [{ name: 'Riesengarnelen', cat: 'tk' }])
ok(rev?.cat === 'tk', 'gelernt auch andersherum: „Riesengarnelen“ unter TK → „Garnelen“ dort vorgeschlagen')
ok(learnedCategory('Lachs geräuchert', [{ name: 'Tofu geräuchert', cat: 'molkerei' }]) === null, 'beschreibende Wörter („geräuchert“) zählen nicht als Gemeinsamkeit')
ok(learnedCategory('Garnelen', [{ name: 'Garnelen', cat: 'tk' }, { name: 'Riesengarnelen', cat: 'fisch' }])?.cat === 'tk', 'gleicher Name schlägt Ähnlichkeit')
ok(learnedCategory('Garnelen XXL', [{ name: 'Garnelen', cat: 'tk' }, { name: 'Garnelen', cat: 'fisch' }])?.cat === 'fisch', 'bei Gleichstand gilt die neueste Einordnung')
ok(guessHint(lg('Riesengarnelen')).includes('„Garnelen“') && guessHint(null) === '', 'Hinweis nennt die Zutat, nach der vorgeschlagen wird')
// Katalog-Ähnlichkeit als letzter Rückfall
const sim = guessCategory('Cheddar gerieben')
ok(sim?.cat === 'molkerei' && sim.source === 'aehnlich', `ähnliche Katalog-Zutat: „Cheddar gerieben“ → ${sim?.cat} (${sim?.from})`)

if (fails) { console.error(`${fails} Test(s) fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests OK')
