// Logiktest Datensicherung:  npx vite-node scripts/test-backup.ts
import { RECIPES } from '../src/data/recipes'
import { parseBackup } from '../src/backup'
import { LEGACY_KEYS, STATE_KEYS, sanitize } from '../src/store'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const throws = (fn: () => unknown) => { try { fn(); return false } catch { return true } }

const rid = RECIPES[0].id
const state = {
  plan: { '2026-11-16': { recipeId: rid, servings: 2 } },
  pantry: [],
  weighIns: [{ date: '2026-11-10', weight: 91.2 }],
  lastBackup: '2026-11-01',
}

// Hülle: Round Trip
const wrapped = JSON.stringify({ app: 'yami', version: 1, exportedAt: new Date().toISOString(), state })
const a = parseBackup(wrapped)
ok(a.plan['2026-11-16']?.recipeId === rid, 'Hülle: Plan bleibt erhalten')
ok(!('weighIns' in a), 'Hülle: alte Messungen (Wiegen gibt es nicht mehr) werden beim Laden verworfen')
ok(a.lastBackup === '2026-11-01', 'Hülle: lastBackup bleibt erhalten')
ok(a.defaultServings === 2 && Array.isArray(a.rejects), 'Hülle: fehlende Felder bekommen Startwerte')

// Prep-Tage: gültige bleiben, ungültige (Samstag, kaputtes Datum) fliegen raus
const pd = parseBackup(JSON.stringify({ app: 'yami', version: 1, state: { ...state, prepDays: { '2026-11-16': '2026-11-16', '2026-11-23': '2026-11-28', '2026-11-30': 'x' } } }))
ok(pd.prepDays['2026-11-14'] === '2026-11-16' && Object.keys(pd.prepDays).length === 1, 'Hülle: prepDays bleiben erhalten (alte Montags-Woche → Samstag davor), ungültige werden verworfen')
ok(Object.keys(a.prepDays).length === 0, 'Hülle: ohne prepDays leer')

// nackter Stand
const b = parseBackup(JSON.stringify(state))
ok(b.plan['2026-11-16']?.recipeId === rid, 'nackter Stand: Plan wird gelesen')

// Müll und falsche App
ok(throws(() => parseBackup('kein json {')), 'kein JSON wird abgelehnt')
ok(throws(() => parseBackup('[1,2,3]')), 'Array wird abgelehnt')
ok(throws(() => parseBackup('null')), 'null wird abgelehnt')
ok(throws(() => parseBackup('{"foo":1}')), 'Objekt ohne Yami-Daten wird abgelehnt')
ok(throws(() => parseBackup(JSON.stringify({ app: 'andere', version: 1, state }))), 'falsche App wird abgelehnt')
ok(throws(() => parseBackup(JSON.stringify({ app: 'yami', version: 1 }))), 'Hülle ohne state wird abgelehnt')
ok(throws(() => parseBackup(JSON.stringify({ app: 'yami', version: 99, state }))), 'neuere Version wird abgelehnt')
try {
  parseBackup('kein json {')
} catch (e) {
  ok(e instanceof Error && /[äöüß]|Datei/.test(e.message), 'Fehlermeldung ist deutsch')
}

// Wochenvorschlag: alte Sicherung ohne wishLog/swaps lädt mit Startwerten; kaputte Einträge fallen weg
ok(Array.isArray(a.wishLog) && a.wishLog.length === 0 && Array.isArray(a.swaps) && a.swaps.length === 0, 'Hülle: alte Sicherung ohne Wochenvorschlag-Felder bekommt leere Listen')
{
  const w = sanitize({
    wishLog: [null, { week: 'x', wish: {} }, { week: '2026-11-14', wish: { cuisines: ['it', 'xx'], kinds: ['pasta', 'kaputt'] } }],
    swaps: [null, { day: '2026-11-16', id: rid }, { day: '2026-11-16', id: rid }, { day: 'x', id: rid }],
  })
  ok(w.wishLog.length === 1 && w.wishLog[0].wish.cuisines.join() === 'it' && w.wishLog[0].wish.kinds.join() === 'pasta', 'Wunsch-Verlauf: kaputte Einträge/Werte verworfen')
  ok(w.swaps.length === 1, 'Tausch-Verlauf: kaputte und doppelte Einträge verworfen')
  const many = sanitize({ wishLog: Array.from({ length: 40 }, (_, i) => ({ week: `2026-01-${String(i % 28 + 1).padStart(2, '0')}`, wish: { cuisines: [], kinds: [] } })).concat(Array.from({ length: 30 }, (_, i) => ({ week: `2027-01-${String(i + 1).padStart(2, '0')}`, wish: { cuisines: [], kinds: [] } }))) })
  ok(many.wishLog.length <= 26, 'Wunsch-Verlauf: höchstens 26')
}

// sanitize: null-Felder und unbekannte Rezepte
const s = sanitize({ plan: null, breakfast: { '2026-11-16': { recipeId: 'gibt-es-nicht', servings: 1 } }, lastBackup: 'kaputt' })
ok(Object.keys(s.plan).length === 0, 'plan: null wird verworfen (leerer Plan)')
ok(Object.keys(s.breakfast).length === 0, 'unbekanntes Rezept wird aus dem Frühstück entfernt')
ok(s.lastBackup === undefined, 'ungültiges lastBackup-Datum wird verworfen')

