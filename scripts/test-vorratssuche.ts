// Vorrat durchsuchen und eintragen (Menge, frisch/tiefgefroren):  npx vite-node scripts/test-vorratssuche.ts
import { PRODUCTS } from '../src/data/products'
import { amountUnits, findInPantry, parseAmount, quickAmounts } from '../src/pantrySearch'
import { type PantryLot, addDaysIso, canStore, freezerDays, learnStore, learnedStores, restore, storesFor, suggestStore, thawNeeds, withStore } from '../src/kitchen'
import { applyPantryAdd } from '../src/app/actions/pantry'
import { sanitize } from '../src/store'
import { extract, rebuild } from '../src/sync'

let fails = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++ }
const T = '2027-01-02'
let n = 0
const lot = (name: string, amount: number, d = 5, more: Partial<PantryLot> = {}): PantryLot => ({ id: 'l' + n++, name, amount, unit: PRODUCTS[name]?.unit ?? 'g', expires: addDaysIso(T, d), ...more })
const pantry = [
  lot('Möhre', 4), lot('Spaghetti', 500, 300), lot('Hackfleisch gemischt', 500, 80, { store: 'frozen' }), lot('Hackfleisch gemischt', 400, 1),
  lot('Gouda gerieben', 200), lot('Frischkäse', 200), lot('Butter', 250), lot('Zucchini', 1),
]
const names = (ls?: PantryLot[]) => (ls ?? []).map((l) => l.name).join()

// ───── Suche ─────
{
  const f = (q: string) => findInPantry(q, pantry, { Muskatnuss: 'alle', Salz: 'da' })!
  ok(findInPantry('H', pantry) === null, 'ab zwei Buchstaben')
  const hack = f('hack').lots
  ok(hack.length === 2 && hack[0].amount === 400 && hack[1].store === 'frozen', '„hack“: Kühlschrank und Gefrierfach, was zuerst abläuft oben')
  ok(names(f('Karotten').lots) === 'Möhre', '„Karotten“ findet Möhre')
  ok(names(f('Zuchini').lots) === 'Zucchini', 'Tippfehler „Zuchini“')
  ok(!f('Pasta').lots.length && names(f('Pasta').similar) === 'Spaghetti', '„Pasta“: Spaghetti als Ähnliches')
  ok(names(f('Käse').lots) === 'Gouda gerieben,Frischkäse' || names(f('Käse').lots) === 'Frischkäse', '„Käse“: Treffer im Namen')
  ok([names(f('Käse').lots), names(f('Käse').similar), names(f('Käse').section?.lots)].join().includes('Gouda gerieben'), '„Käse“ zeigt auch Gouda')
  ok(f('Muskat').spices[0]?.[1] === 'alle', 'Gewürze mit Status')
  const none = f('Banane')
  ok(!none.lots.length && !none.similar.length && !none.section, 'Banane: nichts da')
}

// ───── Mengen ─────
{
  const units = (x: string) => amountUnits(x, PRODUCTS[x]).map((u) => u.label).join()
  ok(units('Hackfleisch gemischt').startsWith('g,kg'), `Hack: ${units('Hackfleisch gemischt')}`)
  ok(units('Zwiebel').startsWith('Stk') && units('Zwiebel').includes('g'), `Zwiebel in Stück oder nach Gewicht: ${units('Zwiebel')}`)
  ok(amountUnits('Gemüsebrühe Pulver', PRODUCTS['Gemüsebrühe Pulver'])[0].factor === PRODUCTS['Gemüsebrühe Pulver'].pack, 'Brühpulver: zuerst Gläser')
  ok(Object.keys(PRODUCTS).every((x) => { const u = amountUnits(x, PRODUCTS[x]); return u.every((y) => y.factor > 0) && new Set(u.map((y) => y.label)).size === u.length && quickAmounts(PRODUCTS[x]).length > 0 }), 'jede Zutat: Einheiten eindeutig, Mengen zum Antippen')
  ok(parseAmount('1,5') === 1.5 && parseAmount('500') === 500 && [' ', '0', '-2', 'abc', '1,2,3'].every((x) => parseAmount(x) === undefined), 'Menge: Komma erlaubt, leer/0/Unsinn nicht')
}

// ───── frisch oder tiefgefroren ─────
{
  ok(storesFor('Rinderroulade').length === 3 && storesFor('Brokkoli').join() === 'fridge,frozen', 'Fleisch: drei Lagerungen, Gemüse: frisch oder tiefgefroren')
  ok(!storesFor('Kopfsalat').length && !storesFor('Milch').length && !storesFor('Erbsen TK').length && !storesFor('Miesmuscheln').length, 'keine Frage bei Salat, Milch, TK-Ware, Muscheln')
  ok(storesFor('Drachenfrucht', 'gemuese').length === 2, 'neue Zutat: Abteilung entscheidet')
  const fz = withStore(lot('Brokkoli', 500), 'frozen', T)
  ok(fz.store === 'frozen' && fz.expires === addDaysIso(T, 300) && freezerDays('Rinderroulade') === 180, 'Gemüse gefroren: 300 Tage')
  ok(restore(fz, 'fridge', T).thawed === T, 'Gemüse auftauen')
  const pr = learnStore({}, 'Brokkoli', 'frozen')
  ok(learnedStores(pr, 'Brokkoli')[0] === 'frozen' && !learnedStores(pr, 'Tomate').length, 'gelernt je Gemüse, nicht für alle')
  ok(!canStore('Brokkoli') && suggestStore('Brokkoli', T, undefined, pr) === 'fridge', 'Einkauf: Gemüse gilt weiter als frisch')
  const plan = { [T]: { recipeId: 'frikadellen', servings: 2 } }
  const needs = thawNeeds(plan, [lot('Hackfleisch gemischt', 500, 80, { store: 'frozen' }), lot('Zwiebel', 5, 80, { store: 'frozen' })], T)
  ok(names([]) === '' && needs[0]?.names.join() === 'Hackfleisch gemischt', 'Auftau-Erinnerung nur für Fleisch')
}

// ───── Eintragen und lernen ─────
{
  const s0 = sanitize({})
  const s1 = applyPantryAdd(s0, withStore(lot('Hackfleisch gemischt', 750), 'frozen', T))
  ok(s1.pantry.length === 1 && s1.pantryAmounts['Hackfleisch gemischt'] === 750 && learnedStores(s1.storePrefs, 'Hackfleisch gemischt')[0] === 'frozen' && s1.pantryRequests['Hackfleisch gemischt'] === 1, 'Menge, Lagerung und Wunsch gemerkt')
  const s2 = applyPantryAdd(s1, { ...lot('Drachenfrucht', 2), unit: 'Stk', store: 'frozen' }, { name: 'Drachenfrucht', cat: 'gemuese', kcal: 40, protein: 1, unit: 'Stk', gramsPerPiece: 350 })
  ok(s2.customIngredients.length === 1 && s2.storePrefs.Drachenfrucht?.frozen === 1, 'neue Zutat angelegt, Lagerung gleich gemerkt')
  const rb = rebuild(sanitize({}), extract(s1), new Set(['pamt']))
  ok(rb.pantryAmounts['Hackfleisch gemischt'] === 750, 'gemerkte Menge geht durch den Familien-Abgleich')
  ok(Object.keys(sanitize({ pantryAmounts: { a: -1, b: 'x', c: 5 } as never }).pantryAmounts).join() === 'c', 'Speicher prüft gemerkte Mengen')
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles ok')
process.exit(fails ? 1 : 0)
