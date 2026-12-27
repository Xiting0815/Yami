// Speicherplatz auf dem Handy: Belegung, Restplatz in Rezepten, Warnstufen, fehlgeschlagenes Speichern.
//   npx vite-node scripts/test-speicher.ts
import { STORAGE_LIMIT, WARN_SHARE, isWebKit, measureStorage, onSaveFailed, recipesLeft, saveFailed, storageLimit, storageText, storageWarning, tryStore } from '../src/storageUse'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }
const kv = (o: Record<string, string>, full = false) => ({
  length: Object.keys(o).length, key: (i: number) => Object.keys(o)[i] ?? null, getItem: (k: string) => o[k] ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('voll'); o[k] = v },
})

ok(measureStorage(kv({ ab: 'cde', x: '1234' })) === 10, 'zählt Schlüssel und Werte aller Einträge')
ok(measureStorage(undefined) === 0, 'kein Speicher: 0')

ok(recipesLeft(STORAGE_LIMIT - 26_000, false) === 10, 'Restplatz mit ausgelagerten Fotos: nur der Text zählt')
ok(recipesLeft(STORAGE_LIMIT - 850_000, true) === 10, 'ohne Fotospeicher zählen die Fotos mit')
ok(recipesLeft(STORAGE_LIMIT + 5, false) === 0, 'nie negativ')

const UA = {
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1',
}
ok(!isWebKit(UA.android) && isWebKit(UA.iphone) && isWebKit(UA.iphoneChrome), 'iPhone erkannt, auch mit Chrome')
ok(storageLimit(UA.android) === STORAGE_LIMIT && storageLimit(UA.iphone) === STORAGE_LIMIT / 2, 'auf dem iPhone passt halb so viel')
ok(storageWarning(STORAGE_LIMIT * 0.45, false, storageLimit(UA.iphone)) === 'bald', 'iPhone: Vorwarnung bei seiner eigenen Grenze')
ok(storageText(STORAGE_LIMIT / 4, storageLimit(UA.iphone)) === '2,5 von 5 MB belegt (50\u00a0%)', 'iPhone: Anteil richtig')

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
