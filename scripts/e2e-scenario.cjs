// Playwright-Ablauf Mo 16.11. → Di 24.11.2026 mit echtem Vorrat (Klick-Test der App).
// Start: npx vite build && npx vite preview --port 4173 --strictPort, dann: NODE_PATH=$(npm root -g) node scripts/e2e-scenario.cjs
const { chromium, devices } = require('playwright')
const SHOT = process.env.SHOT_DIR || require('path').join(require('os').tmpdir(), 'yami-shots')
require('fs').mkdirSync(SHOT, { recursive: true })
const URL = 'http://localhost:4173/'
const KEY = 'yami-state-v1'
const LONG = '2027-09-01'
let n = 0
const U = { Hähnchenbrustfilet: 'g', Champignons: 'g', Ei: 'Stk', Schmand: 'g', Sahne: 'ml', 'Saure Sahne': 'g', 'Kartoffeln festkochend': 'g', 'Erbsen und Möhren TK': 'g', 'Gehackte Tomaten': 'Dose', Tellerlinsen: 'g', Bandnudeln: 'g', Olivenöl: 'ml', 'Gemüsebrühe Würfel': 'ml' }
const lot = (name, amount, expires) => ({ id: 'p' + n++, name, amount, unit: U[name], expires })
const initial = {
  plan: {},
  breakfast: {
    '2026-11-17': { recipeId: 'brot-box', servings: 1 }, '2026-11-18': { recipeId: 'brot-box', servings: 1 },
    '2026-11-19': { recipeId: 'brot-box', servings: 1 }, '2026-11-20': { recipeId: 'linsen-ei-salat', servings: 1 },
  },
  breakfastPicks: { '2026-11-16': ['brot-box', 'linsen-ei-salat'] },
  prepDays: { '2026-11-16': '2026-11-16' },
  pantry: [
    lot('Hähnchenbrustfilet', 400, '2026-11-18'), lot('Champignons', 400, '2026-11-20'), lot('Ei', 10, '2026-12-07'),
    lot('Schmand', 400, '2026-12-07'), lot('Sahne', 200, '2026-12-07'), lot('Saure Sahne', 200, '2026-12-07'),
    lot('Kartoffeln festkochend', 2000, '2026-12-16'), lot('Erbsen und Möhren TK', 200, LONG), lot('Gehackte Tomaten', 1, LONG),
    lot('Tellerlinsen', 500, LONG), lot('Bandnudeln', 500, LONG), lot('Olivenöl', 750, LONG), lot('Gemüsebrühe Würfel', 4000, LONG),
  ],
  spices: { Pfeffer: 'da', Muskatnuss: 'alle' },
  onboarding: 'done', onboardingListSeen: true, defaultServings: 2, lastBackup: '2026-11-15',
  // älterer Stand mit Kalorienprofil & Messung: lädt ohne Fehler, die Felder fallen weg
  profile: { sex: 'w', age: 30, heightCm: 170, weightKg: 70, activity: 1.3, deficit: 500, lunchKcal: 600 },
  weighIns: [{ date: '2026-11-16', weight: 92 }],
}

let fails = 0
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const amt = (s, name) => s.pantry.filter((l) => l.name === name).reduce((a, l) => a + l.amount, 0)

