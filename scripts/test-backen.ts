// Backen & Desserts:  npx vite-node scripts/test-backen.ts
import { BASICS, BREAKFASTS, RECIPES, RECIPE_BY_ID, bakeFor, basicFor } from '../src/data/recipes'
import { PRODUCTS } from '../src/data/products'
import { CATALOG } from '../src/data/catalog'
import { substitutesFor } from '../src/data/substitutes'
import { DEVICE_STEPS } from '../src/data/device-steps'
import { EXTRA_GROUPS } from '../src/data/extra'
import { addDaysIso, cookBasic, cookNow, festiveOf, lotsFor, planWeek, type PantryLot } from '../src/kitchen'
import { eatInfo, eatOne, yieldText } from '../src/bake'
import { buildModel, features, preference, summarize } from '../src/learning'
import { sanitize } from '../src/store'
import { backupBody, parseBackup } from '../src/backup'
import { formatAmount, scale } from '../src/shopping'
import { isYeast, yeastAlt, yeastStepHint } from '../src/yeast'
import { KIND_ICON, KIND_LABEL, isBake, type WeekPlan } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps

const today = '2026-11-17' // Dienstag
const days = Array.from({ length: 7 }, (_, i) => addDaysIso('2026-11-16', i))
const tiramisu = RECIPE_BY_ID['tiramisu']
const bienenstich = RECIPE_BY_ID['bienenstich']
const brot = RECIPE_BY_ID['bauernbrot-sauerteig']
const anstell = RECIPE_BY_ID['sauerteig-anstellgut']

// ───── Arten, nicht im Abendessen ─────
ok(!!tiramisu && tiramisu.kind === 'dessert' && !!bienenstich && bienenstich.kind === 'kuchen' && !!brot && brot.kind === 'brot', 'Beispiele: Tiramisu (Dessert), Bienenstich (Kuchen), Bauernbrot (Brot)')
ok(anstell?.kind === 'grundrezept' && RECIPE_BY_ID['rinderfond-braun'].kind === 'grundrezept', 'Anstellgut und Fonds sind Grundrezepte')
ok(BASICS.every((b) => b.basic && (b.yields || b.kind === 'bbq' || b.kind === 'tapas' || b.kind === 'fruehstueck' || b.dressingChoice) && b.kind), 'alle Grundrezepte/Backrezepte haben basic, yields und kind')
ok(!RECIPES.some((r) => r.basic || r.kind) && !BREAKFASTS.some((r) => r.basic), 'keine Backrezepte unter Abendessen (Stapel, Plan) oder Frühstück')
ok(features(bienenstich).join() === 'bake:kuchen' && features(tiramisu).join() === 'bake:dessert', 'Lernen: eigenes Muster bake:<Art>, keine Küche/Hauptzutat')
ok(isBake(bienenstich) && !isBake(anstell) && !isBake(RECIPES[0]), 'isBake: nur Dessert/Kuchen/Brot')
ok(Object.values(EXTRA_GROUPS).every((g) => g.recipes.every((r) => g.imageQueries[r.id])), 'jedes Extra-Rezept hat einen Bild-Suchbegriff')
ok(!!DEVICE_STEPS['bienenstich']?.length && !!DEVICE_STEPS['bauernbrot-sauerteig']?.length, 'Geräte-Schritte für Kuchen und Brot')

