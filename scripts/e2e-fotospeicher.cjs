// Playwright: Fotos eigener Rezepte ziehen aus localStorage in IndexedDB um (src/photoStore.ts), auch bei Abbruch, vollem Speicher
// wie auf dem iPhone und ohne IndexedDB.
// Start: npx vite build && npx vite preview --port 4173 --strictPort, dann: NODE_PATH=$(npm root -g) node scripts/e2e-fotospeicher.cjs
const { chromium } = require('playwright')
const URL = 'http://localhost:4173/'
const KEY = 'yami-state-v1'
let fails = 0
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

const N = 56
// echtes, kleines Bild mit angehängten Füllzeichen (Browser ignorieren sie), je rund 42.000 Zeichen wie bei echten Importen
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg'
const photo = (i) => `data:image/png;base64,${PNG}${String(i).padStart(4, 'A').repeat(10_500)}`
const recipe = (i) => ({
  id: `my-e${i}`, title: `Testgericht ${i} – „süß“`, meal: 'dinner', cuisine: 'de', type: 'haupt', time: 30, servings: 2, created: '2026-12-20',
  ingredients: [{ name: 'Zwiebel', amount: 2, unit: 'Stk' }], steps: ['Zwiebel schneiden.', 'Braten.'], image: photo(i),
})
const seed = JSON.stringify({ plan: {}, onboarding: 'done', onboardingListSeen: true, defaultServings: 2, lastBackup: '2026-12-26', customRecipes: Array.from({ length: N }, (_, i) => recipe(i)) })

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  async function phone(init, arg) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'de-DE', serviceWorkers: 'block' })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(([k, v]) => { if (!localStorage.getItem('seeded')) { localStorage.setItem(k, v); localStorage.setItem('seeded', '1') } }, [KEY, seed])
    if (init) await page.addInitScript(init, arg)
    return page
  }
  const open = async (page) => { await page.goto(URL); await page.waitForSelector('.tabbar') }
  const raw = (page) => page.evaluate((k) => localStorage.getItem(k), KEY)
  const rows = (page) => page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('gusto', 1)
    r.onsuccess = () => { const q = r.result.transaction('fotos').objectStore('fotos').getAll(); q.onsuccess = () => { r.result.close(); res(q.result) } }
  }))
  const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 100)) } return false }
  const small = (page) => until(async () => !(await raw(page)).includes('data:image'))
  const complete = async (page) => {
    const stored = new Map((await rows(page)).map((r) => [r.key, r.data]))
    const list = JSON.parse(await raw(page)).customRecipes
    return list.length === N && list.every((r, i) => stored.get(r.photo) === photo(i))
  }
  const shown = async (page) => {
    await page.locator('.tabbar button', { hasText: 'Rezepte' }).click()
    await page.getByPlaceholder(/such/i).first().fill('Testgericht 7')
    return until(async () => page.evaluate((p) => [...document.images].some((i) => i.src === p && i.complete && i.naturalWidth > 0), photo(7)))
  }

  {
    const p = await phone()
    await open(p)
    ok(await small(p), 'Umzug: localStorage ohne Fotos')
    console.log(`  ${seed.length} → ${(await raw(p)).length} Zeichen`)
    ok(await complete(p), `alle ${N} Fotos unverändert in IndexedDB`)
    ok(await shown(p), 'Foto wird angezeigt')
    await open(p)
    ok((await complete(p)) && (await shown(p)), 'nach dem Neustart alles da')
    await p.context().close()
  }
  {
    // iPhone: 5 MB in Bytes, 2 je Zeichen
    const p = await phone(() => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function (k, v) {
        let n = (k.length + v.length) * 2
        for (let i = 0; i < this.length; i++) if (this.key(i) !== k) n += (this.key(i).length + this.getItem(this.key(i)).length) * 2
        if (n > 3_000_000) throw new DOMException('voll', 'QuotaExceededError')
        set.call(this, k, v)
      }
    })
    await open(p)
    ok((await small(p)) && (await complete(p)), 'Speicher übervoll: Umzug schafft trotzdem Platz, nichts verloren')
    ok(!(await p.locator('.update-banner.storage').count()), 'keine Meldung „kann nichts mehr speichern“')
    await p.context().close()
  }
  {
    // App mitten im Umzug geschlossen: das Schreiben in IndexedDB wird nie fertig
    const p = await phone(() => {
      if (sessionStorage.getItem('zweiter')) return
      sessionStorage.setItem('zweiter', '1')
      IDBObjectStore.prototype.put = function () { this.transaction.abort(); throw new DOMException('Abbruch', 'AbortError') }
    })
    await open(p)
    await p.waitForTimeout(500)
    ok(JSON.parse(await raw(p)).customRecipes.every((r, i) => r.image === photo(i)), 'Abbruch: alle Fotos stehen noch am alten Platz')
    await open(p)
    ok((await small(p)) && (await complete(p)), 'beim nächsten Start klappt der Umzug')
    await p.context().close()
  }
  {
    const p = await phone(() => { IDBFactory.prototype.open = () => { throw new DOMException('gesperrt', 'SecurityError') } })
    await open(p)
    await p.waitForTimeout(300)
    ok(JSON.parse(await raw(p)).customRecipes.every((r, i) => r.image === photo(i)) && (await shown(p)), 'ohne IndexedDB läuft alles wie bisher')
    await p.context().close()
  }
  {
    // hängt beim zweiten Start: App startet trotzdem, Fotos kommen nach
    const p = await phone(() => {
      if (!sessionStorage.getItem('erst')) return void sessionStorage.setItem('erst', '1')
      const get = IDBObjectStore.prototype.getAll
      IDBObjectStore.prototype.getAll = function () {
        const real = get.call(this)
        const fake = { get result() { return real.result } }
        real.onsuccess = () => setTimeout(() => fake.onsuccess && fake.onsuccess(), 6000)
        return fake
      }
    })
    await open(p)
    await small(p)
    await open(p)
    ok(JSON.parse(await raw(p)).customRecipes.every((r) => r.photo), 'Fotospeicher hängt: App startet, Verweise bleiben gesichert')
    // Editor öffnen, solange das Foto fehlt, speichern, wenn es da ist
    await p.locator('.tabbar button', { hasText: 'Rezepte' }).click()
    await p.getByPlaceholder(/such/i).first().fill('Testgericht 7')
    await p.getByText('Testgericht 7 –').first().click()
    await p.getByRole('button', { name: /Bearbeiten/ }).first().click()
    const early = await p.getByAltText('Rezeptfoto').count()
    await p.waitForTimeout(3500)
    await p.getByRole('button', { name: /Speichern/ }).last().click()
    await p.waitForTimeout(500)
    ok(!early && (await complete(p)), 'Editor vor dem Foto geöffnet: Speichern behält es')
    await open(p)
    await p.waitForTimeout(3500)
    ok(await shown(p), 'Fotos kommen nach')
    await p.context().close()
  }
  ok(!errors.length, `keine Fehler im Browser ${errors.join(' | ')}`)
  await browser.close()
  console.log(fails ? `\n${fails} Fehler` : '\nAlle Tests bestanden')
  process.exit(fails ? 1 : 0)
})()
