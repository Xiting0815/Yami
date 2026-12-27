// Tests: Familien-Abgleich über eine HA-To-do-Liste – zwei simulierte Geräte (Toni, Kim) mit Attrappen-HA
//   npx vite-node scripts/test-sync.ts
import { RECIPES, RECIPE_BY_ID, registerCustom } from '../src/data/recipes'
import { type AppState, newHa, sanitize } from '../src/store'
import { type HaApi, type RemoteTodo } from '../src/haSync'
import { HaError } from '../src/homeassistant'
import { CHUNK, PREFIX, applyRound, encodeDoc, extract, familySync, hashOf, hashText, leaseDecision, parseRemote, plannedBy, syncRound, syncStatusText } from '../src/sync'
import { haRound } from '../src/haRun'
import { PHOTO_LIST, pushFewPhotos, readPhotos, syncPhotos } from '../src/photoSync'
import { settleDue } from '../src/app/upkeep'
import { cookDue, allNeedsOf, entryRecipe } from '../src/kitchen'
import { withSides } from '../src/app/actions/recipes'
import type { CustomRecipe, SideRecipe } from '../src/types'
import { buildModel, dishValue, householdPreference, portionFactor } from '../src/learning'
import { backupBody, parseBackup } from '../src/backup'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── Attrappe: HA mit To-do-Listen (Sync-Liste, Google Tasks „Einkaufen“) und Kalendern ─────
type Todo = RemoteTodo & { description: string }
class FakeHa {
  lists: Record<string, Todo[]> = {}
  events: Record<string, { uid: string; summary: string; start: string }[]> = {}
  next = 1
  /** gelesene Listen (wie oft) */
  reads: Record<string, number> = {}
  /** gibt es in HA nicht */
  missing = new Set<string>()
  offline = false
  calls = 0
  get items(): Todo[] { return (this.lists['todo.yami_sync'] ??= []) }
  set items(v: Todo[]) { this.lists['todo.yami_sync'] = v }
  api(): HaApi {
    const self = this
    const list = (e: unknown) => (self.lists[String(e ?? 'todo.yami_sync')] ??= [])
    return {
      async command<T>(msg: Record<string, unknown>): Promise<T> {
        if (self.offline) throw new HaError('network', 'offline')
        if (msg.type === 'todo/item/list') {
          if (self.missing.has(String(msg.entity_id))) throw new HaError('failed', 'Entity not found')
          self.reads[String(msg.entity_id)] = (self.reads[String(msg.entity_id)] ?? 0) + 1
        }
        if (msg.type === 'todo/item/list') return { items: list(msg.entity_id).map((i) => ({ ...i })) } as T
        if (msg.type === 'calendar/event/delete') {
          const cal = (self.events[String(msg.entity_id)] ??= [])
          self.events[String(msg.entity_id)] = cal.filter((e) => e.uid !== msg.uid)
          self.calls++
          return null as T
        }
        throw new HaError('unsupported', 'x')
      },
      async callService(domain: string, service: string, data: Record<string, unknown> = {}, target?: Record<string, unknown>) {
        if (self.offline) throw new HaError('network', 'offline')
        self.calls++
        const entity = String(target?.entity_id ?? 'todo.yami_sync')
        if (self.missing.has(entity)) throw new HaError('failed', 'Entity not found')
        if (domain === 'calendar' && service === 'create_event') {
          ;(self.events[entity] ??= []).push({ uid: 'e' + self.next++, summary: String(data.summary), start: String(data.start_date_time).replace(' ', 'T') })
          return null
        }
        if (domain !== 'todo') throw new HaError('failed', 'x')
        const items = list(entity)
        if (service === 'add_item') items.push({ uid: 'u' + self.next++, summary: String(data.item), status: 'needs_action', description: String(data.description ?? '') })
        else if (service === 'update_item') {
          const it = items.find((i) => i.uid === data.item)
          if (!it) throw new HaError('failed', 'not found')
          if (data.description !== undefined) it.description = String(data.description)
          if (data.rename !== undefined) it.summary = String(data.rename)
          if (data.status !== undefined) it.status = data.status as Todo['status']
        } else if (service === 'remove_item') self.lists[entity] = items.filter((i) => ![data.item].flat().includes(i.uid))
        return null
      },
      async subscribe(msg: Record<string, unknown>, cb: (e: unknown) => void) {
        if (msg.type === 'calendar/event/subscribe') {
          const evs = (self.events[String(msg.entity_id)] ??= []).map((e) => ({ ...e }))
          setTimeout(() => cb({ events: evs }), 0)
        }
        return () => {}
      },
    }
  }
}

const dinners = RECIPES.filter((r) => r.meal === 'dinner' && !r.basic)
const [A, B, C, D] = dinners
const ha = (me: string) => ({ ...newHa('https://x.ui.nabu.casa', 'tok'), enabled: true, share: true, me })
const dev = (me: string, extra: Partial<AppState> = {}) => sanitize({ ...extra, ha: ha(me) })

let clock = Date.parse('2026-11-15T10:00:00')
const tick = (ms = 1000) => (clock += ms)
const TODAY = '2026-11-15'

async function sync(hass: FakeHa, s: AppState, today = TODAY): Promise<AppState> {
  tick()
  let cur = s
  const p = { api: hass.api(), getState: () => cur, setState: (fn: (x: AppState) => AppState) => { cur = fn(cur) }, now: clock }
  await pushFewPhotos(p)
  const { res } = await familySync(hass.api(), 'todo.yami_sync', cur, s.ha!.me!, new Date(clock), today)
  cur = applyRound(cur, res).state
  await syncPhotos(p)
  return cur
}

// ───── 1) Erstes Gerät, dann Beitritt ─────
const hass = new FakeHa()
let toni = dev('Toni', {
  plan: { '2026-11-16': { recipeId: A.id, servings: 2 }, '2026-11-19': { recipeId: B.id, servings: 2 } },
  pantry: [{ id: 'l1', name: 'Zwiebel', amount: 5, unit: 'Stk', expires: '2026-12-30' }, { id: 'l2', name: 'Ei', amount: 10, unit: 'Stk', expires: '2026-12-30' }],
  onboarding: 'done',
})
toni = await sync(hass, toni)
ok(hass.items.some((i) => i.summary === PREFIX + 'kitchen'), 'Toni: Küchen-Dokument angelegt')
ok(toni.sync?.joined === true && Object.keys(toni.sync.base).length > 0, 'Toni: Abgleich-Stand gespeichert')
let kim = dev('Kim', { plan: { '2026-11-19': { recipeId: C.id, servings: 2 } }, onboardingListSeen: false })
ok(!kim.onboarding, 'Kim frisch: Start-Checkliste läuft')
kim = await sync(hass, kim)
ok(kim.plan['2026-11-16']?.recipeId === A.id && kim.pantry.length === 2, 'Kim: übernimmt Plan und Vorrat des Haushalts')
ok(kim.plan['2026-11-19']?.recipeId === B.id, 'Kim: beim Beitritt gewinnt der Haushalt (ihr alter Do-Eintrag überschreibt nichts)')
ok(kim.onboarding === 'done', 'Kim: Beitritt → keine Start-Checkliste')
ok(kim.sync!.notices.length === 0, 'Beitritt: keine Hinweise-Flut')
toni = await sync(hass, toni)
ok(toni.plan['2026-11-19']?.recipeId === B.id, 'Toni: Do bleibt sein Gericht')
ok(syncStatusText(toni.sync, 'Toni', clock + 61_000).includes('mit Kim') && syncStatusText(toni.sync, 'Toni', clock + 61_000).includes('vor 1 Min.'), `Status: ${syncStatusText(toni.sync, 'Toni', clock + 61_000)}`)

// ───── 2) Kim plant Dienstag → Toni sieht „von Kim“ ─────
kim = { ...kim, plan: { ...kim.plan, '2026-11-17': { recipeId: C.id, servings: 2 } } }
kim = await sync(hass, kim)
toni = await sync(hass, toni)
ok(toni.plan['2026-11-17']?.recipeId === C.id, 'Toni: sieht Kims Dienstag')
ok(plannedBy(toni, '2026-11-17') === 'Kim' && plannedBy(toni, '2026-11-16') === undefined, 'Toni: Dienstag „von Kim“, eigener Montag ohne Marker')
ok(plannedBy(kim, '2026-11-17') === undefined, 'Kim: ihr eigener Eintrag ohne Marker')
ok(toni.sync!.notices.some((n) => n.text === `Kim hat Dienstag geplant: ${C.title}`), 'Toni: Hinweis „Kim hat Dienstag geplant“')

// ───── 3) Gleichzeitig geändert → letzte Änderung gewinnt + Hinweis mit Rückgängig ─────
toni = { ...toni, plan: { ...toni.plan, '2026-11-16': { recipeId: B.id, servings: 2 } } }
tick()
kim = { ...kim, plan: { ...kim.plan, '2026-11-16': { recipeId: D.id, servings: 2 } } }
toni = await sync(hass, toni) // Toni zuerst (älter gestempelt? nein: Stempel beim Abgleich) …
tick(5000)
kim = await sync(hass, kim) // … Kim danach → ihre Änderung ist die spätere
toni = await sync(hass, toni)
ok(toni.plan['2026-11-16']?.recipeId === D.id && kim.plan['2026-11-16']?.recipeId === D.id, 'Konflikt: beide haben Kims spätere Änderung')
const note = toni.sync!.notices.find((n) => n.text.startsWith('Kim hat Montag geändert'))
ok(!!note && note.text === `Kim hat Montag geändert: ${B.title} → ${D.title}` && (note.undo?.value as { recipeId: string }).recipeId === B.id, `Toni: Hinweis „${note?.text}“ mit Rückgängig`)
// Rückgängig = Toni setzt seinen Wert wieder → gewinnt
toni = { ...toni, plan: { ...toni.plan, '2026-11-16': note!.undo!.value as AppState['plan'][string] } }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
ok(kim.plan['2026-11-16']?.recipeId === B.id, 'Rückgängig: Tonis Gericht wieder bei beiden')
ok(kim.sync!.notices.some((n) => n.text.startsWith('Toni hat Montag geändert')), 'Kim: bekommt ihrerseits den Hinweis')

