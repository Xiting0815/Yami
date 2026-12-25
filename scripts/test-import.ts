// Logiktest Rezept-Import (Teilen → Dienst → Editor):  npx vite-node scripts/test-import.ts
import { RECIPE_BY_ID, registerCustom } from '../src/data/recipes'
import { buildModel, W_IMPORTED } from '../src/learning'
import { sanitize } from '../src/store'
import { parseBackup, backupBody } from '../src/backup'
import {
  type ImportApi, type ImportJob, type KV, MAX_MISSES, applyStatus, cleanStartUrl, cleanupJobs, extractLink, fieldInput, giveUp, importInput, isPending,
  MAX_IMAGES, importErrorText, limitImages, settleSaved, updateStoredJobs, visibleJobs, SAVED_SETTLE_MS,
  jobLine, loadJobs, mapMeal, mapType, pollJob, prefillFromImport, saveJobs, scriptResponse, shareFieldValue, startAction, startImport, validServiceRecipe,
} from '../src/recipeImport'
import { importedRecipes } from '../src/recipeImport'
import { isImported } from '../src/types'
import { CONFIDENT, parseLine, toIngredients, unitWorks, weightQuestion } from '../src/customIngredients'
import { gramsOf } from '../src/data/nutrition-calc'
import { GRAMS } from '../src/data/nutrition'
import { MAX_LEARNED, learnedGramsOf, sanitizeLearnedGrams, setLearnedGrams } from '../src/data/learned-weights'
import { activeLearnedGrams, entryRecipe, needsOf, planWeek } from '../src/kitchen'
import { formatAmount } from '../src/shopping'
import { revertChange } from '../src/undo'
import type { CustomIngredient, CustomRecipe } from '../src/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── Link aus Text herauslösen ─────
ok(extractLink('Schau mal https://www.instagram.com/reel/abc123/?igsh=xy.') === 'https://www.instagram.com/reel/abc123/?igsh=xy', 'Link aus Satz, Punkt am Ende gehört nicht dazu')
ok(extractLink('(https://de.wikipedia.org/wiki/Gulasch_(Ungarn))') === 'https://de.wikipedia.org/wiki/Gulasch_(Ungarn)', 'Klammer im Link bleibt, umschließende fällt weg')
ok(extractLink('kein Link hier') === null && extractLink(undefined) === null, 'ohne Link: null')

const tiktok = importInput({ title: 'TikTok', text: 'Schaut euch dieses Video an! https://vm.tiktok.com/ZNabc/', url: '' })
ok(tiktok?.url === 'https://vm.tiktok.com/ZNabc/' && tiktok.text === '', 'Android teilt Link im Feld text → url, kurzer Rest entfällt')
const yt = importInput({ url: 'https://youtu.be/xyz', text: 'Pasta' })
ok(yt?.url === 'https://youtu.be/xyz' && yt.text === '', 'Feld url hat Vorrang')
const caption = 'Carbonara für 2\n200 g Spaghetti\n100 g Guanciale\n3 Eier\n50 g Pecorino\nhttps://www.instagram.com/p/xyz/'
const cap = importInput({ text: caption })
ok(cap?.url === 'https://www.instagram.com/p/xyz/' && cap.text === caption, 'Bildunterschrift mit Rezept: Link und Text gehen beide an den Dienst')
const plain = fieldInput('500 g Hackfleisch\n1 Zwiebel')
ok(plain?.url === '' && plain.text.includes('Hackfleisch'), 'reiner Text ohne Link')
ok(fieldInput('   ') === null, 'leer → nichts')

// Start-Parameter
ok(shareFieldValue(new URLSearchParams('title=Video&text=Guck+mal+https%3A%2F%2Fvm.tiktok.com%2FZN1%2F')) === 'https://vm.tiktok.com/ZN1/', 'Teilen: Feld bekommt den Link')
const sa = startAction('?teilen=1&text=https%3A%2F%2Fchefkoch.de%2Frezepte%2F1')
ok(sa?.kind === 'import' && sa.value === 'https://chefkoch.de/rezepte/1', 'Start ?teilen=1 → Import-Sheet mit Link')
const sb = startAction('?title=x&text=https%3A%2F%2Fa.de%2Fb')
ok(sb?.kind === 'import' && sb.value === 'https://a.de/b', 'Start ohne teilen (Chrome ersetzt die Abfrage) wird trotzdem erkannt')
const sc = startAction('?aktion=liste')
ok(sc?.kind === 'tab' && sc.tab === 'liste', 'Verknüpfung Einkaufsliste')
const sd = startAction('?aktion=import')
ok(sd?.kind === 'import' && sd.value === '', 'Verknüpfung Rezept importieren → leeres Sheet')
ok(startAction('') === null && startAction('?foo=1') === null, 'normaler Start: nichts')
ok(cleanStartUrl('https://x.github.io/Yami/?teilen=1&text=a&url=b#k') === '/Yami/#k', 'Adresse ohne Start-Parameter')
ok(cleanStartUrl('https://x.github.io/Yami/?foo=1&aktion=woche') === '/Yami/?foo=1', 'fremde Parameter bleiben')
ok(cleanStartUrl('https://x.github.io/Yami/') === null, 'nichts zu entfernen → null')

