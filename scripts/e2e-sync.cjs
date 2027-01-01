// Playwright: „Familie teilen“ mit zwei Handys (Toni: eingerichtet, Kim: frisch installiert) gegen ein
// nachgebautes Home Assistant (WebSocket-Attrappe im Browser, Daten in Node geteilt).
// Start: npx vite build && npx vite preview --port 4173 --strictPort, dann: NODE_PATH=$(npm root -g) node scripts/e2e-sync.cjs
const { chromium } = require('playwright')
const SHOT = process.env.SHOT_DIR || require('path').join(require('os').tmpdir(), 'yami-shots')
require('fs').mkdirSync(SHOT, { recursive: true })
const URL = 'http://localhost:4173/'
const KEY = 'yami-state-v1'
const NOW = '2026-11-16T10:00:00' // Montag

let fails = 0
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── Home Assistant in Node: To-do-Listen, Kalender, Abos ─────
const ha = { lists: {}, events: {}, next: 1, subs: [] }
const list = (e) => (ha.lists[e] ??= [])
async function notify(entity) {
  for (const s of ha.subs.filter((x) => x.entity === entity)) {
    const items = list(entity).map((i) => ({ ...i }))
    await s.page.evaluate((m) => window.__haPush && window.__haPush(m), { id: s.id, type: 'event', event: { items } }).catch(() => {})
  }
}
async function handle(page, m) {
  const res = (result) => [{ id: m.id, type: 'result', success: true, result }]
  if (m.type === 'todo/item/list') return res({ items: list(m.entity_id).map((i) => ({ ...i })) })
  if (m.type === 'todo/item/subscribe') {
    ha.subs.push({ page, id: m.id, entity: m.entity_id })
    return [...res(null), { id: m.id, type: 'event', event: { items: list(m.entity_id) } }]
  }
  if (m.type === 'unsubscribe_events') {
    ha.subs = ha.subs.filter((s) => !(s.page === page && s.id === m.subscription))
    return res(null)
  }
  if (m.type === 'calendar/event/subscribe') {
    const evs = (ha.events[m.entity_id] ?? []).map((e) => ({ ...e }))
    return [...res(null), { id: m.id, type: 'event', event: { events: evs } }]
  }
  if (m.type === 'calendar/event/delete') {
    ha.events[m.entity_id] = (ha.events[m.entity_id] ?? []).filter((e) => e.uid !== m.uid)
    return res(null)
  }
  if (m.type === 'call_service') {
    const entity = m.target?.entity_id
    const d = m.service_data ?? {}
    if (m.domain === 'calendar' && m.service === 'create_event') {
      ;(ha.events[entity] ??= []).push({ uid: 'e' + ha.next++, summary: d.summary, start: d.start_date_time.replace(' ', 'T') })
      return res(null)
    }
    if (m.domain === 'todo') {
      const items = list(entity)
      if (m.service === 'add_item') items.push({ uid: 'u' + ha.next++, summary: d.item, status: 'needs_action', description: d.description ?? null })
      else if (m.service === 'update_item') {
        const it = items.find((i) => i.uid === d.item)
        if (!it) return [{ id: m.id, type: 'result', success: false, error: { code: 'not_found', message: 'Unable to find' } }]
        if (d.description !== undefined) it.description = d.description
        if (d.rename !== undefined) it.summary = d.rename
        if (d.status !== undefined) it.status = d.status
      } else if (m.service === 'remove_item') ha.lists[entity] = items.filter((i) => ![d.item].flat().includes(i.uid))
      setTimeout(() => void notify(entity), 30)
      return res(null)
    }
  }
  return [{ id: m.id, type: 'result', success: false, error: { code: 'unknown_command', message: 'Unknown command.' } }]
}

// im Browser: WebSocket-Attrappe, schickt alles an Node
const FAKE_WS = () => {
  const socks = new Set()
  class FakeWS {
    constructor(url) {
      this.url = url
      this.readyState = 0
      socks.add(this)
      setTimeout(() => {
        this.readyState = 1
        this.onopen && this.onopen()
        this.emit({ type: 'auth_required', ha_version: '2026.11.0' })
      }, 20)
    }
    emit(m) { this.onmessage && this.onmessage({ data: JSON.stringify(m) }) }
    send(d) {
      const m = JSON.parse(d)
      if (m.type === 'auth') return setTimeout(() => this.emit(m.access_token ? { type: 'auth_ok', ha_version: '2026.11.0' } : { type: 'auth_invalid', message: 'x' }), 10)
      window.__haSend(d).then((out) => { if (this.readyState === 1) JSON.parse(out).forEach((x) => this.emit(x)) })
    }
    close() { this.readyState = 3; socks.delete(this) }
  }
  FakeWS.OPEN = 1
  window.WebSocket = FakeWS
  window.__haPush = (m) => socks.forEach((s) => s.readyState === 1 && s.emit(m))
}

