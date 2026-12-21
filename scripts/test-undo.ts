// Logiktest „Rückgängig nimmt nur die eine Aktion zurück“:  npx vite-node scripts/test-undo.ts
import { revertChange, deepEqual } from '../src/undo'
import { addReject } from '../src/learning'
import { sanitize } from '../src/store'
import { toastMs, TOAST_UNDO_MS } from '../src/app/useToast'
import type { Snapshot } from '../src/app/types'

let fails = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++ }

// ───── 1) Grundfälle ─────
ok(revertChange(1, 2, 2) === 1, 'Einzelwert: unverändert seit der Aktion → alter Wert')
ok(revertChange(1, 2, 3) === 3, 'Einzelwert: später nochmal geändert → spätere Änderung gilt')
ok(revertChange(1, 1, 5) === 5, 'Aktion hat den Wert nicht geändert → aktueller Wert bleibt')
const o = revertChange({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 2, b: 7, c: 1 })
ok(deepEqual(o, { a: 1, b: 7, c: 1 }), 'Objekt: nur der Schlüssel der Aktion wird zurückgesetzt, spätere Schlüssel bleiben')
ok(!('x' in revertChange({}, { x: 1 }, { x: 1, y: 2 })), 'von der Aktion angelegter Schlüssel verschwindet')
ok(deepEqual(revertChange({ x: 1 }, {}, { y: 2 }), { x: 1, y: 2 }), 'von der Aktion gelöschter Schlüssel kommt zurück')

// ───── 2) Listen ─────
ok(deepEqual(revertChange(['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd']), ['a', 'b', 'd']), 'Liste: hinzugefügter Eintrag weg, später hinzugefügter bleibt')
ok(deepEqual(revertChange(['a', 'b', 'c'], ['a', 'c'], ['a', 'c', 'd']), ['a', 'b', 'c', 'd']), 'Liste: entfernter Eintrag kommt an alte Stelle zurück')
const lots = [{ id: 'l1', amount: 2 }, { id: 'l2', amount: 1 }]
const r = revertChange(lots, [{ id: 'l1', amount: 1 }, { id: 'l2', amount: 1 }], [{ id: 'l1', amount: 1 }, { id: 'l2', amount: 0 }, { id: 'l3', amount: 5 }])
ok(deepEqual(r, [{ id: 'l1', amount: 2 }, { id: 'l2', amount: 0 }, { id: 'l3', amount: 5 }]), 'Liste mit id: nur der geänderte Posten wird zurückgerechnet')
ok(deepEqual(revertChange(['a'], [], ['a']), ['a']), 'entfernt, aber später wieder hinzugefügt → nicht doppelt')

// ───── 3) Ganzer App-Zustand: zwei Aktionen, die erste zurück ─────
const s0 = sanitize({})
const snap = (state = s0, rejected: string[] = [], swipeDay = '2026-12-19'): Snapshot => ({ state, rejected, swipeDay })
const b1 = snap()
// Aktion 1: Montag einplanen
const a1 = snap({ ...s0, plan: { ...s0.plan, '2026-12-21': { recipeId: 'carbonara', servings: 2 } } })
// Aktion 2 (später): Dienstag einplanen und Haushaltsportionen ändern
const now = snap({ ...a1.state, plan: { ...a1.state.plan, '2026-12-22': { recipeId: 'gulasch', servings: 2 } }, defaultServings: 3 })
const u = revertChange(b1.state, a1.state, now.state)
ok(!u.plan['2026-12-21'] && u.plan['2026-12-22']?.recipeId === 'gulasch' && u.defaultServings === 3, 'Rückgängig für Montag: Dienstag und Portionen (spätere Änderungen) bleiben')

// ───── 4) Lernen: Wischen + Rückgängig ─────
const day = '2026-12-21'
const w0 = snap(s0, [], day)
const w1 = snap({ ...s0, rejects: addReject(s0.rejects, 'carbonara', day) }, ['carbonara'], day)
const w2 = snap({ ...w1.state, rejects: addReject(w1.state.rejects, 'gulasch', day) }, ['carbonara', 'gulasch'], day)
const back = revertChange(w0.state, w1.state, w2.state)
const backRej = revertChange(w0.rejected, w1.rejected, w2.rejected)
ok(back.rejects.length === 1 && back.rejects[0].id === 'gulasch', 'Wischen: erstes „Übersprungen“ zurück → nur dessen Lern-Signal fällt weg, das zweite bleibt')
ok(deepEqual(backRej, ['gulasch']), 'Wischen: Karte kommt zurück in den Stapel, die zweite bleibt weggewischt')
// dasselbe Gericht an zwei Tagen weggewischt: Rückgängig nimmt nur das neue Ereignis weg
const old = [{ id: 'carbonara', date: '2026-12-14' }]
const two = revertChange(old, [...old, { id: 'carbonara', date: day }], [...old, { id: 'carbonara', date: day }, { id: 'gulasch', date: day }])
ok(two.length === 2 && two[0].date === '2026-12-14' && two[1].id === 'gulasch', 'gleiche Rezept-Id an zwei Tagen: nur das Ereignis dieser Aktion fällt weg')
const again = revertChange(w1.state, w2.state, w2.state)
ok(again.rejects.length === 1 && again.rejects[0].id === 'carbonara', 'letzte Aktion sofort zurück → genau der Stand davor')

// ───── 5) Meldungsdauer ─────
ok(toastMs('Gespeichert ✓') === 4000, 'normale Meldung: 4 s')
ok(toastMs('x'.repeat(120)) > 4000 && toastMs('x'.repeat(500)) === 7000, 'lange Meldung: etwas länger, höchstens 7 s')
ok(TOAST_UNDO_MS === 6000, '„Rückgängig“: 6 s')

if (fails) {
  console.log(`\n${fails} Fehler`)
  process.exit(1)
}
console.log('\nalles ok')