// ───── Dienst-JSON → Editor-Vorbelegung ─────
const svc = {
  title: 'Spaghetti Carbonara',
  servings: null,
  minutes: 25,
  cuisine: 'it',
  kind: 'haupt',
  ingredients: ['200 g Spaghetti', '100 g Guanciale (in Streifen)', '3 Eier', '50 g Pecorino Romano', 'Pfeffer', '1 Prise Drachenschuppenpulver'],
  steps: ['Guanciale knusprig auslassen.', 'Nudeln kochen.'],
  source_url: 'https://www.instagram.com/reel/abc/',
  source_kind: 'instagram',
  image: 'data:image/jpeg;base64,AAAA',
  notes: 'Sofort essen.',
}
const r = validServiceRecipe(svc)!
ok(!!r && r.servings === null && r.minutes === 25, 'Dienst-Rezept gültig, servings null bleibt null')
ok(validServiceRecipe({ title: '', ingredients: [], steps: [] }) === null && validServiceRecipe(null) === null, 'kaputtes Dienst-Rezept → null')
const pf = prefillFromImport(r, 2)
ok(pf.title === 'Spaghetti Carbonara' && pf.cuisine === 'it' && pf.type === 'pasta' && pf.meal === 'dinner', 'Titel, Küche, Art (Pasta aus dem Titel)')
ok(pf.servings === 2, 'keine Portionen im Original → Haushaltsgröße 2')
ok(prefillFromImport({ ...r, servings: 4 }, 2).servings === 4, 'Portionen aus dem Original bleiben')
ok(pf.time === 25 && prefillFromImport({ ...r, minutes: null }).time === 30, 'Zeit übernommen, sonst 30 Min.')
ok(pf.steps.length === 3 && pf.steps[2] === 'Hinweis: Sofort essen.' && pf.image === 'data:image/jpeg;base64,AAAA', 'Schritte, Hinweis aus dem Original als letzter Schritt, Foto übernommen')
ok(prefillFromImport({ ...r, notes: undefined }).steps.length === 2, 'ohne Hinweis keine Extra-Zeile')
ok(!pf.kindNote, 'Hauptgericht: kein Art-Hinweis')
ok(prefillFromImport({ ...r, kind: 'beilage', title: 'Kartoffelsalat' }).kindNote === 'Im Original eine Beilage – wird als Abendessen geplant. Bitte prüfen.', 'Beilage: deutlicher Hinweis im Editor')
ok(['salat', 'backen'].every((k) => !!prefillFromImport({ ...r, kind: k }).kindNote), 'Salat/Backen: Hinweis')
ok(prefillFromImport({ ...r, kind: 'dessert' }).meal === 'dessert' && !prefillFromImport({ ...r, kind: 'dessert' }).kindNote, 'Dessert wird Nachspeise, ohne Hinweis')
ok(mapMeal('haupt', 'Lotus Nachtisch mit Mascarpone und Quark') === 'dessert' && mapMeal('haupt', 'Roastbeef mit Yorkshire Pudding') === 'dinner' && mapMeal('fruehstueck', 'Chia-Pudding') === 'breakfast' && mapMeal('haupt', 'Schnitzel') === 'dinner', 'Nachspeise am Titel erkannt')
ok(pf.source.kind === 'instagram' && pf.source.url === 'https://www.instagram.com/reel/abc/', 'Quelle mit Link und Art')
const line = (t: string) => pf.lines.find((l) => l.raw.includes(t))
ok(line('Spaghetti')?.match === 'Spaghetti' && line('Spaghetti')?.amount === 200 && line('Spaghetti')?.unit === 'g', 'Zuordnung: 200 g Spaghetti erkannt')
ok(!!line('Guanciale')?.match && line('Guanciale')!.confidence >= CONFIDENT, 'Zuordnung: Guanciale (Zusatz in Klammern stört nicht)')
ok(line('Eier')?.match === 'Ei' && line('Eier')?.amount === 3 && line('Eier')?.unit === 'Stk', 'Zuordnung: 3 Eier → Ei, 3 Stk')
ok(!line('Drachenschuppen')?.match, 'Unbekannte Zutat bleibt ohne Zuordnung (im Editor markiert)')
ok(pf.lines.length === 6, 'eine Zeile je Zutat')
const textOnly = prefillFromImport({ ...r, source_url: null, source_kind: 'text' })
ok(textOnly.source.kind === 'text' && !textOnly.source.url, 'reiner Text: Quelle ohne Link')
ok(prefillFromImport({ ...r, cuisine: 'mx' }).cuisine === 'us' && prefillFromImport({ ...r, cuisine: 'xx' }).cuisine === 'de', 'fremde Küchen auf Gusto-Küchen abgebildet')
ok(prefillFromImport({ ...r, kind: 'fruehstueck', title: 'Overnight Oats' }).meal === 'breakfast', 'Frühstück → Mahlzeit Frühstück')
ok(mapType('suppe', 'Kürbissuppe') === 'suppe' && mapType('haupt', 'Rindergulasch') === 'eintopf' && mapType('haupt', 'Lasagne') === 'auflauf' && mapType('haupt', 'Schnitzel') === 'haupt', 'Art aus Dienst-Art und Titel')

