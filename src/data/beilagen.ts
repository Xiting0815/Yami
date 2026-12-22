/**
 * Beilagen-Bibliothek: Beilagen, die man im Rezept gegen die ursprüngliche tauschen kann.
 *
 * So legst du eine Beilage an (`beilage(id, titel, { … }, zutaten, schritte)`):
 * - Mengen immer für 2 Portionen, Zutaten aus dem Supermarkt. Jede Zutat braucht Katalog, Produkt und Nährwerte wie bei Rezepten.
 * - `dativ`: Form für „mit …“ (Serviettenknödeln). `slot`: 'saettigung' oder 'gemuese'.
 * - `lead`: Minuten vor dem Essen, zu denen man anfängt, also Vorbereitung plus längste Garzeit.
 * - `season`: Monate (1–12), nur bei Saisongemüse.
 * - Schritte stehen für sich: Zutaten beim Namen nennen, Garzeit im Text, keine Gerätenamen (der Text gilt auch für die
 *   klassische Fassung). Das Gerät gehört in `settings` (`bora()`, `vzug()` aus device-helpers.ts).
 * - Nicht aufs Hauptgericht verweisen („zur Gans“), die Beilage passt zu vielen.
 * - Gibt es das Original eines Gerichts noch nicht, hier anlegen und in side-marks.ts bei `is` eintragen.
 * Prüfung: `npm run check-data`.
 */
import type { DeviceStep, SideRecipe, SideSlot } from '../types'
import { splitIngredients } from './define'
import { bora, vzug } from './device-helpers'

interface BeilageOptions { slot: SideSlot; dativ: string; icon: string; lead: number; season?: number[] }

const beilage = (id: string, title: string, o: BeilageOptions, ingredients: string, steps: DeviceStep[]): SideRecipe => ({
  id, title, ...o, servings: 2, ingredients: splitIngredients(ingredients), steps,
})

export const SIDES: SideRecipe[] = [
  // ───────────── Sättigungsbeilagen ─────────────
  beilage('kloesse-fertig', 'Kartoffelklöße', { slot: 'saettigung', dativ: 'Kartoffelklößen', icon: '🥔', lead: 30 },
    '4 Stk Kartoffelklöße fertig | Salz',
    [
      { text: 'Einen großen Topf mit Salzwasser aufkochen, dann die Hitze reduzieren. Die Kartoffelklöße einlegen und ca. 20 Minuten im siedenden, nicht sprudelnden Wasser ziehen lassen, bis sie oben schwimmen.', settings: [bora('Power', { note: 'Wasser aufkochen' }), bora('Simmern', { minutes: 20, note: 'nicht sprudelnd' })] },
      { text: 'Die Kartoffelklöße mit einer Schaumkelle herausheben und abtropfen lassen.' },
    ]),
  beilage('serviettenknoedel', 'Serviettenknödel', { slot: 'saettigung', dativ: 'Serviettenknödeln', icon: '🍞', lead: 70 },
    '3 Stk Brötchen vom Vortag | 125 ml Milch | 0.5 Stk Zwiebel | 20 g Butter | 1 Stk Ei | 0.5 Bund Petersilie | Muskatnuss | Salz',
    [
      { text: 'Die Brötchen klein würfeln, mit der warmen Milch übergießen und 15 Minuten ziehen lassen.' },
      { text: 'Die Zwiebel fein würfeln und in der Hälfte der Butter 4 Minuten glasig dünsten. Mit Ei, gehackter Petersilie, Salz und Muskatnuss unter die Brötchen kneten.', settings: [bora('4', { minutes: 4, note: 'Zwiebel' })] },
      { text: 'Die Masse zu einer Rolle (ca. 6 cm dick) formen, fest in gebutterte hitzebeständige Frischhaltefolie oder ein Tuch wickeln und die Enden abbinden. 35 Minuten über Dampf garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 35, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Die Rolle auswickeln, in Scheiben schneiden und in der restlichen Butter 4 Minuten goldbraun braten.', settings: [bora('6', { minutes: 4, note: 'Pfanne' })] },
    ]),

  // ───────────── Gemüsebeilagen ─────────────
  beilage('apfelrotkohl-glas', 'Apfelrotkohl', { slot: 'gemuese', dativ: 'Apfelrotkohl', icon: '🥬', lead: 15 },
    '0.5 Glas Apfelrotkohl',
    [
      { text: 'Den Apfelrotkohl im Topf bei kleiner Hitze 15 Minuten erwärmen und dabei ab und zu umrühren.', settings: [bora('4', { minutes: 15, note: 'Deckel drauf' })] },
    ]),
  beilage('rotkohl-selbst', 'Geschmorter Rotkohl', { slot: 'gemuese', dativ: 'geschmortem Rotkohl', icon: '🥬', lead: 65 },
    '500 g Rotkohl | 1 Stk Apfel säuerlich | 2 EL Rotweinessig | 1 EL Zucker | 2 Stk Nelke | 1 Blatt Lorbeerblatt | Salz',
    [
      { text: 'Den Rotkohl vierteln, den Strunk herausschneiden und den Kohl fein hobeln. Den Apfel schälen und klein würfeln.' },
      { text: 'Rotkohl, Apfel, Essig, Zucker, Nelken, Lorbeerblatt, 1 TL Salz und 100 ml Wasser in einem Topf aufkochen. Zugedeckt 45 Minuten weich schmoren und bei Bedarf etwas Wasser nachgießen.', settings: [bora('Power', { note: 'aufkochen' }), bora('3', { minutes: 45, note: 'Deckel drauf' })] },
      { text: 'Nelken und Lorbeerblatt herausnehmen und den Rotkohl mit Salz, Zucker und Essig abschmecken.' },
    ]),
]

export const SIDE_BY_ID: Record<string, SideRecipe> = Object.fromEntries(SIDES.map((s) => [s.id, s]))