const s2 = sanitize({ plan: { '2026-11-16': { recipeId: rid, servings: 2 }, '2026-11-17': { recipeId: 'gibt-es-nicht', servings: 2 } } })
ok(Object.keys(s2.plan).length === 1 && s2.plan['2026-11-16'] !== undefined, 'unbekanntes Rezept im Plan wird entfernt, bekanntes bleibt')

// Regression: kaputte Einzelwerte (Hand-Bearbeitung, beschädigte Datei) dürfen die App nicht bei jedem Start abstürzen lassen
{
  const lot = { id: 'a', name: 'Zwiebel', amount: 3, unit: 'Stk', expires: '2026-12-01' }
  const j = sanitize({
    plan: { '2026-11-10': { recipeId: rid, status: 'cooked', consumed: [null, lot] }, '2026-11-11': { recipeId: rid, servings: 3, status: 'foo' } },
    pantry: [null, lot, { ...lot, id: undefined, amount: '2' }, { name: 'Ei', amount: 2, unit: 'Stk' }, { ...lot, amount: NaN }],
    weighIns: [null, { date: 'x', weight: 90 }, { date: '2026-11-09', weight: 91, fat: 'viel' }, { date: '2026-11-02', weight: 92 }],
    rejects: [null, 5, { id: rid, date: '2026-11-01' }],
    ratings: { '2026-11-10': 'up', '2026-11-11': 'super' },
    bought: { '2026-11-09': { Zwiebel: null, Sahne: { lotId: 'x', amount: 200 } } },
    checked: { '2026-11-09': null },
    profile: { weightKg: 90, age: 'vierzig' },
    defaultServings: 0,
  })
  ok(j.pantry.length === 2 && j.pantry.every((l) => typeof l.amount === 'number' && l.amount > 0 && !!l.id), 'Vorrat: kaputte Posten verworfen, Menge als Text umgewandelt, fehlende Id ergänzt')
  ok(j.plan['2026-11-10'].servings === 2 && j.plan['2026-11-10'].consumed!.length === 1, 'Plan: fehlende Portionen = Standard, kaputte „entnommen“-Einträge verworfen')
  ok(j.plan['2026-11-11'].servings === 3 && j.plan['2026-11-11'].status === undefined, 'Plan: unbekannter Status verworfen')
  ok(j.rejects.length === 1 && Object.keys(j.ratings).join() === `2026-11-10:${rid}`, 'Wischen/Bewertungen: kaputte verworfen, alte Bewertung dem geplanten Gericht zugeordnet')
  ok(Object.keys(j.bought['2026-11-09']).join() === 'Sahne' && Array.isArray(j.checked['2026-11-09']), 'Einkäufe/Haken: kaputte verworfen')
  ok(LEGACY_KEYS.every((k) => !(k in j)), 'altes Profil/Messungen werden verworfen, ohne Absturz')
  ok(j.defaultServings === 2, 'Standard-Portionen 0 → 2')
}

// Alter Stand mit Kalorienziel & Wiegen (vor „Gusto“): lädt, frühere Felder sind weg, alles andere bleibt
{
  const old = {
    app: 'yami', version: 1,
    state: {
      ...state,
      profile: { sex: 'm', age: 40, heightCm: 180, weightKg: 92, activity: 1.3, deficit: 500, lunchKcal: 600, goalWeight: 85 },
      adjustDecidedAt: 3, profileCreated: '2026-10-01',
      snacks: [{ date: '2026-11-10', name: 'Bienenstich (selbstgebacken)', kcal: 320, protein: 6, recipeId: 'bienenstich' }],
      onboarding: 'done',
    },
  }
  const o = parseBackup(JSON.stringify(old))
  ok(o.plan['2026-11-16']?.recipeId === rid && o.onboarding === 'done', 'alte Sicherung (yami): Plan & Status bleiben')
  ok(LEGACY_KEYS.every((k) => !(k in o)), 'alte Sicherung: profile, weighIns, adjustDecidedAt, profileCreated verworfen')
  ok(o.snacks.length === 1 && o.snacks[0].recipeId === 'bienenstich' && !('kcal' in o.snacks[0]), 'alte Sicherung: Gegessenes bleibt fürs Lernen, ohne kcal')
  ok(LEGACY_KEYS.every((k) => !STATE_KEYS.includes(k)), 'frühere Felder zählen nicht als Stand-Schlüssel')
  const g = parseBackup(JSON.stringify({ ...old, app: 'gusto' }))
  ok(g.plan['2026-11-16']?.recipeId === rid, 'Sicherung mit Kennung „gusto“ wird auch gelesen')
  ok(throws(() => parseBackup(JSON.stringify({ ...old, app: 'andere-app' }))), 'fremde Kennung → Fehlermeldung')
  const st = sanitize({ profile: { age: 'x' }, weighIns: 'kaputt', snacks: [{ date: '2026-11-10', name: 'x', kcal: 'viel' }] })
  ok(!('profile' in st) && st.snacks.length === 1, 'kaputte alte Felder → kein Absturz')
}

if (fails) {
  console.log(`\n${fails} Test(s) fehlgeschlagen`)
  process.exit(1)
}
console.log('\nAlle Tests OK')