// ───── Job-Polling mit gefälschtem callService ─────
ok((scriptResponse({ context: {}, response: { ok: true, id: 'a1' } }) as { id: string }).id === 'a1', 'Skript-Antwort {context, response} entpackt')

function fakeApi(answers: unknown[]): ImportApi & { calls: { service: string; data?: Record<string, unknown>; ret?: boolean }[] } {
  const calls: { service: string; data?: Record<string, unknown>; ret?: boolean }[] = []
  return {
    calls,
    async callService(_d, service, data, _t, ret) {
      calls.push({ service, data, ret })
      const a = answers.shift()
      if (a instanceof Error) throw a
      return { context: { id: 'c' }, response: a }
    },
  }
}

const t0 = 1_700_000_000_000
const api = fakeApi([
  { ok: true, id: 'job1' },
  { ok: true, id: 'job1', status: 'wartet', schritt: 'In der Warteschlange', vor_dir: 2 },
  { ok: true, id: 'job1', status: 'läuft', schritt: 'Ton anhören' },
  { ok: true, id: 'job1', status: 'läuft', schritt: 'Ton anhören' },
  new Error('Nicht verbunden'),
  { ok: false, fehler: 'Import-Dienst nicht erreichbar.' },
  { ok: true, id: 'job1', status: 'fertig', schritt: 'Fertig', recipe: svc },
])
let job = await startImport(api, { url: 'https://www.instagram.com/reel/abc/', text: '' }, t0)
ok(job.id === 'job1' && job.status === 'wartet' && job.label === 'instagram.com', 'Start: Auftrag angelegt, Anzeige mit Seite')
ok(api.calls[0].service === 'gusto_rezept_import' && api.calls[0].ret === true && api.calls[0].data?.url === 'https://www.instagram.com/reel/abc/', 'Start ruft script.gusto_rezept_import mit Antwort auf')
job = await pollJob(api, job, t0 + 5000)
ok(job.status === 'wartet' && job.ahead === 2 && jobLine(job).includes('2 Aufträge davor'), 'wartet: Anzahl davor')
job = await pollJob(api, job, t0 + 10000)
ok(job.status === 'läuft' && job.step === 'Ton anhören' && jobLine(job) === 'Rezept wird geholt … (Ton anhören)', 'läuft: Schritt angezeigt')
ok(api.calls[2].service === 'gusto_rezept_status' && api.calls[2].data?.id === 'job1', 'Abfrage über script.gusto_rezept_status mit id')
const same = await pollJob(api, job, t0 + 15000)
ok(same === job, 'gleicher Stand → derselbe Auftrag (kein unnötiges Speichern)')
job = await pollJob(api, job, t0 + 20000)
ok(job.status === 'läuft' && job.misses === 1 && isPending(job), 'Verbindungsfehler: bleibt offen, zählt Fehlversuch')
job = await pollJob(api, job, t0 + 25000)
ok(job.status === 'läuft' && job.misses === 2, '{ok:false} ohne Status: bleibt offen')
job = await pollJob(api, job, t0 + 30000)
ok(job.status === 'fertig' && job.recipe?.title === 'Spaghetti Carbonara' && !job.misses, 'fertig: Rezept übernommen, Fehlversuche zurückgesetzt')
ok(jobLine(job) === 'Rezept fertig: Spaghetti Carbonara', 'Zeile „Rezept fertig“')

const failed = applyStatus({ ...job, status: 'läuft', recipe: undefined }, { response: { ok: true, status: 'fehler', schritt: 'Seite lesen', fehler: 'Das Video ist privat oder nur mit Anmeldung sichtbar.' } }, t0)
ok(failed.status === 'fehler' && jobLine(failed).startsWith('Das Video ist privat'), 'Fehler des Dienstes wird gezeigt')
const gone = applyStatus({ ...job, status: 'läuft' }, { response: { ok: false, status: 'fehler', fehler: 'Auftrag nicht gefunden (älter als 7 Tage?).' } }, t0)
ok(gone.status === 'fehler' && gone.error?.includes('nicht gefunden'), '404 vom Dienst → Fehler')
const bad = applyStatus({ ...job, status: 'läuft' }, { response: { status: 'fertig', recipe: { title: 'x' } } }, t0)
ok(bad.status === 'fehler', 'fertig ohne brauchbares Rezept → Fehler')
ok(giveUp({ ...job, status: 'läuft', misses: MAX_MISSES }, t0).status === 'fehler' && giveUp({ ...job, status: 'läuft', misses: 3 }, t0).status === 'läuft', 'nach zu vielen Fehlversuchen aufgeben')

