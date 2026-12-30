/**
 * Geräte-Einstellungen für die korrigierten Importe (src/data/recipe-fixes.ts): Rezept-Id → Schritt (ab 0) → Einstellungen, bei Bedarf
 * mit eigenem Text fürs Gerät. Stil und Werte: docs/geraete/regeln.md.
 *
 * Kurzschrift, mehrere mit „;“: `b8 5 Hinweis` = BORA Stufe 8, 5 Min. (`bP` Power, `bS` Simmern, `-` = ohne Minuten) · `st 100 22` = CombiSteamer Dämpfen ·
 * `sf 130 40` = CombiSteamer Heißluft feucht · `hl`/`ou`/`gr` = Combair Heißluft / Ober-/Unterhitze / Grill · `af 180 10` = Airfryer.
 */
import type { DeviceSetting, DeviceStep } from '../types'

type Spec = string | [text: string, spec: string]

const reis = (sorte: string, wasser: number): Spec => [
  `Den Wasserbehälter des CombiSteamers füllen. ${sorte} waschen, mit ${wasser} ml Wasser und etwas Salz in eine flache Schale geben, auf den gelochten Garbehälter auf Ebene 2 stellen und dämpfen.`,
  'st 100 22 Ebene 2',
]
const EIER: Spec = ['Den Wasserbehälter des CombiSteamers füllen. Eier auf dem gelochten Garbehälter 7 Minuten wachsweich dämpfen, abschrecken, pellen und halbieren.', 'st 100 7']
const nudeln = (min: number) => `bP - aufkochen; b7 ${min} Nudeln`