// ───── 4) Löschen wandert mit (Grabstein) ─────
const { ['2026-11-19']: _gone, ...rest } = toni.plan
toni = { ...toni, plan: rest }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
ok(!kim.plan['2026-11-19'], 'Grabstein: Toni leert Donnerstag → bei Kim auch leer')
ok(toni.sync!.base['plan:2026-11-19']?.d === 1, 'Grabstein im Abgleich-Stand')
kim = await sync(hass, kim)
ok(!kim.plan['2026-11-19'], 'Grabstein: kommt nicht zurück')
// nach 31 Tagen vergessen
{
  const saved = clock
  clock += 31 * 86400_000
  toni = await sync(hass, toni)
  ok(!toni.sync!.base['plan:2026-11-19'], 'Grabstein nach 30 Tagen vergessen')
  clock = saved + 10_000
}

// ───── 5) Vorrat: beide nehmen etwas (verschiedene Posten) ─────
toni = { ...toni, pantry: toni.pantry.map((l) => (l.id === 'l1' ? { ...l, amount: 4 } : l)) }
kim = { ...kim, pantry: kim.pantry.map((l) => (l.id === 'l2' ? { ...l, amount: 7 } : l)) }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
toni = await sync(hass, toni)
const amt = (s: AppState, id: string) => s.pantry.find((l) => l.id === id)?.amount
ok(amt(toni, 'l1') === 4 && amt(toni, 'l2') === 7 && amt(kim, 'l1') === 4 && amt(kim, 'l2') === 7, 'Vorrat: Entnahmen an verschiedenen Posten kommen beide an')
// gleicher Posten: letzte Änderung gewinnt (bekannte Grenze)
toni = { ...toni, pantry: toni.pantry.map((l) => (l.id === 'l2' ? { ...l, amount: 6 } : l)) }
kim = { ...kim, pantry: kim.pantry.map((l) => (l.id === 'l2' ? { ...l, amount: 5 } : l)) }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
toni = await sync(hass, toni)
ok(amt(toni, 'l2') === 5 && amt(kim, 'l2') === 5, 'Vorrat: gleicher Posten → letzte Änderung gewinnt (beide gleich)')
// Posten verbraucht/entfernt
kim = { ...kim, pantry: kim.pantry.filter((l) => l.id !== 'l1') }
kim = await sync(hass, kim)
toni = await sync(hass, toni)
ok(!toni.pantry.some((l) => l.id === 'l1'), 'Vorrat: entfernter Posten verschwindet auch bei Toni')

// ───── 6) Einkaufsliste: beide haken ab ─────
const W = '2026-11-16'
toni = { ...toni, checked: { [W]: ['Zwiebel'] } }
kim = { ...kim, checked: { [W]: ['Tomate'] }, custom: { [W]: [{ id: 'c1', name: 'Klopapier', cat: 'vorrat' }] } }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
toni = await sync(hass, toni)
ok([...toni.checked[W]].sort().join() === 'Tomate,Zwiebel' && [...kim.checked[W]].sort().join() === 'Tomate,Zwiebel', 'Einkauf: Häkchen beider Geräte bei beiden')
ok(toni.custom[W]?.[0]?.name === 'Klopapier', 'Einkauf: eigener Artikel von Kim bei Toni')
ok(toni.sync!.notices.some((n) => n.text === 'Kim hat 1 Artikel auf der Einkaufsliste abgehakt'), 'Hinweis: Kim hat abgehakt')
toni = { ...toni, checked: { [W]: ['Zwiebel'] } }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
ok(kim.checked[W]?.join() === 'Zwiebel', 'Einkauf: Häkchen wieder entfernt → auch bei Kim')

// ───── 7) Gekocht nur einmal abgezogen ─────
{
  const r = A
  const day = '2026-11-20'
  const next = '2026-11-21'
  const lots = allNeedsOf(r, 2).map((n, i) => ({ id: 'k' + i, name: n.name, amount: n.amount * 3, unit: 'x', expires: '2027-06-01' }))
  const h2 = new FakeHa()
  let m = dev('Toni', { plan: { [day]: { recipeId: r.id, servings: 2 } }, pantry: lots, onboarding: 'done' })
  m = await sync(h2, m, day)
  let l = dev('Kim')
  l = await sync(h2, l, day)
  ok(l.pantry.length === lots.length, 'Kochen: Kim hat denselben Vorrat')
  // lokaler Tageswechsel: mit Familien-Abgleich zieht useUpkeep Abendessen NICHT ab
  const local = settleDue(m, next)
  ok(local.plan[day]?.status === undefined && local.pantry === m.pantry, 'Kochen: lokaler Tageswechsel zieht mit Familien-Abgleich nicht ab')
  const solo = settleDue({ ...m, ha: undefined }, next)
  ok(solo.plan[day]?.status === 'cooked', 'Kochen: ohne Familien-Abgleich wie bisher sofort abgezogen')
  const expected = cookDue({ [day]: { recipeId: r.id, servings: 2 } }, lots, next).pantry
  const sum = (s: { pantry: { amount: number }[] }) => Math.round(s.pantry.reduce((a, x) => a + x.amount, 0) * 1000) / 1000
  // nacheinander: Toni zieht ab, Kim liest „gekocht“
  m = await sync(h2, m, next)
  ok(m.plan[day]?.status === 'cooked' && sum(m) === sum({ pantry: expected }), 'Kochen: Toni zieht beim Abgleich einmal ab')
  l = await sync(h2, l, next)
  ok(l.plan[day]?.status === 'cooked' && sum(l) === sum({ pantry: expected }), 'Kochen: Kim übernimmt „gekocht“ und zieht NICHT noch einmal ab')
  m = await sync(h2, m, next)
  ok(sum(m) === sum({ pantry: expected }), 'Kochen: nach erneutem Abgleich weiter nur einmal abgezogen')

  // gleichzeitig: beide lesen denselben Stand, bevor einer schreibt
  const h3 = new FakeHa()
  let m3 = dev('Toni', { plan: { [day]: { recipeId: r.id, servings: 2 } }, pantry: lots, onboarding: 'done' })
  m3 = await sync(h3, m3, day)
  let l3 = await sync(h3, dev('Kim'), day)
  tick()
  const todos = (await h3.api().command<{ items: RemoteTodo[] }>({ type: 'todo/item/list' })).items
  const rm = syncRound({ state: m3, todos, now: clock, today: next, me: 'Toni' })
  const rl = syncRound({ state: l3, todos, now: clock + 3, today: next, me: 'Kim' })
  // Toni schreibt zuerst, dann Kim (auf die alten uids – beide aktualisieren denselben Eintrag)
  const { runOps } = await import('../src/sync')
  await runOps(h3.api(), 'todo.yami_sync', rm.ops)
  await runOps(h3.api(), 'todo.yami_sync', rl.ops)
  m3 = applyRound(m3, rm).state
  l3 = applyRound(l3, rl).state
  m3 = await sync(h3, m3, next)
  l3 = await sync(h3, l3, next)
  ok(sum(m3) === sum({ pantry: expected }) && sum(l3) === sum({ pantry: expected }), 'Kochen gleichzeitig: beide rechnen vom selben Stand → trotzdem nur einmal abgezogen')
  ok(hashOf(m3.pantry) === hashOf(l3.pantry) && m3.plan[day]?.status === 'cooked', 'Kochen gleichzeitig: beide Geräte gleich')
  // „Fertig gekocht“ auf Kims Gerät (heute) → Toni zieht morgen nicht nochmal ab
  const today2 = '2026-11-22'
  const lotsB = allNeedsOf(B, 2).map((n, i) => ({ id: 'b' + i, name: n.name, amount: n.amount * 2, unit: 'x', expires: '2027-06-01' }))
  l3 = { ...l3, pantry: [...l3.pantry, ...lotsB] }
  l3 = await sync(h3, l3, today2)
  m3 = await sync(h3, m3, today2)
  const { cookNow } = await import('../src/kitchen')
  const c = cookNow(l3.plan, l3.pantry, today2, { recipeId: B.id, servings: 2 })
  l3 = { ...l3, plan: c.plan, pantry: c.pantry }
  const after = sum(l3)
  l3 = await sync(h3, l3, today2)
  m3 = await sync(h3, m3, '2026-11-23')
  l3 = await sync(h3, l3, '2026-11-23')
  ok(sum(m3) === after && sum(l3) === after, 'Fertig gekocht bei Kim → Toni zieht am nächsten Tag nicht nochmal ab')
}

// ───── 8) Bewertungen pro Person, gemeinsame Vorliebe ─────
toni = { ...toni, ratings: { ...toni.ratings, '2026-11-16': 'up' }, rejects: [...toni.rejects, { id: C.id, date: TODAY }] }
kim = { ...kim, ratings: { ...kim.ratings, '2026-11-16': 'down' }, portionFeedback: { '2026-11-14': -1, '2026-11-15': -1 } }
toni = await sync(hass, toni)
kim = await sync(hass, kim)
toni = await sync(hass, toni)
ok(toni.ratings['2026-11-16'] === 'up' && toni.sync!.household.Kim?.ratings['2026-11-16'] === 'down', 'Bewertung: Tonis eigene bleibt, Kims steht unter Kim')
ok(kim.ratings['2026-11-16'] === 'down' && kim.sync!.household.Toni?.ratings['2026-11-16'] === 'up', 'Bewertung: bei Kim umgekehrt')
ok(kim.sync!.household.Toni?.rejects.some((r) => r.id === C.id) && !kim.rejects.some((r) => r.id === C.id), 'Weggewischt: pro Person')
ok(hass.items.some((i) => i.summary === PREFIX + 'person:Kim') && hass.items.some((i) => i.summary === PREFIX + 'person:Toni'), 'Personen-Dokumente für Toni und Kim')
ok(portionFactor([toni.portionFeedback, toni.sync!.household.Kim.portionFeedback], TODAY) > 1, 'Portionen: Kims „zu wenig“ zählt für den gemeinsamen Faktor')
{
  const R = dinners[10]
  const base = { plan: {}, breakfast: {}, breakfastPicks: {}, today: TODAY }
  const days = ['2026-11-01', '2026-11-05', '2026-11-09', '2026-11-12']
  const plan = Object.fromEntries(days.map((d) => [d, { recipeId: R.id, servings: 2, status: 'cooked' as const }]))
  const like = Object.fromEntries(days.map((d) => [d, 'up' as const]))
  const hate = Object.fromEntries(days.map((d) => [d, 'down' as const]))
  const mm = buildModel({ ...base, plan, rejects: [], ratings: like })
  const ll = buildModel({ ...base, plan, rejects: [], ratings: like })
  const lh = buildModel({ ...base, plan, rejects: [], ratings: hate })
  const both = householdPreference(mm, [{ name: 'Kim', model: ll }], R)
  ok(both.reason === '❤️ mögt ihr beide', `gemeinsam: „${both.reason}“`)
  const mixed = householdPreference(mm, [{ name: 'Kim', model: lh }], R)
  const solo = householdPreference(mm, [], R)
  ok(mixed.score < solo.score - 2 && mixed.reason === undefined, `gemeinsam: Kim mag es nicht → deutlich weiter hinten (${solo.score.toFixed(1)} → ${mixed.score.toFixed(1)}), keine Begründung`)
  const neutral = buildModel({ ...base, plan: {}, rejects: [], ratings: {} })
  const kimLikes = householdPreference(neutral, [{ name: 'Kim', model: ll }], R)
  ok(kimLikes.reason === '👍 Kim mag das' && kimLikes.score > 0, 'gemeinsam: „👍 Kim mag das“')
}