const apiErr = fakeApi([{ ok: false, fehler: 'Schlüssel passt nicht.' }])
let msg = ''
try { await startImport(apiErr, { url: 'https://a.de', text: '' }, t0) } catch (e) { msg = (e as Error).message }
ok(msg === 'Schlüssel passt nicht.', 'Start: Fehler des Skripts als Meldung')
const apiMissing = fakeApi([new Error('Service script.gusto_rezept_import not found')])
try { await startImport(apiMissing, { url: 'https://a.de', text: '' }, t0) } catch (e) { msg = (e as Error).message }
ok(msg.includes('Skript gusto_rezept_import'), 'Start: fehlendes HA-Skript sprechend gemeldet')
ok(importErrorText(Object.assign(new Error('Service not available'), { code: 'not_found' }), 'gusto_rezept_status').includes('Skript gusto_rezept_status'), 'Fehlercode not_found → richtiger Skriptname')
ok(importErrorText(new Error('Unknown error occurred'), 'gusto_rezept_import') === 'Unknown error occurred', '„unknown“ allein ist kein fehlendes Skript')
const apiStatusMissing = fakeApi([new Error('Service script.gusto_rezept_status not found')])
const missJob = await pollJob(apiStatusMissing, { ...job, status: 'läuft' }, t0)
ok(!!missJob.error?.includes('gusto_rezept_status') && missJob.misses === 1, 'Abfrage: fehlendes Status-Skript mit richtigem Namen')

// Aufräumen und Speicher
const DAY = 86_400_000
const jobs: ImportJob[] = [
  { id: 'a', label: '', started: t0, updated: t0, status: 'fehler', step: '', error: 'x' },
  { id: 'b', label: '', started: t0, updated: t0 + 3 * DAY, status: 'fehler', step: '', error: 'x' },
  { id: 'c', label: '', started: t0, updated: t0, status: 'fertig', step: '', recipe: r },
  { id: 'd', label: '', started: t0 - 8 * DAY, updated: t0, status: 'läuft', step: '' },
  { id: 'e', label: '', started: t0, updated: t0, status: 'läuft', step: '' },
]
const kept = cleanupJobs(jobs, t0 + 4 * DAY).map((j) => j.id)
ok(kept.join() === 'b,c,e', 'Aufräumen: alte Fehler und uralte offene fallen weg, fertige bleiben')
ok(!cleanupJobs(jobs, t0 + 8 * DAY).some((j) => j.id === 'c'), 'fertige nach 7 Tagen weg')

// Fotos: nur die neuesten fertigen behalten ihr Bild
const many: ImportJob[] = Array.from({ length: MAX_IMAGES + 2 }, (_, i) => ({ id: `f${i}`, label: '', started: t0, updated: t0 + i, status: 'fertig', step: '', recipe: r }))
const lim = limitImages(many)
ok(lim.filter((j) => j.recipe?.image).length === MAX_IMAGES && !lim[0].recipe?.image && !lim[1].recipe?.image && !!lim[6].recipe?.image, `höchstens ${MAX_IMAGES} Fotos, älteste ohne Bild`)
ok(lim.every((j) => j.recipe?.title === 'Spaghetti Carbonara'), 'Rezept bleibt, nur das Bild fällt weg')
const few = many.slice(0, 3)
ok(limitImages(few) === few, 'unter der Grenze: dieselbe Liste')

// Gespeichert → ausgeblendet; endgültig weg erst nach dem Rückgängig-Fenster; „Rückgängig“ → wieder sichtbar
const savedJob: ImportJob = { id: 's1', label: '', started: t0, updated: t0, status: 'fertig', step: '', recipe: r, savedAs: 'my-x', savedAt: t0 }
const idsWith = new Set(['my-x'])
ok(visibleJobs([savedJob], idsWith).length === 0, 'gespeichert und Rezept da → Kachel ausgeblendet')
ok(settleSaved([savedJob], idsWith, t0 + 1000)[0] === savedJob, 'im Rückgängig-Fenster bleibt der Auftrag (mit Rezept)')
ok(settleSaved([savedJob], idsWith, t0 + SAVED_SETTLE_MS).length === 0, 'nach dem Rückgängig-Fenster: Auftrag weg')
const undone = settleSaved([savedJob], new Set(), t0 + 5000)
ok(undone.length === 1 && !undone[0].savedAs && visibleJobs(undone, new Set()).length === 1 && !!undone[0].recipe, '„Rückgängig“: Rezept fehlt → Auftrag wieder sichtbar, Ergebnis erhalten')
ok(settleSaved([savedJob], new Set(), t0 + 500)[0].savedAs === 'my-x', 'direkt nach dem Speichern (Zustand noch nicht da) nicht zurücksetzen')
const plainJobs = [{ ...savedJob, savedAs: undefined, savedAt: undefined }]
ok(settleSaved(plainJobs, idsWith, t0) === plainJobs, 'ohne gespeicherte Aufträge: unverändert')
const memS: Record<string, string> = {}
const kvS: KV = { getItem: (k) => memS[k] ?? null, setItem: (k, v) => { memS[k] = v } }
saveJobs([savedJob], kvS)
ok(loadJobs(kvS)[0]?.savedAs === 'my-x' && loadJobs(kvS)[0]?.savedAt === t0, 'Markierung „gespeichert“ übersteht Neustart')
const mem: Record<string, string> = {}
const kv: KV = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v } }
saveJobs(jobs, kv)
ok(loadJobs(kv).length === 5 && loadJobs(kv)[2].recipe?.title === 'Spaghetti Carbonara', 'Aufträge überleben Neustart')
mem['gusto-imports'] = '[{"id":"x","status":"komisch","started":1},{"id":"y","status":"fertig","started":1},null,{"id":"z","status":"läuft","started":5}]'
ok(loadJobs(kv).map((j) => j.id).join() === 'z', 'kaputte Einträge verworfen')
mem['gusto-imports'] = '{kaputt'
ok(loadJobs(kv).length === 0, 'kaputter Speicher → leer')
// Zwei Fenster (Browser-Tab + PWA): Änderungen werden auf dem frischen Stand angewandt, nichts geht verloren
const memW: Record<string, string> = {}
const kvW: KV = { getItem: (k) => memW[k] ?? null, setItem: (k, v) => { memW[k] = v } }
const ja: ImportJob = { id: 'wa', label: '', started: t0, updated: t0, status: 'läuft', step: '' }
const jb: ImportJob = { id: 'wb', label: '', started: t0, updated: t0, status: 'wartet', step: '' }
const winA = updateStoredJobs((cur) => [...cur, ja], kvW).jobs // Fenster A startet einen Import
const winB = updateStoredJobs((cur) => [...cur, jb], kvW, []).jobs // Fenster B (kennt A nicht) startet einen
ok(winA.length === 1 && winB.length === 2 && loadJobs(kvW).length === 2, 'zwei Fenster: beide Aufträge bleiben')
const upd = updateStoredJobs((cur) => cur.map((x) => (x.id === 'wa' ? { ...x, status: 'fehler' as const, error: 'x' } : x)), kvW)
ok(upd.changed && loadJobs(kvW).find((x) => x.id === 'wb')?.status === 'wartet' && loadJobs(kvW).find((x) => x.id === 'wa')?.status === 'fehler', 'Änderung eines Auftrags lässt den des anderen Fensters stehen')
const same2 = updateStoredJobs((cur) => cur, kvW)
ok(!same2.changed, 'nichts geändert → nichts geschrieben')

