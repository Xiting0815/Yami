/**
 * Markierungen: Welche Zutaten und Schritte eines Hauptrezepts gehören zur Beilage? (Rezept-Id → höchstens eine je Platz)
 * Nur markierte Gerichte haben tauschbare Beilagen. Zusammenbau: `composeEntry` in src/sides.ts, Prüfung: `npm run check-data`.
 *
 * So markierst du ein Rezept:
 * 1. Die Beilage braucht eigene Schritte. Steckt sie mit etwas anderem in einem Schritt („Klöße garen, Braten aufschneiden“),
 *    den Schritt teilen. Der letzte Schritt (Anrichten) bleibt stehen und nennt die Beilage nicht („mit der Sauce anrichten“).
 * 2. Klassische Schritte (recipes-*.ts) und Geräte-Schritte (device-steps/*.ts) müssen gleich viele sein und sich Schritt für
 *    Schritt entsprechen, denn `steps` gilt für beide.
 * 3. Eintrag hier:
 *      slot   'saettigung' (Klöße, Kartoffeln, Nudeln, Reis, Brot) oder 'gemuese'
 *      is     Beilage aus beilagen.ts, die im Kern dieselbe ist (ihre Wahl = Original, sie wird nicht extra angeboten). Nur
 *             Ähnliches zählt nicht: Rigatoni sind keine Bandnudeln, Rosenkohl mit Speck ist nicht Rosenkohl → `is` weglassen
 *      label  Name im Original, wenn er vom Titel der Beilage abweicht; Pflicht ohne `is`
 *      parts  Zutaten der Beilage, Namen wie in der Zutatenliste. Braucht das Gericht einen Teil selbst: `amount` = Anteil der
 *             Beilage in der Einheit der Zeile (2 Zwiebeln, eine davon im Knödel → { name: 'Zwiebel', amount: 1 })
 *      steps  Nummern der Schritte, ab 0 gezählt
 *    Salz und Pfeffer nicht aufführen, die braucht das Gericht immer.
 */
import type { SideMark } from '../types'
import { INTL_SIDE_MARKS } from './side-marks-intl'