// ───── 9) Große Daten: in Teile zerlegt ─────
{
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(250_000)
  const rec = { id: 'my-test', title: 'Omas Rouladen', meal: 'dinner', cuisine: 'de', type: 'haupt', time: 90, servings: 2, ingredients: [{ name: 'Zwiebel', amount: 2, unit: 'Stk' }], steps: ['kochen'], image: img, created: TODAY }
  toni = sanitize({ ...toni, customRecipes: [rec] })
  ok(toni.customRecipes.length === 1, 'eigenes Rezept mit großem Foto angelegt')
  toni = await sync(hass, toni)
  const fotos = () => hass.lists[PHOTO_LIST] ?? []
  ok(fotos().length >= 3 && fotos().every((p) => p.description.length <= CHUNK + 40), `Foto in ${fotos().length} Teile zerlegt (je ≤ ~90 KB)`)
  ok(hass.items.find((i) => i.summary === PREFIX + 'rezept:my-test')!.description.length < 1000 && !JSON.stringify(hass.items).includes('data:image'), 'im Rezept steht nur der Verweis')
  kim = await sync(hass, kim)
  ok(kim.customRecipes[0]?.image === img, 'Kim: Rezept mit Foto vollständig angekommen')
  kim = { ...kim, plan: { ...kim.plan, '2026-11-24': { recipeId: 'my-test', servings: 2 } } }
  kim = await sync(hass, kim)
  toni = await sync(hass, toni)
  ok(toni.plan['2026-11-24']?.recipeId === 'my-test', 'eigenes Rezept geplant → bei Toni')
  // halb geschrieben (ein Teil fehlt) → überspringen, nichts löschen, nur das Fehlende nachliefern
  const uids = fotos().map((i) => i.uid)
  hass.lists[PHOTO_LIST] = fotos().filter((i) => !i.summary.endsWith('#1'))
  ok(!readPhotos(fotos()).size, 'unvollständige Teile erkannt')
  const calls = hass.calls
  toni = await sync(hass, { ...toni, sync: { ...toni.sync!, photosUp: [] } })
  ok(readPhotos(fotos()).get(hashText(img)) === img && hass.calls === calls + 1 && uids.filter((u) => fotos().some((i) => i.uid === u)).length === uids.length - 1, 'abgerissener Upload: nur der fehlende Teil kommt dazu')
  const half = [...encodeDoc('rezept:my-halb', 'x'.repeat(CHUNK + 5))].slice(1).map((p) => ({ ...p, uid: 'halb', status: 'needs_action' as const }))
  hass.items = [...hass.items, ...half]
  ok(parseRemote(hass.items).partial.has('rezept:my-halb'), 'unvollständiges Dokument erkannt')
  hass.items = hass.items.filter((i) => i.uid !== 'halb')
  // Foto entfernt: wandert mit
  toni = await sync(hass, { ...toni, customRecipes: toni.customRecipes.map((x) => ({ ...x, image: undefined })) })
  kim = await sync(hass, kim)
  ok(!kim.customRecipes[0].image && !kim.customRecipes[0].photo, 'Foto entfernt: auch bei Kim weg')
}

// ───── 10) Offline, später zusammenführen ─────
{
  hass.offline = true
  kim = { ...kim, plan: { ...kim.plan, '2026-11-25': { recipeId: A.id, servings: 3 } } }
  let threw = false
  try { await sync(hass, kim) } catch (e) { threw = e instanceof HaError && e.kind === 'network' }
  ok(threw, 'offline: Abgleich meldet Netzwerkfehler, lokaler Stand bleibt')
  ok(kim.plan['2026-11-25']?.servings === 3, 'offline: Kims Eintrag bleibt lokal')
  hass.offline = false
  toni = { ...toni, plan: { ...toni.plan, '2026-11-26': { recipeId: B.id, servings: 2 } } }
  toni = await sync(hass, toni)
  kim = await sync(hass, kim)
  toni = await sync(hass, toni)
  ok(toni.plan['2026-11-25']?.servings === 3 && kim.plan['2026-11-26']?.recipeId === B.id, 'wieder online: beide Änderungen bei beiden')
}

// ───── 11) Alter Stand, Sicherung ─────
{
  const old = sanitize(JSON.parse(JSON.stringify({ plan: { '2026-11-16': { recipeId: A.id, servings: 2 } }, ha: { url: 'https://x', token: 't', enabled: true, todo: 'todo.einkaufen', calendar: 'calendar.familie', reminders: 'calendar.yami_erinnerungen', items: {}, events: {} } })))
  ok(old.ha!.syncList === 'todo.yami_sync' && /^[a-z0-9]{6,32}$/.test(old.ha!.device) && !old.ha!.share && !old.sync, 'alter Stand: Sync-Liste Standard, Gerätekennung erzeugt, Teilen aus')
  const again = sanitize(JSON.parse(JSON.stringify(old)))
  ok(again.ha!.device === old.ha!.device, 'Gerätekennung bleibt beim Neuladen')
  const s2 = sanitize(JSON.parse(JSON.stringify(toni)))
  ok(hashOf(extract(s2)) === hashOf(extract(toni)) && Object.keys(s2.sync!.base).length === Object.keys(toni.sync!.base).length, 'gespeicherter Abgleich-Stand übersteht Neuladen')
  const body = backupBody(toni)
  ok(!(body.state.ha as { token: string }).token && !('device' in (body.state.ha as object)), 'Sicherung: ohne Token und ohne Gerätekennung')
  const back = parseBackup(JSON.stringify(body))
  ok(back.plan['2026-11-16']?.recipeId === toni.plan['2026-11-16']?.recipeId && back.ha!.share === true, 'Sicherung: lädt wieder')
  const kaputt = sanitize({ sync: { base: { x: 5, 'plan:2026-11-16': { t: 'x' } }, notices: [null, 4], household: { Kim: { ratings: { a: 'up', '2026-11-01': 'meh' } } } } })
  ok(!!kaputt.sync && Object.keys(kaputt.sync.base).length === 0 && kaputt.sync.notices.length === 0 && Object.keys(kaputt.sync.household.Kim.ratings).length === 0, 'kaputter Abgleich-Stand: wird bereinigt, kein Absturz')
}

// ───── 12) Kaputte Daten von außen ─────
{
  const before = hashOf(extract(toni))
  const kitchen = hass.items.find((i) => i.summary === PREFIX + 'kitchen')!
  const good = kitchen.description
  kitchen.description = '{kaputt'
  toni = await sync(hass, toni)
  ok(hashOf(extract(toni)) === before && toni.plan['2026-11-16'], 'kaputtes JSON: Tonis Daten bleiben vollständig')
  ok(JSON.parse(hass.items.find((i) => i.summary === PREFIX + 'kitchen')!.description).items['plan:2026-11-16'], 'kaputtes JSON: mit eigenem Stand repariert')
  kitchen.description = good
  // falsche Typen in Einträgen
  const bad = JSON.parse(hass.items.find((i) => i.summary === PREFIX + 'kitchen')!.description)
  bad.items['plan:2026-11-30'] = { t: clock + 99_999, by: 'Kim', v: { recipeId: 'gibt-es-nicht', servings: 2 } }
  bad.items['lot:zz'] = { t: clock + 99_999, by: 'Kim', v: { name: 'Ei', amount: 'viel', unit: 'Stk', expires: 'morgen' } }
  bad.items['plan:2026-11-16'] = { t: 'gestern', by: 5, v: null }
  bad.items['quatsch'] = 7
  bad.items['rating:2026-11-16'] = { t: clock + 99_999, by: 'Kim', v: 'down' }
  hass.items.find((i) => i.summary === PREFIX + 'kitchen')!.description = JSON.stringify(bad)
  const mPlan16 = toni.plan['2026-11-16']?.recipeId
  toni = await sync(hass, toni)
  ok(!toni.plan['2026-11-30'] && !toni.pantry.some((l) => l.id === 'zz'), 'falsche Einträge: unbekanntes Rezept / kaputter Posten verworfen')
  ok(toni.plan['2026-11-16']?.recipeId === mPlan16, 'falsche Einträge: kaputte Metadaten ändern nichts')
  ok(dishValue(toni.ratings, '2026-11-16', toni.plan['2026-11-16']?.recipeId) === 'up', 'falsche Einträge: Bewertung im falschen Dokument wird ignoriert')
  toni = await sync(hass, toni)
  ok(!JSON.parse(hass.items.find((i) => i.summary === PREFIX + 'kitchen')!.description).items['plan:2026-11-30']?.v, 'verworfener Eintrag wird beim nächsten Abgleich gelöscht')
  // gar keine Yami-Daten / fremde Einträge in der Liste
  const r = parseRemote([{ uid: 'q', summary: 'Milch', status: 'needs_action', description: null }, { uid: 'w', summary: PREFIX + 'person:X', status: 'completed', description: '[]' }])
  ok(r.docs.size === 0 && r.broken.has('person:X'), 'fremde Einträge ignoriert, kaputtes Personen-Dokument erkannt')
  // doppelte Einträge mit gleichem Titel (beide Geräte haben gleichzeitig angelegt) → zusammengeführt
  const k = hass.items.find((i) => i.summary === PREFIX + 'kitchen')!
  const extra = JSON.parse(k.description)
  extra.items['plan:2026-11-27'] = { t: clock + 1, by: 'Kim', v: { recipeId: C.id, servings: 2 }, o: 'Kim' }
  hass.items.push({ uid: 'dup', summary: PREFIX + 'kitchen', status: 'needs_action', description: JSON.stringify(extra) })
  toni = await sync(hass, toni)
  ok(toni.plan['2026-11-27']?.recipeId === C.id && hass.items.filter((i) => i.summary === PREFIX + 'kitchen').length === 1, 'doppelte Dokumente: zusammengeführt, Duplikat entfernt')
}

