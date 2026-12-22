/**
 * Übliche Gewichte je Rezept-Einheit (g), die in GRAMS (nutrition.ts) und den Zutaten-Dateien fehlen. Wird dort je Einheit
 * ergänzt – vorhandene Werte gehen vor. In die Packungseinheit rechnet `toBase` (src/kitchen/base.ts) über das Gewicht um; nur wo
 * das nicht passt (Saft, Brühpulver), steht unten ein eigener Faktor.
 */
type Table = Record<string, Record<string, number>>

/** gleiches Gewicht für mehrere Zutaten */
const each = (names: string[], w: Record<string, number>): Table => Object.fromEntries(names.map((n) => [n, w]))

export const UNIT_GRAMS: Table = {
  // Gemüse & Obst
  Ingwer: { Stk: 30, Scheibe: 3 },
  Champignons: { Stk: 15 }, 'Champignons braun': { Stk: 15 }, Kräuterseitlinge: { Stk: 50 }, Shiitake: { Stk: 10 },
  Datteltomaten: { Stk: 10 }, Kirschtomaten: { Stk: 15 }, Tomate: { Scheibe: 15 },
  'Kartoffeln festkochend': { Stk: 100 }, 'Kartoffeln mehligkochend': { Stk: 100 },
  Rosenkohl: { Stk: 15 }, 'Rote Bete gekocht': { Stk: 100 }, Radieschen: { Stk: 10 }, Zwetschgen: { Stk: 30 },
  'Spargel weiß': { Stk: 60 }, Schwarzwurzeln: { Stk: 80 }, 'Maronen vorgegart': { Stk: 8 }, 'Mango TK': { Stk: 300 },
  Möhre: { Bund: 500 }, Kopfsalat: { Blatt: 10 }, Weißkohl: { Blatt: 50 }, Wirsing: { Blatt: 40 },
  Zwiebel: { EL: 10, Scheibe: 10 }, 'Zwiebel rot': { EL: 10, Scheibe: 10 }, Schalotte: { EL: 10 },
  Salatgurke: { Scheibe: 5 }, Zitrone: { Scheibe: 8 }, Limette: { Scheibe: 6 }, Orange: { Scheibe: 15 },
  // Kräuter
  ...each(['Petersilie', 'Dill', 'Koriander', 'Basilikum', 'Thai-Basilikum'], { Zweig: 2, EL: 4, TL: 1.5 }),
  Basilikum: { Zweig: 2, Blatt: 0.5, EL: 4, TL: 1.5 },
  Schnittlauch: { EL: 4, TL: 1.5 }, Bohnenkraut: { Zweig: 2 }, Salbei: { Zweig: 2, EL: 4, TL: 1.5 },
  ...each(['Thymian', 'Rosmarin', 'Majoran frisch'], { Bund: 15, EL: 3, TL: 1 }),
  // Konserven, Nüsse, Getränke
  ...each(['Kichererbsen', 'Weiße Bohnen', 'Cannellini-Bohnen', 'Borlotti-Bohnen'], { Glas: 240 }),
  Kidneybohnen: { Glas: 250 }, Mais: { Glas: 285 }, Sauerkraut: { Dose: 770 },
  'Passierte Tomaten': { Dose: 400, Glas: 690 }, Tomatenmark: { Dose: 70 }, 'Pfirsichhälften': { Stk: 60 },
  'Oliven schwarz': { Stk: 4 }, 'Getrocknete Tomaten in Öl': { Stk: 8 }, Backpflaumen: { Stk: 8 },
  Mandeln: { Stk: 1 }, Haselnusskerne: { Stk: 1 }, Walnusskerne: { Stk: 4 },
  Rotwein: { Glas: 150 }, Weißwein: { Glas: 150 }, Apfelsaft: { Glas: 200 }, Milch: { Glas: 200 },
  // 1 Brühwürfel ergibt 500 ml (Brühe wird überall als fertige Brühe in ml gerechnet)
  ...each(['Gemüsebrühe', 'Hühnerbrühe', 'Rinderbrühe', 'Gemüsebrühe Würfel', 'Hühnerbrühe Würfel', 'Rinderbrühe Würfel'], { Stk: 500 }),
  // Gewürze & Backen
  Lorbeerblatt: { Stk: 0.2 }, Muskatnuss: { Stk: 5 }, Pfefferkörner: { Stk: 0.05 },
  Vanillezucker: { EL: 12, TL: 4 }, Backpulver: { EL: 12 }, Löffelbiskuits: { Stk: 8 },
  // Milchprodukte & Teig
  Eiklar: { Stk: 35 }, Camembert: { Stk: 250 }, Feta: { Stk: 200 }, 'Tofu natur': { Stk: 200 }, Mozzarella: { Scheibe: 15 },
  'Joghurt natur': { Becher: 150 }, ...each(['Gouda gerieben', 'Bergkäse', 'Gruyère', 'Provolone', 'Manchego'], { Scheibe: 25 }),
  Schmelzkäse: { Scheibe: 20 }, Filoteig: { Blatt: 25 }, 'Kartoffelklöße fertig': { Stk: 80 },
  // Fleisch & Wurst
  Hähnchenbrustfilet: { Stk: 180 }, Hähnchenschenkelfilet: { Stk: 100 }, Hähnchenflügel: { Stk: 90 }, Entenbrust: { Stk: 350 },
  'Kasseler Kotelett': { Stk: 180 }, 'Kasseler Nacken': { Scheibe: 150 }, Schweinefilet: { Stk: 500 },
  Schweinenacken: { Stk: 180, Scheibe: 180 }, Rinderhüfte: { Stk: 200 }, Rinderfilet: { Stk: 200 }, Lammkotelett: { Stk: 80 },
  Schweinebäckchen: { Stk: 120 }, Kalbsleber: { Scheibe: 120 }, Rinderleber: { Scheibe: 120 },
  Schweinebauch: { Scheibe: 100 }, 'Schweinebauch dünn geschnitten': { Scheibe: 30 }, Speckwürfel: { Scheibe: 15 },
  Pancetta: { Scheibe: 10 }, Katenschinken: { Scheibe: 15 }, Mortadella: { Scheibe: 15 }, Fleischwurst: { Scheibe: 15 },
  Blutwurst: { Scheibe: 20 }, Salami: { Scheibe: 8 }, 'Salami piccante': { Scheibe: 5 },
  // Fisch
  Kabeljaufilet: { Stk: 150 }, Seelachsfilet: { Stk: 150 }, Zanderfilet: { Stk: 150 }, 'Heringsfilet frisch': { Stk: 70 },
  'Thunfischsteak TK': { Stk: 125 }, 'Garnelen roh TK': { Stk: 12 },
}

/** Rezept-Einheit → Packungseinheit, wo das Gewicht nicht passt */
export const UNIT_CONVERT: Table = {
  // Saft: eine Zitrone ergibt ca. 45 ml, eine Limette 30 ml, eine Orange 80 ml
  Zitrone: { EL: 1 / 3, TL: 1 / 9, ml: 1 / 45 },
  Limette: { EL: 1 / 2, TL: 1 / 6, ml: 1 / 30 },
  Orange: { EL: 3 / 16, TL: 1 / 16, ml: 1 / 80 },
  // Brühpulver/-würfel: 10 g ergeben 500 ml
  ...each(['Gemüsebrühe', 'Hühnerbrühe', 'Rinderbrühe', 'Gemüsebrühe Pulver', 'Hühnerbrühe Pulver', 'Rinderbrühe Pulver', 'Gemüsebrühe Würfel', 'Hühnerbrühe Würfel', 'Rinderbrühe Würfel'], { g: 50 }),
}
