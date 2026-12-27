// Fotospeicher: Fotos eigener Rezepte auslagern, ohne dass je eins verloren geht (src/photoStore.ts)
//   npx vite-node scripts/test-fotospeicher.ts
import { type PhotoDb, type PhotoRow, PhotoStore } from '../src/photoStore'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

const memory = (rows = new Map<string, PhotoRow>()) => {
  const mode = { put: 'ok' as 'ok' | 'throw' | 'broken', puts: 0 }
  const db: PhotoDb = {
    all: async () => [...rows.values()],
    get: async (k) => rows.get(k),
    put: async (rs) => {
      mode.puts++
      if (mode.put === 'throw') throw new Error('voll')
      for (const r of rs) rows.set(r.key, mode.put === 'broken' ? { ...r, data: r.data.slice(0, 5) } : r)
    },
    remove: async (ks) => { for (const k of ks) rows.delete(k) },
  }
  return { db, rows, mode }
}
const foto = (n: number) => `data:image/webp;base64,${String(n).repeat(50)}`
type R = { id: string; image?: string; photo?: string }
const list: R[] = [{ id: 'a', image: foto(1) }, { id: 'b', image: foto(2) }, { id: 'c' }]
const images = [foto(1), foto(2)]

{
  const m = memory()
  const s = new PhotoStore(m.db)
  ok(s.pack(list)[0].image === foto(1), 'vor dem Öffnen bleibt alles im Text')
  await s.open()
  const running = s.store(images)
  ok(s.pack(list)[0].image === foto(1), 'während des Schreibens bleibt das Foto im Text')
  ok(await running, 'ausgelagert')
  const packed = s.pack(list)
  ok(!JSON.stringify(packed).includes('data:image') && !!packed[0].photo && !packed[2].photo, 'gesichert wird nur der Verweis')
  ok(!(await s.store(images)) && m.mode.puts === 1, 'nichts doppelt schreiben')
  const again = new PhotoStore(m.db)
  await again.open()
  ok(JSON.stringify(again.unpack(JSON.parse(JSON.stringify(packed)))) === JSON.stringify([{ id: 'a', image: foto(1) }, { id: 'b', image: foto(2) }, { id: 'c' }]), 'nach dem Neustart ist alles wie vorher')
}
{
  const m = memory()
  const s = new PhotoStore(m.db)
  await s.open()
  m.mode.put = 'throw'
  ok(!(await s.store(images)) && s.pack(list)[0].image === foto(1), 'Schreiben schlägt fehl: Foto bleibt im Text')
  m.mode.put = 'broken'
  await s.store(images)
  ok(s.pack(list)[0].image === foto(1), 'falsch zurückgelesen: Foto bleibt im Text')
  m.mode.put = 'ok'
  ok((await s.store(images)) && !!s.pack(list)[0].photo, 'beim nächsten Versuch klappt es')
}
{
  const s = new PhotoStore(memory().db)
  await s.open()
  const r = [{ id: 'a', photo: 'weg' } as R]
  ok(s.unpack(r) === r && s.pack(r)[0].photo === 'weg', 'fehlendes Foto: Verweis bleibt stehen')
}
{
  const m = memory()
  const s = new PhotoStore(m.db)
  await s.open()
  await s.store(images)
  const key = s.pack(list)[0].photo!
  const tag = 86400_000
  await s.clean(new Set([key]), 0)
  await s.clean(new Set([key]), 6 * tag)
  ok(m.rows.size === 2, 'Aufräumen: eine Woche Schonfrist ab dem Löschen (Rückgängig)')
  await s.clean(new Set(m.rows.keys()), 7 * tag)
  await s.clean(new Set([key]), 9 * tag)
  ok(m.rows.size === 2, 'zwischendurch wieder benutzt: Frist beginnt neu')
  await s.clean(new Set([key]), 17 * tag)
  ok(m.rows.size === 1 && m.rows.has(key) && s.pack(list)[1].image === foto(2), 'danach geht nur das unbenutzte')
}
{
  const m = memory()
  const all = m.db.all
  m.db.all = async () => { throw new Error('gesperrt') }
  const s = new PhotoStore(m.db)
  ok(!(await s.store(images)) && s.pack(list)[0].image === foto(1), 'Fotospeicher lässt sich nicht öffnen: alles bleibt im Text')
  for (let i = 0; i < 5; i++) await s.store(images)
  m.db.all = all
  ok(!(await s.store(images)), 'nach drei Fehlschlägen Pause')
  s.retry()
  ok((await s.store(images)) && !!s.pack(list)[0].photo, 'App wieder im Vordergrund: neuer Versuch klappt')
}
console.log(fails ? `\n${fails} Fehler` : '\nAlle Tests bestanden')
if (fails) process.exit(1)