// ───── 13) Schreibstab: Kim plant Mittwoch → Google Tasks + Kalender genau einmal ─────
{
  const h5 = new FakeHa()
  const api = h5.api()
  const day0 = '2026-11-16' // Montag
  let t = Date.parse(day0 + 'T09:00:00')
  const devices: Record<string, AppState> = {
    // Einkäufe Mo („Heute noch“) und Mi freigegeben → gehen an Google Tasks (Entwürfe nicht, siehe test-trips)
    Toni: dev('Toni', { onboarding: 'done', plan: { '2026-11-17': { recipeId: A.id, servings: 2 } }, trips: { '2026-11-16': { released: 1 }, '2026-11-18': { released: 1 } } }),
    Kim: dev('Kim'),
  }
  const run = async (who: string, plus = 1000) => {
    t += plus
    let r
    for (let i = 0; i < 3; i++) {
      r = await haRound({ api, getState: () => devices[who], setState: (fn) => (devices[who] = fn(devices[who])), onBought: () => {}, now: new Date(t) })
      if (!r.again) break
      t += 1000
    }
    return r!
  }
  const r1 = await run('Toni')
  ok(r1.wrote && h5.events['calendar.familie']?.length === 1, 'Stab: Toni übernimmt und pflegt Kalender (Dienstag)')
  const shop = () => (h5.lists['todo.einkaufen'] ?? []).filter((i) => i.status === 'needs_action')
  const toniItems = shop().length
  ok(toniItems > 0, `Stab: Tonis Einkaufsliste in Google Tasks (${toniItems} Artikel)`)
  await run('Kim')
  ok(devices.Kim.plan['2026-11-17']?.recipeId === A.id, 'Kim: hat Tonis Dienstag')
  // Kim plant Mittwoch (Toni hält den Stab noch → Kim schreibt nicht)
  devices.Kim = { ...devices.Kim, plan: { ...devices.Kim.plan, '2026-11-18': { recipeId: C.id, servings: 2 } } }
  const rl = await run('Kim', 10_000)
  ok(!rl.wrote, 'Stab bei Toni: Kims Gerät schreibt nicht gleichzeitig in Google Tasks/Kalender')
  // Toni öffnet die App → zieht Kims Mittwoch und pflegt Liste + Kalender im selben Lauf
  const rm = await run('Toni', 10_000)
  const wed = (h5.events['calendar.familie'] ?? []).filter((e) => e.start.startsWith('2026-11-18'))
  ok(rm.wrote && wed.length === 1 && wed[0].summary === `🍽️ ${C.title}`, `Toni öffnet: Mittwoch „${C.title}“ genau einmal im Kalender`)
  const need = new Set(allNeedsOf(C, 2).map((n) => n.name))
  ok(shop().some((i) => [...need].some((n) => i.summary.startsWith(n))) && shop().length > toniItems, `Toni öffnet: Zutaten für Mittwoch in Google Tasks (${shop().length} Artikel)`)
  // Stab läuft ab (Toni 10 Min. weg) → Kim plant Donnerstag und schreibt selbst, mit den geerbten Zuordnungen
  devices.Kim = { ...devices.Kim, plan: { ...devices.Kim.plan, '2026-11-19': { recipeId: D.id, servings: 2 } } }
  const rl2 = await run('Kim', 10 * 60_000)
  ok(rl2.wrote && (h5.events['calendar.familie'] ?? []).filter((e) => e.start.startsWith('2026-11-19')).length === 1, 'Stab abgelaufen: Kim übernimmt, Donnerstag sofort im Kalender')
  ok(JSON.stringify(devices.Kim.ha!.items) !== '{}' && Object.keys(devices.Kim.ha!.events).some((k) => k === 'dinner:2026-11-18'), 'Kim erbt die Zuordnungen (Liste + Kalender)')
  // viele weitere Läufe auf beiden Geräten → keine Duplikate
  for (let i = 0; i < 4; i++) {
    await run('Toni', 20_000)
    await run('Kim', 20_000)
  }
  await run('Toni', 10 * 60_000)
  await run('Kim', 10 * 60_000)
  await run('Toni', 10_000)
  const evs = h5.events['calendar.familie'] ?? []
  const perDay = new Map<string, number>()
  for (const e of evs) perDay.set(e.start.slice(0, 10), (perDay.get(e.start.slice(0, 10)) ?? 0) + 1)
  ok([...perDay.values()].every((n) => n === 1) && perDay.size === 3, `keine doppelten Kalendertermine (${[...perDay].map(([d, n]) => `${d}×${n}`).join(', ')})`)
  // je Einkauf (Zusatz „(heute)“, „(Mi)“ …) jeder Artikel höchstens einmal
  const names = shop().map((i) => i.summary.split(' – ')[0] + (i.summary.match(/\(([^)]+)\)$/)?.[1] ?? ''))
  ok(names.length === new Set(names).size, `keine doppelten Artikel in Google Tasks (${names.length})`)
  ok(h5.items.filter((i) => i.summary === PREFIX + 'main').length === 1, 'nur ein Schreibstab-Eintrag')
  // Fehler vom 25.11.: zweites Gerät (MacBook) OHNE „Familie teilen“ mit altem Plan → schreibt nichts mehr
  {
    const cal = () => h5.events['calendar.familie'] ?? []
    const before = JSON.stringify(cal())
    const shopBefore = JSON.stringify(h5.lists['todo.einkaufen'])
    let mac = sanitize({ onboarding: 'done', plan: { '2026-11-17': { recipeId: B.id, servings: 2 }, '2026-11-18': { recipeId: B.id, servings: 2 } }, trips: { '2026-11-16': { released: 1 } }, ha: { ...newHa('https://x.ui.nabu.casa', 'tok'), enabled: true } })
    const rmac = await haRound({ api, getState: () => mac, setState: (fn) => (mac = fn(mac)), onBought: () => {}, now: new Date(t + 1000) })
    ok(!rmac.wrote && JSON.stringify(cal()) === before && JSON.stringify(h5.lists['todo.einkaufen']) === shopBefore, 'MacBook ohne „Familie teilen“: Kalender und Google Tasks unberührt')
    ok(!!mac.ha!.otherShare, 'MacBook: Hinweis „auf einem anderen Gerät ist Familie teilen aktiv“')
    // ein fremder Schreiber (alter Stand) hat trotzdem Termine ersetzt → der Stab-Halter repariert beim nächsten Lauf
    const wedEv = cal().find((e) => e.start.startsWith('2026-11-18'))!
    h5.events['calendar.familie'] = [...cal().filter((e) => e !== wedEv), { uid: 'foreign', summary: `🍽️ ${B.title}`, start: '2026-11-18T18:30:00' }]
    await run('Toni', 10 * 60_000)
    await run('Kim', 10_000)
    const wed2 = cal().filter((e) => e.start.startsWith('2026-11-18'))
    ok(wed2.length === 1 && wed2[0].summary === wedEv.summary && wed2[0].uid !== 'foreign', `Stab-Halter repariert den Kalender ohne lokale Änderung (Mittwoch wieder „${C.title}“)`)
  }
  // beide übernehmen gleichzeitig → genau einer schreibt
  const h6 = new FakeHa()
  const api6 = h6.api()
  let a6 = dev('Toni', { onboarding: 'done', plan: { '2026-11-18': { recipeId: B.id, servings: 2 } } })
  let b6 = dev('Kim')
  const now6 = Date.parse('2026-11-16T09:00:00')
  const step = async (s: AppState, t6: number) => {
    let cur = s
    const r = await haRound({ api: api6, getState: () => cur, setState: (fn) => (cur = fn(cur)), onBought: () => {}, now: new Date(t6) })
    return { s: cur, r }
  }
  ;({ s: a6 } = await step(a6, now6))
  ;({ s: b6 } = await step(b6, now6 + 1))
  const x = await step(a6, now6 + 2000)
  const y = await step(b6, now6 + 2001)
  ok([x.r.wrote, y.r.wrote].filter(Boolean).length === 1, 'gleichzeitig übernommen: genau ein Gerät schreibt')
  ok((h6.events['calendar.familie'] ?? []).length === 1, 'gleichzeitig: Termin genau einmal')
  // leaseDecision direkt
  const rem = parseRemote([{ uid: 'm', summary: PREFIX + 'main', status: 'needs_action', description: JSON.stringify({ device: 'x', person: 'Kim', t: 1, until: 100 }) }])
  ok(leaseDecision(rem, 'y', 50).holder === false && leaseDecision(rem, 'y', 50).claim === false, 'Stab gültig: anderes Gerät wartet')
  ok(leaseDecision(rem, 'y', 101).claim === true && leaseDecision(rem, 'x', 60).holder === true && leaseDecision(rem, 'x', 60).renew, 'Stab abgelaufen → übernehmen; eigener Stab → verlängern')
}

