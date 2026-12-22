/**
 * Markierungen für die nicht-deutschen Abendessen (it, as, gr, us, es, es2). Anleitung und Prüfung: src/data/side-marks.ts.
 * Fette wie Olivenöl oder Butter sind geteilt, wo das Hauptgericht sie auch braucht (`amount` = Anteil der Beilage).
 */
import type { SideMark } from '../types'

/** Reis, im eigenen Topf gegart */
const reis = (name: string, step: number): SideMark => ({ slot: 'saettigung', is: 'reis', label: name, parts: [{ name }], steps: [step] })

export const INTL_SIDE_MARKS: Record<string, SideMark[]> = {
  // ───────────── Italienisch ─────────────
  'saltimbocca': [
    { slot: 'saettigung', is: 'bratkartoffeln', label: 'Rosmarinkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Rosmarin' }, { name: 'Olivenöl' }], steps: [0] },
  ],
  'puten-saltimbocca': [
    { slot: 'saettigung', is: 'bratkartoffeln', label: 'Rosmarinkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Rosmarin' }, { name: 'Olivenöl', amount: 0.5 }], steps: [0] },
  ],
  'ossobuco': [
    // Butter: 20 g zum Anbraten der Haxen
    { slot: 'saettigung', is: 'reis', label: 'Risottoreis', parts: [{ name: 'Risottoreis' }, { name: 'Butter', amount: 10 }], steps: [3] },
  ],
  'piccata': [
    {
      slot: 'saettigung', is: 'bandnudeln', label: 'Tomatenspaghetti',
      parts: [{ name: 'Spaghetti' }, { name: 'Geschälte Tomaten' }, { name: 'Knoblauch' }, { name: 'Basilikum' }, { name: 'Olivenöl', amount: 1 }],
      steps: [0, 2, 4],
    },
  ],
  'involtini': [
    { slot: 'saettigung', is: 'bandnudeln', label: 'Rigatoni', parts: [{ name: 'Rigatoni' }], steps: [3] },
  ],
  'bollito-misto': [
    // die erste Möhre kocht in der Brühe
    { slot: 'saettigung', is: 'salzkartoffeln', label: 'Salzkartoffeln und Möhre', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Möhre', amount: 1 }], steps: [4] },
  ],
  'maiale-al-latte': [
    { slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln mehligkochend' }], steps: [3] },
  ],

  // ───────────── Asiatisch ─────────────
  'gruenes-curry': [reis('Jasminreis', 0)],
  'rotes-curry': [reis('Jasminreis', 0)],
  'pad-kra-pao': [reis('Jasminreis', 0)],
  'massaman': [reis('Jasminreis', 3)],
  'teriyaki-huhn': [
    reis('Sushireis', 1),
    { slot: 'gemuese', is: 'brokkoli', parts: [{ name: 'Brokkoli' }], steps: [2] },
  ],
  'bulgogi': [reis('Sushireis', 2)],
  'katsu-curry': [reis('Sushireis', 0)],

  // ───────────── Griechisch ─────────────
  'bifteki-feta': [
    // 1 EL Olivenöl bleibt für die Pfanne
    {
      slot: 'saettigung', is: 'bratkartoffeln', label: 'Ofenkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Oregano getrocknet' }, { name: 'Zitrone' }, { name: 'Olivenöl', amount: 1 }],
      steps: [0],
    },
  ],
  'gyros-metaxa-ueberbacken': [
    { slot: 'saettigung', is: 'reis', label: 'Langkornreis', parts: [{ name: 'Langkornreis' }], steps: [0, 4] },
  ],
  'keftedes-reis': [reis('Langkornreis', 1)],
  'soutzoukakia': [reis('Langkornreis', 1)],

  // ───────────── Amerikanisch ─────────────
  'chicken-fried-steak': [
    // Milch: 250 ml für die Gravy
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Butter' }, { name: 'Milch', amount: 50 }], steps: [0, 5] },
    { slot: 'gemuese', is: 'speckbohnen', label: 'Grüne Bohnen', parts: [{ name: 'Grüne Bohnen' }], steps: [1] },
  ],
  'meatloaf-mashed-potatoes': [
    // Milch: 50 ml zum Einweichen des Paniermehls
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Butter' }, { name: 'Milch', amount: 100 }], steps: [2, 5] },
    { slot: 'gemuese', is: 'speckbohnen', label: 'Grüne Bohnen', parts: [{ name: 'Grüne Bohnen' }], steps: [3] },
  ],

  // ───────────── Spanisch ─────────────
  'merluza-en-salsa-verde': [
    { slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [1] },
  ],
  'dorada-a-la-sal': [
    { slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [3] },
  ],
  'pollo-al-ajillo': [
    { slot: 'saettigung', is: 'pommes', label: 'Kartoffelstäbchen', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Olivenöl', amount: 1 }], steps: [1, 4] },
  ],
  'carrillada-iberica-al-pedro-ximenez': [
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter' }], steps: [3] },
  ],
  'solomillo-con-pimientos-asados': [
    // Olivenöl: 0,5 EL für die Paprika, je 1 EL zum Anmachen und Braten
    { slot: 'saettigung', is: 'bratkartoffeln', label: 'Ofenkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Olivenöl', amount: 0.5 }], steps: [1] },
  ],
}
