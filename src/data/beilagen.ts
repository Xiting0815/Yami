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
  beilage('kloesse-selbst', 'Kartoffelklöße selbstgemacht', { slot: 'saettigung', dativ: 'selbstgemachten Kartoffelklößen', icon: '🥔', lead: 100 },
    '500 g Kartoffeln mehligkochend | 60 g Speisestärke | 1 Stk Ei | Muskatnuss | Salz',
    [
      { text: 'Die Kartoffeln ungeschält über Dampf in ca. 35 Minuten weich garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 35, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Die Kartoffeln heiß pellen, durch die Presse drücken und 20 Minuten ausdampfen lassen.' },
      { text: 'Speisestärke, Ei, 1 TL Salz und Muskatnuss unter die Kartoffelmasse kneten. Mit nassen Händen 6 Klöße formen.' },
      { text: 'Reichlich Salzwasser aufkochen, die Hitze reduzieren und die Klöße 20 Minuten im siedenden, nicht sprudelnden Wasser ziehen lassen. Mit der Schaumkelle herausheben.', settings: [bora('Power', { note: 'Wasser aufkochen' }), bora('Simmern', { minutes: 20, note: 'nicht sprudelnd' })] },
    ]),
  beilage('serviettenknoedel', 'Serviettenknödel', { slot: 'saettigung', dativ: 'Serviettenknödeln', icon: '🍞', lead: 70 },
    '3 Stk Brötchen vom Vortag | 125 ml Milch | 0.5 Stk Zwiebel | 20 g Butter | 1 Stk Ei | 0.5 Bund Petersilie | Muskatnuss | Salz',
    [
      { text: 'Die Brötchen klein würfeln, mit der warmen Milch übergießen und 15 Minuten ziehen lassen.' },
      { text: 'Die Zwiebel fein würfeln und in der Hälfte der Butter 4 Minuten glasig dünsten. Mit Ei, gehackter Petersilie, Salz und Muskatnuss unter die Brötchen kneten.', settings: [bora('4', { minutes: 4, note: 'Zwiebel' })] },
      { text: 'Die Masse zu einer Rolle (ca. 6 cm dick) formen, fest in gebutterte hitzebeständige Frischhaltefolie oder ein Tuch wickeln und die Enden abbinden. 35 Minuten über Dampf garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 35, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Die Rolle auswickeln, in Scheiben schneiden und in der restlichen Butter 4 Minuten goldbraun braten.', settings: [bora('6', { minutes: 4, note: 'Pfanne' })] },
    ]),
  beilage('semmelknoedel', 'Semmelknödel', { slot: 'saettigung', dativ: 'Semmelknödeln', icon: '🍞', lead: 55 },
    '3 Stk Brötchen vom Vortag | 125 ml Milch | 0.5 Stk Zwiebel | 10 g Butter | 1 Stk Ei | 0.5 Bund Petersilie | Muskatnuss | Salz',
    [
      { text: 'Die Brötchen klein würfeln, mit der warmen Milch übergießen und 15 Minuten ziehen lassen.' },
      { text: 'Die Zwiebel fein würfeln und in der Butter 4 Minuten glasig dünsten. Mit Ei, gehackter Petersilie, Salz und Muskatnuss zu den Brötchen geben und gut verkneten.', settings: [bora('4', { minutes: 4, note: 'Zwiebel' })] },
      { text: 'Reichlich Salzwasser aufkochen und die Hitze reduzieren. Mit nassen Händen 6 feste Knödel formen und 20 Minuten im siedenden Wasser ziehen lassen.', settings: [bora('Power', { note: 'Wasser aufkochen' }), bora('Simmern', { minutes: 20, note: 'nicht sprudelnd' })] },
    ]),
  beilage('salzkartoffeln', 'Salzkartoffeln', { slot: 'saettigung', dativ: 'Salzkartoffeln', icon: '🥔', lead: 40 },
    '500 g Kartoffeln festkochend | Salz',
    [
      { text: 'Die Kartoffeln schälen und in gleich große Stücke (ca. 4 cm) schneiden.' },
      { text: 'Die Kartoffeln salzen und 25 Minuten über Dampf garen, bis ein Messer leicht hineingleitet.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 25, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
    ]),
  beilage('petersilienkartoffeln', 'Petersilienkartoffeln', { slot: 'saettigung', dativ: 'Petersilienkartoffeln', icon: '🥔', lead: 45 },
    '500 g Kartoffeln festkochend | 0.5 Bund Petersilie | 20 g Butter | Salz',
    [
      { text: 'Die Kartoffeln schälen und in gleich große Stücke schneiden. Die Petersilie fein hacken.' },
      { text: 'Die Kartoffeln salzen und 25 Minuten über Dampf garen, bis ein Messer leicht hineingleitet.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 25, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Die Butter in einem Topf schmelzen und die Kartoffeln mit der Petersilie darin schwenken.', settings: [bora('3', { note: 'Butter schmelzen' })] },
    ]),
  beilage('kartoffelpueree', 'Kartoffelpüree', { slot: 'saettigung', dativ: 'Kartoffelpüree', icon: '🥔', lead: 45 },
    '500 g Kartoffeln mehligkochend | 125 ml Milch | 30 g Butter | Muskatnuss | Salz',
    [
      { text: 'Die Kartoffeln schälen und in gleich große Stücke schneiden.' },
      { text: 'Die Kartoffeln salzen und 25 Minuten über Dampf weich garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 25, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Milch und Butter erwärmen, die Kartoffeln zugeben und zu Püree stampfen. Mit Muskatnuss und Salz abschmecken.', settings: [bora('3', { note: 'nicht kochen' })] },
    ]),
  beilage('bratkartoffeln', 'Bratkartoffeln', { slot: 'saettigung', dativ: 'Bratkartoffeln', icon: '🍳', lead: 80 },
    '600 g Kartoffeln festkochend | 1 Stk Zwiebel | 2 EL Butterschmalz | Salz | Pfeffer',
    [
      { text: 'Die Kartoffeln ungeschält über Dampf 25 Minuten garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 25, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Die Kartoffeln pellen, 20 Minuten abkühlen lassen und in Scheiben schneiden. Die Zwiebel fein würfeln.' },
      { text: 'Das Butterschmalz in einer großen Pfanne erhitzen und die Kartoffelscheiben darin in 15 Minuten goldbraun braten, dabei selten wenden.', settings: [bora('6', { minutes: 15, note: 'Pfanne' })] },
      { text: 'Die Zwiebel zugeben, 4 Minuten mitbraten und mit Salz und Pfeffer würzen.', settings: [bora('5', { minutes: 4 })] },
    ]),
  beilage('kroketten', 'Kroketten', { slot: 'saettigung', dativ: 'Kroketten', icon: '🥔', lead: 35 },
    '400 g Kroketten TK | Salz',
    [
      { text: 'Die gefrorenen Kroketten nebeneinander auf ein mit Backpapier belegtes Blech legen.' },
      { text: 'Bei 200 °C Heißluft auf Ebene 2 in ca. 20 Minuten goldbraun backen und nach der Hälfte wenden. Leicht salzen.', settings: [vzug('combair', 'Heißluft', 200, { minutes: 20, note: 'vorheizen, Ebene 2, einmal wenden' })] },
    ]),
  beilage('spaetzle', 'Spätzle', { slot: 'saettigung', dativ: 'Spätzle', icon: '🍝', lead: 15 },
    '400 g Spätzle frisch | 20 g Butter | Salz',
    [
      { text: 'Die Butter in einer Pfanne schmelzen.', settings: [bora('5', { note: 'Pfanne' })] },
      { text: 'Die Spätzle darin 5 Minuten schwenken, bis sie heiß und leicht gebräunt sind, und mit Salz abschmecken.', settings: [bora('5', { minutes: 5, note: 'Pfanne' })] },
    ]),
  beilage('bandnudeln', 'Bandnudeln', { slot: 'saettigung', dativ: 'Bandnudeln', icon: '🍝', lead: 20 },
    '200 g Bandnudeln | 10 g Butter | Salz',
    [
      { text: 'Reichlich Salzwasser aufkochen.', settings: [bora('Power', { note: 'Wasser aufkochen' })] },
      { text: 'Die Bandnudeln nach Packung in ca. 8 Minuten bissfest kochen.', settings: [bora('7', { minutes: 8, note: 'Nudeln' })] },
      { text: 'Die Nudeln abgießen und mit der Butter mischen.' },
    ]),
  beilage('reis', 'Reis', { slot: 'saettigung', dativ: 'Reis', icon: '🍚', lead: 30 },
    '150 g Langkornreis | Salz',
    [
      { text: 'Den Langkornreis in einem Sieb waschen und mit 230 ml Wasser und etwas Salz in eine flache Schale geben.' },
      { text: 'Die Schale auf den gelochten Garbehälter stellen und den Reis 22 Minuten über Dampf garen. Danach mit einer Gabel auflockern.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 22, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
    ]),
  beilage('kartoffelgratin', 'Kartoffelgratin', { slot: 'saettigung', dativ: 'Kartoffelgratin', icon: '🧀', lead: 75 },
    '500 g Kartoffeln festkochend | 150 ml Sahne | 100 ml Milch | 1 Zehe Knoblauch | 60 g Gruyère | 10 g Butter | Muskatnuss | Salz | Pfeffer',
    [
      { text: 'Die Kartoffeln schälen und in 3 mm dünne Scheiben hobeln, nicht waschen. Den Gruyère reiben.' },
      { text: 'Sahne und Milch mit dem zerdrückten Knoblauch, Salz, Pfeffer und Muskatnuss aufkochen.', settings: [bora('Power', { note: 'aufkochen' })] },
      { text: 'Eine Form mit der Butter ausstreichen, die Kartoffeln einschichten, mit der Sahnemilch übergießen und mit Gruyère bestreuen. Bei 170 °C ca. 50 Minuten goldbraun backen, bis ein Messer leicht durch die Kartoffeln gleitet.', settings: [vzug('combair', 'Heißluft', 170, { minutes: 50, note: 'vorheizen, Ebene 2' })] },
    ]),
  beilage('pommes', 'Pommes frites', { slot: 'saettigung', dativ: 'Pommes frites', icon: '🍟', lead: 35 },
    '400 g Pommes frites TK | Salz',
    [
      { text: 'Die gefrorenen Pommes frites in einer Schicht auf ein mit Backpapier belegtes Blech verteilen.' },
      { text: 'Bei 220 °C Heißluft auf Ebene 2 in ca. 22 Minuten knusprig backen, nach der Hälfte wenden und salzen.', settings: [vzug('combair', 'Heißluft', 220, { minutes: 22, note: 'vorheizen, Ebene 2, einmal wenden' })] },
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
  beilage('rosenkohl', 'Rosenkohl', { slot: 'gemuese', dativ: 'Rosenkohl', icon: '🥬', lead: 30, season: [10, 11, 12, 1, 2] },
    '500 g Rosenkohl | 20 g Butter | Muskatnuss | Salz',
    [
      { text: 'Den Rosenkohl putzen, den Strunk kürzen und unten kreuzweise einritzen.' },
      { text: 'Salzwasser aufkochen und den Rosenkohl darin 12 Minuten bissfest garen, dann abgießen.', settings: [bora('Power', { note: 'aufkochen' }), bora('6', { minutes: 12 })] },
      { text: 'Die Butter im Topf schmelzen, den Rosenkohl darin schwenken und mit Muskatnuss und Salz abschmecken.', settings: [bora('4', { note: 'schwenken' })] },
    ]),
  beilage('rahmwirsing', 'Rahmwirsing', { slot: 'gemuese', dativ: 'Rahmwirsing', icon: '🥬', lead: 30, season: [9, 10, 11, 12, 1, 2, 3] },
    '500 g Wirsing | 0.5 Stk Zwiebel | 10 g Butter | 100 ml Sahne | 100 ml Gemüsebrühe | Muskatnuss | Salz | Pfeffer',
    [
      { text: 'Den Wirsing vom Strunk befreien und in feine Streifen schneiden. Die Zwiebel würfeln.' },
      { text: 'Die Zwiebel in der Butter 3 Minuten glasig dünsten.', settings: [bora('4', { minutes: 3, note: 'Zwiebel' })] },
      { text: 'Wirsing, Gemüsebrühe und Sahne zugeben und 12 Minuten sämig garen. Mit Salz, Pfeffer und Muskatnuss abschmecken.', settings: [bora('3', { minutes: 12, note: 'Deckel halb drauf' })] },
    ]),
  beilage('speckbohnen', 'Speckbohnen', { slot: 'gemuese', dativ: 'Speckbohnen', icon: '🥓', lead: 35, season: [6, 7, 8, 9, 10] },
    '300 g Grüne Bohnen | 6 Scheibe Bacon | 10 g Butter | Salz | Pfeffer',
    [
      { text: 'Die Grünen Bohnen putzen. In kochendem Salzwasser 8 Minuten garen, kalt abschrecken und abtropfen lassen.', settings: [bora('Power', { note: 'aufkochen' }), bora('6', { minutes: 8 })] },
      { text: 'Die Bohnen in 6 Bündel teilen und jedes mit einer Scheibe Bacon umwickeln.' },
      { text: 'Die Bündel mit der Naht nach unten in der Butter rundum 6 Minuten braten und pfeffern.', settings: [bora('6', { minutes: 6, note: 'Pfanne' })] },
    ]),
  beilage('moehrengemuese', 'Möhrengemüse', { slot: 'gemuese', dativ: 'Möhrengemüse', icon: '🥕', lead: 30 },
    '400 g Möhre | 20 g Butter | 1 TL Zucker | 0.5 Bund Petersilie | Salz',
    [
      { text: 'Die Möhren schälen und in Scheiben schneiden. Die Petersilie hacken.' },
      { text: 'Die Möhren mit Butter und Zucker 3 Minuten andünsten.', settings: [bora('5', { minutes: 3, note: 'andünsten' })] },
      { text: '100 ml Wasser und Salz zugeben, die Möhren zugedeckt 12 Minuten bissfest garen und die Petersilie unterheben.', settings: [bora('3', { minutes: 12, note: 'Deckel drauf' })] },
    ]),
  beilage('erbsen-moehren', 'Erbsen und Möhren', { slot: 'gemuese', dativ: 'Erbsen und Möhren', icon: '🥕', lead: 15 },
    '300 g Erbsen und Möhren TK | 15 g Butter | 1 Prise Zucker | Salz',
    [
      { text: 'Die Butter in einem Topf schmelzen, die gefrorenen Erbsen und Möhren mit 3 EL Wasser zugeben.', settings: [bora('5', { note: 'Butter schmelzen' })] },
      { text: 'Zugedeckt 8 Minuten garen und mit Zucker und Salz abschmecken.', settings: [bora('4', { minutes: 8, note: 'Deckel drauf' })] },
    ]),
  beilage('sauerkraut', 'Sauerkraut', { slot: 'gemuese', dativ: 'Sauerkraut', icon: '🥬', lead: 45 },
    '500 g Sauerkraut | 0.5 Stk Zwiebel | 1 EL Butterschmalz | 100 ml Apfelsaft | 1 Blatt Lorbeerblatt | 4 Stk Wacholderbeere | Salz',
    [
      { text: 'Die Zwiebel fein würfeln und im Butterschmalz 3 Minuten glasig dünsten.', settings: [bora('4', { minutes: 3, note: 'Zwiebel' })] },
      { text: 'Das Sauerkraut lockern und mit Apfelsaft, Lorbeerblatt und Wacholderbeeren zugeben. Zugedeckt 30 Minuten köcheln lassen und bei Bedarf etwas Wasser nachgießen.', settings: [bora('3', { minutes: 30, note: 'Deckel drauf' })] },
      { text: 'Lorbeerblatt und Wacholderbeeren herausnehmen und das Sauerkraut mit Salz abschmecken.' },
    ]),
  beilage('brokkoli', 'Brokkoli', { slot: 'gemuese', dativ: 'Brokkoli', icon: '🥦', lead: 20, season: [6, 7, 8, 9, 10] },
    '500 g Brokkoli | 10 g Butter | Muskatnuss | Salz',
    [
      { text: 'Den Brokkoli in Röschen teilen, den Stiel schälen und in Stücke schneiden.' },
      { text: 'Den Brokkoli 8 Minuten über Dampf bissfest garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 8, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Mit der Butter mischen und mit Salz und Muskatnuss würzen.' },
    ]),
  beilage('blumenkohl', 'Blumenkohl mit Butterbröseln', { slot: 'gemuese', dativ: 'Blumenkohl mit Butterbröseln', icon: '🥦', lead: 25, season: [6, 7, 8, 9, 10, 11] },
    '0.5 Stk Blumenkohl | 30 g Butter | 2 EL Paniermehl | Muskatnuss | Salz',
    [
      { text: 'Den Blumenkohl in Röschen teilen und salzen.' },
      { text: 'Den Blumenkohl 12 Minuten über Dampf bissfest garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 12, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
      { text: 'Die Butter in einer Pfanne aufschäumen, das Paniermehl darin 3 Minuten goldbraun rösten, mit Muskatnuss würzen und über den Blumenkohl geben.', settings: [bora('4', { minutes: 3, note: 'Brösel' })] },
    ]),
  beilage('spargel', 'Spargel', { slot: 'gemuese', dativ: 'weißem Spargel', icon: '🌱', lead: 40, season: [4, 5, 6] },
    '500 g Spargel weiß | 20 g Butter | 1 TL Zucker | Salz',
    [
      { text: 'Den Spargel vom Kopf zum Ende hin schälen und die holzigen Enden abschneiden.' },
      { text: 'Den Spargel mit Salz, Zucker und Butter in eine flache Schale geben und 25 Minuten über Dampf garen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 25, note: 'Wasserbehälter füllen, gelocht, Ebene 2' })] },
    ]),
]

export const SIDE_BY_ID: Record<string, SideRecipe> = Object.fromEntries(SIDES.map((s) => [s.id, s]))