// ───── 13b) Erinnerungen pro Person – unabhängig vom Schreibstab ─────
{
  const h7 = new FakeHa()
  const api = h7.api()
  let t = Date.parse('2026-11-16T09:00:00') // Montag
  const devs: Record<string, AppState> = {
    // Toni: bereitet heute (Mo) sein Frühstück vor → „Meal-Prep heute“ 18:00 (persönlich); Ei läuft morgen ab → „Läuft morgen ab“ (geteilt)
    Toni: dev('Toni', { onboarding: 'done', breakfastPicks: { '2026-11-16': ['oats-apfel-zimt', 'eiermuffins-schinken'] }, prepDays: { '2026-11-16': '2026-11-16' }, pantry: [{ id: 'ex1', name: 'Ei', amount: 4, unit: 'Stk', expires: '2026-11-17' }] }),
    Kim: dev('Kim'),
  }
  const run = async (who: string, plus = 1000) => {
    t += plus
    for (let i = 0; i < 3; i++) {
      const r = await haRound({ api, getState: () => devs[who], setState: (fn) => (devs[who] = fn(devs[who])), onBought: () => {}, now: new Date(t) })
      if (!r.again) return r
      t += 1000
    }
  }
  const rem = () => h7.events['calendar.yami_erinnerungen'] ?? []
  await run('Toni')
  await run('Kim', 10 * 60_000) // Stab abgelaufen → Kim hält ihn jetzt
  ok(devs.Kim.sync?.main?.person === 'Kim', 'Erinnerungen: Kim hält den Schreibstab')
  await run('Toni', 30_000) // Toni gleicht ab, ohne Stab
  const weigh = rem().filter((e) => e.summary.includes('Meal-Prep'))
  const exp = rem().filter((e) => e.summary.includes('Läuft morgen ab'))
  ok(weigh.length === 1, 'Erinnerungen: Tonis „Meal-Prep heute“ genau einmal (auch ohne Stab angelegt)')
  ok(exp.length === 1, 'Erinnerungen: „Läuft morgen ab“ (geteilter Vorrat) genau einmal')
  ok(Object.keys(devs.Kim.ha!.events).every((k) => !k.startsWith('rem:Toni:')) && Object.keys(devs.Toni.ha!.events).some((k) => k.startsWith('rem:Toni:prep:')), 'Erinnerungen: Tonis Zuordnung nur bei Toni (nicht im Stab, nicht bei Kim)')
  ok(!Object.keys(devs.Kim.ha!.events).some((k) => k.startsWith('rem:Kim:')), 'Erinnerungen: Kim ohne Profil/Frühstück legt keine persönlichen an')
  for (let i = 0; i < 4; i++) {
    await run('Kim', 20_000)
    await run('Toni', 20_000)
  }
  ok(rem().filter((e) => e.uid === weigh[0].uid).length === 1 && rem().filter((e) => e.summary.includes('Meal-Prep')).length === 1, 'Kim mit Stab entfernt oder ersetzt Tonis Erinnerung nie')
  ok(rem().length === 2, `keine doppelten Erinnerungen (${rem().length})`)
  // Stab wechselt mehrfach – Ablauf-Erinnerung bleibt einmalig (Zuordnung im Stab)
  await run('Toni', 10 * 60_000)
  await run('Kim', 10 * 60_000)
  await run('Toni', 10 * 60_000)
  ok(rem().filter((e) => e.summary.includes('Läuft morgen ab')).length === 1 && rem().filter((e) => e.summary.includes('Meal-Prep')).length === 1, 'Stabwechsel: weiterhin jede Erinnerung genau einmal')
}

// ───── 13c) Einkäufe: Freigabe, „Habe ich“, Einkaufstag wandern mit (Toni gibt frei, Kim prüft gleichzeitig) ─────
{
  toni = await sync(hass, toni)
  kim = await sync(hass, kim)
  toni = { ...toni, trips: { ...toni.trips, '2026-11-21': { ...toni.trips['2026-11-21'], released: clock, sent: ['Zwiebel'] } }, shopDay: 5 }
  kim = { ...kim, trips: { ...kim.trips, '2026-11-21': { ...kim.trips['2026-11-21'], answers: { Knoblauch: 'have' } } } }
  toni = await sync(hass, toni)
  kim = await sync(hass, kim)
  toni = await sync(hass, toni)
  const both = (s: AppState) => !!s.trips['2026-11-21']?.released && s.trips['2026-11-21'].answers?.Knoblauch === 'have' && s.shopDay === 5
  ok(both(toni) && both(kim), 'Einkauf: Tonis Freigabe + Kims „Habe ich“ + Einkaufstag auf beiden Geräten')
  ok(kim.sync!.notices.some((n) => /Toni hat den Einkauf Sa 21\.11\. freigegeben/.test(n.text)), 'Kim sieht: „Toni hat den Einkauf Sa 21.11. freigegeben“')
  // Freigabe zurückgenommen → auf beiden Geräten Entwurf, Antworten bleiben
  kim = { ...kim, trips: { '2026-11-21': { answers: kim.trips['2026-11-21'].answers } } }
  kim = await sync(hass, kim)
  toni = await sync(hass, toni)
  ok(!toni.trips['2026-11-21']?.released && toni.trips['2026-11-21']?.answers?.Knoblauch === 'have', 'Freigabe zurückgenommen: Toni wieder Entwurf, „Habe ich“ bleibt')
  // abgehakt auf einem Einkauf (Schlüssel trip:<Tag>) wandert wie bisher
  toni = { ...toni, bought: { ...toni.bought, 'trip:2026-11-21': { Zwiebel: { lotId: 'zz', amount: 10, at: '2026-11-21' } } } }
  toni = await sync(hass, toni)
  kim = await sync(hass, kim)
  ok(kim.bought['trip:2026-11-21']?.Zwiebel?.at === '2026-11-21', 'gekauft auf Einkauf Sa 21.11. (mit Abhak-Tag) bei Kim')
}

// ───── 14) Ruhe: ohne Änderungen wird nichts geschrieben ─────
{
  toni = await sync(hass, toni)
  kim = await sync(hass, kim)
  toni = await sync(hass, toni)
  const before = hass.calls
  toni = await sync(hass, toni)
  kim = await sync(hass, kim)
  ok(hass.calls === before, `ohne Änderungen: keine Schreibzugriffe (${hass.calls - before})`)
  ok(hashOf(extract(toni)) === hashOf(extract(kim)) || (() => { const a = extract(toni), b = extract(kim); const diff = Object.keys({ ...a, ...b }).filter((k) => !k.startsWith('rating') && !k.startsWith('reject') && !k.startsWith('pf') && !k.startsWith('bake') && hashOf(a[k]) !== hashOf(b[k])); console.log('  Unterschiede:', diff.slice(0, 5)); return diff.length === 0 })(), 'beide Geräte haben dieselben geteilten Daten')
}

// ───── 15) Während des Abgleichs lokal geändert → nicht überschreiben ─────
{
  const todos = (await hass.api().command<{ items: RemoteTodo[] }>({ type: 'todo/item/list' })).items
  const res = syncRound({ state: toni, todos, now: tick(), today: TODAY, me: 'Toni' })
  const edited = { ...toni, plan: { ...toni.plan, '2026-11-28': { recipeId: D.id, servings: 2 } } }
  const ap = applyRound(edited, res)
  ok(ap.stale && ap.state.plan['2026-11-28']?.recipeId === D.id, 'Änderung während des Abgleichs bleibt erhalten (neuer Abgleich folgt)')
}

// ───── Frühstück: Bewertung/Sättigung nach dem Vorbereiten – eigenes Personen-Dokument, nicht Haushalts-Abendessen ─────
{
  const h = new FakeHa()
  const key = '2026-11-15:linsen-ei-salat'
  let phone = dev('Toni', { onboarding: 'done', bfRatings: { [key]: 'up' }, bfSatiety: { [key]: -1 }, bfPreps: [{ week: '2026-11-16', recipeId: 'linsen-ei-salat', date: '2026-11-15', portions: 4, lotId: 'jar1', days: ['2026-11-16'], consumed: [] }] })
  phone = await sync(h, phone)
  const doc = h.items.find((i) => i.summary === PREFIX + 'person:Toni')
  ok(!!doc && doc.description.includes(`bfr:${key}`) && doc.description.includes(`bfs:${key}`), 'Frühstück: Bewertung & Sättigung im eigenen Personen-Dokument')
  ok(!h.items.some((i) => i.summary === PREFIX + 'kitchen' && (i.description.includes('bfr:') || i.description.includes('bfPreps'))), 'Frühstück: nichts davon im geteilten Küchen-Dokument')
  let mac = dev('Toni', { onboarding: 'done' })
  mac = await sync(h, mac)
  ok(mac.bfRatings[key] === 'up' && mac.bfSatiety[key] === -1, 'Frühstück: zweites Gerät derselben Person übernimmt Bewertung & Sättigung')
  ok(mac.bfPreps.length === 0, 'Frühstück: Vorbereitungen bleiben persönlich auf dem Gerät')
  let wife = dev('Kim', { onboarding: 'done' })
  wife = await sync(h, wife)
  ok(Object.keys(wife.bfRatings).length === 0 && Object.keys(wife.ratings).length === 0, 'Frühstück: Kim bekommt keine Frühstücks-Bewertung als eigene/Haushalts-Bewertung')
}

// ───── Wochenvorschlag: Wünsche und Tausch → Personen-Dokument, nie `kitchen` ─────
{
  const h = new FakeHa()
  const wish = { week: '2026-11-14', wish: { cuisines: ['it' as const, 'us' as const], kinds: ['pasta' as const] }, off: { cuisines: ['de' as const], kinds: [] } }
  let phone = dev('Toni', { onboarding: 'done', wishLog: [wish], swaps: [{ day: '2026-11-17', id: RECIPES[0].id }] })
  const keys = Object.keys(extract(phone))
  ok(keys.includes('wish:2026-11-14') && keys.some((k) => k.startsWith('swap:2026-11-17|')), 'Wochenvorschlag: Wunsch/Tausch werden extrahiert')
  phone = await sync(h, phone)
  const doc = h.items.find((i) => i.summary === PREFIX + 'person:Toni')
  const kitchen = h.items.filter((i) => i.summary.startsWith(PREFIX + 'kitchen'))
  ok(!!doc && doc.description.includes('wish:2026-11-14') && doc.description.includes('swap:2026-11-17|'), 'Wochenvorschlag: Wunsch/Tausch stehen im Personen-Dokument')
  ok(kitchen.every((i) => !i.description.includes('wish:') && !i.description.includes('swap:')), 'Wochenvorschlag: nichts davon im Haushalts-Dokument kitchen')
  let mac = dev('Toni', { onboarding: 'done' })
  mac = await sync(h, mac)
  ok(mac.wishLog.length === 1 && mac.wishLog[0].wish.cuisines.join() === 'it,us' && mac.wishLog[0].off?.cuisines.join() === 'de' && mac.swaps.length === 1, 'Wochenvorschlag: zweites Gerät derselben Person übernimmt Wünsche & Tausch')
  let wife = dev('Kim', { onboarding: 'done' })
  wife = await sync(h, wife)
  ok(wife.wishLog.length === 0 && wife.swaps.length === 0 && wife.sync!.household.Toni?.wishLog.length === 1, 'Wochenvorschlag: bei Kim nur unter Toni im Haushalt, nicht als eigene')
}