let full = false
const kvFull: KV = { getItem: () => null, setItem: (_k, v) => { if (v.includes('base64')) { full = true; throw new Error('voll') } mem.full = v } }
saveJobs(jobs, kvFull)
ok(full && !!mem.full && !mem.full.includes('base64'), 'Speicher voll: ohne Foto gespeichert')

// ───── Speichern: Quelle am eigenen Rezept (sanitize, Backup) ─────
const base = {
  id: 'my-imp1', title: 'Spaghetti Carbonara', meal: 'dinner', cuisine: 'it', type: 'pasta', time: 25, servings: 2, created: '2026-12-20',
  ingredients: [{ name: 'Spaghetti', amount: 200, unit: 'g' }, { name: 'Ei', amount: 3, unit: 'Stk' }], steps: ['Kochen.'],
}
const withSrc = sanitize({ customRecipes: [{ ...base, source: { kind: 'instagram', url: 'https://www.instagram.com/reel/abc/' } }] })
ok(withSrc.customRecipes[0]?.source?.url === 'https://www.instagram.com/reel/abc/' && withSrc.customRecipes[0].source.kind === 'instagram', 'sanitize: Quelle bleibt')
ok(RECIPE_BY_ID['my-imp1']?.source?.kind === 'instagram', 'gebautes Rezept kennt die Quelle („Original ansehen“)')
const old = sanitize({ customRecipes: [base] })
ok(old.customRecipes.length === 1 && !('source' in old.customRecipes[0]), 'alte Daten ohne Quelle laden weiter')
const evil = sanitize({ customRecipes: [{ ...base, source: { kind: 'instagram', url: 'javascript:alert(1)' } }, { ...base, id: 'my-imp2', source: { kind: 'fax' } }] })
ok(evil.customRecipes[0]?.source?.kind === 'instagram' && !evil.customRecipes[0].source.url, 'sanitize: nur http(s)-Links')
ok(evil.customRecipes[1] && !evil.customRecipes[1].source, 'sanitize: unbekannte Art verworfen, Rezept bleibt')
const back = parseBackup(JSON.stringify(backupBody(withSrc)))
ok(back.customRecipes[0]?.source?.url === 'https://www.instagram.com/reel/abc/', 'Backup: Quelle übersteht Export → Import')
const textSrc = sanitize({ customRecipes: [{ ...base, source: { kind: 'text' } }] })
ok(textSrc.customRecipes[0]?.source?.kind === 'text' && !textSrc.customRecipes[0].source.url, 'reiner Text: Quelle ohne Link')

// ───── Lernen: gespeichertes importiertes Rezept = starkes Signal ─────
const own = { ...base, id: 'my-own1', title: 'Spaghetti selbst', source: undefined }
const imp = { ...base, id: 'my-imp1' }
const st = sanitize({ customRecipes: [own, { ...imp, source: { kind: 'web', url: 'https://chefkoch.de/x' } }] })
registerCustom(st.customIngredients, st.customRecipes)
const model = buildModel({ plan: {}, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today: '2026-12-20', customRecipes: st.customRecipes })
const sumOf = (id: string) => model.recipe.get(id)?.sum ?? 0
ok(Math.abs(sumOf('my-imp1') - W_IMPORTED) < 1e-9 && Math.abs(sumOf('my-own1') - 1) < 1e-9, 'importiert zählt wie 👍 (+2), selbst getippt wie genommen (+1)')
ok(W_IMPORTED > 1, 'importiert stärker als ein Wisch nach rechts')
const pastaFeature = [...model.feature.keys()].find((k) => k.includes('pasta'))
ok(!!pastaFeature && (model.feature.get(pastaFeature)?.sum ?? 0) >= 3 - 1e-9, 'Merkmale (Art Pasta) lernen mit')
const none = buildModel({ plan: {}, breakfast: {}, breakfastPicks: {}, rejects: [], ratings: {}, today: '2026-12-20', customRecipes: [] })
ok(none.signals === 0, 'abgebrochener Import (nichts gespeichert) zählt nicht')