const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const toniState = {
  customRecipes: [{ id: 'my-foto', title: 'Omas Braten', meal: 'dinner', cuisine: 'de', type: 'haupt', time: 60, servings: 2, ingredients: [{ name: 'Zwiebel', amount: 2, unit: 'Stk' }], steps: ['Braten.'], image: PHOTO, created: '2026-11-01' }],
  plan: { '2026-11-16': { recipeId: 'haehnchen-rahm-bandnudeln', servings: 2 } },
  pantry: [{ id: 'p1', name: 'Bandnudeln', amount: 500, unit: 'g', expires: '2027-09-01' }],
  onboarding: 'done', onboardingListSeen: true, defaultServings: 2, lastBackup: '2026-11-15',
  ha: { url: 'https://haus.ui.nabu.casa', token: 'toni-token', enabled: true, share: true, me: 'Toni', todo: 'todo.einkaufen', calendar: 'calendar.familie', reminders: 'calendar.yami_erinnerungen', syncList: 'todo.yami_sync', items: {}, events: {} },
}

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  async function phone(name, saved) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'de-DE' })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && errors.push(`${name} console: ${m.text()}`))
    await page.clock.install({ time: new Date(NOW) })
    await page.exposeFunction('__haSend', async (d) => JSON.stringify(await handle(page, JSON.parse(d))))
    await page.addInitScript(FAKE_WS)
    if (saved) await page.addInitScript(([k, v]) => { if (!sessionStorage.getItem('init')) { localStorage.setItem(k, v); sessionStorage.setItem('init', '1'); localStorage.setItem('gusto-liste-offen', '1') } }, [KEY, JSON.stringify(saved)])
    await page.goto(URL)
    await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
    await page.waitForSelector('.tabbar')
    return page
  }
  const st = async (page) => JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY))
  const tab = (page, label) => page.locator('.tabbar button', { hasText: label }).click()
  const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 200)) } return false }

  /** „Wer bist du?“: bekannten Namen antippen oder eintippen */
  const chooseName = async (page, name) => {
    const known = page.getByRole('radio', { name, exact: true })
    if (await known.count()) return known.click()
    await page.getByLabel('Dein Name').fill(name)
    await page.getByLabel('Dein Name').blur()
  }

  // ── Toni: eingerichtet, Familie teilen an ──
  const toni = await phone('Toni', toniState)
  ok(await until(async () => list('todo.yami_sync').some((i) => i.summary === 'yami:v1:kitchen')), 'Toni: Haushaltsdaten in todo.yami_sync')
  ok(await until(async () => (ha.events['calendar.familie'] ?? []).length === 1), 'Toni: Montag im Familienkalender')

  // ── Kim: frisch installiert → Checkliste mit „mit jemandem zusammen“ ──
  const kim = await phone('Kim', null)
  const share = kim.getByRole('button', { name: /Ich nutze Gusto mit jemandem zusammen/ })
  ok(await share.isVisible(), 'Kim (frisch): Link „Ich nutze Gusto mit jemandem zusammen → mit Home Assistant verbinden“')
  await kim.screenshot({ path: `${SHOT}/sync-1-kim-frisch.png` })
  await share.click()
  await kim.waitForSelector('#ha')
  await kim.getByLabel('Adresse (Nabu-Casa-URL)').fill('https://haus.ui.nabu.casa')
  await kim.getByLabel('Zugriffs-Token').fill('kim-token')
  await kim.getByRole('button', { name: 'Verbinden & testen' }).click()
  ok(await until(async () => (await kim.locator('#ha').innerText()).includes('Verbunden')), 'Kim: mit eigenem Token verbunden')
  await kim.getByText('Familie teilen ist aus').click()
  ok(await kim.getByText('Bitte wählen – erst dann wird geteilt.').isVisible(), 'Kim: „Wer bist du?“ wird abgefragt')
  await chooseName(kim, 'Kim')
  ok(await until(async () => (await st(kim)).plan?.['2026-11-16']?.recipeId === 'haehnchen-rahm-bandnudeln'), 'Kim: bekommt Tonis Plan')
  ok(await until(async () => (await kim.locator('#ha').innerText()).includes('mit Toni')), 'Kim: Status „Synchronisiert … · mit Toni“')
  /** Fotos liegen im Fotospeicher (IndexedDB), im gespeicherten Stand steht nur der Verweis */
  const stored = (page) => page.evaluate(() => new Promise((done) => { const o = indexedDB.open('gusto', 1); o.onsuccess = () => { const q = o.result.transaction('fotos').objectStore('fotos').getAll(); q.onsuccess = () => { o.result.close(); done(q.result.map((x) => x.data)) } } }))
  ok(list('todo.yami_fotos').length === 1 && !JSON.stringify(list('todo.yami_sync')).includes('data:image'), 'Foto des eigenen Rezepts steht in todo.yami_fotos, nicht im Abgleich')
  ok(await until(async () => (await st(kim)).customRecipes?.[0]?.photo && (await stored(kim)).includes(PHOTO)), 'Kim: Rezept und Foto angekommen')
  const s0 = await st(kim)
  ok(s0.onboarding === 'done' && !('profile' in s0), 'Kim: Beitritt → Checkliste erledigt, kein Profil')
  ok(!(await kim.getByText(/Kalorie|kcal/).count()), 'Kim: Einstellungen ohne Kalorien')
  await kim.locator('#ha').scrollIntoViewIfNeeded()
  await kim.screenshot({ path: `${SHOT}/sync-2-kim-ha.png` })
  await kim.locator('.sheet-footer .btn.primary', { hasText: 'Fertig' }).click()
  ok(!('profile' in (await st(kim))), 'Kim: Einstellungen schließen legt nichts Kalorienbezogenes an')
  ok(!(await kim.locator('.start-card').count()), 'Kim: Woche ohne Start-Checkliste')

  // ── Kim plant Dienstag ──
  await kim.locator('li.day', { hasText: '17.11.' }).locator('.day-empty').click()
  await kim.waitForSelector('.swipe-screen h2')
  const title = (await kim.locator('.swipe-screen h2').first().textContent()).trim()
  await kim.getByRole('button', { name: 'Nehmen' }).click()
  await kim.waitForTimeout(300)
  await tab(kim, 'Woche')
  ok((await st(kim)).plan['2026-11-17'], `Kim: Dienstag geplant (${title})`)

  // ── Toni sieht es (live über das Abo) ──
  ok(await until(async () => (await st(toni)).plan?.['2026-11-17']), 'Toni: Kims Dienstag kommt an')
  await toni.waitForTimeout(400)
  const toniWeek = await toni.locator('main').innerText()
  ok(/von Kim/.test(toniWeek), 'Toni: Dienstag mit „von Kim“')
  ok(toniWeek.includes(`Kim hat Dienstag geplant: ${title}`), 'Toni: Hinweis „Kim hat Dienstag geplant …“')
  ok(await until(async () => (ha.events['calendar.familie'] ?? []).filter((e) => e.start.startsWith('2026-11-17')).length === 1), 'Dienstag genau einmal im Familienkalender')
  await toni.screenshot({ path: `${SHOT}/sync-3-toni-woche.png` })

  // ── beide haken ab ──
  await tab(toni, 'Einkauf')
  await tab(kim, 'Einkauf')
  await toni.waitForTimeout(300)
  // Einkäufe gehen erst nach „Freigeben“ an Google Tasks (Entwurf → freigegeben, geteilt mit Kim)
  ok(list('todo.einkaufen').filter((i) => i.status === 'needs_action').length === 0, 'Google Tasks: Entwurf noch nicht gesendet')
  await toni.locator('.trip-title').getByRole('button', { name: 'Freigeben' }).click()
  ok(await until(async () => list('todo.einkaufen').length >= 3), `Google Tasks: nach Freigabe ${list('todo.einkaufen').length} Artikel`)
  ok(await until(async () => /Freigegeben/.test(await kim.locator('.trip-title').innerText())), 'Kim sieht „Freigegeben“')
  const boxes = toni.locator('main li input[type=checkbox]')
  const n = await boxes.count()
  ok(n >= 3, `Liste: ${n} Artikel`)
  const name = async (page, i) => (await page.locator('main li').nth(i).locator('.item-name').innerText()).split('\n')[0]
  const first = await name(toni, 0)
  await toni.locator('main li').nth(0).locator('.item-check input').click()
  const second = await name(kim, 1)
  await kim.locator('main li').nth(1).locator('.item-check input').click()
  // Abgehaktes liegt zugeklappt unter „im Korb“
  const checked = async (page, nm) => {
    for (const b of await page.locator('.in-basket[aria-expanded=false]').all()) await b.click()
    return page.locator('main li.done', { hasText: nm }).count()
  }
  ok(await until(async () => (await checked(kim, first)) > 0), `Kim sieht Tonis Häkchen (${first})`)
  ok(await until(async () => (await checked(toni, second)) > 0), `Toni sieht Kims Häkchen (${second})`)
  ok(await until(async () => list('todo.einkaufen').filter((i) => i.status === 'completed').length >= 2), 'Google Tasks: beide Artikel erledigt')
  const tasks = list('todo.einkaufen').map((i) => i.summary.split(' – ')[0])
  ok(tasks.length === new Set(tasks).size, `Google Tasks: keine doppelten Artikel (${tasks.length})`)
  await tab(toni, 'Woche')
  await toni.waitForTimeout(300)
  await toni.screenshot({ path: `${SHOT}/sync-4-toni-woche-nach-liste.png` })
  await toni.locator('.topbar button').last().click().catch(() => {})
  await toni.waitForTimeout(300)
  if (await toni.locator('#ha').count()) {
    await toni.locator('#ha-family').scrollIntoViewIfNeeded()
    await toni.screenshot({ path: `${SHOT}/sync-5-toni-ha.png` })
  }
  // ── Tonis MacBook: alter Plan, „Familie teilen“ AUS → darf Kalender/Google Tasks nicht überschreiben ──
  const calBefore = JSON.stringify(ha.events['calendar.familie'])
  const tasksBefore = JSON.stringify(list('todo.einkaufen'))
  const macState = { ...toniState, plan: { '2026-11-16': { recipeId: 'chili-con-carne', servings: 2 }, '2026-11-17': { recipeId: 'chili-con-carne', servings: 2 } }, trips: { '2026-11-16': { released: 1 } }, ha: { ...toniState.ha, token: 'mac-token', share: false, me: undefined } }
  const mac = await phone('MacBook', macState)
  const warn = mac.locator('.share-warn')
  ok(await until(async () => (await warn.count()) > 0), 'MacBook: Karte „Auf einem anderen Gerät ist ‚Familie teilen‘ aktiv“')
  ok((await warn.innerText()).includes('sonst überschreibt dieses Gerät den Kalender mit altem Stand'), 'MacBook: Hinweistext erklärt die Gefahr')
  await mac.waitForTimeout(500)
  ok(JSON.stringify(ha.events['calendar.familie']) === calBefore && JSON.stringify(list('todo.einkaufen')) === tasksBefore, 'MacBook: Familienkalender und Google Tasks unverändert')
  await mac.screenshot({ path: `${SHOT}/sync-6-mac-hinweis.png` })
  await warn.getByRole('button', { name: 'Einschalten' }).click()
  await mac.waitForSelector('#ha')
  ok(await mac.getByText('Bitte wählen – erst dann wird geteilt.').isVisible(), 'MacBook: Einschalten → „Wer bist du?“')
  await chooseName(mac, 'Toni')
  ok(await until(async () => (await st(mac)).plan?.['2026-11-16']?.recipeId === 'haehnchen-rahm-bandnudeln'), 'MacBook: übernimmt den Haushaltsplan (alter Plan überschreibt nichts)')
  ok(await until(async () => !(await st(mac)).ha.otherShare), 'MacBook: Hinweis verschwindet')
  const mon = (ha.events['calendar.familie'] ?? []).filter((e) => e.start.startsWith('2026-11-16'))
  ok(mon.length === 1 && !/Chili/.test(mon[0].summary), `Familienkalender Montag weiter richtig (${mon.map((e) => e.summary).join(', ')})`)
  ok(!errors.length, `keine Fehler in der Konsole ${errors.join(' | ')}`)
  await browser.close()
  console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : '\nAlle Tests OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