// ───── Frühstück vorschlagen: Wünsche und Tausch → Personen-Dokument, nie `kitchen` ─────
{
  const h = new FakeHa()
  let phone = dev('Toni', { onboarding: 'done', bfWishLog: [{ week: '2026-11-14', on: ['ei'], off: ['suess'] }], bfSwaps: [{ day: '2026-11-15', id: 'oats-beeren' }] })
  phone = await sync(h, phone)
  const doc = h.items.find((i) => i.summary === PREFIX + 'person:Toni')
  const kitchen = h.items.filter((i) => i.summary.startsWith(PREFIX + 'kitchen'))
  ok(!!doc && doc.description.includes('bwish:2026-11-14') && doc.description.includes('bswap:2026-11-15|oats-beeren'), 'Frühstück vorschlagen: Wunsch/Tausch im Personen-Dokument')
  ok(kitchen.every((i) => !i.description.includes('bwish:') && !i.description.includes('bswap:')), 'Frühstück vorschlagen: nichts davon im Haushalts-Dokument kitchen')
  let mac = dev('Toni', { onboarding: 'done' })
  mac = await sync(h, mac)
  ok(mac.bfWishLog.length === 1 && mac.bfWishLog[0].on.join() === 'ei' && mac.bfWishLog[0].off.join() === 'suess' && mac.bfSwaps.length === 1, 'Frühstück vorschlagen: zweites Gerät derselben Person übernimmt Wünsche & Tausch')
  let wife = dev('Kim', { onboarding: 'done' })
  wife = await sync(h, wife)
  ok(wife.bfWishLog.length === 0 && wife.bfSwaps.length === 0 && wife.sync!.household.Toni?.bfWishLog.length === 1, 'Frühstück vorschlagen: bei Kim nur unter Toni im Haushalt, nicht als eigene')
}

// ───── Gelernte Gewichte („1 Stk Drachenfrucht ≈ 350 g“) → Dokument `zutaten`, gelten für alle Geräte ─────
{
  const h = new FakeHa()
  const drachen = { name: 'Drachenfrucht', cat: 'gemuese' as const, kcal: 60, protein: 1, unit: 'g' }
  const rezept = {
    id: 'my-gew', title: 'Obstteller', meal: 'dinner' as const, cuisine: 'de' as const, type: 'haupt' as const, time: 10, servings: 2, created: '2026-11-10',
    ingredients: [{ name: 'Drachenfrucht', amount: 2, unit: 'Stk' }], steps: ['Schneiden.'],
  }
  const need = () => allNeedsOf(RECIPE_BY_ID['my-gew'], 2).find((n) => n.name === 'Drachenfrucht')?.amount
  let m = dev('Toni', { onboarding: 'done', customIngredients: [drachen], customRecipes: [rezept], learnedPieceGrams: { Drachenfrucht: { Stk: 350 } } })
  m = await sync(h, m)
  ok(!!h.items.find((i) => i.summary === PREFIX + 'zutaten')?.description.includes('pw:Stk|Drachenfrucht'), 'Gewicht: steht im Dokument zutaten')
  let l = dev('Kim', { onboarding: 'done' })
  l = await sync(h, l)
  ok(l.learnedPieceGrams.Drachenfrucht?.Stk === 350 && need() === 700, 'Gewicht: kommt bei Kim an, Einkauf rechnet 2 Stk → 700 g')
  l = await sync(h, { ...l, learnedPieceGrams: { Drachenfrucht: { Stk: 400, Pck: 800 } } })
  m = await sync(h, m)
  ok(m.learnedPieceGrams.Drachenfrucht.Stk === 400 && m.learnedPieceGrams.Drachenfrucht.Pck === 800 && need() === 800, 'Gewicht: Kims spätere Änderung gilt auch bei Toni')
  m = await sync(h, { ...m, learnedPieceGrams: {} })
  l = await sync(h, l)
  ok(Object.keys(l.learnedPieceGrams).length === 0 && need() === undefined, 'Gewicht: entfernt → auch bei Kim weg und abgemeldet')
  const doc = h.items.find((i) => i.summary === PREFIX + 'zutaten')!
  const body = JSON.parse(doc.description)
  body.items['pw:Stk|Drachenfrucht'] = { t: clock + 500, by: 'Toni', v: 99999 }
  doc.description = JSON.stringify(body)
  l = await sync(h, l)
  ok(Object.keys(l.learnedPieceGrams).length === 0, 'Gewicht: unsinniger Wert von außen wird verworfen')
}

// ───── Eigene Beilagen und Beilagen-Einteilung ─────
{
  const DAY = '2026-11-20'
  const GANS = 'weihnachtsgans'
  const side: SideRecipe = { id: 'eigen-s1', title: 'Omas Knödel', dativ: 'Omas Knödeln', slot: 'saettigung', icon: '🥔', servings: 2, lead: 30, ingredients: [{ name: 'Ei', amount: 2, unit: 'Stk' }], steps: [{ text: 'Formen.' }] }
  const recipe: CustomRecipe = {
    id: 'my-s1', title: 'Braten', meal: 'dinner', cuisine: 'de', type: 'haupt', time: 60, servings: 2, created: '2026-11-01',
    ingredients: [{ name: 'Schweineschnitzel', amount: 2, unit: 'Stk' }, { name: 'Zwiebel', amount: 1, unit: 'Stk' }], steps: ['Braten.', 'Zwiebel schmoren.'],
    sideMarks: [{ slot: 'saettigung', label: 'Zwiebel', parts: [{ name: 'Zwiebel' }], steps: [1] }],
  }
  const h = new FakeHa()
  // das Rezept kennen beide schon, eingeteilt wird die Beilage erst jetzt
  let m = await sync(h, dev('Toni', { onboarding: 'done', customRecipes: [{ ...recipe, sideMarks: undefined }] }))
  let l = await sync(h, dev('Kim', { onboarding: 'done' }))
  const isRecipes = (i: Todo) => i.summary.startsWith(PREFIX + 'rezept:') || i.summary === PREFIX + 'zutaten'
  const old = h.items.filter(isRecipes).map((i) => ({ ...i }))
  const order = syncRound({ state: dev('Toni', { customRecipes: [recipe], plan: { [DAY]: { recipeId: 'my-s1', servings: 2 } } }), todos: [], now: clock, today: TODAY, me: 'Toni' }).ops.map((o) => (o.op === 'add' ? o.summary : ''))
  ok(order.indexOf(PREFIX + 'rezept:my-s1') >= 0 && order.indexOf(PREFIX + 'rezept:my-s1') < order.indexOf(PREFIX + 'kitchen'), 'Rezepte werden vor dem Plan geschrieben')
  m = await sync(h, { ...m, customSides: [side], customRecipes: [recipe], plan: { [DAY]: { recipeId: GANS, servings: 2, sides: { saettigung: side.id } }, '2026-11-21': { recipeId: 'my-s1', servings: 2, sides: { saettigung: side.id } } } })
  // Kim liest einen neuen Plan, aber noch die alten Rezepte
  const fresh = h.items.filter(isRecipes).map((i) => ({ ...i }))
  h.items = [...h.items.filter((i) => !isRecipes(i)), ...old]
  l = await sync(h, l)
  ok(!l.customSides.length && l.plan[DAY]?.sides?.saettigung === side.id && entryRecipe(l.plan[DAY]!) === RECIPE_BY_ID[GANS], 'Plan zuerst: Wahl bleibt stehen, gerechnet wird das Original')
  l = await sync(h, l)
  h.items = [...h.items.filter((i) => !isRecipes(i)), ...fresh]
  l = await sync(h, l)
  ok(l.customSides[0]?.title === 'Omas Knödel' && entryRecipe(l.plan[DAY]!).ingredients.some((i) => i.name === 'Ei'), 'Beilage kommt nach: Wahl gilt')
  ok(l.customRecipes[0]?.sideMarks?.[0].label === 'Zwiebel' && l.plan['2026-11-21']?.sides?.saettigung === side.id, 'Einteilung im eigenen Rezept kommt an')
  m = await sync(h, m)
  ok(m.plan[DAY]?.sides?.saettigung === side.id && m.plan['2026-11-21']?.sides?.saettigung === side.id && m.customSides.length === 1, 'bei Toni geht dabei nichts verloren')
  // Kim löscht die Beilage
  l = await sync(h, { ...l, ...withSides(l, { save: [], drop: [side.id] }) })
  m = await sync(h, m)
  ok(!m.customSides.length && !m.plan[DAY]?.sides && m.customRecipes[0].sideMarks?.length === 1, 'gelöscht: auch bei Toni weg, Gericht mit Original-Beilage')
  registerCustom([], [], {}, [])
}

