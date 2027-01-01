// Alle Bildmotive: Kürzel → [Zeichnung, ...Zutaten, die dieses Bild zeigen]
import { GEMUESE } from './gemuese.mjs'
import { KONSERVEN, SAUCEN } from './konserven.mjs'
import { NUDELN, BACKEN, GEWUERZE, SUESSES } from './trocken.mjs'
import { BACKWAREN } from './back.mjs'
import { MOLKEREI, FLEISCH, FISCH, TK } from './frisch.mjs'
import { sh, p, l, mini } from './werkzeug.mjs'

// Ersatzbild für Zutaten ohne eigenes Bild (z. B. selbst angelegte)
const tuete = mini(BACKWAREN.baguette[0], 64, 30, 66, -30) + mini(GEMUESE.lauch[0], 34, 32, 64, -14) + mini(GEMUESE.tomate[0], 50, 36, 30)
const SONSTIGES = { unbekannt: [sh(50, 92, 32) + tuete + p('M18 40H82L77 86Q76 92 70 92H30Q24 92 23 86Z', '#d9b07c', 'v4') + l('M36 52Q36 66 50 66T64 52', '#a87a44', 3)] }

const TEILE = [GEMUESE, KONSERVEN, SAUCEN, NUDELN, BACKEN, GEWUERZE, SUESSES, BACKWAREN, MOLKEREI, FLEISCH, FISCH, TK, SONSTIGES]
export const MOTIVE = {}
/** Zutat → Kürzel */
export const ZUORDNUNG = {}
for (const teil of TEILE) for (const [kuerzel, eintrag] of Object.entries(teil)) {
  if (MOTIVE[kuerzel]) throw new Error(`Motiv doppelt: ${kuerzel}`)
  if (!/^[a-z0-9-]+$/.test(kuerzel)) throw new Error(`Kürzel nur aus a–z, 0–9 und Bindestrich: ${kuerzel}`)
  MOTIVE[kuerzel] = eintrag[0]
  for (const zutat of eintrag.slice(1)) {
    if (ZUORDNUNG[zutat]) throw new Error(`Zutat doppelt zugeordnet: ${zutat} (${ZUORDNUNG[zutat]}, ${kuerzel})`)
    ZUORDNUNG[zutat] = kuerzel
  }
}