// ───── Ergebnis: Katalog, Produkt, Nährwerte je Stück ─────
ok(CATALOG['Bienenstich (selbstgebacken)'] === 'backwaren' && PRODUCTS['Bienenstich (selbstgebacken)']?.unit === 'Stk' && PRODUCTS['Bienenstich (selbstgebacken)'].pack === 12, 'Bienenstich (selbstgebacken): Katalog + Produkt 12 Stk automatisch')
ok(PRODUCTS['Bauernbrot selbstgebacken']?.unit === 'Scheibe' && near(PRODUCTS['Bauernbrot selbstgebacken'].pack, 20), 'Bauernbrot: 1000 g → Produkt in 20 Scheiben')
const ppB = bienenstich.yields!.perPiece!
ok(near(ppB.kcal, Math.round(bienenstich.nutrition.kcal / 12), 1.01), `Bienenstich: ${ppB.kcal} kcal/Stück = Rezept ÷ 12`)
ok(near(brot.yields!.perPiece!.kcal, Math.round(brot.nutrition.kcal / 20), 1.01), `Bauernbrot: ${brot.yields!.perPiece!.kcal} kcal/Scheibe = Laib ÷ 20`)
ok(near(tiramisu.yields!.perPiece!.kcal, Math.round(tiramisu.nutrition.kcal / 6), 1.01), `Tiramisu: ${tiramisu.yields!.perPiece!.kcal} kcal/Portion (intern)`)
ok(BASICS.every((r) => !('lighter' in r)), 'keine „Leichter“-Tipps mehr in den Rezepten')
ok(![...RECIPES, ...BASICS].some((r) => [...r.steps, ...(r.classicSteps ?? [])].some((t) => /Leichter:/.test(t))), 'keine „Leichter:“-Sätze mehr in den Schritten')
ok(yieldText(bienenstich, 1) === '12 Stück' && yieldText(tiramisu, 1) === '6 Portionen' && yieldText(brot, 1) === '1 kg (≈ 20 Scheiben)', 'Texte: 12 Stück · 6 Portionen · 1 kg (≈ 20 Scheiben)')

// ───── Fertig gebacken → Vorrat ─────
const stock = (): PantryLot[] => [
  { id: 'mehl', name: 'Weizenmehl', amount: 1000, unit: 'g', expires: '2027-06-01' },
  { id: 'mandel', name: 'Mandelblättchen', amount: 200, unit: 'g', expires: '2027-06-01' },
]
const c = cookBasic(stock(), bienenstich, 1, today, 'bs')
ok(!!c.lot && c.lot.name === 'Bienenstich (selbstgebacken)' && c.lot.amount === 12 && c.lot.unit === 'Stk' && c.lot.expires === addDaysIso(today, 3), 'cookBasic: 12 Stk Bienenstich, hält 3 Tage')
ok(near(c.pantry.find((l) => l.id === 'mehl')!.amount, 625) && near(c.pantry.find((l) => l.id === 'mandel')!.amount, 50), 'cookBasic: Mehl und Mandeln abgezogen')
const cb = cookBasic([], brot, 1, today, 'br')
ok(cb.lot!.unit === 'Scheibe' && near(cb.lot!.amount, 20) && cb.lot!.expires === addDaysIso(today, 5), 'cookBasic Brot: 20 Scheiben im Vorrat, hält 5 Tage')
ok(cookBasic([], anstell, 1, today).lot?.name === 'Anstellgut' && near(cookBasic([], anstell, 1, today).lot!.amount, 200), 'Anstellgut: 200 g in den Vorrat')
ok(basicFor('Anstellgut')?.id === 'sauerteig-anstellgut', 'Tipp im Brot-Rezept: Anstellgut → Sauerteig ansetzen')

// ───── 1 gegessen → Vorrat (und fürs Lernen) ─────
ok(eatInfo(c.lot!)?.label === '1 gegessen' && eatInfo(cb.lot!)?.label === '1 Scheibe gegessen', 'Beschriftung: „1 gegessen“ / „1 Scheibe gegessen“')
ok(!eatInfo({ id: 'x', name: 'Anstellgut', amount: 200, unit: 'g', expires: today }) && !eatInfo(stock()[0]), 'kein „gegessen“ bei Anstellgut oder normalen Zutaten')
ok(bakeFor('Bienenstich (selbstgebacken)')?.id === 'bienenstich', 'bakeFor: Vorratsname → Rezept')
const e = eatOne(c.pantry, 'bs', today)
ok(near(e.pantry.find((l) => l.id === 'bs')!.amount, 11) && e.snack?.recipeId === 'bienenstich' && e.snack.date === today && !('kcal' in e.snack), 'eatOne: 11 Stück übrig, gegessen gemerkt (ohne kcal)')
const last = eatOne([{ ...c.lot!, amount: 1 }], 'bs', today)
ok(last.pantry.length === 0 && last.snack?.recipeId === 'bienenstich', 'eatOne: letztes Stück → Posten weg')
const half = eatOne([{ ...c.lot!, amount: 0.5 }], 'bs', today)
ok(half.pantry.length === 0 && !!half.snack, 'eatOne: halbes Reststück → Posten weg')