export const SIDE_MARKS: Record<string, SideMark[]> = {
  ...INTL_SIDE_MARKS,
  'weihnachtsgans': [
    { slot: 'saettigung', is: 'kloesse-fertig', parts: [{ name: 'Kartoffelklöße fertig' }], steps: [7] },
    { slot: 'gemuese', is: 'apfelrotkohl-glas', parts: [{ name: 'Apfelrotkohl' }], steps: [6] },
  ],
  'entenkeulen-rotkohl': [
    { slot: 'saettigung', is: 'kloesse-fertig', label: 'Klöße', parts: [{ name: 'Kartoffelknödel halb und halb' }], steps: [4] },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Rotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel säuerlich' }, { name: 'Rotweinessig' }, { name: 'Zucker' }, { name: 'Lorbeerblatt' }],
      steps: [3],
    },
  ],
  'rinderschmorbraten-rotwein': [
    {
      // Butter: 10 g für die Zwiebel und 10 g für die Knödelscheiben, 20 g bleiben für die Sauce
      slot: 'saettigung', is: 'serviettenknoedel',
      parts: [
        { name: 'Brötchen vom Vortag' }, { name: 'Milch' }, { name: 'Ei' }, { name: 'Petersilie' }, { name: 'Muskatnuss' },
        { name: 'Zwiebel', amount: 1 }, { name: 'Butter', amount: 20 },
      ],
      steps: [3, 4, 7],
    },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Apfelrotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel' }, { name: 'Rotweinessig' }, { name: 'Zucker' }, { name: 'Nelke' }],
      steps: [5],
    },
  ],
  // ───────────── Deutsche Küche ─────────────
  'rinderrouladen': [
    // 10 g Stärke binden die Sauce
    { slot: 'saettigung', is: 'kloesse-selbst', label: 'Kartoffelklöße', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Speisestärke', amount: 30 }, { name: 'Muskatnuss' }], steps: [5, 6] },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Rotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel' }, { name: 'Rotweinessig' }, { name: 'Zucker' }, { name: 'Lorbeerblatt' }, { name: 'Nelke' }],
      steps: [4],
    },
  ],
  'sauerbraten': [
    { slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln mehligkochend' }], steps: [5] },
    { slot: 'gemuese', is: 'rotkohl-selbst', label: 'Rotkohl', parts: [{ name: 'Rotkohl' }], steps: [6] },
  ],
  'schweinebraten': [
    { slot: 'saettigung', is: 'semmelknoedel', parts: [{ name: 'Brötchen vom Vortag' }, { name: 'Milch' }, { name: 'Ei' }, { name: 'Petersilie' }], steps: [4, 5] },
  ],
  'jaegerschnitzel': [{ slot: 'saettigung', is: 'spaetzle', parts: [{ name: 'Spätzle frisch' }, { name: 'Butter' }], steps: [4] }],
  'paprikaschnitzel': [{ slot: 'saettigung', is: 'pommes', label: 'Pommes', parts: [{ name: 'Pommes frites TK' }], steps: [2] }],
  'rahmschnitzel': [{ slot: 'saettigung', is: 'spaetzle', label: 'Butterspätzle', parts: [{ name: 'Spätzle frisch' }, { name: 'Butter' }], steps: [4] }],
  'cordon-bleu': [
    // Butterschmalz: 60 g zum Ausbacken der Schnitzel, 20 g für die Kartoffeln
    {
      slot: 'saettigung', is: 'bratkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Zwiebel' }, { name: 'Speckwürfel' }, { name: 'Butterschmalz', amount: 20 }],
      steps: [0, 3],
    },
  ],
  'koenigsberger-klopse': [{ slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [1] }],
  'frikadellen': [
    {
      slot: 'saettigung', is: 'kartoffelpueree',
      parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter', amount: 30 }, { name: 'Muskatnuss' }],
      steps: [2, 5],
    },
    { slot: 'gemuese', is: 'erbsen-moehren', parts: [{ name: 'Erbsen und Möhren TK' }, { name: 'Butter', amount: 10 }], steps: [4] },
  ],
  'rindergulasch': [{ slot: 'saettigung', is: 'bandnudeln', parts: [{ name: 'Bandnudeln' }], steps: [5] }],
  'szegediner-gulasch': [{ slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [3] }],
  'kassler-sauerkraut': [
    // Das Fleisch gart auf dem Sauerkraut, das bleibt deshalb Teil des Gerichts
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter' }, { name: 'Muskatnuss' }], steps: [2, 3] },
  ],
  'leberkaese': [
    {
      slot: 'saettigung', is: 'bratkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Zwiebel' }, { name: 'Butterschmalz', amount: 2 }, { name: 'Kümmel' }],
      steps: [0, 1],
    },
  ],
  'bratwurst-sauerkraut': [
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter' }, { name: 'Muskatnuss' }], steps: [1, 2] },
    {
      slot: 'gemuese', is: 'sauerkraut',
      parts: [{ name: 'Sauerkraut' }, { name: 'Zwiebel' }, { name: 'Speckwürfel' }, { name: 'Kümmel' }, { name: 'Lorbeerblatt' }],
      steps: [0],
    },
  ],
  'currywurst': [{ slot: 'saettigung', is: 'pommes', label: 'Pommes', parts: [{ name: 'Pommes frites TK' }], steps: [2] }],
  'senfeier': [
    // Die 30 g Butter braucht die Senfsauce
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Muskatnuss' }], steps: [0, 3] },
  ],
  'spinat-spiegelei': [{ slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [0] }],
  'huehnerfrikassee': [{ slot: 'saettigung', is: 'reis', parts: [{ name: 'Langkornreis' }], steps: [1] }],
  'haehnchen-rahm-bandnudeln': [{ slot: 'saettigung', is: 'bandnudeln', parts: [{ name: 'Bandnudeln' }], steps: [0] }],
  'schweinemedaillons-pfefferrahm': [{ slot: 'saettigung', is: 'spaetzle', parts: [{ name: 'Spätzle frisch' }, { name: 'Butter' }], steps: [4] }],
  'kohlrouladen': [{ slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [6] }],
  'hackbraten': [
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter' }, { name: 'Muskatnuss' }], steps: [4] },
  ],
  'matjes-hausfrauenart': [{ slot: 'saettigung', is: 'salzkartoffeln', label: 'Pellkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [0] }],
  'gruene-sosse': [{ slot: 'saettigung', is: 'salzkartoffeln', label: 'Pellkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [0] }],
  'tafelspitz': [{ slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [3] }],
  'schweinshaxe': [
    { slot: 'saettigung', is: 'kloesse-fertig', label: 'Kartoffelknödel', parts: [{ name: 'Kartoffelknödel halb und halb' }], steps: [4] },
    // Der Kümmel würzt vor allem die Haxen und bleibt beim Gericht
    { slot: 'gemuese', is: 'krautsalat', parts: [{ name: 'Weißkohl' }, { name: 'Weißweinessig' }, { name: 'Sonnenblumenöl' }, { name: 'Zucker' }], steps: [3] },
  ],
  'leber-berliner-art': [
    // Die andere Hälfte der Butter ist für die Apfelringe
    {
      slot: 'saettigung', is: 'kartoffelpueree',
      parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter', amount: 20 }, { name: 'Muskatnuss' }],
      steps: [0],
    },
  ],
  'spargel-hollandaise': [{ slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [0] }],
  'linsen-spaetzle': [{ slot: 'saettigung', is: 'spaetzle', parts: [{ name: 'Spätzle frisch' }, { name: 'Butter' }], steps: [3] }],
  'zwiebelrostbraten': [{ slot: 'saettigung', is: 'spaetzle', label: 'Butterspätzle', parts: [{ name: 'Spätzle frisch' }, { name: 'Butter' }], steps: [4] }],
  'pannfisch': [
    {
      slot: 'saettigung', is: 'bratkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Zwiebel' }, { name: 'Butterschmalz', amount: 1 }],
      steps: [0, 1],
    },
  ],
  'gruenkohl': [
    // 1 EL Zucker: ein Rest (die Prise) bleibt für den Kohl
    { slot: 'saettigung', label: 'Karamellkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Butter' }, { name: 'Zucker', amount: 0.75 }], steps: [3] },
  ],
  'schaschlik-pfanne': [{ slot: 'saettigung', is: 'reis', parts: [{ name: 'Langkornreis' }], steps: [3] }],
  'kotelett-rahmkohlrabi': [
    { slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [0] },
    {
      slot: 'gemuese', is: 'rahmkohlrabi',
      parts: [{ name: 'Kohlrabi' }, { name: 'Sahne' }, { name: 'Gemüsebrühe' }, { name: 'Butter' }, { name: 'Weizenmehl' }, { name: 'Petersilie' }, { name: 'Muskatnuss' }],
      steps: [1],
    },
  ],
  'gaensekeulen-rotkohl': [
    { slot: 'saettigung', is: 'kloesse-fertig', label: 'Kartoffelklöße', parts: [{ name: 'Kartoffelknödel halb und halb' }], steps: [5] },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Rotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel säuerlich' }, { name: 'Rotweinessig' }, { name: 'Zucker' }, { name: 'Lorbeerblatt' }, { name: 'Nelke' }],
      steps: [4],
    },
  ],
  'entenbrust-orangensauce': [
    {
      slot: 'saettigung', is: 'kartoffelgratin',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Sahne' }, { name: 'Knoblauch' }, { name: 'Gruyère' }, { name: 'Muskatnuss' }],
      steps: [0],
    },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Rotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel säuerlich' }, { name: 'Rotweinessig' }, { name: 'Zucker' }],
      steps: [1],
    },
  ],
  'kalbsbraten-rahmsauce': [
    // Die andere Hälfte der Butter ist für die Champignons
    { slot: 'saettigung', is: 'spaetzle', parts: [{ name: 'Spätzle frisch' }, { name: 'Butter', amount: 0.5 }], steps: [3] },
  ],
  'rinderfilet-rotweinjus': [
    { slot: 'gemuese', is: 'speckbohnen', parts: [{ name: 'Grüne Bohnen' }, { name: 'Bacon' }], steps: [3, 5] },
    // 40 g Butter braucht der Jus
    {
      slot: 'saettigung', label: 'Herzoginkartoffeln',
      parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Eigelb' }, { name: 'Muskatnuss' }, { name: 'Butter', amount: 30 }],
      steps: [2, 4],
    },
  ],
  'roastbeef-remoulade': [
    {
      slot: 'saettigung', is: 'bratkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Speckwürfel' }, { name: 'Zwiebel' }, { name: 'Butterschmalz', amount: 1 }],
      steps: [2, 4],
    },
  ],
  'schaeufele-kloesse': [
    { slot: 'saettigung', is: 'kloesse-selbst', label: 'Kartoffelklöße', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Brötchen vom Vortag' }, { name: 'Butter' }], steps: [3, 4, 5] },
    {
      slot: 'gemuese', label: 'Speck-Krautsalat',
      parts: [{ name: 'Weißkohl' }, { name: 'Speckwürfel' }, { name: 'Weißweinessig' }, { name: 'Sonnenblumenöl' }, { name: 'Zucker' }],
      steps: [6],
    },
  ],
  'krustenbraten-dunkelbier': [
    // 1 Zwiebel gehört in den Bratensud
    {
      slot: 'saettigung', label: 'Brezenknödel',
      parts: [
        { name: 'Laugenbrezel' }, { name: 'Milch' }, { name: 'Ei' }, { name: 'Petersilie' }, { name: 'Muskatnuss' },
        { name: 'Zwiebel', amount: 1 }, { name: 'Butter', amount: 10 },
      ],
      steps: [3, 4],
    },
    {
      slot: 'gemuese', label: 'Rosenkohl mit Maronen',
      parts: [{ name: 'Rosenkohl' }, { name: 'Maronen vorgegart' }, { name: 'Zucker' }, { name: 'Butter', amount: 20 }],
      steps: [5],
    },
  ],
  'schweinefilet-speckmantel': [
    {
      slot: 'gemuese', is: 'rahmwirsing',
      parts: [{ name: 'Wirsing' }, { name: 'Zwiebel' }, { name: 'Kalbsfond' }, { name: 'Sahne' }, { name: 'Muskatnuss' }, { name: 'Butter', amount: 10 }],
      steps: [2],
    },
    { slot: 'saettigung', is: 'schupfnudeln', parts: [{ name: 'Schupfnudeln' }, { name: 'Butter', amount: 10 }], steps: [3] },
  ],
  'lammkeule-rosmarinjus': [
    // Butter: 20 g für den Jus, je 10 g für Gratin und Bohnen; 2 Knoblauchzehen braten mit der Keule an
    {
      slot: 'saettigung', is: 'kartoffelgratin',
      parts: [
        { name: 'Kartoffeln festkochend' }, { name: 'Sahne' }, { name: 'Milch' }, { name: 'Gruyère' }, { name: 'Muskatnuss' },
        { name: 'Butter', amount: 10 }, { name: 'Knoblauch', amount: 1 },
      ],
      steps: [2],
    },
    { slot: 'gemuese', is: 'gruene-bohnen', parts: [{ name: 'Grüne Bohnen' }, { name: 'Butter', amount: 10 }, { name: 'Knoblauch', amount: 1 }], steps: [4] },
  ],
  'puten-champignon-geschnetzeltes': [{ slot: 'saettigung', is: 'reis', parts: [{ name: 'Langkornreis' }], steps: [0] }],
  'seelachs-gemuesebett': [{ slot: 'saettigung', is: 'salzkartoffeln', label: 'Dillkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Dill' }], steps: [0, 4] }],
  'zander-gurkengemuese': [
    // Die andere Hälfte vom Dill kommt ins Gurkengemüse
    { slot: 'saettigung', is: 'salzkartoffeln', label: 'Dillkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Dill', amount: 0.25 }], steps: [0, 4] },
    // Die andere Hälfte der Butter ist zum Braten des Zanders
    {
      slot: 'gemuese', is: 'gurkengemuese',
      parts: [
        { name: 'Salatgurke' }, { name: 'Zwiebel' }, { name: 'Gemüsebrühe' }, { name: 'Crème fraîche' }, { name: 'Weizenmehl' },
        { name: 'Butter', amount: 0.5 }, { name: 'Dill', amount: 0.25 },
      ],
      steps: [1, 2],
    },
  ],
  'schweinefilet-bohnen': [
    // Bohnen nicht markiert: Die Medaillons braten im Fett vom Bacon, der an die Bohnen kommt
    { slot: 'saettigung', is: 'salzkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }], steps: [0] },
  ],
  'rosenkohl-speck-bratwurst': [
    { slot: 'saettigung', is: 'kartoffelpueree', parts: [{ name: 'Kartoffeln mehligkochend' }, { name: 'Milch' }, { name: 'Butter' }, { name: 'Muskatnuss' }], steps: [2, 3] },
    {
      slot: 'gemuese', label: 'Rosenkohl mit Speck',
      parts: [{ name: 'Rosenkohl' }, { name: 'Speckwürfel' }, { name: 'Zwiebel' }, { name: 'Olivenöl' }],
      steps: [0, 1],
    },
  ],
  'rahm-rosenkohl-frikadellen': [
    { slot: 'saettigung', is: 'petersilienkartoffeln', label: 'Salzkartoffeln mit Petersilie', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Petersilie' }], steps: [1] },
    {
      slot: 'gemuese', label: 'Rahm-Rosenkohl',
      parts: [{ name: 'Rosenkohl' }, { name: 'Butter' }, { name: 'Sahne' }, { name: 'Gemüsebrühe' }, { name: 'Muskatnuss' }],
      steps: [2],
    },
  ],
  'rosenkohl-speck-kasseler': [
    { slot: 'saettigung', is: 'petersilienkartoffeln', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Petersilie' }], steps: [0] },
    {
      slot: 'gemuese', label: 'Rosenkohl mit Speck',
      parts: [{ name: 'Rosenkohl' }, { name: 'Speckwürfel' }, { name: 'Zwiebel' }, { name: 'Butter' }, { name: 'Muskatnuss' }],
      steps: [1, 2, 3],
    },
  ],
  'cheeseburger-classic': [
    { slot: 'saettigung', is: 'pommes', label: 'Pommes', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Sonnenblumenöl', amount: 1 }], steps: [0, 2] },
  ],
  'smashed-burger': [{ slot: 'saettigung', is: 'pommes', label: 'Pommes', parts: [{ name: 'Pommes frites TK' }], steps: [1] }],
  'berliner-eisbein': [
    // 1 Zwiebel kommt in den Sud
    { slot: 'gemuese', is: 'sauerkraut', parts: [{ name: 'Sauerkraut' }, { name: 'Zwiebel', amount: 1 }, { name: 'Schweineschmalz' }], steps: [3] },
    // Gelbe Schälerbsen machen satt wie Kartoffeln; das Erbsenpüree der Bibliothek ist aus grünen Erbsen
    { slot: 'saettigung', label: 'Erbspüree', parts: [{ name: 'Schälerbsen gelb' }, { name: 'Butter' }, { name: 'Majoran' }], steps: [2] },
  ],
  'thueringer-rostbraetel': [
    {
      slot: 'saettigung', is: 'bratkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Speckwürfel' }, { name: 'Butterschmalz' }, { name: 'Petersilie' }],
      steps: [1, 2],
    },
  ],
  'kalbsrahmgulasch': [{ slot: 'saettigung', is: 'bandnudeln', parts: [{ name: 'Bandnudeln' }], steps: [4] }],
  'rinderbraten-biersosse': [
    { slot: 'saettigung', is: 'kloesse-fertig', label: 'Kartoffelknödel', parts: [{ name: 'Kartoffelknödel halb und halb' }], steps: [4] },
    { slot: 'gemuese', is: 'apfelrotkohl-glas', parts: [{ name: 'Apfelrotkohl' }], steps: [5] },
  ],
  'kasseler-im-brotteig': [
    { slot: 'gemuese', is: 'sauerkraut', parts: [{ name: 'Sauerkraut' }, { name: 'Zwiebel' }, { name: 'Butterschmalz' }], steps: [4] },
  ],
  'schwarzwurzeln-kalbsschnitzel': [
    // 20 g Butter braucht die Rahmsauce
    {
      slot: 'saettigung', is: 'petersilienkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Petersilie' }, { name: 'Butter', amount: 20 }],
      steps: [1, 5],
    },
    // Mehl: 1 EL (10 g) für die Rahmsauce, der Rest zum Wenden der Schnitzel
    {
      slot: 'gemuese', label: 'Schwarzwurzeln in Rahm',
      parts: [
        { name: 'Schwarzwurzeln' }, { name: 'Zitrone' }, { name: 'Gemüsebrühe' }, { name: 'Sahne' }, { name: 'Muskatnuss' },
        { name: 'Butter', amount: 20 }, { name: 'Weizenmehl', amount: 10 },
      ],
      steps: [0, 2, 3],
    },
  ],
  'brathering-bratkartoffeln': [
    {
      slot: 'saettigung', is: 'bratkartoffeln',
      parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Zwiebel' }, { name: 'Speckwürfel' }, { name: 'Butterschmalz', amount: 1 }],
      steps: [0, 2],
    },
  ],
  'hirschgulasch-semmelknoedel': [
    { slot: 'saettigung', is: 'semmelknoedel', parts: [{ name: 'Brötchen vom Vortag' }, { name: 'Milch' }, { name: 'Ei' }, { name: 'Petersilie' }], steps: [3, 4] },
  ],
  'wiener-schnitzel': [
    {
      slot: 'saettigung', is: 'kartoffelsalat', label: 'Kartoffel-Gurken-Salat',
      parts: [
        { name: 'Kartoffeln festkochend' }, { name: 'Salatgurke' }, { name: 'Zwiebel' }, { name: 'Gemüsebrühe' }, { name: 'Weißweinessig' },
        { name: 'Sonnenblumenöl' }, { name: 'Senf mittelscharf' }, { name: 'Schnittlauch' }, { name: 'Zucker' },
      ],
      steps: [0, 1, 2],
    },
  ],
  'backfisch': [
    { slot: 'saettigung', is: 'kartoffelsalat', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Zwiebel' }, { name: 'Gemüsebrühe' }, { name: 'Weißweinessig' }], steps: [0, 1] },
  ],
  'scholle-finkenwerder': [
    { slot: 'saettigung', is: 'kartoffelsalat', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Zwiebel' }, { name: 'Gemüsebrühe' }, { name: 'Weißweinessig' }], steps: [0] },
  ],
  'zuercher-geschnetzeltes': [
    { slot: 'saettigung', is: 'roesti', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Butterschmalz', amount: 1 }], steps: [0, 1] },
  ],
  'lammhaxen-polenta': [
    { slot: 'saettigung', is: 'polenta', parts: [{ name: 'Polenta' }, { name: 'Milch' }, { name: 'Parmigiano Reggiano' }, { name: 'Butter' }], steps: [3] },
  ],
  'haehnchen-paprika-pfanne': [
    { slot: 'saettigung', is: 'ofenkartoffeln', label: 'Kartoffelspalten', parts: [{ name: 'Kartoffeln festkochend' }, { name: 'Paprikapulver edelsüß' }, { name: 'Sonnenblumenöl', amount: 1 }], steps: [0] },
  ],
  'bacon-bbq-burger': [
    {
      slot: 'gemuese', label: 'Coleslaw',
      parts: [{ name: 'Weißkohl' }, { name: 'Möhre' }, { name: 'Mayonnaise' }, { name: 'Joghurt natur' }, { name: 'Apfelessig' }, { name: 'Zucker' }],
      steps: [0],
    },
  ],
}