// ───── Rezepte einzeln: abgerissener Upload, Umstieg vom alten Sammel-Dokument ─────
{
  registerCustom([], [], {}, [])
  const rec = (n: number): CustomRecipe => ({ id: `my-u${n}`, title: `Import ${n}`, meal: 'dinner', cuisine: 'de', type: 'haupt', time: 30, servings: 2, ingredients: [{ name: 'Zwiebel', amount: 1, unit: 'Stk' }], steps: ['Kochen.'], image: 'data:image/jpeg;base64,' + String(n).repeat(60_000), created: '2026-11-15' })
  const recs = [1, 2, 3, 4, 5].map(rec)
  const docs = (h: FakeHa) => h.items.filter((i) => i.summary.startsWith(PREFIX + 'rezept:')).length
  const old = (h: FakeHa) => h.items.filter((i) => i.summary.startsWith(PREFIX + 'recipes')).length
  /** Abgleich, der nach `steps` Schreibschritten abreißt; `closed`: App dabei geschlossen, es zählt nur, was vorher übernommen war */
  const cut = async (h: FakeHa, s: AppState, steps: number) => {
    tick()
    const api = h.api()
    let n = 0
    let kept = s
    const { error } = await familySync({ ...api, callService: async (...a: Parameters<HaApi['callService']>) => { if (++n > steps) throw new HaError('network', 'weg'); return api.callService(...a) } } as HaApi, 'todo.yami_sync', s, s.ha!.me!, new Date(clock), TODAY, { onMerged: (res) => { ok(n === 0, 'übernommen wird vor dem ersten Schreiben'); kept = applyRound(s, res).state } })
    ok(!!error, `${s.ha!.me}: Upload nach ${steps} Schritten abgerissen`)
    return kept
  }
  {
    const h = new FakeHa()
    let m = await cut(h, dev('Toni', { customRecipes: recs, onboarding: 'done' }), 5)
    const there = docs(h)
    let l = await sync(h, dev('Kim', { onboarding: 'done' }))
    ok(there > 0 && there < 5 && l.customRecipes.length === there, `Kim sieht die ${there} fertigen Rezepte trotz abgerissenem Upload`)
    m = await sync(h, m)
    l = await sync(h, l)
    ok(l.customRecipes.length === 5 && m.customRecipes.length === 5, 'danach haben beide alle 5')
    const before = h.calls
    m = await sync(h, { ...m, customRecipes: m.customRecipes.map((r) => (r.id === 'my-u1' ? { ...r, title: 'Neu benannt' } : r)) })
    ok(h.calls - before === 1, 'ein Rezept geändert → genau ein Schreibschritt')
    // Kim hat viel hochzuladen und schließt die App dabei: Tonis Änderung ist trotzdem gespeichert
    l = await cut(h, { ...l, customRecipes: [...l.customRecipes, rec(6), rec(7), rec(8), rec(9)] }, 1)
    ok(l.customRecipes.find((r) => r.id === 'my-u1')?.title === 'Neu benannt', 'App beim Hochladen geschlossen: Gelesenes bleibt')
    l = await sync(h, l)
    m = await sync(h, m)
    ok(m.customRecipes.length === 9, 'Kims neue Rezepte kommen bei Toni an')
    m = await sync(h, { ...m, customRecipes: m.customRecipes.filter((r) => r.id !== 'my-u2') })
    l = await sync(h, l)
    ok(l.customRecipes.length === 8 && !l.customRecipes.some((r) => r.id === 'my-u2'), 'Löschen wandert mit')
    const quiet = h.calls
    l = await sync(h, l)
    m = await sync(h, m)
    ok(h.calls === quiet, 'danach ist Ruhe: niemand schreibt mehr')
    tick(31 * 86400_000)
    m = await sync(h, m)
    ok(!h.items.some((i) => i.summary === PREFIX + 'rezept:my-u2') && docs(h) === 8, 'abgelaufener Grabstein: Eintrag entfernt')
  }
  // altes Sammel-Dokument bauen (wie Gusto bis Dez. 2026)
  const legacy = (h: FakeHa, list: CustomRecipe[], by: string, only = Infinity) => {
    const text = JSON.stringify({ v: 1, at: clock, by, items: { ...Object.fromEntries(list.map((r) => [`recipe:${r.id}`, { t: clock, by, v: r }])), 'pw:Stk|Zwiebel': { t: clock, by, v: 77 } } })
    h.items.push(...encodeDoc('recipes', text).slice(0, only).map((p, i) => ({ uid: `alt-${i}`, summary: p.summary, description: p.description, status: 'needs_action' })))
  }
  {
    const h = new FakeHa()
    let l = await sync(h, dev('Kim', { onboarding: 'done', customRecipes: [rec(6)] }))
    legacy(h, recs, 'Toni')
    l = await sync(h, l)
    ok(l.customRecipes.length === 6 && l.learnedPieceGrams.Zwiebel?.Stk === 77 && old(h) > 0, 'altes Dokument: gelesen, frisch geschrieben bleibt es noch stehen')
    tick(6 * 60_000)
    l = await sync(h, l)
    ok(old(h) === 0 && docs(h) === 6, 'altes Dokument: nach 5 Minuten entfernt, jedes Rezept steht einzeln')
    const m = await sync(h, dev('Toni', { onboarding: 'done' }))
    ok(m.customRecipes.length === 6 && m.learnedPieceGrams.Zwiebel?.Stk === 77, 'neues Gerät bekommt alles aus den einzelnen Dokumenten')
  }
  {
    // genau der Fall vom 25.12.: Kim hat 1 eigenes, Toni 5; das alte Dokument ist halb
    const h = new FakeHa()
    let l = await sync(h, dev('Kim', { onboarding: 'done', customRecipes: [rec(6)] }))
    let m = await sync(h, dev('Toni', { onboarding: 'done' }))
    m = { ...m, customRecipes: [...m.customRecipes, ...recs] }
    legacy(h, recs, 'Kim', 2)
    l = await sync(h, l)
    ok(old(h) === 2, 'halbes altes Dokument: frischer Upload wird abgewartet')
    tick(6 * 60_000)
    await sync(h, dev('Kim'))
    ok(old(h) === 2, 'ein neu beitretendes Gerät räumt nicht auf')
    l = await sync(h, l)
    ok(old(h) === 0, 'halbes altes Dokument: danach entfernt')
    m = await sync(h, m)
    l = await sync(h, l)
    ok(m.customRecipes.length === 6 && l.customRecipes.length === 6, 'beide haben alle 6 Rezepte')
  }
  {
    // Toni plant ein eigenes Rezept, das bei Kim noch nicht angekommen ist: ihr Abgleich löscht es nicht aus dem Plan
    const h = new FakeHa()
    let l = await sync(h, dev('Kim', { onboarding: 'done' }))
    let m = await sync(h, dev('Toni', { onboarding: 'done' }))
    m = await sync(h, { ...m, customRecipes: [rec(1)], plan: { '2026-11-21': { recipeId: 'my-u1', servings: 2 } } })
    const hidden = h.items.filter((i) => i.summary.startsWith(PREFIX + 'rezept:'))
    h.items = h.items.filter((i) => !hidden.includes(i))
    registerCustom([], [], {}, [])
    l = await sync(h, { ...l, plan: { ...l.plan, '2026-11-22': { recipeId: A.id, servings: 2 } } })
    ok(!l.plan['2026-11-21'] && parseRemote(h.items).docs.get('kitchen')?.['plan:2026-11-21']?.v !== undefined, 'unbekanntes geplantes Rezept bleibt im gemeinsamen Plan stehen')
    const same = await sync(h, l)
    ok(same.plan === l.plan, 'und löst keinen weiteren Abgleich aus')
    h.items.push(...hidden)
    l = await sync(h, same)
    ok(l.plan['2026-11-21']?.recipeId === 'my-u1', 'Rezept kommt nach: Gericht steht im Plan')
  }
  // ── Fotos in eigener Liste ──
  const img = (i: number | string) => 'data:image/webp;base64,' + String(i).repeat(500)
  const pic = (i: number) => ({ ...rec(i), image: img(i) })
  const find = (s: AppState, id: string) => s.customRecipes.find((r) => r.id === id)
  const lose = (s: AppState, ids?: string[]) => ({ ...s, customRecipes: s.customRecipes.map((r) => (r.image && (!ids || ids.includes(r.id)) ? { ...r, image: undefined, photo: hashText(r.image) } : r)) }) as AppState
  const edit = (s: AppState, id: string, p: Partial<CustomRecipe>) => ({ ...s, customRecipes: s.customRecipes.map((r) => (r.id === id ? { ...r, ...p } : r)) })
  const both = async (h: FakeHa, m: AppState, l: AppState): Promise<[AppState, AppState]> => { m = await sync(h, m); l = await sync(h, l); return [await sync(h, m), l] }
  {
    const h = new FakeHa()
    let m = await sync(h, dev('Toni', { onboarding: 'done', customRecipes: [pic(1), pic(2)] }))
    let l = await sync(h, dev('Kim', { onboarding: 'done' }))
    ok(find(l, 'my-u1')?.image === img(1) && find(l, 'my-u2')?.image === img(2) && !l.customRecipes.some((r) => r.photo), 'neues Gerät: Rezepte und Fotos kommen an')
    ok(!JSON.stringify(h.items).includes('data:image'), 'kein Foto in der Abgleich-Liste')
    ;[m, l] = await both(h, m, l)
    const [reads, calls] = [h.reads[PHOTO_LIST], h.calls]
    ;[m, l] = await both(h, edit(m, 'my-u1', { title: 'Neu' }), l)
    ok(find(l, 'my-u1')?.title === 'Neu' && find(l, 'my-u1')?.image === img(1) && h.reads[PHOTO_LIST] === reads && h.calls === calls + 1, 'Text geändert: ein Schreibschritt, die Fotoliste bleibt zu')

    // neues Foto: geht vor dem Rezept hinaus, ohne die Liste zu lesen
    m = await sync(h, edit(m, 'my-u1', { image: img(3) }))
    ok(h.reads[PHOTO_LIST] === reads && readPhotos(h.lists[PHOTO_LIST]).has(hashText(img(3))), 'neues Foto: hochgeladen, ohne die Liste zu lesen')
    l = await sync(h, l)
    ok(find(l, 'my-u1')?.image === img(3) && h.reads[PHOTO_LIST] === reads + 1, 'Kim liest die Liste einmal und hat das neue Foto')

    // Foto hier verloren
    let before = h.calls
    m = await sync(h, lose(m))
    ok(find(m, 'my-u1')?.image === img(3) && find(m, 'my-u2')?.image === img(2) && h.calls === before, 'verlorene Fotos kommen zurück, geschrieben wird nichts')
    m = await sync(h, edit(lose(m), 'my-u1', { title: 'Anders' }))
    l = await sync(h, l)
    ok(find(m, 'my-u1')?.image === img(3) && find(l, 'my-u1')?.title === 'Anders' && find(l, 'my-u1')?.image === img(3), 'Rezept ohne lesbares Foto geändert: bei Kim bleibt das Foto')

    // Fotoliste geleert: Gerät ohne Foto sucht höchstens stündlich, die anderen laden bei der Kontrolle wieder hoch
    h.lists[PHOTO_LIST] = []
    m = await sync(h, lose(m, ['my-u2']))
    before = h.reads[PHOTO_LIST]
    m = await sync(h, m)
    ok(find(m, 'my-u2')?.photo === hashText(img(2)) && h.reads[PHOTO_LIST] === before, 'Foto nirgends: Verweis bleibt, nicht bei jedem Lauf suchen')
    for (let i = 0; i < 96; i++) { tick(15 * 60_000); m = await sync(h, m) }
    ok(h.reads[PHOTO_LIST] - before <= 3, `Foto nirgends: an einem Tag nur ${h.reads[PHOTO_LIST] - before}-mal gesucht`)
    tick(8 * 86400_000)
    l = await sync(h, l)
    m = await sync(h, m)
    ok(find(m, 'my-u2')?.image === img(2) && find(l, 'my-u2')?.image === img(2), 'wöchentliche Kontrolle: Kim lädt wieder hoch, Toni hat das Foto')

    // Abgleich-Liste geleert
    h.items = []
    ;[m, l] = await both(h, lose(m, ['my-u2']), l)
    ok(m.customRecipes.length === 2 && l.customRecipes.length === 2 && find(m, 'my-u2')?.image === img(2) && find(l, 'my-u2')?.image === img(2), 'Abgleich-Liste geleert: nichts geht verloren')

    l = await sync(h, { ...l, customRecipes: [] })
    m = await sync(h, lose(m))
    ok(!m.customRecipes.length, 'gelöscht bleibt gelöscht, auch wenn hier das Foto fehlt')
  }
  {
    // Fotoliste fehlt in HA: alles andere läuft, der Fehler wird genannt
    const h = new FakeHa()
    h.missing.add(PHOTO_LIST)
    const m = await sync(h, dev('Toni', { onboarding: 'done', customRecipes: [pic(1)], pantry: [{ id: 'l1', name: 'Ei', amount: 2, unit: 'Stk', expires: '2026-12-30' }] }))
    const l = await sync(h, dev('Kim', { onboarding: 'done' }))
    ok(l.pantry.length === 1 && find(l, 'my-u1')?.photo === hashText(img(1)), 'ohne Fotoliste: Rezept und Vorrat kommen an')
    let cur = m
    const err = await syncPhotos({ api: h.api(), getState: () => cur, setState: (fn) => { cur = fn(cur) }, now: tick() })
    ok(!!err?.includes(PHOTO_LIST), `Fehlertext nennt die Liste: ${err}`)
    h.missing.clear()
    await sync(h, m)
    ok(find(await sync(h, l), 'my-u1')?.image === img(1), 'Liste angelegt: Foto kommt nach')
  }
  {
    // Upload der Fotos reißt ab: Geschafftes zählt, nichts doppelt
    const h = new FakeHa()
    let cur = await sync(h, dev('Toni', { onboarding: 'done' }))
    cur = { ...cur, customRecipes: [1, 2, 3, 4, 5].map(pic) }
    const api = h.api()
    let n = 0
    const weak = { ...api, callService: async (...a: Parameters<HaApi['callService']>) => { if (++n > 3) throw new HaError('network', 'weg'); return api.callService(...a) } } as HaApi
    const p = { getState: () => cur, setState: (fn: (x: AppState) => AppState) => { cur = fn(cur) } }
    let thrown = false
    await syncPhotos({ api: weak, ...p, now: tick() }).catch(() => { thrown = true })
    ok(thrown && cur.sync!.photosUp!.length === 3, 'Foto-Upload abgerissen: drei sind gemerkt')
    // Antwort von HA ging verloren: Eintrag ist da, das Gerät weiß es nicht
    h.lists[PHOTO_LIST].push({ ...h.lists[PHOTO_LIST][0], uid: 'zz' })
    cur = { ...cur, sync: { ...cur.sync!, photosUp: [] } }
    cur = await sync(h, cur)
    ok(h.lists[PHOTO_LIST].length === 5 && !h.lists[PHOTO_LIST].some((i) => i.uid === 'zz') && cur.sync!.photosUp!.length === 5, 'danach liegen alle fünf einmal in der Liste')
  }
  {
    // ── Umstieg: Geräte schreiben noch Rezepte samt Foto in `recipe:<Id>` ──
    /** Stand eines Geräts mit älterer Version: Prüfsummen über das Rezept samt Foto, eigene Dokumente in der alten Form */
    const asOld = (s: AppState): AppState => ({
      ...s,
      sync: {
        ...s.sync!, photoRefs: undefined, photosAt: undefined, photosUp: undefined, photosMiss: undefined,
        base: Object.fromEntries(Object.entries(s.sync!.base).map(([k, b]) => { const r = k.startsWith('recipe:') && !b.d ? find(s, k.slice(7)) : undefined; return [k, r ? { ...b, h: hashOf(r) } : b] })),
      },
    })
    const writeOld = (h: FakeHa, r: CustomRecipe, t: number, by: string, d?: 1) => {
      const name = `${PREFIX}recipe:${r.id}`
      h.items = h.items.filter((i) => i.summary !== name)
      h.items.push({ uid: 'o' + h.next++, summary: name, status: 'needs_action', description: JSON.stringify({ v: 1, at: t, by, items: { [`recipe:${r.id}`]: d ? { t, by, d } : { t, by, v: r } } }) })
    }
    const olds = (h: FakeHa) => h.items.filter((i) => i.summary.startsWith(PREFIX + 'recipe:')).length
    /** beide auf dem alten Stand, dieselben zwei Rezepte */
    const start = async () => {
      const h = new FakeHa()
      let m = await sync(h, dev('Toni', { onboarding: 'done', customRecipes: [pic(1), pic(2)] }))
      let l = await sync(h, dev('Kim', { onboarding: 'done' }))
      ;[m, l] = await both(h, m, l)
      h.items = h.items.filter((i) => !i.summary.startsWith(PREFIX + 'rezept:'))
      h.lists[PHOTO_LIST] = []
      for (const i of [1, 2]) writeOld(h, pic(i), m.sync!.base[`recipe:my-u${i}`].t, 'Toni')
      return { h, m: asOld(m), l: asOld(l) }
    }
    {
      const { h, m: m0, l: l0 } = await start()
      const stamps = (s: AppState) => JSON.stringify([1, 2].map((i) => s.sync!.base[`recipe:my-u${i}`]?.t))
      let m = await sync(h, m0)
      ok(stamps(m) === stamps(m0) && docs(h) === 2 && olds(h) === 2 && h.lists[PHOTO_LIST].length === 2, 'Umstieg: neue Dokumente und Fotos da, nichts gilt als geändert, die alten bleiben noch stehen')
      ok(m.customRecipes.every((r) => r.image && !r.photo), 'Umstieg: alle Fotos sind noch da')
      let l = await sync(h, l0)
      ok(stamps(l) === stamps(l0) && h.lists[PHOTO_LIST].length === 2, 'zweites Gerät steigt um: nichts doppelt')
      ;[m, l] = await both(h, m, l)
      const calls = h.calls
      ;[m, l] = await both(h, m, l)
      ok(h.calls === calls, 'danach ist Ruhe')
      tick(25 * 3600_000)
      ;[m, l] = await both(h, m, l)
      ok(olds(h) === 0 && docs(h) === 2 && m.customRecipes.length === 2 && l.customRecipes.length === 2 && l.customRecipes.every((r) => r.image), 'nach einem Tag sind die alten Dokumente weg, alle Rezepte und Fotos noch da')
      const n = await sync(h, dev('Neu', { onboarding: 'done' }))
      ok(n.customRecipes.length === 2 && n.customRecipes.every((r) => r.image), 'ein neues Gerät bekommt alles')
    }
    {
      // Toni ist umgestiegen und ändert, Kim steigt erst danach um: Tonis Änderung überlebt
      const { h, m: m0, l: l0 } = await start()
      let m = await sync(h, m0)
      m = await sync(h, edit(m, 'my-u1', { title: 'Von Toni' }))
      let l = await sync(h, edit(l0, 'my-u2', { title: 'Von Kim' }))
      m = await sync(h, m)
      ok(find(l, 'my-u1')?.title === 'Von Toni' && find(m, 'my-u2')?.title === 'Von Kim' && find(m, 'my-u2')?.image === img(2), 'Änderungen vor und nach dem Umstieg kommen beide an')
      l = await sync(h, l)
      ok(find(l, 'my-u1')?.image === img(1), '… mit Fotos')
    }
    {
      // Kim bleibt auf der alten Version und schreibt weiter in die alten Dokumente
      const { h, m: m0 } = await start()
      let m = await sync(h, m0)
      writeOld(h, { ...pic(1), title: 'Kim alt', image: img('k') }, tick(), 'Kim')
      m = await sync(h, m)
      ok(find(m, 'my-u1')?.title === 'Kim alt' && find(m, 'my-u1')?.image === img('k') && readPhotos(h.lists[PHOTO_LIST]).has(hashText(img('k'))), 'altes Gerät ändert Text und Foto: kommt an und landet in der Fotoliste')
      writeOld(h, pic(3), tick(), 'Kim')
      m = await sync(h, m)
      ok(find(m, 'my-u3')?.image === img(3) && docs(h) === 3, 'altes Gerät legt ein Rezept an: kommt an')
      writeOld(h, pic(3), tick(), 'Kim', 1)
      m = await sync(h, m)
      ok(!find(m, 'my-u3'), 'altes Gerät löscht: kommt an')
      tick(25 * 3600_000)
      m = await sync(h, m)
      ok(olds(h) === 0, 'alte Dokumente nach einem Tag weg')
      writeOld(h, { ...pic(1), title: 'Kim alt', image: img('k') }, m.sync!.base['recipe:my-u1'].t, 'Kim')
      h.items = h.items.map((i) => (i.summary.startsWith(PREFIX + 'recipe:') ? { ...i, description: i.description.replace(/"at":\d+/, `"at":${clock}`) } : i))
      const calls = h.calls
      m = await sync(h, m)
      m = await sync(h, m)
      ok(h.calls === calls && olds(h) === 1, 'altes Gerät schreibt sie wieder hin: kein Hin und Her')
      // gelöscht, dann läuft der Grabstein ab: das Rezept kommt nicht aus dem alten Dokument zurück
      m = await sync(h, { ...m, customRecipes: m.customRecipes.filter((r) => r.id !== 'my-u1') })
      tick(31 * 86400_000)
      m = await sync(h, m)
      m = await sync(h, m)
      ok(!find(m, 'my-u1') && olds(h) === 0, 'gelöschtes Rezept kommt nicht aus dem alten Dokument zurück')
    }
    {
      // Foto fehlt hier beim Umstieg: es steckt noch im alten Dokument
      const { h, m: m0 } = await start()
      let m = await sync(h, lose(m0, ['my-u1']))
      ok(find(m, 'my-u1')?.image === img(1) && h.lists[PHOTO_LIST].length === 2, 'fehlendes Foto kommt aus dem alten Dokument')
      // Fotoliste fehlt: alte Dokumente bleiben, bis die Fotos sicher liegen
      const s2 = await start()
      s2.h.missing.add(PHOTO_LIST)
      m = await sync(s2.h, s2.m)
      tick(25 * 3600_000)
      m = await sync(s2.h, m)
      ok(olds(s2.h) === 2, 'ohne Fotoliste bleiben die alten Dokumente mit den Fotos stehen')
      s2.h.missing.clear()
      m = await sync(s2.h, m)
      m = await sync(s2.h, m)
      ok(olds(s2.h) === 0 && s2.h.lists[PHOTO_LIST].length === 2 && m.customRecipes.every((r) => r.image), 'Fotoliste da: Fotos hochgeladen, dann aufgeräumt')
    }
  }
  registerCustom([], [], {}, [])
}

console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : '\nAlle Tests OK')
if (fails) process.exit(1)