// ───── Reiter „Importiert“: Filter + Reihenfolge ─────
const bake = { ...base, id: 'my-imp3', title: 'Bananenbrot', meal: 'dinner', created: '2026-12-21', source: { kind: 'tiktok' as const, url: 'https://vm.tiktok.com/x/' } }
const brk = { ...base, id: 'my-imp4', title: 'Overnight Oats', meal: 'breakfast', created: '2026-12-01', source: { kind: 'text' as const } }
const st2 = sanitize({ customRecipes: [own, { ...imp, source: { kind: 'web', url: 'https://chefkoch.de/x' } }, bake, brk] })
registerCustom(st2.customIngredients, st2.customRecipes)
ok(!isImported(st2.customRecipes[0]) && st2.customRecipes.filter(isImported).length === 3, 'isImported: nur Rezepte mit Quelle (wie das Badge)')
const imps = importedRecipes(st2.customRecipes)
ok(imps.map((r) => r.id).join() === 'my-imp3,my-imp1,my-imp4', 'Reiter: alle Arten, neueste zuerst, Eigenes fehlt')
ok(importedRecipes([own as never]).length === 0, 'ohne Import: leere Liste')
registerCustom([], [])

// ───── Stückgewichte: eingebaut ─────
const day = '2026-11-17'
const week = ['2026-11-14', '2026-11-15', '2026-11-16', day, '2026-11-18', '2026-11-19', '2026-11-20']
const recipeOf = (id: string, lines: string[]): CustomRecipe => ({
  id, title: id, meal: 'dinner', cuisine: 'de', type: 'haupt', time: 30, servings: 2, created: '2026-11-10', ingredients: toIngredients(lines.map(parseLine)), steps: ['Kochen.'],
})
const near = (a: number | null | undefined, b: number) => a != null && Math.abs(a - b) < 0.01
const needIn = (id: string, name: string) => needsOf(RECIPE_BY_ID[id], 2).find((n) => n.name === name)?.amount
const buyIn = (id: string, name: string) => planWeek({ [day]: { recipeId: id, servings: 2 } }, week, [], {}, '2026-11-14', {}, formatAmount, {}, 11).buy.find((b) => b.name === name)
const ginger = parseLine('1 Stk Ingwer')
ok(ginger.match === 'Ingwer' && ginger.unit === 'Stk' && !ginger.unitProblem && unitWorks('Ingwer', 'Stk'), '„1 Stk Ingwer“ lässt sich speichern')
sanitize({ customRecipes: [recipeOf('my-ing', ['1 Stk Ingwer', '200 g Zucchini', '2 EL Zitronensaft', '1 Dose Kokosmilch', '2 Eiweiß'])] })
ok(near(needIn('my-ing', 'Ingwer'), 30) && !!buyIn('my-ing', 'Ingwer'), 'Ingwer: 30 g im Bedarf und auf der Einkaufsliste')
ok(near(needIn('my-ing', 'Zucchini'), 0.8), '200 g Zucchini → 0,8 Stk (Gramm bei Stückware)')
ok(near(needIn('my-ing', 'Zitrone'), 2 / 3), '2 EL Zitronensaft → 2/3 Zitrone')
ok(near(needIn('my-ing', 'Kokosmilch'), 400) && near(needIn('my-ing', 'Eiklar'), 70), '1 Dose Kokosmilch → 400 ml (aus der Packung), 2 Eiweiß → 70 g')
for (const l of ['2 Lorbeerblätter', '6 Champignons', '4 Kartoffeln', '1 Bund Möhren', '1 Becher Schmand', '1 Glas Rotwein', '1 Würfel Gemüsebrühe', '2 EL Petersilie', '2 Hähnchenbrustfilet', '1 Knolle Knoblauch', '150 g Zwiebeln', '1 Pck Blätterteig'])
  ok(!!parseLine(l).match && !parseLine(l).unitProblem, `üblich: „${l}“ → ${parseLine(l).match} umrechenbar`)
ok(!unitWorks('Weizenmehl', 'Stk') && !unitWorks('Hackfleisch gemischt', 'Stk') && !unitWorks('Gemüsebrühe', 'Glas'), 'keine erfundenen Einheiten (Stk Mehl, Stk Hack, Glas Brühe)')