export const FIX_DEVICES: Record<string, Record<number, Spec>> = {
  'my-3aew110x': { 1: 'b4 10', 2: nudeln(9) },
  'my-b11u9fsd': { 1: 'b8 7', 2: 'b5 3', 3: 'b5 2', 4: 'bP - aufkochen', 5: 'b4 11', 6: 'bS' },
  'my-k1clre4d': {
    0: ['Den Combair auf 150 °C Ober-/Unterhitze vorheizen. Zwiebeln, Möhren und Knoblauch schälen und grob schneiden.', 'ou 150 - vorheizen'],
    1: 'b8 8 rundherum anbraten', 2: 'b6 5', 3: 'b5 2',
    4: ['Fleisch, Thymian und Rosmarin in den Bräter geben und zugedeckt im Combair auf Ebene 1 etwa 3–4 Stunden schmoren, bis es sich mühelos zerteilen lässt.', 'ou 150 210 Ebene 1, Deckel drauf'],
    5: 'b6 5 Soße einkochen',
    6: ['Den Wasserbehälter des CombiSteamers füllen. Kartoffeln schälen, halbieren und auf dem gelochten Garbehälter 25 Minuten dämpfen. Mit warmer Milch und Butter stampfen, mit Salz und Muskat abschmecken. Keinen Mixer nehmen, sonst wird das Püree klebrig.', 'st 100 25'],
  },
  'my-8i7n6gk9': { 2: 'b4 5', 3: 'b8 6', 4: 'b5 2', 5: 'b6 3', 6: 'b6 - aufkochen', 7: 'b2 110', 8: nudeln(8) },
  'my-gioe2k36': { 2: 'b8 5', 3: 'b5 7', 4: 'b5 1' },
  'my-0gz4rsfo': { 4: 'af 180 10' },
  'my-ysbgw79e': {
    2: ['Im Airfryer bei 200 °C etwa 6–8 Minuten backen, bis die Ränder goldbraun sind. Passen nicht alle in den Korb, nacheinander backen.', 'af 200 8 vorheizen, eine Lage'],
    4: 'b7 4',
  },
  'my-b31062o0': { 1: 'b5 2', 2: 'b8 2', 4: 'b3 18', 5: nudeln(9), 6: 'b5 2', 7: 'b3 2' },
  'my-8k8uk6l7': { 2: 'b8 6', 3: 'b6 5', 4: 'b4 4', 5: 'b5 2', 6: 'b7 - aufkochen', 7: 'b3 75 Deckel drauf', 8: 'b3 11 Deckel drauf', 9: nudeln(9) },
  'my-87gmy5yk': { 0: EIER, 2: 'b9 6', 3: 'b5 1', 4: 'b6 - aufkochen', 5: 'b3 5', 6: 'b4 4', 7: nudeln(4) },
  'my-0rm139r2': { 1: 'b8 6', 2: 'bP - aufkochen; b5 3', 3: 'b5 5', 4: 'b2' },
  'my-ac6tpzes': { 0: EIER, 2: 'b5 3', 3: 'b7 2', 4: 'b5 5' },
  'my-8zontov6': { 1: 'b9 6', 2: 'b6 2', 3: 'b7 - aufkochen', 4: 'b5 6' },
  'my-j93pjo2l': {
    5: ['Den Combair auf 180 °C Heißluft vorheizen. Hähnchen mit Abstand auf ein Blech mit Backpapier legen, mit Öl beträufeln und auf Ebene 2 etwa 25–30 Minuten backen, bis die Marinade dunkel karamellisiert ist.', 'hl 180 28 vorheizen, Ebene 2'],
    7: 'b7 2 Pfanne ohne Fett',
  },
  'my-0r3qlyvv': {
    0: ['Den Combair auf 200 °C Ober-/Unterhitze vorheizen.', 'ou 200 - vorheizen'], 1: 'b8 6',
    4: ['Mit Mozzarella bestreuen und im Combair auf Ebene 2 etwa 40 Minuten backen. Wird der Käse zu dunkel, abdecken.', 'ou 200 40 Ebene 2'],
  },
  'my-3oq9i7n3': {
    0: ['Den Combair auf 180 °C Heißluft vorheizen.', 'hl 180 - vorheizen'],
    4: ['Im Combair auf Ebene 2 etwa 15–20 Minuten backen, bis die Dumplings gar sind.', 'hl 180 18 Ebene 2'],
  },
  'my-d26hjt88': { 1: 'b4 1', 2: 'b7 7', 3: 'b5 2', 4: 'bP - aufkochen', 5: 'b3 10', 6: 'b4 4', 7: 'b3 1' },
  'my-5rwqevqt': {
    0: 'b4 45', 1: 'b4', 2: 'b5 2', 3: 'bP - aufkochen; b3 25',
    5: ['Baguette in Scheiben schneiden, mit Olivenöl bepinseln und im Airfryer bei 180 °C etwa 4 Minuten goldbraun rösten.', 'af 180 4'],
    7: ['Den Combair-Grill 3 Minuten vorheizen. Die Schalen auf Ebene 3 stellen und 3–5 Minuten überbacken, bis der Käse goldbraun ist.', 'gr - 4 Ebene 3, 3 Min. vorheizen'],
  },
  'my-n219mkia': {
    0: 'b3 15 Schmorzwiebeln', 2: 'b8 8 Bräter, Brücke', 3: 'b7 6', 4: 'b5 3', 5: 'b6 10',
    6: ['Den Combair auf 160 °C Ober-/Unterhitze vorheizen. Rouladen zurück in den Bräter legen, mit Rinderfond auffüllen und zugedeckt auf Ebene 1 etwa 2 Stunden schmoren.', 'ou 160 120 vorheizen, Deckel drauf'],
    7: ['Den Wasserbehälter des CombiSteamers füllen. Kartoffeln ungeschält halbieren und auf dem gelochten Garbehälter etwa 30 Minuten dämpfen, bis sie weich sind.', 'st 100 30'],
    8: ['Kartoffeln mit der Schale nach oben durch die Kartoffelpresse drücken und mit Butter, warmer Sahne, Salz und Muskat verrühren.', ''],
    9: ['Rosenkohl putzen und in den letzten 12 Minuten mit den Kartoffeln im CombiSteamer dämpfen, dann salzen und in Butter schwenken. Apfelrotkohl in einem Topf bei kleiner Hitze erwärmen.', 'st 100 12; b3 10 Rotkohl'],
    10: 'b8 10 einkochen', 12: 'b5 2',
  },
  'my-9ocxo0wl': { 0: reis('Langkornreis', 225), 2: 'b9 4 Abzug Power', 3: 'b8 2', 4: 'b7 2', 6: 'b8 2 Abzug Power' },
  'my-20og0zlb': { 1: 'b8 8', 2: 'b6 4', 3: 'bP - aufkochen; b4 10', 4: 'b5 3' },
  'my-fra58m2n': { 1: 'b5 3', 2: 'bP - aufkochen; b4 3', 3: 'b4 5' },
  'my-xlt6ir4t': { 0: reis('Langkornreis', 225), 3: 'b7 6 Abzug höher', 4: 'b5 2' },
  'my-09vn3w9u': { 0: EIER, 2: 'b8 5', 3: 'b4 1', 4: 'b6 - aufkochen', 5: 'b2 3', 6: 'b4 5' },
  'my-craf5ky8': { 2: 'b9 4 Abzug Power', 3: 'b9 4', 4: 'b9 4', 5: 'b5 1', 6: 'b4 1', 7: 'b4 2', 8: 'b4 1' },
  'my-youtl2q1': { 0: EIER, 2: 'b8 6', 3: 'b7 3', 4: 'b4 2', 5: 'b4 1', 6: 'b3 8', 7: nudeln(4) },
  'my-uevgtqpf': { 0: nudeln(4), 2: 'b8 3', 3: 'b8 3', 4: 'b6 2', 6: 'b9 2 Abzug Power', 7: 'b7 1', 8: 'b8 1' },
  'my-wpn62ik4': {
    0: reis('Jasminreis', 225),
    3: ['Grüne Bohnen zum Reis in den CombiSteamer geben, auf dem gelochten Garbehälter auf Ebene 3 etwa 15 Minuten dämpfen. Roh sind sie nicht genießbar.', 'st 100 15 Ebene 3'],
    5: 'b7 5', 6: 'b9 4 Abzug Power', 7: 'b7 3', 8: 'b6 2', 9: 'b5 1',
  },
  'my-0lhslmo1': { 2: reis('Jasminreis', 225), 3: 'b4 3', 5: 'b8 8 Topf, Abzug höher', 6: 'b9 4 Wok', 7: 'b8 1' },
  'my-4pt6sga1': { 4: 'b9 2 Abzug Power', 5: 'b8 5', 6: 'b6 1', 7: 'b5 3', 8: 'b5 4 Deckel drauf', 9: 'b5 2', 10: 'b5 1' },
  'my-21xkox4u': { 3: 'b6 2', 4: 'b8 3', 5: 'b7 2', 6: 'b8 6', 7: 'b7 4' },
  'my-euvmbvst': { 3: 'b6 2', 4: 'af 180 10 zwischendurch umrühren' },
  'my-1eaxumuf': { 0: 'b7 7', 1: nudeln(11), 2: 'b7 5', 4: 'b4 2', 5: 'bWarmhalten' },
  'my-z19yo30p': { 2: 'b9 4 Abzug Power', 3: 'b7 3', 4: nudeln(3) },
  'my-yoz5ex9k': {
    0: ['Den Combair auf 180 °C Heißluft vorheizen. Zwiebeln in Halbmonde schneiden, Petersilie klein hacken, Mozzarella reiben.', 'hl 180 - vorheizen'],
    3: 'b8 8',
    6: ['Zwei Bleche auf Ebene 1 und 3 einschieben und 15–20 Minuten backen, bis der Käse geschmolzen und goldbraun ist.', 'hl 180 18 zwei Bleche, Ebene 1+3'],
  },
  'my-23bc2gic': { 2: 'af 180 6', 3: 'af 180 4' },
  'my-sxz5pibs': { 0: reis('Langkornreis', 225), 2: 'af 180 14 nach 7 Min. wenden', 6: ['Im Combair geht es auch: 20–25 Minuten bei 200 °C Heißluft.', 'hl 200 22 statt Airfryer'] },
  'my-ivgriw0w': { 0: 'b9 7 Abzug Power', 1: 'b5 1', 2: 'b5 2', 3: 'bP - aufkochen; b5 11 Deckel drauf', 4: 'b7 2' },
  'my-8dnuhb2i': { 2: 'b8 5 Topf, Abzug höher', 3: 'b4 1', 4: 'b5 3' },
  'my-mte4u47m': { 1: 'b8 4', 2: 'b8 4', 3: 'b4 1', 4: 'b3 1', 5: 'b5 - aufkochen', 6: 'b3 5', 7: 'b4 1' },
  'my-1o93vf64': { 0: ['Am besten schon am Vortag: den Wasserbehälter des CombiSteamers füllen, Reis waschen, mit 225 ml Wasser in einer flachen Schale auf den gelochten Garbehälter stellen und dämpfen. Im Kühlschrank auskühlen lassen, kalter Reis klebt beim Braten nicht.', 'st 100 22 Ebene 2'], 3: 'b9 4 Abzug Power', 4: 'b6 1', 5: 'b7', 6: 'b9 2', 7: 'b9 3', 8: 'b8 1' },
  'my-9b2rjazv': { 1: 'b9 6', 2: 'b5 3', 3: 'b5 2', 4: 'b6 5', 5: 'bP - aufkochen; b4 15 Deckel drauf', 6: 'b4 8' },
  'my-2ujfkv41': { 1: 'b9 6', 2: 'b5 3', 3: 'b5 3', 4: 'bP - aufkochen; b3 12 Deckel drauf', 5: nudeln(8), 6: 'b2', 8: 'b2 2' },
  'my-43w28qar': {
    3: 'b8 5', 4: 'b5 5', 5: 'b4 15 Deckel drauf', 7: 'b2 5', 8: reis('Jasminreis', 525),
    9: ['Naan-Brot im Airfryer bei 180 °C etwa 3 Minuten erwärmen, am besten nacheinander.', 'af 180 3'],
  },
  'my-zjjolnmu': { 0: reis('Langkornreis', 225), 3: 'b8 2', 4: 'b4 3', 5: 'b6 3', 6: 'b5 2', 7: 'b4 9', 8: 'b2 2' },
  'my-7cuxadef': { 3: 'b6 3', 4: 'b8 5 je Portion, Abzug höher', 5: 'b9 3', 6: 'b7', 7: 'b7 1', 8: 'b6' },
  'my-kj67c4u3': {
    0: ['Am besten schon am Vortag: den Wasserbehälter des CombiSteamers füllen, Langkornreis waschen, mit 225 ml Wasser in einer flachen Schale auf den gelochten Garbehälter stellen und dämpfen. Im Kühlschrank auskühlen lassen.', 'st 100 22 Ebene 2'],
    3: 'b9 2 Abzug Power', 4: 'b7 1', 5: 'b7', 6: 'b8 2', 7: 'b8 2', 8: 'b8 4', 9: 'b8',
  },
  'my-5ldauyo8': { 4: 'bSchmelzen' },
  'my-p7d61m6n': { 1: 'b8 6', 2: 'b7 4', 3: 'b9 - aufkochen; b4 10', 4: 'b2 3' },
  'my-fpfg4kgs': {
    0: ['Den Wasserbehälter des CombiSteamers füllen. Kartoffeln schälen, klein schneiden, salzen und auf dem gelochten Garbehälter 25 Minuten weich dämpfen.', 'st 100 25'],
    1: ['Zwiebel und Knoblauch fein würfeln, Mozzarella reiben. Den Combair auf 180 °C Ober-/Unterhitze vorheizen.', 'ou 180 - vorheizen'],
    2: 'b8 6', 3: 'b5 3',
    4: ['Kartoffeln mit 100 g Butter und 250 ml warmer Milch stampfen. Mit Salz, Pfeffer und Muskat abschmecken.', ''],
    5: 'b4 1 Mehl anschwitzen; b4 5 köcheln',
    7: ['Den Auflauf im Combair auf Ebene 2 20 Minuten backen, bis der Käse goldbraun ist.', 'ou 180 20 Ebene 2'],
  },
  'my-bt2g10os': { 0: reis('Jasminreis', 340), 4: 'b9 4 Wok', 5: 'b9 1', 6: 'b5 1', 7: 'b9 2' },
  'my-rkswno94': {
    0: ['Den Combair auf 180 °C Ober-/Unterhitze vorheizen. Zwei Zwiebeln und die Paprika in Streifen, Champignons in Scheiben schneiden. Knoblauch hacken, Gewürzgurken fein schneiden.', 'ou 180 - vorheizen'],
    1: 'b9 2', 2: 'b6 3 Speck; b8 5 Gemüse', 3: 'b6 1', 5: 'b3 3',
    6: ['Die Soße samt Gemüse über das Fleisch geben und im Combair auf Ebene 2 25 Minuten backen, bis das Fleisch ganz durchgegart ist.', 'ou 180 25 Ebene 2'],
    8: 'b6 10 je Portion, einmal wenden',
  },
  'my-sa5hm7lx': { 1: 'b3 2', 2: 'b3', 3: 'b3 6 Deckel drauf' },
  'my-tm0kbvf9': { 1: nudeln(9), 2: 'b4 4', 3: 'b4', 4: 'b3 3', 5: 'b2' },
  'my-xx9qk9vj': { 4: 'bSchmelzen' },
  'my-mgu4tlug': { 1: 'b6 2 Pfanne vorheizen', 3: 'b6 2', 4: 'b6 2' },
}