// ───── Selbstgebackenes Brot ersetzt Vollkornbrot ─────
ok(substitutesFor('Vollkornbrot').includes('Bauernbrot selbstgebacken'), 'Bauernbrot selbstgebacken ersetzt Vollkornbrot')
const bought: PantryLot = { id: 'vk', name: 'Vollkornbrot', amount: 10, unit: 'Scheibe', expires: addDaysIso(today, 2) }
const home: PantryLot = { ...cb.lot!, id: 'hb' }
ok(lotsFor([bought, home], 'Vollkornbrot', today)[0].id === 'hb', 'lotsFor: selbstgebackenes zuerst, auch wenn das gekaufte früher abläuft')
const bfDish = BREAKFASTS.find((b) => b.ingredients.some((i) => i.name === 'Vollkornbrot'))!
const bfPlan: WeekPlan = Object.fromEntries(days.slice(0, 5).map((d) => [d, { recipeId: bfDish.id, servings: 1 }]))
const w = planWeek({}, days, [home], {}, today, {}, (a, u) => formatAmount(a, u), bfPlan, 11)
ok(!w.buy.some((b) => b.name === 'Vollkornbrot'), `planWeek: ${bfDish.title} – kein Vollkornbrot kaufen, Bauernbrot im Vorrat deckt es`)
const cooked = cookNow({}, [bought, home], today, { recipeId: bfDish.id, servings: 1 })
ok(cooked.pantry.find((l) => l.id === 'vk')!.amount === 10 && cooked.pantry.find((l) => l.id === 'hb')!.amount < 20, 'Abziehen: Scheibe vom selbstgebackenen Brot, gekauftes bleibt')
ok(basicFor('Vollkornbrot')?.kind === 'brot', 'Tipp im Frühstück: Vollkornbrot → Brot selbst backen')

// ───── Selbstgebackener Toast: Scheiben à 25 g wie gekaufter Toast ─────
ok(near(PRODUCTS['Toastbrot selbstgebacken']?.pack, 820 / 25) && PRODUCTS['Toastbrot selbstgebacken'].unit === 'Scheibe', 'Toastbrot selbstgebacken: 820 g → 32,8 Scheiben à 25 g')
ok(PRODUCTS['Bauernbrot selbstgebacken'].pack === 20, 'andere Brote bleiben bei 50-g-Scheiben')
const ragout = RECIPE_BY_ID['ragout-fin']
const toastNeed = ragout.ingredients.find((i) => i.name === 'Toastbrot')!.amount!
const homeToast: PantryLot = { id: 'ht', name: 'Toastbrot selbstgebacken', amount: 10, unit: 'Scheibe', expires: addDaysIso(today, 3) }
const tc = cookNow({}, [homeToast], today, { recipeId: 'ragout-fin', servings: 2 })
ok(near(tc.pantry.find((l) => l.id === 'ht')?.amount ?? 0, 10 - toastNeed), `Ragout fin: ${toastNeed} gekaufte Toastscheiben = ${toastNeed} selbstgebackene (nicht doppelt so viel)`)
ok(near(RECIPE_BY_ID['toastbrot-klassisch'].yields!.perPiece!.kcal, Math.round(RECIPE_BY_ID['toastbrot-klassisch'].yields!.perPiece!.kcal)) && RECIPE_BY_ID['toastbrot-klassisch'].yields!.perPiece!.kcal < 100, 'Nährwerte je Toastscheibe (25 g) unter 100 kcal')

