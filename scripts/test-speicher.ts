// Speicherplatz auf dem Handy: Belegung, Restplatz in Rezepten, Warnstufen, fehlgeschlagenes Speichern.
//   npx vite-node scripts/test-speicher.ts
import { STORAGE_LIMIT, WARN_SHARE, measureStorage, onSaveFailed, recipesLeft, saveFailed, storageText, storageWarning, tryStore } from '../src/storageUse'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const kv = (o: Record<string, string>, full = false) => ({
  length: Object.keys(o).length, key: (i: number) => Object.keys(o)[i] ?? null, getItem: (k: string) => o[k] ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('voll'); o[k] = v },
})

ok(measureStorage(kv({ ab: 'cde', x: '1234' })) === 10, 'zählt Schlüssel und Werte aller Einträge')
ok(measureStorage(undefined) === 0, 'kein Speicher: 0')

const foto = (n: number) => ({ image: 'x'.repeat(n) })
ok(recipesLeft(STORAGE_LIMIT - 400_000, [foto(39_000), foto(37_000)]) === 10, 'Restplatz nach der Größe der eigenen Rezepte mit Foto')
ok(recipesLeft(STORAGE_LIMIT - 850_000, []) === 10, 'ohne eigene Fotos: Obergrenze je Foto')
ok(recipesLeft(STORAGE_LIMIT + 5, []) === 0, 'nie negativ')

ok(storageWarning(STORAGE_LIMIT * 0.2, false) === null, '20 %: keine Warnung')
ok(storageWarning(STORAGE_LIMIT * WARN_SHARE, false) === 'bald', 'ab der Schwelle: Vorwarnung')
ok(storageWarning(STORAGE_LIMIT * 0.1, true) === 'voll', 'Speichern fehlgeschlagen zählt immer')
ok(storageText(STORAGE_LIMIT * 0.2) === '1,0 von 5 MB belegt (20\u00a0%)', storageText(STORAGE_LIMIT * 0.2))

let calls = 0
const off = onSaveFailed(() => calls++)
const o: Record<string, string> = { k: 'alt' }
ok(!tryStore('k', 'neu', kv(o, true)) && saveFailed() && o.k === 'alt' && calls === 1, 'Fehlschlag wird gemeldet, alter Stand bleibt')
tryStore('k', 'neu', kv(o, true))
ok(calls === 1, 'nur beim Wechsel gemeldet')
ok(tryStore('k', 'neu', kv(o)) && !saveFailed() && o.k === 'neu' && calls === 2, 'klappt es wieder, verschwindet die Meldung')
off()
console.log(fails ? `\n${fails} Fehler` : '\nAlle Tests bestanden')
if (fails) process.exit(1)