const OVEN: Record<string, [DeviceSetting['device'], string]> = {
  st: ['steamer', 'Dämpfen'], sf: ['steamer', 'Heißluft feucht'], hl: ['combair', 'Heißluft'], ou: ['combair', 'Ober-/Unterhitze'], gr: ['combair', 'Grill'], af: ['airfryer', 'Heissluft'],
}
const LEVEL: Record<string, string> = { P: 'Power', S: 'Simmern' }

function parse(spec: string): DeviceSetting[] {
  return spec.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const w = s.split(' ')
    const o = OVEN[w[0]]
    const rest = w.slice(o ? 2 : 1)
    const minutes = /^\d+$/.test(rest[0] ?? '') ? Number(rest[0]) : undefined
    const note = rest.slice(1).join(' ')
    const base: DeviceSetting = o ? { device: o[0], mode: o[1], ...(w[1] === '-' ? {} : { temp: Number(w[1]) }) } : { device: 'bora', mode: 'Kochzone', level: LEVEL[w[0].slice(1)] ?? w[0].slice(1) }
    return { ...base, ...(minutes ? { minutes } : {}), ...(note ? { note } : {}) }
  })
}

/** Geräte-Schritte zu den (unveränderten) korrigierten Schritten */
export function fixDeviceSteps(id: string, steps: string[]): DeviceStep[] {
  return steps.map((text, i) => {
    const x = FIX_DEVICES[id]?.[i]
    if (x == null) return { text }
    const settings = parse(typeof x === 'string' ? x : x[1])
    return { text: typeof x === 'string' ? text : x[0], ...(settings.length ? { settings } : {}) }
  })
}