// ───── Ciabatta & Baguette: im Vorrat in Scheiben à 30 g, „1 Scheibe gegessen“ ─────
{
  const cia = RECIPE_BY_ID['ciabatta']
  const bag = RECIPE_BY_ID['baguette-poolish']
  ok(PRODUCTS['Ciabatta selbstgebacken']?.unit === 'Scheibe' && near(PRODUCTS['Ciabatta selbstgebacken'].pack, 26) && PRODUCTS['Ciabatta'].unit === 'Scheibe' && PRODUCTS['Ciabatta'].pack === 10, 'Ciabatta: selbstgebacken 780 g → 26 Scheiben, gekauft 1 Stk = 10 Scheiben')
  ok(PRODUCTS['Baguette selbstgebacken']?.unit === 'Scheibe' && near(PRODUCTS['Baguette selbstgebacken'].pack, 24), 'Baguette: 720 g → 24 Stücke à 30 g')
  const cl = cookBasic([], cia, 1, today, 'cia').lot!
  ok(cl.unit === 'Scheibe' && near(cl.amount, 26) && eatInfo(cl)?.label === '1 Scheibe gegessen' && near(eatOne([cl], 'cia', today).pantry[0].amount, 25), 'Ciabatta: 26 Scheiben in den Vorrat, „1 Scheibe gegessen“ zieht eine ab')
  ok(yieldText(cia, 1) === '780 g (≈ 26 Scheiben)' && yieldText(bag, 1) === '720 g (≈ 24 Scheiben)', 'Texte: „780 g (≈ 26 Scheiben)“, „720 g (≈ 24 Scheiben)“')
  ok(substitutesFor('Ciabatta').includes('Ciabatta selbstgebacken') && substitutesFor('Weißbrot').includes('Baguette selbstgebacken'), 'Austausch: Ciabatta ← selbstgebacken, Weißbrot ← Baguette')
  // Rezept mit „1 Stk Ciabatta“ nimmt 10 Scheiben vom selbstgebackenen, kauft nichts
  const homeCia: PantryLot = { id: 'hc', name: 'Ciabatta selbstgebacken', amount: 26, unit: 'Scheibe', expires: addDaysIso(today, 2) }
  const cc = cookNow({}, [homeCia], today, { recipeId: 'philly-cheesesteak', servings: 2 })
  ok(near(cc.pantry.find((l) => l.id === 'hc')?.amount ?? 0, 16), 'Philly Cheesesteak (1 Stk Ciabatta) zieht 10 Scheiben vom selbstgebackenen ab')
  const wc = planWeek({ [days[2]]: { recipeId: 'philly-cheesesteak', servings: 2 } }, days, [homeCia], {}, today, {}, (a, u) => formatAmount(a, u))
  ok(!wc.buy.some((b) => b.name === 'Ciabatta'), 'planWeek: kein Ciabatta kaufen, das selbstgebackene im Vorrat deckt es')
  // ältere Vorratsposten in Stück werden beim Laden in Scheiben umgerechnet
  const old = sanitize({ pantry: [
    { id: 'o1', name: 'Ciabatta selbstgebacken', amount: 3, unit: 'Stk', expires: '2026-11-19' },
    { id: 'o2', name: 'Ciabatta', amount: 1, unit: 'Stk', expires: '2026-11-19' },
    { id: 'o3', name: 'Baguette selbstgebacken', amount: 2, unit: 'Stk', expires: '2026-11-18' },
  ] })
  const ol = (id: string) => old.pantry.find((l) => l.id === id)
  ok(ol('o1')?.unit === 'Scheibe' && near(ol('o1')!.amount, 26) && ol('o2')?.unit === 'Scheibe' && ol('o2')!.amount === 10 && ol('o3')?.unit === 'Scheibe' && ol('o3')!.amount === 16, 'Migration: Ciabatta/Baguette in Stück → Scheiben (3 → 26, 1 → 10, 2 → 16)')
}