// ───── Stückgewichte: gelernt ─────
const drachen: CustomIngredient = { name: 'Drachenfrucht', cat: 'gemuese', kcal: 60, protein: 1, unit: 'g' }
const lr = recipeOf('my-learn', [])
lr.ingredients = [{ name: 'Drachenfrucht', amount: 2, unit: 'Stk' }, { name: 'Zucchini', amount: 1, unit: 'Pck' }]
const s0 = sanitize({ customIngredients: [drachen], customRecipes: [lr] })
ok(!unitWorks('Drachenfrucht', 'Stk') && needIn('my-learn', 'Drachenfrucht') === undefined, 'ohne Gewicht: Einheit nicht umrechenbar, fehlt im Bedarf')
const q = weightQuestion('Drachenfrucht', 'Stk')
ok(q?.unit === 'Stk' && q.measure === 'g' && q.suggestion > 0, `Frage mit Vorschlag (${q?.suggestion} ${q?.measure})`)
ok(weightQuestion('Ingwer', 'Stk') === null && weightQuestion('Drachenfrucht', 'g') === null, 'keine Frage, wo umgerechnet werden kann')
ok(weightQuestion('Weißweinessig', 'Glas')?.measure === 'ml', 'Flüssiges fragt nach ml')
const s1 = sanitize({ ...s0, learnedPieceGrams: { Drachenfrucht: { Stk: 350 }, Zucchini: { Pck: 500 } } })
ok(unitWorks('Drachenfrucht', 'Stk') && !parseLine('2 Drachenfrucht').unitProblem, 'gelernt: speicherbar, auch beim nächsten Import')
ok(near(needIn('my-learn', 'Drachenfrucht'), 700) && !!buyIn('my-learn', 'Drachenfrucht'), 'gelernt: 2 Stk → 700 g im Einkauf')
ok(near(needIn('my-learn', 'Zucchini'), 2) && near(gramsOf('Zucchini', 1, 'Pck'), 500), 'gelernt bei Stückware: 1 Pck à 500 g → 2 Stk Zucchini')
ok(RECIPE_BY_ID['my-learn'].nutrition.kcal > 200, 'Rezept wird mit dem gelernten Gewicht gebaut')
const e = { recipeId: 'my-learn', swap: { Zucchini: 'Aubergine' } }
const swapped = () => entryRecipe(e).ingredients.find((i) => i.name === 'Aubergine')?.amount
const before = swapped()
registerCustom(s1.customIngredients, s1.customRecipes, { ...s1.learnedPieceGrams, Zucchini: { Pck: 1000 } })
ok(near(before, 2) && near(swapped(), 4) && near(needIn('my-learn', 'Zucchini'), 4), 'geändertes Gewicht wirkt sofort (auch im Zwischenspeicher für Ersatz)')
registerCustom(s1.customIngredients, s1.customRecipes, {})
ok(!unitWorks('Drachenfrucht', 'Stk') && needIn('my-learn', 'Drachenfrucht') === undefined && learnedGramsOf('Drachenfrucht', 'Stk') === undefined, 'entferntes Gewicht ist wieder abgemeldet')
registerCustom([], [], { Ingwer: { Stk: 999 }, Kokosmilch: { Dose: 5 }, Zitrone: { EL: 999 } })
ok(near(gramsOf('Ingwer', 1, 'Stk'), 30) && near(gramsOf('Kokosmilch', 1, 'Dose'), 400) && activeLearnedGrams('Ingwer', 'Stk') === undefined, 'eingebaute Gewichte gehen vor')
ok(GRAMS['Ingwer'].Stk === 30, 'eingebaute Tabelle bleibt unverändert')
registerCustom([], [])

const junk = sanitizeLearnedGrams({
  Ingwer: { Stk: 0, Bund: -5, Zehe: 6000, Pck: NaN, Glas: '30', g: 5, Eimer: 100, Dose: 5000 }, Leer: {}, Liste: [1], Zahl: 5, '': { Stk: 5 }, ['x'.repeat(61)]: { Stk: 5 },
})
ok(JSON.stringify(junk) === '{"Ingwer":{"Dose":5000}}', 'sanitize: nur > 0 bis 5000, bekannte Einheiten, sinnvolle Namen')
ok(Object.keys(sanitizeLearnedGrams(Object.fromEntries(Array.from({ length: MAX_LEARNED + 50 }, (_, i) => [`Z${i}`, { Stk: 5 }])))).length === MAX_LEARNED, 'sanitize: Anzahl begrenzt')
ok(JSON.stringify(sanitizeLearnedGrams([1])) === '{}' && JSON.stringify(sanitize({ learnedPieceGrams: 'x', plan: {} }).learnedPieceGrams) === '{}' && JSON.stringify(sanitize({}).learnedPieceGrams) === '{}', 'sanitize: falscher Typ und alte Stände → leer')
const set1 = setLearnedGrams({}, 'Drachenfrucht', 'Stk', 350)
ok(set1.Drachenfrucht.Stk === 350 && setLearnedGrams(set1, 'Drachenfrucht', 'Stk', 400).Drachenfrucht.Stk === 400 && setLearnedGrams(set1, 'Drachenfrucht', 'Stk', 0) === set1, 'erneute Eingabe ersetzt den Wert, Unsinn ändert nichts')