;(async () => {
  const browser = await chromium.launch()
  let saved = JSON.stringify(initial)
  const errors = []
  async function day(iso, hour, fn) {
    const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(`${iso}: ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && errors.push(`${iso} console: ${m.text()}`))
    await page.clock.install({ time: new Date(`${iso}T${hour}:00`) })
    await page.addInitScript(([k, v]) => { if (!sessionStorage.getItem('init')) { localStorage.setItem(k, v); sessionStorage.setItem('init', '1'); localStorage.setItem('gusto-liste-offen', '1') } }, [KEY, saved])
    await page.goto(URL)
    await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
    await page.waitForSelector('.tabbar')
    await page.waitForTimeout(300)
    const st = async () => JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY))
    await fn(page, st)
    saved = await page.evaluate((k) => localStorage.getItem(k), KEY)
    await ctx.close()
  }
  const tab = (page, label) => page.locator('.tabbar button', { hasText: label }).click()

  // ── Mo 16.11. ──
  await day('2026-11-16', '17:30', async (page, st) => {
    await page.screenshot({ path: `${SHOT}/1-mo-woche.png`, fullPage: true })
    ok(!/kcal|Eiweiß|Tagesziel/.test(await page.locator('body').innerText()), 'Woche: keine kcal/Eiweiß/Tagesziel sichtbar')
    ok(await page.locator('.topbar h1', { hasText: 'Deine Woche' }).isVisible() && (await page.title()) === 'Gusto', 'Kopfzeile „Deine Woche“, Titel „Gusto“')
    const s0 = await st()
    ok(!('profile' in s0) && !('weighIns' in s0), 'alter Stand: Kalorienprofil und Messungen beim Laden verworfen')
    await tab(page, 'Vorrat')
    await page.screenshot({ path: `${SHOT}/2-mo-vorrat.png`, fullPage: true })
    await page.getByText('Passende Gerichte zeigen').click()
    await page.getByRole('button', { name: /Heute \(Mo 16\.11\.\)/ }).click()
    await page.waitForTimeout(200)
    await page.screenshot({ path: `${SHOT}/3-mo-wischen-vorrat.png` })
    const top = await page.locator('.swipe-screen h2').first().textContent()
    ok(/Hähnchen-Champignon-Rahm/.test(top), `oberste Karte: ${top}`)
    const chip = await page.locator('.swipe-screen').innerText()
    ok(/4 von 6 Zutaten da · Zukauf ≈ 2,18/.test(chip), 'Karte: 4 von 6 Zutaten da, Zukauf ≈ 2,18 € (echter Vorrat)')
    await page.getByRole('button', { name: 'Nehmen' }).click()
    await page.waitForTimeout(400)
    const s = await st()
    ok(s.plan['2026-11-16']?.recipeId === 'haehnchen-rahm-bandnudeln', 'für Montag genommen, zurück in der Woche')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    await page.screenshot({ path: `${SHOT}/4-mo-liste.png`, fullPage: true })
    const txt = await page.locator('main').innerText()
    ok(/Zwiebel/.test(txt) && /Petersilie/.test(txt), 'Liste: Zwiebel, Petersilie')
    const buyPart = txt.split(/Aus dem Vorrat|aus dem Vorrat/)[0]
    ok(!/Bandnudeln|Hähnchenbrust|\bSahne\b/.test(buyPart), 'Bandnudeln/Hähnchen/Sahne nicht im Einkaufsteil')
  })

  // ── Di 17.11. ──
  await day('2026-11-17', '07:30', async (page, st) => {
    let s = await st()
    ok(s.plan['2026-11-16'].status === 'cooked', 'Di: Montag gekocht')
    ok(amt(s, 'Hähnchenbrustfilet') === 0 && amt(s, 'Champignons') === 150 && amt(s, 'Sahne') === 0 && amt(s, 'Bandnudeln') === 250, 'Di: Vorrat exakt abgezogen')
    await page.screenshot({ path: `${SHOT}/5-di-woche-bewertung.png`, fullPage: true })
    ok(await page.locator('.rate-card').isVisible(), 'Di: Bewertungsfrage sichtbar')
    // nicht gekocht → Rückgängig
    await page.getByRole('button', { name: /Tage? zeigen/ }).click()
    await page.getByRole('button', { name: 'Aktionen für Montag' }).click()
    await page.getByText('Nicht gekocht – Zutaten zurück in den Vorrat').click()
    await page.waitForTimeout(200)
    s = await st()
    ok(amt(s, 'Hähnchenbrustfilet') === 400 && amt(s, 'Champignons') === 400 && amt(s, 'Sahne') === 200 && amt(s, 'Bandnudeln') === 500, 'nicht gekocht: alles zurück')
    await page.locator('.toast-undo').click()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.plan['2026-11-16'].status === 'cooked' && amt(s, 'Champignons') === 150, 'Rückgängig: wieder gekocht & abgezogen')
    await page.getByRole('button', { name: /Gut/ }).click()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.ratings['2026-11-16:haehnchen-rahm-bandnudeln'] === 'up' && Object.keys(s.ratings).length === 1 && !(await page.locator('.rate-card').isVisible()), 'Bewertung 👍 gespeichert, Karte weg')
  })

  // ── Mi 18.11.: Gestern (Di) ein Gericht nachtragen → sofort als gekocht abgezogen (Regression) ──
  await day('2026-11-18', '19:00', async (page, st) => {
    let s = await st()
    ok(s.breakfast['2026-11-17'].status === 'cooked' && amt(s, 'Ei') === 8, 'Mi: Frühstück Di abgezogen (2 Eier)')
    // Montag tauschen (gekocht) → anderes Gericht wischen
    await page.getByRole('button', { name: /Tage? zeigen/ }).click()
    await page.getByRole('button', { name: 'Aktionen für Montag' }).click()
    await page.getByText('Anderes Gericht wischen').click()
    await page.waitForTimeout(200)
    const title = await page.locator('.swipe-screen h2').first().textContent()
    await page.getByRole('button', { name: 'Nehmen' }).click()
    await page.waitForTimeout(400)
    s = await st()
    const e = s.plan['2026-11-16']
    ok(e.recipeId !== 'haehnchen-rahm-bandnudeln' && e.status === 'cooked', `Montag getauscht (${title}) und gleich abgezogen`)
    ok(amt(s, 'Hähnchenbrustfilet') + amt(s, 'Bandnudeln') >= 0, 'Vorrat konsistent')
    // zurück: Rückgängig
    await page.locator('.toast-undo').click()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.plan['2026-11-16'].recipeId === 'haehnchen-rahm-bandnudeln' && amt(s, 'Champignons') === 150, 'Rückgängig: altes Gericht und Vorrat wieder da')
  })

  for (const d of ['2026-11-19', '2026-11-20']) await day(d, '08:00', async () => {})

  // ── Sa 21.11.: nächste Woche ──
  await day('2026-11-21', '10:00', async (page, st) => {
    const s = await st()
    ok(amt(s, 'Ei') === 3 && amt(s, 'Tellerlinsen') === 450, 'Sa: alle Frühstücke abgezogen (Ei 3, Linsen 450)')
    const label = await page.locator('.week-label').innerText()
    ok(label.trim() === 'Sa 21.11. – Fr 27.11.', `Sa: neue Woche beginnt (${label.replace(/\n/g, ' ')})`)
    // Wochenrückblick für die gestern beendete Woche Sa 14.11. – Fr 20.11.
    const rc = page.locator('.review-card')
    ok(await rc.isVisible() && /Woche Sa 14\.11\. – Fr 20\.11\./.test(await rc.innerText()), 'Sa: Rückblick-Karte „Woche Sa 14.11. – Fr 20.11.“')
    // Sonntag (laufende Woche) noch ein Gericht, dessen Zutaten fehlen → Liste der nächsten Woche nimmt sie mit
    await page.evaluate((k) => {
      const s = JSON.parse(localStorage.getItem(k))
      s.plan['2026-11-22'] = { recipeId: 'huehnerfrikassee', servings: 2 }
      localStorage.setItem(k, JSON.stringify(s))
    }, KEY)
    await page.reload()
    await page.waitForSelector('.tabbar')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    await page.screenshot({ path: `${SHOT}/6b-sa-liste-fuer-so.png`, fullPage: true })
    const li = await page.locator('main').innerText()
    // Einkäufe statt Wochen: der Samstagseinkauf deckt Sa–Fr ab, Sonntag gehört einfach dazu
    ok(/Einkauf Sa 21\.11\./.test(li) && /Spargel weiß/.test(li), 'Sa: Einkauf Sa 21.11. enthält Spargel für Sonntag')
    await page.evaluate((k) => {
      const s = JSON.parse(localStorage.getItem(k))
      delete s.plan['2026-11-22']
      localStorage.setItem(k, JSON.stringify(s))
    }, KEY)
    await page.reload()
    await page.waitForSelector('.tabbar')
    await page.screenshot({ path: `${SHOT}/6-sa-naechste-woche.png`, fullPage: true })
    await tab(page, 'Vorrat')
    await page.screenshot({ path: `${SHOT}/7-sa-vorrat.png`, fullPage: true })
  })

  // ── So 22.11.: Champignons wegwerfen, Rückblick ──
  await day('2026-11-22', '18:00', async (page, st) => {
    await tab(page, 'Vorrat')
    await page.locator('.lot-tile').filter({ hasText: 'Champignons' }).first().click()
    const row = page.locator('.lot').filter({ hasText: 'Champignons' }).first()
    await row.getByRole('button', { name: 'Verbraucht / entfernen' }).click()
    await page.waitForTimeout(200)
    const s = await st()
    ok(s.wasted.some((w) => w.name === 'Champignons' && w.amount === 150 && w.date === '2026-11-19'), 'So: Champignons als weggeworfen erfasst (Datum 19.11. = Ablauf)')
    await tab(page, 'Woche')
    await page.waitForTimeout(200)
    await page.screenshot({ path: `${SHOT}/8-so-woche-rueckblick.png`, fullPage: true })
    ok(!(await page.locator('.review-card').isVisible()), 'So: keine Rückblick-Karte mehr (kommt Fr ab 18 Uhr / Sa)')
    await page.getByRole('button', { name: 'Einstellungen' }).click()
    await page.locator('.review-open').click()
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${SHOT}/9-so-rueckblick-sheet.png`, fullPage: true })
    const t = await page.locator('.sheet').last().innerText()
    ok(/Champignons/.test(t) && /Woche Sa 14\.11\. – Fr 20\.11\./.test(t), 'Rückblick (Woche Sa 14.11. – Fr 20.11.) nennt Champignons')
    // Zurück-Taste schließt das Sheet
    await page.goBack()
    await page.waitForTimeout(300)
    ok((await page.locator('.sheet.review').count()) === 0, 'Zurück-Taste schließt den Rückblick')
  })

  await day('2026-11-24', '08:00', async (page) => {
    await page.screenshot({ path: `${SHOT}/10-di-24-woche.png`, fullPage: true })
  })


  // ── Do 26.11.: Sahne im Vorrat gelöscht (vergessen zu kaufen) → Fr-Gericht wird auf Sa verschoben → Rückgängig → Warnung → Noch kaufen ──
  const fl = (name, amount, unit) => ({ id: 'v' + n++, name, amount, unit, expires: LONG })
  saved = JSON.stringify({
    ...initial,
    breakfast: {}, breakfastPicks: {}, prepDays: {}, ratings: {}, wasted: [],
    plan: { '2026-11-27': { recipeId: 'haehnchen-rahm-bandnudeln', servings: 2 }, '2026-11-28': { recipeId: 'frikadellen', servings: 2 } },
    pantry: [
      fl('Hähnchenbrustfilet', 400, 'g'), fl('Champignons', 250, 'g'), fl('Zwiebel', 2, 'Stk'), fl('Sahne', 200, 'ml'), fl('Bandnudeln', 250, 'g'), fl('Petersilie', 1, 'Bund'),
      fl('Hackfleisch gemischt', 400, 'g'), fl('Brötchen vom Vortag', 1, 'Stk'), fl('Ei', 2, 'Stk'), fl('Butterschmalz', 250, 'g'), fl('Kartoffeln mehligkochend', 1000, 'g'),
      fl('Milch', 1000, 'ml'), fl('Butter', 250, 'g'), fl('Erbsen und Möhren TK', 300, 'g'),
    ],
  })
  await day('2026-11-26', '10:00', async (page, st) => {
    ok((await page.locator('.day-alert').count()) === 0, 'Do: alles da → keine Warnung')
    await tab(page, 'Vorrat')
    await page.locator('.lot-tile').filter({ hasText: 'Sahne' }).first().click()
    const row = page.locator('.lot').filter({ hasText: 'Sahne' }).first()
    await row.getByRole('button', { name: 'Verbraucht / entfernen' }).click()
    await page.waitForTimeout(300)
    const toast = page.locator('.toast.has-choices')
    const tt = await toast.innerText()
    ok(/Sahne entfernt/.test(tt) && /auf Sa verschoben, weil Sahne fehlt/.test(tt) && /warum\?/.test(tt), `Toast: „${tt.split('\n')[0]}“`)
    await page.screenshot({ path: `${SHOT}/14-do-sahne-warum.png` })
    await toast.getByRole('button', { name: 'Vergessen zu kaufen' }).click()
    await page.waitForTimeout(200)
    let s = await st()
    ok(s.removals.some((r) => r.name === 'Sahne' && r.reason === 'forgot'), 'Grund „Vergessen zu kaufen“ gemerkt')
    ok(s.plan['2026-11-27'].recipeId === 'frikadellen' && s.plan['2026-11-28'].recipeId === 'haehnchen-rahm-bandnudeln' && s.shifts.length === 1, 'automatisch verschoben: Hähnchen auf Sa, Frikadellen auf Fr')
    await tab(page, 'Woche')
    await page.waitForTimeout(200)
    // Sa 28.11. gehört schon zur nächsten Woche (Sa–Fr) → Hinweis steht am Freitag
    const alert = page.locator('.day-alert').filter({ hasText: 'verschoben' })
    ok(await alert.isVisible() && /auf Sa verschoben \(nächste Woche\) – Sahne fehlte/.test(await alert.innerText()), `Woche: Hinweis am Fr „${(await alert.innerText()).split('\n')[0]}“`)
    await page.screenshot({ path: `${SHOT}/15-do-verschoben.png`, fullPage: true })
    await alert.getByRole('button', { name: 'Rückgängig' }).click()
    await page.waitForTimeout(300)
    s = await st()
    ok(s.plan['2026-11-27'].recipeId === 'haehnchen-rahm-bandnudeln' && s.shifts[0].undone === true, 'Rückgängig: Hähnchen wieder am Freitag')
    const warn = page.locator('.day-alert.warn')
    ok(await warn.isVisible() && /Es fehlt: Sahne 200 ml/.test(await warn.innerText()), 'Woche: „Es fehlt: Sahne 200 ml“ am Freitag')
    ok(await warn.getByRole('button', { name: /Verschieben/ }).isVisible(), 'Warnung: Knöpfe Noch kaufen / Verschieben')
    await page.screenshot({ path: `${SHOT}/16-do-warnung.png`, fullPage: true })
    await warn.getByRole('button', { name: /Noch kaufen/ }).click()
    await page.waitForTimeout(300)
    s = await st()
    ok(!!s.trips['2026-11-26']?.released && (s.trips['2026-11-26'].sent || []).includes('Sahne'), 'Noch kaufen: „Heute noch“ freigegeben mit Sahne')
    ok((await page.locator('.day-alert.warn').count()) === 0 && /Sahne kommt mit „Heute noch“/.test(await page.locator('.day-alert').first().innerText()), 'danach nur Hinweis „kommt mit Heute noch“')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    await page.locator('.trip-tabs button', { hasText: 'Heute noch' }).click()
    await page.waitForTimeout(200)
    const li = await page.locator('main').innerText()
    ok(/Sahne\s*⚠️ zuletzt vergessen/.test(li), 'Einkaufsliste: Sahne mit „⚠️ zuletzt vergessen“')
    await page.screenshot({ path: `${SHOT}/17-do-liste-vergessen.png`, fullPage: true })
  })

  // ── Frühstück „Fertig vorbereitet“: So 29.11. vorbereiten → Bewertung → Gläser im Vorrat → Satt-Frage Mo → Di 1 Glas weniger ──
  const W = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']
  const bfLot = (name, amount, unit) => ({ id: 'b' + n++, name, amount, unit, expires: LONG })
  saved = JSON.stringify({
    ...initial,
    plan: {}, ratings: {}, wasted: [],
    breakfast: Object.fromEntries(W.map((d) => [d, { recipeId: 'linsen-ei-salat', servings: 1 }])),
    breakfastPicks: { '2026-11-30': ['linsen-ei-salat'] },
    prepDays: { '2026-11-30': '2026-11-29' },
    pantry: [bfLot('Tellerlinsen', 200, 'g'), bfLot('Ei', 4, 'Stk'), bfLot('Feta', 120, 'g'), bfLot('Kirschtomaten', 400, 'g'), bfLot('Salatgurke', 1, 'Stk'), bfLot('Petersilie', 1, 'Bund')],
  })
  await day('2026-11-29', '16:00', async (page, st) => {
    await page.locator('.bf-toggle').click()
    await page.locator('.bf-row').first().click()
    await page.getByRole('button', { name: /Jetzt kochen/ }).click()
    await page.getByRole('button', { name: 'Alle Schritte' }).click()
    await page.waitForTimeout(200)
    const fin = page.getByRole('button', { name: 'Fertig vorbereitet ✓' })
    await fin.scrollIntoViewIfNeeded()
    ok(await fin.isVisible(), 'Frühstück-Kochmodus: am Ende „Fertig vorbereitet ✓“')
    const box = await page.locator('.cook-finish').innerText()
    ok(/4 Gläser Herzhafter Linsensalat/.test(box) && /4 Tage im Kühlschrank/.test(box), `Kochmodus: Hinweis „${box.split('\n')[0]}“`)
    await page.screenshot({ path: `${SHOT}/11-so-fruehstueck-fertig.png` })
    await fin.click()
    await page.waitForTimeout(300)
    const rate = page.locator('.rate-sheet')
    ok(await rate.isVisible(), 'nach „Fertig vorbereitet“: Bewertung „Wie war’s?“')
    await page.screenshot({ path: `${SHOT}/12-so-fruehstueck-bewertung.png` })
    await rate.getByRole('button', { name: /Gut/ }).click()
    await rate.getByRole('button', { name: 'Fertig' }).click()
    await page.waitForTimeout(200)
    const s = await st()
    const jar = s.pantry.find((l) => l.name === 'Herzhafter Linsensalat mit Ei und Feta')
    ok(jar && jar.amount === 4 && jar.unit === 'Glas' && jar.expires === '2026-12-03', 'Vorrat: 4 Gläser, haltbar bis Do 3.12.')
    ok(amt(s, 'Tellerlinsen') === 0 && amt(s, 'Ei') === 0 && amt(s, 'Feta') === 0, 'Vorrat: Zutaten beim Fertig-Klick abgezogen')
    ok(W.every((d) => s.breakfast[d].prep === jar.id), 'Frühstückstage Mo–Do mit den Gläsern verknüpft')
    ok((s.prepChecked['2026-11-28'] || []).filter((k) => k.startsWith('linsen-ei-salat:')).length >= 3, 'Prep-Liste abgehakt (Woche ab Sa 28.11.; alter Montags-Schlüssel umgerechnet)')
    ok(s.bfRatings['2026-11-29:linsen-ei-salat'] === 'up' && Object.keys(s.ratings).length === 0, 'Bewertung im Frühstücks-Profil (nicht als Abendessen)')
    ok(/Prep ✓/.test(await page.locator('.bf-card').innerText()), 'Wochenansicht: „Prep ✓“')
  })
  await day('2026-11-30', '13:00', async (page, st) => {
    const card = page.locator('.satiety-card')
    ok(await card.isVisible(), 'Mo mittags: „Hat dich … bis mittags satt gemacht?“')
    await page.screenshot({ path: `${SHOT}/13-mo-satt-frage.png`, fullPage: true })
    await card.getByRole('button', { name: 'Zu wenig' }).click()
    await page.waitForTimeout(200)
    const s = await st()
    ok(s.bfSatiety['2026-11-29:linsen-ei-salat'] === -1 && !(await card.isVisible()), 'Sättigung „zu wenig“ gespeichert, Karte weg')
  })
  await day('2026-12-01', '08:00', async (page, st) => {
    const s = await st()
    const jar = s.pantry.find((l) => l.name === 'Herzhafter Linsensalat mit Ei und Feta')
    ok(s.breakfast['2026-11-30'].status === 'cooked' && jar && jar.amount === 3, 'Di: Montag gegessen → 3 Gläser übrig')
    ok(amt(s, 'Tellerlinsen') === 0 && amt(s, 'Kirschtomaten') === 0, 'Di: keine Zutaten nochmal abgezogen')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    const li = await page.locator('main').innerText()
    ok(!/Tellerlinsen|Feta|Kirschtomaten/.test(li), 'Einkaufsliste: nichts für den vorbereiteten Linsensalat')
  })

  // ── Sa 12.12.: Wochenvorschlag („Woche vorschlagen“) ──
  await day('2026-12-12', '09:00', async (page, st) => {
    const free = async () => 7 - Object.keys((await st()).plan).filter((d) => d >= '2026-12-12' && d <= '2026-12-18').length
    ok(await page.locator('.week-suggest-card').isVisible(), 'neue leere Woche: Karte „Neue Woche – vorschlagen lassen?“')
    await page.locator('.week-suggest-card').click()
    const sheet = page.locator('.sheet.ww')
    await sheet.waitFor()
    ok(await sheet.isVisible() && /Worauf habt ihr Lust\?/.test(await sheet.innerText()), 'Sheet „Worauf habt ihr Lust?“')
    ok((await sheet.locator('.chip.on').count()) >= 2, 'Chips vorbelegt (mindestens 2 Küchen)')
    await sheet.getByRole('button', { name: 'Vorschlagen' }).click()
    await page.waitForSelector('.ww-row')
    ok((await page.locator('.ww-row').count()) === 7, 'Vorschau: 7 Tage')
    await page.screenshot({ path: `${SHOT}/20-sa-wochenvorschlag.png` })
    const first = await page.locator('.ww-row .ww-text b').first().textContent()
    await page.locator('.ww-row').first().getByRole('button', { name: /anderes Gericht/ }).click()
    await page.waitForTimeout(100)
    const after = await page.locator('.ww-row .ww-text b').first().textContent()
    ok(first !== after, `🔄 tauscht das Gericht (${first} → ${after})`)
    ok((await st()).swaps.length === 1, 'Tausch als Lernsignal gespeichert')
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '412 px: kein seitliches Scrollen')
    await sheet.getByRole('button', { name: /Übernehmen/ }).click()
    await page.waitForTimeout(300)
    let s = await st()
    ok((await free()) === 0, 'alle 7 Abende der Woche belegt')
    ok(s.wishLog.length === 1 && s.wishLog[0].week === '2026-12-12', 'Wünsche im wishLog')
    ok(!(await page.locator('.week-suggest, .week-suggest-card').count()), 'Knopf weg, wenn keine Abende frei sind')
    ok(/Woche geplant \(7 Abende\)/.test(await page.locator('.toast').innerText()), 'Toast „Woche geplant (7 Abende)“')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    ok((await page.locator('main li, main .shop-item, main label').count()) > 0, 'Einkaufsliste nicht leer')
    await tab(page, 'Woche')
    await page.locator('.toast').getByRole('button', { name: 'Rückgängig' }).click()
    await page.waitForTimeout(300)
    s = await st()
    ok((await free()) === 7 && s.wishLog.length === 0, 'Rückgängig: Woche wieder leer (Tausch-Signal bleibt)')
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '412 px: Woche ohne seitliches Scrollen')
  })

  // ── Sa 12.12.: Frühstück vorschlagen („Frühstück vorschlagen“) ──
  await day('2026-12-12', '10:00', async (page, st) => {
    const btn = page.getByRole('button', { name: 'Frühstück vorschlagen' })
    ok(await btn.isVisible(), 'leere Frühstückswoche: Knopf „Frühstück vorschlagen“')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    const before = await page.locator('main li, main .shop-item, main label').count()
    await tab(page, 'Woche')
    await btn.click()
    const sheet = page.locator('.sheet.ww')
    await sheet.waitFor()
    ok(/Worauf habt ihr Lust\?/.test(await sheet.innerText()) && (await sheet.locator('.chip').count()) === 7, 'Sheet „Worauf habt ihr Lust?“ mit 7 Chips')
    await sheet.getByRole('button', { name: /Mit Ei/ }).click()
    await sheet.getByRole('button', { name: 'Vorschlagen' }).click()
    await page.waitForSelector('.ww-row')
    ok((await page.locator('.ww-row').count()) === 3, 'Vorschau: 1 Arbeitsfrühstück (gelernt: zuletzt meist eins) + Sa + So')
    const txt = await sheet.innerText()
    ok(/Mo–Fr vorbereiten \(So, 13\.12\.\)/.test(txt) && /Wochenende/.test(txt), 'Überschriften „Mo–Fr vorbereiten (So, 13.12.)“ und „Wochenende“')
    ok(!/kcal|Kalorien/.test(txt), 'keine kcal im Sheet')
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '412 px: kein seitliches Scrollen')
    if (process.env.BF_SHOT) await page.screenshot({ path: process.env.BF_SHOT })
    await page.screenshot({ path: `${SHOT}/21-sa-fruehstueckvorschlag.png` })
    const first = await page.locator('.ww-row .ww-text b').first().textContent()
    await page.locator('.ww-row').first().getByRole('button', { name: /anderes Frühstück/ }).click()
    await page.waitForTimeout(100)
    const after = await page.locator('.ww-row .ww-text b').first().textContent()
    ok(first !== after, `🔄 tauscht das Frühstück (${first} → ${after})`)
    ok((await st()).bfSwaps.length === 1 && (await st()).bfSwaps[0].day === '2026-12-12', 'Tausch als Lernsignal gespeichert (unter dem Wochenbeginn)')
    const add = sheet.getByRole('button', { name: '＋ Zweites Frühstück' })
    ok(await add.isVisible(), 'gelernt 1 → „＋ Zweites Frühstück“ angeboten')
    await add.click()
    await page.waitForTimeout(100)
    ok((await page.locator('.ww-row').count()) === 4 && (await add.count()) === 0, '＋: zweites Arbeitsfrühstück in der Vorschau, Knopf weg')
    await sheet.getByRole('button', { name: /Übernehmen/ }).click()
    await page.waitForTimeout(300)
    let s = await st()
    const picks = s.breakfastPicks['2026-12-12'] ?? []
    ok(picks.length === 2 && Object.keys(s.breakfast).some((d) => d >= '2026-12-14'), 'zwei Arbeitsfrühstücke gewählt und auf Mo–Fr verteilt')
    ok(s.prepDays['2026-12-12'] === '2026-12-13', 'Prep-Tag Sonntag gemerkt')
    ok(!!s.bakePlan['2026-12-12']?.length && !!s.bakePlan['2026-12-13']?.length, 'Sa und So im Backplan')
    ok(s.bfWishLog.length === 1 && s.bfWishLog[0].on.includes('ei'), 'geänderter Chip im bfWishLog')
    ok(/Frühstück geplant: 2 zum Vorbereiten, Sa \+ So/.test(await page.locator('.toast').innerText()), 'Toast „Frühstück geplant: 2 zum Vorbereiten, Sa + So“')
    ok((await page.getByRole('button', { name: 'Frühstück vorschlagen' }).count()) === 0, 'Knopf weg, wenn nichts mehr fehlt')
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    ok((await page.locator('main li, main .shop-item, main label').count()) > before, 'Einkaufsliste enthält die Zutaten')
    await tab(page, 'Woche')
    await page.locator('.toast').getByRole('button', { name: 'Rückgängig' }).click()
    await page.waitForTimeout(300)
    s = await st()
    ok(!(s.breakfastPicks['2026-12-12'] ?? []).length && !s.bakePlan['2026-12-12']?.length && !s.bakePlan['2026-12-13']?.length && s.bfWishLog.length === 0, 'Rückgängig: Auswahl, Sa/So und Wunsch zurück')
    ok(await page.getByRole('button', { name: 'Frühstück vorschlagen' }).isVisible(), 'Knopf wieder da')
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '412 px: Woche ohne seitliches Scrollen')
  })

  // ── Mo 21.12.: Beilagen tauschen, Salat und Dressing wählen (Gans für Heiligabend) ──
  saved = JSON.stringify({ onboarding: 'done', onboardingListSeen: true, defaultServings: 2, lastBackup: '2026-12-20', plan: {}, pantry: [] })
  await day('2026-12-21', '10:00', async (page, st) => {
    const D = '2026-12-24'
    const shot = (name) => page.screenshot({ path: `${SHOT}/beilagen-${name}.png` })
    const picker = page.locator('.side-sheet')
    const rows = page.locator('.sheet:not(.side-sheet) .side-rows')
    const row = (label) => rows.locator('.side-row').filter({ hasText: label })
    const noScroll = async (what) => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && [...document.querySelectorAll('.sheet')].every((e) => e.scrollWidth <= e.clientWidth)), `${what}: kein seitliches Scrollen`)
    const list = async () => {
      await tab(page, 'Einkauf')
      await page.waitForTimeout(200)
      const t = await page.locator('main').innerText()
      await tab(page, 'Woche')
      await page.waitForTimeout(200)
      return t
    }
    const openGans = async () => {
      await page.locator('.day-main').filter({ hasText: 'Weihnachtsgans' }).click()
      await rows.waitFor()
    }
    // Rezepte → Gans → Heiligabend
    await tab(page, 'Rezepte')
    await page.locator('input.search').fill('Weihnachtsgans')
    await page.waitForTimeout(300)
    await page.locator('.tile').filter({ hasText: 'Weihnachtsgans' }).first().click()
    await rows.waitFor()
    ok((await rows.locator('.side-row').count()) === 3 && /Kartoffelklöße/.test(await row('Sättigungsbeilage').innerText()), 'Rezeptblatt: Klöße, Rotkohl, „+ Salat dazu“')
    await page.locator('.daypicker .dot').filter({ hasText: '24.12.' }).click()
    await page.waitForTimeout(300)
    let s = await st()
    ok(s.plan[D]?.recipeId === 'weihnachtsgans' && !s.plan[D].sides && !s.sideLog.length, 'Gans geplant wie im Rezept, nichts gelernt')
    await tab(page, 'Woche')
    ok(/Kartoffelklöße/.test(await list()), 'Liste: Kartoffelklöße')

    // Serviettenknödel im geöffneten Rezept
    await openGans()
    await row('Sättigungsbeilage').click()
    await picker.waitFor()
    ok(/^Kartoffelklöße/.test((await picker.locator('.side-option .act-label').first().innerText()).trim()) && (await picker.locator('.side-option').first().getAttribute('aria-pressed')) === 'true', 'Auswahl: Original steht oben und ist gewählt')
    await noScroll('Auswahl')
    await shot('auswahl')
    // Zurück schließt erst die Auswahl, dann das Rezept
    await page.goBack()
    await page.waitForTimeout(200)
    ok(!(await picker.count()) && (await rows.isVisible()), 'Zurück-Taste schließt nur die Auswahl')
    await row('Sättigungsbeilage').click()
    await picker.locator('.side-option').filter({ hasText: 'Serviettenknödel' }).click()
    await page.waitForTimeout(200)
    ok(!(await picker.count()) && /mit Serviettenknödeln/.test(await page.locator('.sheet-sides').innerText()), 'gewählt: „mit Serviettenknödeln“ unter dem Titel')
    const sheetText = await page.locator('.sheet').innerText()
    ok(/Brötchen vom Vortag/.test(sheetText) && !/Kartoffelklöße/.test(sheetText) && /Beilage: Serviettenknödel/.test(sheetText), 'Zutaten und Schritte zeigen die neue Beilage')
    await shot('rezept')
    await page.getByRole('button', { name: /Jetzt kochen/ }).click()
    await page.waitForSelector('.cook')
    await page.getByRole('button', { name: 'Alle Schritte' }).click()
    ok(/Beilage: Serviettenknödel – etwa \d+ Minuten vor dem Essen anfangen/.test(await page.locator('.cook-early').innerText()) && (await page.locator('.cook-block').count()) === 1, 'Kochmodus: Vorlauf oben, eigener Abschnitt')
    await shot('kochmodus')
    await page.locator('.cook-block').first().scrollIntoViewIfNeeded()
    await page.locator('.cook-block .cook-step').first().click()
    await shot('kochmodus-abschnitt')
    await page.goBack()
    await page.waitForTimeout(200)
    await page.goBack()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.plan[D].sides?.saettigung === 'serviettenknoedel' && s.sideLog.length === 1, 'am Plan gespeichert und einmal gemerkt')
    let li = await list()
    ok(/Brötchen/.test(li) && !/Kartoffelklöße/.test(li), 'Liste: Brötchen statt Kartoffelklöße')
    ok(/mit Serviettenknödeln/.test(await page.locator('.day-card').innerText()), 'Woche: „mit Serviettenknödeln“')
    await shot('woche')

    // Ohne, über die Tages-Aktionen
    const actions = async () => {
      await page.getByRole('button', { name: 'Aktionen für Donnerstag' }).click()
      await page.getByRole('button', { name: 'Beilage & Salat' }).click()
      await picker.waitFor()
    }
    await page.getByRole('button', { name: 'Aktionen für Donnerstag' }).click()
    await shot('tagesaktionen')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await actions()
    await shot('uebersicht')
    await picker.locator('.side-row').filter({ hasText: 'Sättigungsbeilage' }).click()
    await picker.getByRole('button', { name: 'Ohne Beilage' }).click()
    await page.waitForTimeout(200)
    ok(/Ohne Kartoffelklöße/.test(await picker.innerText()), 'Übersicht: „Ohne Kartoffelklöße“')
    // Undo steht über dem Blatt und bleibt bedienbar
    ok(await page.locator('.toast-undo').isVisible(), 'mit Rückgängig')
    await picker.getByRole('button', { name: 'Fertig' }).click()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    li = await list()
    ok(!/Brötchen|Kartoffelklöße/.test(li), 'ohne Beilage: weder Brötchen noch Klöße auf der Liste')

    // Kopfsalat mit Schmand
    await openGans()
    await rows.getByRole('button', { name: '+ Salat dazu' }).click()
    await noScroll('Salat-Auswahl')
    await shot('salat')
    await picker.locator('.side-option').filter({ hasText: 'Kopfsalat mit Zwiebeln' }).click()
    await page.waitForTimeout(200)
    ok(/Dressing/.test(await picker.locator('h2').innerText()) && /Schmand-Dressing/.test(await picker.locator('.side-option.on').innerText()), 'Dressing-Schritt, Schmand vorausgewählt')
    await noScroll('Dressing')
    await shot('dressing')
    s = await st()
    ok(s.sideLog.every((e) => e.kind !== 'dressing'), 'vorausgewähltes Dressing zählt nicht als angetippt')
    await picker.locator('.side-option').filter({ hasText: 'Schmand-Dressing' }).click()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.plan[D].salad === 'kopfsalat-zwiebeln' && s.sideLog.some((e) => e.kind === 'dressing'), 'Salat am Plan, angetipptes Dressing gemerkt')
    await page.goBack()
    await page.waitForTimeout(200)
    li = await list()
    ok(/Schmand/.test(li) && /Kopfsalat/.test(li), 'Liste: Schmand und Kopfsalat')

    // Neuladen behält alles
    await page.reload()
    await page.waitForSelector('.tabbar')
    ok(/ohne Kartoffelklöße, dazu Kopfsalat mit Zwiebeln/.test(await page.locator('.day-card').innerText()), 'nach dem Neuladen: Wahl steht noch in der Woche')
    li = await list()
    ok(/Schmand/.test(li) && !/Kartoffelklöße/.test(li), 'nach dem Neuladen: Liste unverändert')

    // Original, Dressing weg, Salat weg
    await openGans()
    await row('Dressing').click()
    await picker.getByRole('button', { name: 'Ohne Dressing' }).click()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.plan[D].dressing === 'ohne' && /Ohne Dressing/.test(await rows.innerText()), 'ohne Dressing')
    await rows.getByRole('button', { name: /Kopfsalat mit Zwiebeln entfernen/ }).click()
    await row('Sättigungsbeilage').click()
    await picker.locator('.side-option').first().click()
    await page.waitForTimeout(200)
    s = await st()
    ok(!s.plan[D].sides && !s.plan[D].salad && !s.plan[D].dressing && !(await page.locator('.sheet-sides').count()), 'Original: nichts Eigenes mehr am Plan')
    await page.goBack()
    await page.waitForTimeout(200)
    li = await list()
    ok(/Kartoffelklöße/.test(li) && !/Schmand|Brötchen/.test(li), 'Liste wieder wie im Rezept')

    // Salat stattdessen: Abbrechen ändert nichts
    await openGans()
    await row('Sättigungsbeilage').click()
    await picker.getByRole('button', { name: 'Salat stattdessen' }).click()
    ok(/Salat statt Kartoffelklöße/.test(await picker.innerText()), 'Salat statt Kartoffelklöße')
    await page.goBack()
    await page.waitForTimeout(200)
    ok(/Sättigungsbeilage/.test(await picker.locator('h2').innerText()) && !(await st()).plan[D].sides, 'Zurück aus der Salat-Auswahl: eine Ebene, nichts geändert')
    await picker.getByRole('button', { name: 'Salat stattdessen' }).click()
    await picker.locator('.side-option').filter({ hasText: 'Feldsalat' }).first().click()
    await picker.getByRole('button', { name: 'Fertig' }).click()
    await page.waitForTimeout(200)
    s = await st()
    ok(s.plan[D].sides?.saettigung === 'ohne' && s.plan[D].salad === 'feldsalat', 'Beilage weg, Salat dazu')
    await page.goBack()
    await page.waitForTimeout(200)

    // ungeplantes Rezept: Wahl verfällt beim Schließen, beim Einplanen kommt sie mit
    await tab(page, 'Rezepte')
    const openEnte = async () => {
      await page.locator('input.search').fill('Entenkeulen')
      await page.waitForTimeout(300)
      await page.locator('.tile').filter({ hasText: 'Entenkeulen' }).first().click()
      await rows.waitFor()
    }
    const logged = s.sideLog.length
    await openEnte()
    await row('Sättigungsbeilage').click()
    await picker.locator('.side-option').filter({ hasText: 'Kroketten' }).click()
    ok(/mit Kroketten/.test(await page.locator('.sheet-sides').innerText()), 'ungeplant: Wahl im Blatt sichtbar')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await openEnte()
    ok(!(await page.locator('.sheet-sides').filter({ hasText: 'Kroketten' }).count()) && (await st()).sideLog.length === logged, 'geschlossen: Wahl verworfen, nichts gemerkt')
    await row('Sättigungsbeilage').click()
    await picker.locator('.side-option').filter({ hasText: 'Kroketten' }).click()
    await page.locator('.daypicker .dot').filter({ hasText: '25.12.' }).click()
    await page.waitForTimeout(300)
    s = await st()
    ok(s.plan['2026-12-25']?.sides?.saettigung === 'kroketten' && s.sideLog.length === logged + 1, 'eingeplant mit der Wahl aus dem Blatt')
    await tab(page, 'Woche')
    await noScroll('Woche')
    await shot('woche-2')
  })

  // ── Liste: Abgehaktes rutscht nach unten (am Tag danach, das Festessen ist geplant) ──
  await day('2026-12-24', '09:00', async (page, st) => {
    await tab(page, 'Einkauf')
    await page.waitForTimeout(200)
    const now = page.locator('.trip-tabs button', { hasText: 'Heute noch' })
    if (await now.count()) await now.click()
    const openRows = page.locator('.shop-stop:not(.cat-vorrat) .shop-items:not(.got) > li')
    const inBasket = page.locator('.shop-stop .in-basket')
    const gotRows = page.locator('.shop-stop .shop-items.got > li')
    const doneBox = page.locator('.shop-done')
    const nameOf = (l) => l.locator('.item-name').evaluate((e) => e.firstChild.textContent)
    const n = await openRows.count()
    ok(n >= 2 && !(await inBasket.count()) && !(await doneBox.count()), `Liste: ${n} offene Artikel, noch nichts erledigt`)
    const name = await nameOf(openRows.first())
    await openRows.first().locator('label').click()
    await page.waitForTimeout(200)
    if (!(await gotRows.count())) await inBasket.first().click()
    ok((await openRows.count()) === n - 1 && (await nameOf(gotRows.first())) === name, `abgehakt: ${name} steht unter „im Korb“, oben nur Offenes`)
    await page.screenshot({ path: `${SHOT}/40-liste-im-korb.png`, fullPage: true })
    await gotRows.first().locator('label').click()
    await page.waitForTimeout(200)
    ok((await openRows.count()) === n && !(await inBasket.count()) && (await nameOf(openRows.first())) === name, 'Haken weg: Artikel steht wieder an seinem Platz')
    while (await openRows.count()) { await openRows.first().locator('label').click(); await page.waitForTimeout(60) }
    await doneBox.locator('.fold').click()
    const y = (l) => l.evaluate((e) => e.getBoundingClientRect().top)
    ok((await y(doneBox)) > (await y(page.locator('.add-custom'))), '„Erledigt“ steht ganz unten')
    ok(await page.getByText('Alles im Wagen').isVisible() && (await doneBox.locator('li').count()) >= n, 'alles abgehakt: „Alles im Wagen“')
    ok(Object.keys((await st()).bought).length > 0, 'Gekauftes ist gespeichert')
  })

  ok(errors.length === 0, `keine Fehler in der Konsole ${errors.length ? JSON.stringify(errors) : ''}`)
  await browser.close()
  console.log(fails ? `\n${fails} Fehler` : '\nAlle Tests OK')
  process.exit(fails ? 1 : 0)
})()