// ───── Speichern, Sicherung ─────
const dirty = sanitize({
  snacks: [e.snack, { date: 'gestern', name: 'x', kcal: 1, protein: 0 }, { date: today, name: 'Kuchen', kcal: 'viel', protein: 0 }, null],
  baked: [{ date: today, recipeId: 'bienenstich' }, { date: today, recipeId: 'gibts-nicht' }],
  bakeRatings: { [`${today}:bienenstich`]: 'up', [`${today}:gibts-nicht`]: 'up', [`${today}:tiramisu`]: 'super' },
})
ok(dirty.snacks.length === 2 && dirty.snacks[0].recipeId === 'bienenstich' && dirty.snacks.every((x) => !('kcal' in x) && !('protein' in x)), 'sanitize: kaputte Einträge verworfen, alte kcal/Eiweiß-Angaben entfernt')
ok(dirty.baked.length === 1 && Object.keys(dirty.bakeRatings).join() === `${today}:bienenstich`, 'sanitize: Gebackenes/Bewertungen nur zu bekannten Rezepten')
ok(sanitize({}).snacks.length === 0 && Array.isArray(sanitize({ snacks: 'x' }).snacks), 'sanitize: fehlende/falsche Liste → leer')
const restored = parseBackup(JSON.stringify(backupBody(dirty)))
ok(restored.snacks.length === 2 && restored.snacks[0].recipeId === 'bienenstich' && restored.bakeRatings[`${today}:bienenstich`] === 'up' && restored.baked.length === 1, 'Sicherung: Snacks, Gebackenes und Bewertungen kommen zurück')

// ───── Lernen ─────
const m0 = buildModel({ plan: {}, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today })
const m1 = buildModel({ plan: {}, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today, baked: dirty.baked, snacks: [e.snack!, e.snack!], bakeRatings: dirty.bakeRatings })
ok(preference(m1, bienenstich).score > preference(m0, bienenstich).score, 'Lernen: gebacken + gegessen + 👍 → Bienenstich steigt')
ok(preference(m1, RECIPES[0], days[0]).score === preference(m0, RECIPES[0], days[0]).score, 'Lernen: Abendessen bleiben vom Backen unberührt')
ok(summarize(m1).liked.some((l) => l.label === 'Kuchen') || summarize(m1).favorites.some((f) => f.title === 'Bienenstich'), 'Lernen: „Kuchen“/Bienenstich taucht in der Übersicht auf')

// ───── Plätzchen & Cookies (gebaeck) ─────
{
  const geb = BASICS.filter((r) => r.kind === 'gebaeck')
  const kip = RECIPE_BY_ID['vanillekipferl']
  const cookie = RECIPE_BY_ID['chocolate-chip-cookies']
  ok(geb.length >= 17 && geb.every((r) => isBake(r) && r.yields?.unit === 'Stk' && !!DEVICE_STEPS[r.id]?.length), `Plätzchen & Cookies: ${geb.length} Rezepte mit Stk und Geräte-Schritten`)
  ok(KIND_LABEL.gebaeck === 'Plätzchen & Cookies' && KIND_ICON.gebaeck === '🍪' && features(kip).join() === 'bake:gebaeck', 'Art „gebaeck“: Label, Icon, Lernmuster bake:gebaeck')
  ok(kip.yields!.amount === 40 && kip.yields!.shelf >= 14 && /Blechdose/.test(kip.yields!.store ?? ''), 'Vanillekipferl: 40 Stk, Blechdose, mindestens 14 Tage')
  ok(festiveOf(kip, '2026-11-14')?.active === false && festiveOf(kip, '2026-11-15')?.active === true && festiveOf(kip, '2026-12-26')?.active === true && festiveOf(kip, '2026-12-27')?.active === false, 'Plätzchenzeit: 15. Nov. bis 26. Dez.')
  ok(festiveOf(kip, '2026-11-20')?.label === '🎄 Plätzchenzeit' && festiveOf(cookie, '2026-11-20') === undefined, 'Badge nur bei Weihnachtsplätzchen, nicht bei Cookies')
  const cg = cookBasic([{ id: 'x', name: 'Butter', amount: 500, unit: 'g', expires: '2027-06-01' }], kip, 1, today, 'k')
  ok(cg.lot?.unit === 'Stk' && cg.lot.amount === 40 && cg.lot.expires === addDaysIso(today, 28), 'cookBasic: 40 Vanillekipferl, halten 28 Tage')
}