const restored = parseBackup(JSON.stringify(backupBody(s1)))
ok(restored.learnedPieceGrams.Drachenfrucht?.Stk === 350 && near(needIn('my-learn', 'Drachenfrucht'), 700), 'Sicherung: gelerntes Gewicht übersteht Export → Import')
// Rückgängig des gespeicherten Rezepts nimmt nur das Rezept zurück, nicht das vorher bestätigte Gewicht
const reverted = revertChange({ ...s1, customRecipes: [] }, s1, { ...s1, learnedPieceGrams: setLearnedGrams(s1.learnedPieceGrams, 'Zucchini', 'Pck', 750) })
ok(reverted.customRecipes.length === 0 && reverted.learnedPieceGrams.Drachenfrucht.Stk === 350 && reverted.learnedPieceGrams.Zucchini.Pck === 750, 'Rückgängig lässt gelernte Gewichte stehen')
registerCustom([], [])

// ───── Beilagen aus dem Import (Feld `sides`) ─────
{
  const base = {
    title: 'Frikadellen mit Püree', servings: 2, minutes: 45, cuisine: 'de', kind: 'haupt', source_url: null, source_kind: 'text', image: null,
    ingredients: ['400 g Hackfleisch', '20 g Butter', '500 g Kartoffeln', '30 g Butter', 'Salz und Pfeffer'],
    steps: ['Frikadellen braten.', 'Kartoffeln kochen.', 'Kartoffeln stampfen.', 'Anrichten.'],
  }
  const pue = { title: 'Kartoffelpüree', slot: 'saettigung', ingredients: [2, 3], steps: [1, 2] }
  const sidesOf = (x: object) => JSON.stringify(validServiceRecipe({ ...base, ...x })?.sides)
  ok(sidesOf({ sides: [pue] }) === JSON.stringify([pue]), 'Beilage gültig: bleibt')
  ok(sidesOf({}) === undefined && !('sides' in validServiceRecipe(base)!), 'ohne sides: Rezept wie bisher')
  const shifted = validServiceRecipe({ ...base, ingredients: ['', '400 g Hackfleisch', 7, '20 g Butter', '500 g Kartoffeln', '30 g Butter'], steps: ['Braten.', ' ', 'Kochen.', 'Stampfen.'], sides: [{ ...pue, ingredients: [4, 5], steps: [2, 3] }] })!
  ok(shifted.sides?.[0].ingredients.join() === '2,3' && shifted.sides[0].steps.join() === '1,2', 'leere und kaputte Zeilen entfallen: Verweise wandern mit')
  ok(JSON.stringify(validServiceRecipe(shifted)) === JSON.stringify(shifted), 'zweites Prüfen ändert nichts')
  const bad: [string, unknown][] = [
    ['kein Feld-Array', 'x'], ['Platz unbekannt', [{ ...pue, slot: 'dessert' }]], ['ohne Namen', [{ ...pue, title: ' ' }]], ['ohne Zutaten', [{ ...pue, ingredients: [] }]],
    ['Verweis zu groß', [{ ...pue, ingredients: [2, 9] }]], ['Verweis negativ', [{ ...pue, steps: [-1] }]], ['Verweis keine ganze Zahl', [{ ...pue, ingredients: ['2'] }]],
    ['alle Zutaten', [{ ...pue, ingredients: [0, 1, 2, 3, 4] }]], ['alle Schritte', [{ ...pue, steps: [0, 1, 2, 3] }]],
    ['zwei Beilagen teilen sich eine Zeile', [pue, { title: 'Erbsen', slot: 'gemuese', ingredients: [3], steps: [] }]], ['null', [null]],
  ]
  for (const [m, sides] of bad) ok(!!validServiceRecipe({ ...base, sides }) && sidesOf({ sides }) === undefined, `${m}: Beilage fällt weg, Rezept bleibt`)
  ok(validServiceRecipe({ ...base, sides: [pue, { ...pue, title: 'Reis', ingredients: [0], steps: [] }] })!.sides!.length === 1, 'zweite Beilage am selben Platz fällt weg')
  // „Salz und Pfeffer“ wird im Editor zu mehreren Zeilen, ein Schritt mit Zeilenumbruch ebenso
  const p = prefillFromImport(validServiceRecipe({ ...base, ingredients: ['Salz, Pfeffer', '400 g Hackfleisch', '500 g Kartoffeln'], steps: ['Braten.\nWenden.', 'Kochen.', 'Anrichten.'], notes: 'Heiß essen.', sides: [{ ...pue, ingredients: [2], steps: [1] }] })!)
  ok(p.lines.length === 4 && p.lines[p.sides![0].ingredients[0]].raw.includes('Kartoffeln') && p.sides![0].ingredients.length === 1, 'geteilte Zutatenzeile: Verweis zeigt weiter auf die Kartoffeln')
  ok(p.steps[p.sides![0].steps[0]] === 'Kochen.' && p.sides![0].steps.length === 1 && p.steps.at(-1) === 'Hinweis: Heiß essen.', 'geteilter Schritt: Verweis stimmt, Hinweis gehört zum Hauptgericht')
  ok(!('sides' in prefillFromImport(validServiceRecipe(base)!)), 'Vorausfüllen ohne Beilage: Feld fehlt')
}

if (fails) {
  console.log(`\n${fails} Test(s) fehlgeschlagen`)
  process.exit(1)
}
console.log('\nAlle Import-Tests bestanden')