// ───── Tarte au riz (belgische Reistarte aus Verviers) ─────
{
  const tar = RECIPE_BY_ID['tarte-au-riz']
  ok(!!tar && tar.kind === 'kuchen' && isBake(tar), 'Tarte au riz: Kuchen-Rezept vorhanden')
  ok(tar.yields?.name === 'Tarte au riz (selbstgebacken)' && tar.yields.amount === 12 && tar.yields.unit === 'Stk' && tar.yields.shelf === 3 && tar.yields.store === 'im Kühlschrank', 'Tarte au riz: 12 Stück, hält 3 Tage im Kühlschrank')
  const ing = (n: string) => tar.ingredients.find((i) => i.name === n)
  ok(ing('Weizenmehl')?.amount === 250 && ing('Hefe frisch')?.amount === 10 && ing('Milch')?.amount === 1100 && ing('Milchreis')?.amount === 150 && ing('Vanilleschote')?.amount === 1 && ing('Zimtstange')?.amount === 1 && ing('Ei')?.amount === 2 && ing('Butter')?.amount === 50 && ing('Zucker')?.amount === 130, 'Tarte au riz: Zutaten (Teig + Füllung zusammengezählt)')
  ok(CATALOG['Vanilleschote'] === 'gewuerze' && !!PRODUCTS['Vanilleschote'] && CATALOG['Milchreis'] === 'nudeln', 'Vanilleschote neu (Katalog unter Gewürze & Backzutaten, Produkt), Milchreis vorhanden (Nudeln, Reis & Mehl)')
  const ds = DEVICE_STEPS['tarte-au-riz'] ?? []
  const set = ds.flatMap((s) => s.settings ?? [])
  ok(set.some((x) => x.device === 'bora' && x.level === '7') && set.some((x) => x.device === 'kneter' && x.mode === 'Kneten langsam' && x.minutes === 8) && set.some((x) => x.device === 'steamer' && x.mode === 'Profi-Backen Aufgehen lassen' && x.temp === 35) && set.some((x) => x.device === 'combair' && x.mode === 'Ober-/Unterhitze' && x.temp === 250 && x.minutes === 17), 'Tarte au riz: BORA 7 → köcheln, Famag langsam 8 Min., Aufgehen lassen 35 °C, Combair O/U 250 °C ca. 15–20 Min.')
  ok(/28 cm/.test(tar.steps.join(' ')) && /3 mm/.test(tar.steps.join(' ')) && /wackeln/.test(tar.steps.join(' ')) && /Minute 12/.test(tar.steps.join(' ')) && /karamellisiert/.test(tar.steps.join(' ')) && /übrige Ei/.test(tar.steps.join(' ')) && /Zimtstange herausnehmen/.test(tar.steps[1]) && /gemahlenen Zimt/.test(tar.steps[1]) && /Zucker/.test(ds[1]?.text ?? ''), 'Tarte au riz: Form 28 cm, 3 mm dünn, Mitte darf wackeln, Zucker erst nach dem Kochen')
  ok(!/kcal|Kalorien|leichter/i.test([...tar.steps, ...(tar.classicSteps ?? [])].join(' ')), 'Tarte au riz: keine kcal/Leichter-Hinweise')
  const cl = cookBasic([], tar, 1, today, 'tar')
  ok(cl.lot?.name === 'Tarte au riz (selbstgebacken)' && cl.lot.amount === 12 && cl.lot.expires === addDaysIso(today, 3), 'Fertig gebacken: 12 Stück Tarte au riz in den Vorrat')
}

// ───── Hefe: Trockenhefe als Option zu frischer Hefe ─────
{
  ok(yeastAlt('Hefe frisch', 21, 'g') === 'oder 1 Pck. (7 g) Trockenhefe', '21 g frische Hefe → „oder 1 Pck. (7 g) Trockenhefe“')
  ok(yeastAlt('Hefe frisch', 42, 'g') === 'oder 2 Pck. (14 g) Trockenhefe', '42 g (1 Würfel) → 2 Pck. (14 g)')
  ok(yeastAlt('Hefe frisch', 10, 'g') === 'oder 4 g (½ Pck.) Trockenhefe', '10 g → 4 g (½ Pck.) wie im Tarte-Rezept')
  ok(yeastAlt('Hefe frisch', 15, 'g') === 'oder 5 g Trockenhefe' && /Msp/.test(yeastAlt('Hefe frisch', 1, 'g') ?? ''), '15 g → 5 g; 1 g → Messerspitze')
  ok(yeastAlt('Trockenhefe', 7, 'g') === 'oder ½ Würfel (21 g) frische Hefe' && yeastAlt('Trockenhefe', 2, 'Pck') === 'oder 1 Würfel (42 g) frische Hefe', 'umgekehrt: Trockenhefe zeigt frische Hefe (7 g → ½ Würfel, 2 Pck. → 1 Würfel)')
  ok(yeastAlt('Weizenmehl', 500, 'g') === undefined && yeastAlt('Hefe frisch', null, 'g') === undefined, 'keine Option bei anderen Zutaten oder ohne Menge')
  // skaliert mit der Rezeptmenge: Butterkuchen ×2 = 42 g frisch → 2 Pck.
  const bk = RECIPE_BY_ID['butterkuchen']
  const h = bk.ingredients.find((i) => i.name === 'Hefe frisch')!
  ok(yeastAlt(h.name, scale(h, bk.servings, 2), h.unit) === 'oder 2 Pck. (14 g) Trockenhefe', 'Rezeptmenge ×2: Butterkuchen zeigt 2 Pck. (14 g)')
  // jedes Rezept mit frischer Hefe bekommt Option und Schritt-Hinweis
  const withYeast = [...RECIPES, ...BASICS].filter((r) => r.ingredients.some((i) => isYeast(i.name)))
  ok(withYeast.length >= 35, `${withYeast.length} Rezepte mit Hefe gefunden (Brot, Brötchen, Kuchen, Pizza, Germknödel …)`)
  const noAlt = withYeast.filter((r) => !r.ingredients.some((i) => isYeast(i.name) && yeastAlt(i.name, i.amount, i.unit)))
  ok(noAlt.length === 0, `jedes Hefe-Rezept zeigt die andere Hefe als Option${noAlt.length ? ` – fehlt: ${noAlt.map((r) => r.id).join(', ')}` : ''}`)
  const noHint = withYeast.filter((r) => !yeastStepHint(r, r.steps))
  ok(noHint.length === 0, `jedes Hefe-Rezept hat den Trockenhefe-Hinweis beim ersten Hefe-Schritt${noHint.length ? ` – fehlt: ${noHint.map((r) => r.id).join(', ')}` : ''}`)
  const hint = yeastStepHint(RECIPE_BY_ID['tarte-au-riz'], RECIPE_BY_ID['tarte-au-riz'].steps)!
  ok(hint.step === 2 && /direkt unters Mehl/.test(hint.text) && /nicht auflösen/.test(hint.text), 'Tarte au riz: Hinweis „nicht auflösen, direkt unters Mehl“ bei Schritt 3')
  // Vorrat: Trockenhefe deckt die frische Hefe der Tarte (10 g frisch = 3,33 g trocken)
  const dry: PantryLot = { id: 'th', name: 'Trockenhefe', amount: 21, unit: 'g', expires: '2027-10-01' }
  const ct = cookBasic([dry], RECIPE_BY_ID['tarte-au-riz'], 1, today, 'tt')
  ok(near(ct.pantry.find((l) => l.id === 'th')!.amount, 21 - 10 / 3) && near(ct.consumed.find((c) => c.id === 'th')!.amount, 10 / 3), 'Fertig gebacken: Trockenhefe im Vorrat umgerechnet abgezogen (3,3 g statt 10 g)')
}

if (fails) { console.error(`${fails} Test(s) fehlgeschlagen`); process.exit(1) }
console.log('Alle Tests OK')
