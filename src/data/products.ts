/**
 * Einkaufsdaten je Zutat: typische Packung, geschätzter Discounterpreis (Aldi/Lidl, Stand 2026)
 * und Haltbarkeit. Preise lassen sich in der App korrigieren.
 *
 * pack    – Packungsgröße in der Basiseinheit `unit`
 * price   – Preis pro Packung in €
 * shelf   – Tage haltbar ab Einkauf
 * opened  – Tage haltbar, sobald angebrochen (Standard: wie shelf)
 * packName – Bezeichnung auf der Einkaufsliste (z. B. "Becher"); ohne = lose Ware
 * yields – Packung „ergibt“ die Menge (Brühpulver: 1 Glas ergibt 7,5 l fertige Brühe); pack ist dann die fertige Menge
 */
import { SHOP_ALIAS } from './catalog'
import { sliceG, yieldStock, type RawRecipe } from './define'
import { EXTRA_CONVERT, EXTRA_PRODUCTS, EXTRA_YIELDS } from './extra'
import { UNIT_CONVERT } from './unit-weights'

export interface Product {
  pack: number
  unit: string
  price: number
  shelf: number
  opened?: number
  packName?: string
  yields?: boolean
}

function p(pack: number, unit: string, price: number, shelf: number, opened?: number, packName?: string, yields?: boolean): Product {
  return yields ? { pack, unit, price, shelf, opened, packName, yields } : { pack, unit, price, shelf, opened, packName }
}

const LONG = 365

export const PRODUCTS: Record<string, Product> = {
  // ───── Gemüse, Obst & Kräuter ─────
  Banane: p(1, 'Stk', 0.25, 6),
  Ananas: p(900, 'g', 1.99, 5, 3, 'Stk'),
  Apfel: p(1, 'Stk', 0.35, 21),
  Aubergine: p(1, 'Stk', 0.99, 7),
  Basilikum: p(1, 'Bund', 1.49, 6, 6, 'Topf'),
  Birne: p(1, 'Stk', 0.45, 10),
  'Blattspinat frisch': p(300, 'g', 1.79, 4, 2, 'Beutel'),
  Blumenkohl: p(1, 'Stk', 1.99, 7),
  Bohnenkraut: p(1, 'Bund', 1.29, 5),
  Brokkoli: p(500, 'g', 1.49, 5, 4, 'Kopf'),
  Champignons: p(400, 'g', 1.69, 5, 3, 'Schale'),
  'Champignons braun': p(250, 'g', 1.49, 5, 3, 'Schale'),
  Chicorée: p(4, 'Stk', 1.79, 7, 5, 'Pck'),
  'Chili rot': p(8, 'Stk', 0.99, 10, 10, 'Pck'),
  Datteltomaten: p(250, 'g', 1.29, 6, 5, 'Schale'),
  Dill: p(1, 'Bund', 0.99, 4),
  Feldsalat: p(150, 'g', 1.49, 4, 2, 'Beutel'),
  Frühlingszwiebel: p(8, 'Stk', 0.69, 6, 6, 'Bund'),
  'Grüne Bohnen': p(500, 'g', 1.99, 5, 4, 'Pck'),
  Grünkohl: p(500, 'g', 1.99, 4, 3, 'Beutel'),
  'Hokkaido-Kürbis': p(1200, 'g', 1.79, 30, 5, 'Stk'),
  Ingwer: p(100, 'g', 0.6, 21, 14, 'Stück'),
  Kaffirlimettenblätter: p(20, 'Blatt', 1.99, 21, 21, 'Pck'),
  'Kartoffeln festkochend': p(2000, 'g', 2.49, 30, 30, 'Netz'),
  'Kartoffeln mehligkochend': p(2000, 'g', 2.49, 30, 30, 'Netz'),
  Kirschtomaten: p(250, 'g', 1.19, 6, 5, 'Schale'),
  Knoblauch: p(10, 'Zehe', 0.49, 30, 21, 'Knolle'),
  Knollensellerie: p(600, 'g', 1.29, 21, 7, 'Knolle'),
  Kohlrabi: p(1, 'Stk', 0.79, 10),
  Kopfsalat: p(1, 'Stk', 0.99, 5),
  Koriander: p(1, 'Bund', 1.29, 4),
  'Kräuter für Grüne Soße': p(1, 'Bund', 2.49, 3, 3, 'Pck'),
  Kräuterseitlinge: p(200, 'g', 1.99, 5, 3, 'Schale'),
  Lauch: p(1, 'Stk', 0.79, 10),
  Limette: p(1, 'Stk', 0.35, 21),
  'Majoran frisch': p(10, 'Zweig', 1.29, 5, 5, 'Pck'),
  Möhre: p(10, 'Stk', 0.99, 21, 21, 'Beutel'),
  Radieschen: p(1, 'Bund', 0.89, 7, 4),
  'Paprika gelb': p(1, 'Stk', 0.79, 10),
  'Paprika grün': p(1, 'Stk', 0.69, 10),
  'Paprika rot': p(1, 'Stk', 0.79, 10),
  Petersilie: p(1, 'Bund', 0.89, 5),
  Rosenkohl: p(500, 'g', 1.99, 7, 5, 'Netz'),
  Rosmarin: p(10, 'Zweig', 1.29, 7, 7, 'Pck'),
  'Rote Bete gekocht': p(500, 'g', 1.19, 21, 4, 'Pck'),
  Rotkohl: p(1000, 'g', 0.99, 30, 7, 'Kopf'),
  Rucola: p(125, 'g', 0.99, 4, 2, 'Beutel'),
  Salatgurke: p(1, 'Stk', 0.69, 7),
  Salbei: p(1, 'Bund', 1.29, 5, 5, 'Pck'),
  Orange: p(1, 'Stk', 0.55, 14, 5),
  Schalotte: p(8, 'Stk', 0.99, 30, 30, 'Netz'),
  Schnittlauch: p(1, 'Bund', 0.89, 4),
  Shiitake: p(150, 'g', 1.99, 5, 3, 'Schale'),
  Sojasprossen: p(200, 'g', 0.99, 3, 2, 'Pck'),
  'Spargel weiß': p(500, 'g', 4.99, 4, 3, 'Bund'),
  Staudensellerie: p(8, 'Stk', 1.29, 10, 7, 'Staude'),
  Steckrübe: p(1000, 'g', 1.29, 30, 7, 'Stk'),
  'Thai-Basilikum': p(1, 'Bund', 1.49, 4),
  Thymian: p(10, 'Zweig', 1.29, 7, 7, 'Pck'),
  Tomate: p(1, 'Stk', 0.3, 7),
  Weißkohl: p(1500, 'g', 0.99, 30, 10, 'Kopf'),
  Wirsing: p(1000, 'g', 1.29, 14, 7, 'Kopf'),
  Zitrone: p(1, 'Stk', 0.35, 21),
  Zitronengras: p(3, 'Stk', 1.29, 14, 14, 'Pck'),
  Zucchini: p(1, 'Stk', 0.69, 7),
  Zuckerschoten: p(150, 'g', 1.79, 5, 3, 'Schale'),
  Zwiebel: p(10, 'Stk', 1.29, 30, 30, 'Netz'),
  'Zwiebel rot': p(5, 'Stk', 0.99, 30, 30, 'Netz'),

  // ───── Konserven & Trockenware ─────
  Chiasamen: p(200, 'g', 1.99, LONG, LONG, 'Pck'),
  'Leinsamen geschrotet': p(500, 'g', 1.49, 180, 60, 'Pck'),
  Backkakao: p(15, 'EL', 2.29, LONG, LONG, 'Pck'),
  Erdnussmus: p(350, 'g', 2.49, LONG, 90, 'Glas'),
  Kokosraspeln: p(200, 'g', 1.29, LONG, LONG, 'Pck'),
  Haselnusskerne: p(200, 'g', 2.29, 180, 60, 'Pck'),
  Kidneybohnen: p(250, 'g', 0.79, LONG, 3, 'Dose'),
  Apfelmus: p(1, 'Glas', 0.99, LONG, 7, 'Glas'),
  Austernsauce: p(17, 'EL', 1.99, LONG, 90, 'Flasche'),
  Bambussprossen: p(225, 'g', 1.29, LONG, 3, 'Dose'),
  'Bier hell': p(500, 'ml', 0.79, 180, 1, 'Flasche'),
  'Borlotti-Bohnen': p(1, 'Dose', 0.89, LONG, 3, 'Dose'),
  'Cannellini-Bohnen': p(1, 'Dose', 0.89, LONG, 3, 'Dose'),
  'Corned Beef': p(340, 'g', 2.99, LONG, 3, 'Dose'),
  'Currypaste grün': p(7, 'EL', 1.79, LONG, 30, 'Dose'),
  'Currypaste Massaman': p(7, 'EL', 1.79, LONG, 30, 'Dose'),
  'Currypaste rot': p(7, 'EL', 1.79, LONG, 30, 'Dose'),
  Dunkelbier: p(500, 'ml', 0.89, 180, 1, 'Flasche'),
  'Erdnüsse geröstet': p(200, 'g', 1.49, 180, 60, 'Pck'),
  Fischfond: p(400, 'ml', 2.49, LONG, 3, 'Glas'),
  Fischsauce: p(47, 'EL', 2.99, LONG, LONG, 'Flasche'),
  Garnelenpaste: p(40, 'TL', 1.99, LONG, LONG, 'Glas'),
  'Gehackte Tomaten': p(1, 'Dose', 0.69, LONG, 3, 'Dose'),
  'Geschälte Tomaten': p(1, 'Dose', 0.79, LONG, 3, 'Dose'),
  'Getrocknete Tomaten in Öl': p(280, 'g', 2.29, LONG, 21, 'Glas'),
  Gewürzgurke: p(12, 'Stk', 1.49, LONG, 30, 'Glas'),
  Gochujang: p(30, 'EL', 4.99, LONG, 180, 'Becher'),
  Haferflocken: p(500, 'g', 0.79, LONG, LONG, 'Pck'),
  Jasminreis: p(1000, 'g', 1.99, LONG, LONG, 'Pck'),
  Kalbsfond: p(400, 'ml', 2.49, LONG, 3, 'Glas'),
  Kapern: p(10, 'EL', 1.29, LONG, 60, 'Glas'),
  Pitabrot: p(4, 'Stk', 1.29, 5, 2, 'Pck'),
  'Kartoffelknödel halb und halb': p(1, 'Pck', 1.29, LONG, LONG, 'Pck'),
  'Kecap Manis': p(18, 'EL', 2.49, LONG, 180, 'Flasche'),
  Kichererbsen: p(1, 'Dose', 0.79, LONG, 3, 'Dose'),
  Kokosmilch: p(400, 'ml', 1.29, LONG, 3, 'Dose'),
  Kürbiskerne: p(20, 'EL', 1.99, 180, 60, 'Pck'),
  Langkornreis: p(1000, 'g', 1.29, LONG, LONG, 'Pck'),
  Mais: p(1, 'Dose', 0.79, LONG, 3, 'Dose'),
  Mandeln: p(200, 'g', 2.49, 180, 60, 'Pck'),
  Mayonnaise: p(500, 'g', 1.29, LONG, 60, 'Glas'),
  'Meerrettich gerieben': p(10, 'EL', 1.19, LONG, 30, 'Glas'),
  Mirin: p(20, 'EL', 3.49, LONG, 180, 'Flasche'),
  'Oliven schwarz': p(150, 'g', 1.29, LONG, 14, 'Glas'),
  Palmzucker: p(20, 'EL', 2.29, LONG, LONG, 'Pck'),
  Paniermehl: p(400, 'g', 0.79, LONG, LONG, 'Pck'),
  Panko: p(200, 'g', 1.99, LONG, LONG, 'Pck'),
  'Passierte Tomaten': p(500, 'g', 0.65, LONG, 3, 'Pck'),
  Perlgraupen: p(500, 'g', 1.19, LONG, LONG, 'Pck'),
  'Pesto Genovese': p(12, 'EL', 1.79, LONG, 7, 'Glas'),
  'Pfeffer grün eingelegt': p(6, 'EL', 2.49, LONG, 30, 'Glas'),
  Pinienkerne: p(100, 'g', 2.99, 180, 60, 'Pck'),
  Pistazien: p(100, 'g', 2.99, 180, 60, 'Pck'),
  Polenta: p(500, 'g', 1.29, LONG, LONG, 'Pck'),
  Rahmmais: p(1, 'Dose', 1.29, LONG, 3, 'Dose'),
  Reisessig: p(30, 'EL', 2.49, LONG, LONG, 'Flasche'),
  Rinderfond: p(400, 'ml', 1.99, LONG, 3, 'Glas'),
  Lammfond: p(400, 'ml', 3.49, LONG, 3, 'Glas'),
  'Maronen vorgegart': p(200, 'g', 2.99, LONG, 3, 'Pck'),
  Risottoreis: p(1000, 'g', 2.29, LONG, LONG, 'Pck'),
  Rosinen: p(200, 'g', 1.29, LONG, LONG, 'Pck'),
  Röstzwiebeln: p(25, 'EL', 1.19, 180, 90, 'Becher'),
  Rotwein: p(750, 'ml', 3.49, LONG, 4, 'Flasche'),
  Safranfäden: p(0.2, 'g', 4.99, LONG, LONG, 'Döschen'),
  Sake: p(20, 'EL', 5.99, LONG, 30, 'Flasche'),
  Sardellenfilet: p(15, 'Stk', 1.99, LONG, 7, 'Dose'),
  Sauerkraut: p(500, 'g', 0.99, LONG, 5, 'Beutel'),
  'Schälerbsen gelb': p(500, 'g', 1.29, LONG, LONG, 'Pck'),
  Sesam: p(80, 'TL', 1.49, LONG, LONG, 'Pck'),
  'Steinpilze getrocknet': p(20, 'g', 2.49, LONG, LONG, 'Pck'),
  Sushireis: p(1000, 'g', 2.99, LONG, LONG, 'Pck'),
  Tamarindenpaste: p(15, 'EL', 2.49, LONG, 180, 'Glas'),
  Tellerlinsen: p(500, 'g', 1.49, LONG, LONG, 'Pck'),
  'Thunfisch in Olivenöl': p(1, 'Dose', 1.49, LONG, 2, 'Dose'),
  Tomatenmark: p(13, 'EL', 0.99, LONG, 30, 'Tube'),
  Walnusskerne: p(200, 'g', 2.29, 180, 60, 'Pck'),
  Metaxa: p(700, 'ml', 11.99, 3650, 3650, 'Flasche'),
  Weinbrand: p(700, 'ml', 7.99, 3650, 3650, 'Flasche'),
  'Weiße Bohnen': p(1, 'Dose', 0.79, LONG, 3, 'Dose'),
  Weißwein: p(750, 'ml', 2.99, LONG, 5, 'Flasche'),
  'Weizenmehl Tipo 00': p(1000, 'g', 1.29, LONG, LONG, 'Pck'),
  Wodka: p(700, 'ml', 6.99, 3650, 3650, 'Flasche'),
  Zuckerrübensirup: p(30, 'EL', 1.99, LONG, LONG, 'Becher'),

  // ───── Backwaren ─────
  Vollkornbrot: p(10, 'Scheibe', 1.49, 7, 5, 'Pck'),
  'Vollkorn-Knäckebrot': p(25, 'Scheibe', 1.19, LONG, 60, 'Pck'),
  'Vollkorn-Tortilla': p(6, 'Stk', 1.49, 30, 7, 'Pck'),
  'Brötchen vom Vortag': p(1, 'Stk', 0.25, 4),
  'Burger-Brötchen': p(4, 'Stk', 1.99, 5, 2, 'Pck'),
  Laugenbrezel: p(1, 'Stk', 0.59, 2),
  // Ciabatta im Vorrat in Scheiben à 30 g (1 Stk ≈ 300 g = 10 Scheiben) – wie das selbstgebackene, „1 Scheibe gegessen“
  Ciabatta: p(10, 'Scheibe', 0.99, 3, 3, 'Stk'),
  Printen: p(10, 'Stk', 2.49, 90, 30, 'Pck'),
  Toastbrot: p(20, 'Scheibe', 0.99, 7, 5, 'Pck'),
  'Toskanisches Brot': p(500, 'g', 1.99, 4, 4, 'Laib'),
  Weißbrot: p(20, 'Scheibe', 1.29, 4, 4, 'Pck'),

  // ───── Käse, Nudeln & Molkerei ─────
  Camembert: p(250, 'g', 1.79, 21, 5, 'Pck'),
  Skyr: p(450, 'g', 1.49, 21, 5, 'Becher'),
  Magerquark: p(500, 'g', 0.89, 21, 5, 'Becher'),
  Hüttenkäse: p(200, 'g', 0.89, 14, 4, 'Becher'),
  Eiklar: p(500, 'g', 2.49, 14, 4, 'Flasche'),
  Hummus: p(200, 'g', 1.49, 14, 4, 'Becher'),
  Bandnudeln: p(500, 'g', 1.29, LONG, LONG, 'Pck'),
  Bucatini: p(500, 'g', 1.49, LONG, LONG, 'Pck'),
  Cannelloni: p(24, 'Stk', 1.49, LONG, LONG, 'Pck'),
  Ditalini: p(500, 'g', 0.99, LONG, LONG, 'Pck'),
  Fettuccine: p(500, 'g', 1.49, LONG, LONG, 'Pck'),
  Fusilli: p(500, 'g', 0.89, LONG, LONG, 'Pck'),
  Lasagneplatten: p(20, 'Stk', 1.29, LONG, LONG, 'Pck'),
  Linguine: p(500, 'g', 0.99, LONG, LONG, 'Pck'),
  'Mie-Nudeln': p(250, 'g', 1.29, LONG, LONG, 'Pck'),
  Nudeln: p(500, 'g', 1.29, LONG, LONG, 'Pck'),
  Orecchiette: p(500, 'g', 1.29, LONG, LONG, 'Pck'),
  Penne: p(500, 'g', 0.89, LONG, LONG, 'Pck'),
  Reisbandnudeln: p(250, 'g', 1.79, LONG, LONG, 'Pck'),
  Rigatoni: p(500, 'g', 0.89, LONG, LONG, 'Pck'),
  Spaghetti: p(500, 'g', 0.89, LONG, LONG, 'Pck'),
  Suppennudeln: p(500, 'g', 0.89, LONG, LONG, 'Pck'),
  Tagliatelle: p(500, 'g', 1.49, LONG, LONG, 'Pck'),
  Ziti: p(500, 'g', 1.49, LONG, LONG, 'Pck'),
  Bergkäse: p(200, 'g', 3.29, 30, 14, 'Stück'),
  Butter: p(250, 'g', 2.19, 42, 30, 'Stück'),
  Butterschmalz: p(500, 'g', 3.49, 180, 180, 'Glas'),
  Ei: p(10, 'Stk', 2.49, 21, 21, 'Pck'),
  Emmentaler: p(10, 'Scheibe', 1.89, 30, 10, 'Pck'),
  Cheddar: p(10, 'Scheibe', 1.99, 30, 10, 'Pck'),
  'Emmentaler gerieben': p(200, 'g', 1.79, 21, 5, 'Beutel'),
  Feta: p(200, 'g', 1.49, 30, 5, 'Pck'),
  Tzatziki: p(200, 'g', 1.29, 14, 3, 'Becher'),
  Kritharaki: p(500, 'g', 1.49, LONG, LONG, 'Pck'),
  Flammkuchenteig: p(1, 'Pck', 1.49, 21, 1, 'Pck'),
  Gnocchi: p(500, 'g', 1.39, 30, 3, 'Pck'),
  'Gorgonzola dolce': p(150, 'g', 1.99, 21, 5, 'Stück'),
  'Gouda gerieben': p(200, 'g', 1.69, 21, 5, 'Beutel'),
  Gruyère: p(200, 'g', 3.49, 30, 14, 'Stück'),
  'Hefe frisch': p(42, 'g', 0.15, 21, 7, 'Würfel'),
  // 1 Päckchen (7 g) ≙ ½ Würfel frische Hefe (21 g), reicht für 500 g Mehl – Umrechnung in src/yeast.ts
  Trockenhefe: p(21, 'g', 0.39, 365, 365, '3er-Pack'),
  'Joghurt natur': p(500, 'g', 0.79, 21, 5, 'Becher'),
  Kartoffelsalat: p(500, 'g', 1.49, 7, 3, 'Becher'),
  Maultaschen: p(6, 'Stk', 2.29, 21, 3, 'Pck'),
  Milch: p(1000, 'ml', 1.09, 10, 4, 'Liter'),
  Mozzarella: p(125, 'g', 0.79, 21, 3, 'Kugel'),
  Burrata: p(125, 'g', 1.99, 10, 2, 'Kugel'),
  'Parmigiano Reggiano': p(200, 'g', 3.99, 60, 30, 'Stück'),
  'Pecorino Romano': p(200, 'g', 3.99, 60, 30, 'Stück'),
  Provolone: p(150, 'g', 2.49, 30, 10, 'Stück'),
  'Ravioli Ricotta-Spinat frisch': p(250, 'g', 1.99, 21, 2, 'Pck'),
  Ricotta: p(250, 'g', 1.29, 14, 3, 'Becher'),
  'Ricotta salata': p(150, 'g', 2.99, 30, 14, 'Stück'),
  Sahne: p(200, 'ml', 0.89, 21, 4, 'Becher'),
  'Saure Sahne': p(200, 'g', 0.59, 21, 4, 'Becher'),
  'Crème fraîche': p(200, 'g', 0.99, 21, 4, 'Becher'),
  'Sauce Hollandaise': p(250, 'ml', 1.49, 180, 3, 'Tetra-Pack'),
  Frischkäse: p(200, 'g', 1.19, 28, 5, 'Becher'),
  Mascarpone: p(250, 'g', 1.49, 28, 5, 'Becher'),
  Schmand: p(200, 'g', 0.69, 21, 4, 'Becher'),
  Schmelzkäse: p(200, 'g', 1.29, 30, 5, 'Pck'),
  Schupfnudeln: p(500, 'g', 1.49, 30, 3, 'Pck'),
  Schweineschmalz: p(16, 'EL', 1.29, 180, 90, 'Becher'),
  'Spätzle frisch': p(500, 'g', 1.49, 21, 3, 'Pck'),
  Speisequark: p(500, 'g', 0.79, 21, 5, 'Becher'),
  'Tofu natur': p(200, 'g', 1.79, 21, 3, 'Pck'),
  'Tortellini frisch': p(250, 'g', 1.99, 21, 2, 'Pck'),

  // ───── Fleisch & Fisch ─────
  Bacon: p(100, 'g', 1.29, 21, 5, 'Pck'),
  Blutwurst: p(300, 'g', 1.99, 14, 3, 'Stück'),
  Bockwurst: p(6, 'Stk', 2.49, 180, 3, 'Glas'),
  Bratwurst: p(5, 'Stk', 2.99, 6, 2, 'Pck'),
  Cabanossi: p(2, 'Stk', 1.99, 21, 7, 'Pck'),
  Doradenfilet: p(2, 'Stk', 4.99, 2, 1, 'Pck'),
  Fleischwurst: p(400, 'g', 1.99, 21, 4, 'Ring'),
  Guanciale: p(150, 'g', 3.49, 30, 10, 'Stück'),
  'Hackfleisch gemischt': p(500, 'g', 3.99, 2, 1, 'Pck'),
  Hähnchenbrustfilet: p(400, 'g', 3.99, 4, 1, 'Pck'),
  Hähnchenflügel: p(1000, 'g', 4.49, 4, 1, 'Pck'),
  Hähnchenschenkel: p(4, 'Stk', 3.99, 4, 1, 'Pck'),
  Hähnchenschenkelfilet: p(500, 'g', 5.49, 4, 1, 'Pck'),
  Gänsekeule: p(2, 'Stk', 15.99, 5, 2, 'Pck'),
  Entenbrust: p(350, 'g', 7.99, 5, 2, 'Pck'),
  Entenkeule: p(2, 'Stk', 6.99, 5, 2, 'Pck'),
  'Gyros-Fleisch gewürzt': p(500, 'g', 4.99, 4, 2, 'Pck'),
  Kalbsbraten: p(800, 'g', 15.99, 5, 2, 'Stück'),
  Kabeljaufilet: p(400, 'g', 6.99, 2, 1, 'Pck'),
  Kalbsbrät: p(200, 'g', 2.99, 3, 1, 'Pck'),
  'Kalbshaxe in Scheiben': p(2, 'Stk', 9.99, 4, 2, 'Pck'),
  Kalbskotelett: p(2, 'Stk', 12.99, 4, 2, 'Pck'),
  Kalbsleber: p(400, 'g', 5.99, 2, 1, 'Pck'),
  Kalbsschnitzel: p(2, 'Stk', 8.99, 4, 2, 'Pck'),
  'Kasseler Kotelett': p(500, 'g', 4.49, 10, 3, 'Pck'),
  'Kasseler Nacken': p(500, 'g', 4.49, 10, 3, 'Pck'),
  Katenschinken: p(150, 'g', 2.79, 21, 5, 'Pck'),
  Kochschinken: p(200, 'g', 1.99, 12, 3, 'Pck'),
  Lachsfilet: p(250, 'g', 4.49, 2, 1, 'Pck'),
  Lammschulter: p(600, 'g', 8.99, 5, 2, 'Pck'),
  Leberkäse: p(2, 'Scheibe', 2.49, 6, 2, 'Pck'),
  Markknochen: p(2, 'Stk', 1.49, 4, 2, 'Pck'),
  Matjesfilet: p(4, 'Stk', 2.99, 14, 3, 'Pck'),
  Mettenden: p(4, 'Stk', 2.29, 21, 5, 'Pck'),
  Miesmuscheln: p(1000, 'g', 4.99, 1, 1, 'Netz'),
  Nordseekrabben: p(100, 'g', 3.99, 4, 2, 'Pck'),
  'Nürnberger Rostbratwürstchen': p(8, 'Stk', 2.49, 14, 3, 'Pck'),
  Pancetta: p(140, 'g', 1.99, 21, 5, 'Pck'),
  Parmaschinken: p(8, 'Scheibe', 2.49, 21, 4, 'Pck'),
  'Rinderbraten aus der Keule': p(800, 'g', 11.99, 5, 2, 'Stück'),
  Rindergulasch: p(500, 'g', 6.99, 5, 2, 'Pck'),
  Rinderhackfleisch: p(500, 'g', 4.49, 2, 1, 'Pck'),
  Rinderhüfte: p(400, 'g', 7.99, 5, 2, 'Pck'),
  Rinderleber: p(500, 'g', 3.49, 2, 1, 'Pck'),
  Rinderroulade: p(2, 'Stk', 6.99, 5, 2, 'Pck'),
  'Rinderroulade dünn': p(4, 'Stk', 7.99, 5, 2, 'Pck'),
  Rollmops: p(6, 'Stk', 2.49, 90, 14, 'Glas'),
  Rumpsteak: p(2, 'Stk', 9.99, 5, 2, 'Pck'),
  Salami: p(100, 'g', 1.49, 30, 7, 'Pck'),
  'Salami piccante': p(100, 'g', 1.69, 30, 7, 'Pck'),
  Mortadella: p(100, 'g', 1.79, 14, 4, 'Pck'),
  Salsiccia: p(400, 'g', 4.99, 5, 2, 'Pck'),
  'Scholle küchenfertig': p(2, 'Stk', 7.99, 1, 1, 'Pck'),
  Schweinebauch: p(500, 'g', 3.99, 5, 2, 'Pck'),
  'Schweinebauch dünn geschnitten': p(400, 'g', 3.49, 4, 2, 'Pck'),
  'Schweinebauch geräuchert': p(300, 'g', 2.99, 21, 7, 'Pck'),
  Schweinefilet: p(500, 'g', 5.99, 5, 2, 'Pck'),
  Schweinegulasch: p(500, 'g', 3.99, 4, 2, 'Pck'),
  Schweinehackfleisch: p(500, 'g', 3.49, 2, 1, 'Pck'),
  Schweinekotelett: p(2, 'Stk', 2.99, 5, 2, 'Pck'),
  Schweinenacken: p(600, 'g', 4.99, 5, 2, 'Pck'),
  Schweineschnitzel: p(4, 'Stk', 4.49, 4, 2, 'Pck'),
  'Schweineschulter mit Schwarte': p(1000, 'g', 6.99, 5, 2, 'Stück'),
  'Schweinshaxe hinten': p(1, 'Stk', 4.49, 5, 2, 'Stk'),
  Putenbrust: p(400, 'g', 4.99, 4, 1, 'Pck'),
  Zanderfilet: p(300, 'g', 7.99, 2, 1, 'Pck'),
  Seelachsfilet: p(400, 'g', 4.99, 2, 1, 'Pck'),
  Speckwürfel: p(100, 'g', 1.19, 28, 5, 'Pck'),
  'Suppenfleisch Rind': p(500, 'g', 5.49, 4, 2, 'Pck'),
  Tafelspitz: p(1000, 'g', 14.99, 5, 2, 'Stück'),
  Venusmuscheln: p(1000, 'g', 7.99, 1, 1, 'Netz'),
  'Wiener Würstchen': p(6, 'Stk', 1.99, 21, 4, 'Pck'),
  // Braten & Schmorstücke (Metzgertheke / Frischetheke, Stand 2026)
  Rinderfilet: p(500, 'g', 22.99, 4, 2, 'Stück'),
  Roastbeef: p(600, 'g', 17.99, 5, 2, 'Stück'),
  Schäufele: p(1000, 'g', 8.49, 5, 2, 'Stück'),
  'Schweinebauch mit Schwarte': p(600, 'g', 5.79, 5, 2, 'Stück'),
  'Lammkeule ohne Knochen': p(800, 'g', 19.99, 5, 2, 'Stück'),
  Lammhaxe: p(2, 'Stk', 11.99, 5, 2, 'Pck'),
  // Knochen für Fonds (beim Metzger vorbestellen, klein hacken lassen)
  Rinderknochen: p(1000, 'g', 2.99, 4, 2, 'Pck'),
  Kalbsknochen: p(1000, 'g', 3.99, 4, 2, 'Pck'),
  Lammknochen: p(1000, 'g', 3.99, 4, 2, 'Pck'),

  // ───── Tiefkühl ─────
  'Beerenmischung TK': p(500, 'g', 2.49, 180, 180, 'Beutel'),
  'Heidelbeeren TK': p(300, 'g', 2.29, 180, 180, 'Beutel'),
  'Himbeeren TK': p(300, 'g', 2.29, 180, 180, 'Beutel'),
  'Mango TK': p(500, 'g', 2.49, 180, 180, 'Beutel'),
  'Blattspinat TK': p(750, 'g', 1.49, 180, 180, 'Pck'),
  // selbst gekocht (Grundrezept), eingefroren: Preis = grobe Kosten des Ansatzes je Portion; aufgetaut 3 Tage
  'Rinderfond selbstgemacht': p(500, 'ml', 3.29, 90, 3, 'Portion'),
  'Kalbsfond selbstgemacht': p(500, 'ml', 3.99, 90, 3, 'Portion'),
  'Lammfond selbstgemacht': p(500, 'ml', 4.99, 90, 3, 'Portion'),
  'Erbsen TK': p(750, 'g', 1.29, 180, 180, 'Pck'),
  'Erbsen und Möhren TK': p(750, 'g', 1.29, 180, 180, 'Pck'),
  'Garnelen roh TK': p(250, 'g', 3.99, 180, 180, 'Pck'),
  'Pommes frites TK': p(750, 'g', 1.79, 180, 180, 'Beutel'),
  'Kroketten TK': p(600, 'g', 1.99, 180, 180, 'Beutel'),
  'Rahmspinat TK': p(450, 'g', 1.49, 180, 180, 'Pck'),

  // ───── Grundzutaten (Mengen werden im Vorrat geführt, Preise Discounter 2026) ─────
  Olivenöl: p(750, 'ml', 6.99, 540, 180, 'Flasche'),
  Sonnenblumenöl: p(1000, 'ml', 2.29, 540, 180, 'Flasche'),
  Sesamöl: p(250, 'ml', 3.49, 540, 180, 'Flasche'),
  Kürbiskernöl: p(250, 'ml', 4.99, 365, 90, 'Flasche'),
  Leinöl: p(250, 'ml', 3.99, 180, 42, 'Flasche'),
  Sojasauce: p(250, 'ml', 1.99, 720, 365, 'Flasche'),
  Worcestersauce: p(150, 'ml', 1.79, 720, 365, 'Flasche'),
  Tomatenketchup: p(500, 'ml', 1.49, 365, 90, 'Flasche'),
  'BBQ-Sauce': p(250, 'ml', 1.29, 365, 90, 'Flasche'),
  'Senf mittelscharf': p(200, 'ml', 0.79, 365, 120, 'Tube'),
  'Senf grobkörnig': p(200, 'ml', 0.99, 365, 120, 'Glas'),
  'Senf süß': p(200, 'ml', 1.29, 365, 120, 'Glas'),
  Honig: p(500, 'g', 3.99, 730, 365, 'Glas'),
  Apfelessig: p(1000, 'ml', 1.29, 730, 365, 'Flasche'),
  Rotweinessig: p(500, 'ml', 1.19, 730, 365, 'Flasche'),
  'Balsamico-Essig': p(500, 'ml', 1.99, 730, 365, 'Flasche'),
  Weißweinessig: p(500, 'ml', 1.19, 730, 365, 'Flasche'),
  Weizenmehl: p(1000, 'g', 0.99, 365, 180, 'Pck'),
  Zucker: p(1000, 'g', 1.29, 730, 730, 'Pck'),
  Puderzucker: p(500, 'g', 1.29, 730, 365, 'Pck'),
  Vanillezucker: p(8, 'Pck', 0.79, 540, 540, 'Pck'),
  Speisestärke: p(400, 'g', 1.19, 540, 365, 'Pck'),
  Backpulver: p(6, 'Pck', 0.89, 540, 540, 'Pck'),
  // Brühen: Mengen in ml fertiger Brühe (Pulver/Würfel „ergeben“ diese Menge)
  Gemüsebrühe: p(7500, 'ml', 2.49, 540, 365, 'Glas', true),
  'Gemüsebrühe Pulver': p(7500, 'ml', 2.49, 540, 365, 'Glas', true),
  'Gemüsebrühe Würfel': p(4000, 'ml', 1.19, 540, 540, 'Pck', true),
  'Gemüsebrühe flüssig': p(1000, 'ml', 1.29, 365, 5, 'Pck'),
  Hühnerbrühe: p(7500, 'ml', 2.49, 540, 365, 'Glas', true),
  'Hühnerbrühe Pulver': p(7500, 'ml', 2.49, 540, 365, 'Glas', true),
  'Hühnerbrühe Würfel': p(4000, 'ml', 1.19, 540, 540, 'Pck', true),
  'Hühnerbrühe flüssig': p(1000, 'ml', 1.29, 365, 5, 'Pck'),
  Rinderbrühe: p(7500, 'ml', 2.49, 540, 365, 'Glas', true),
  'Rinderbrühe Pulver': p(7500, 'ml', 2.49, 540, 365, 'Glas', true),
  'Rinderbrühe Würfel': p(4000, 'ml', 1.19, 540, 540, 'Pck', true),
  'Rinderbrühe flüssig': p(1000, 'ml', 1.29, 365, 5, 'Pck'),

  // ───── Gewürze (nur Status „da“ / „alle“ – die Packung dient der Einkaufsliste) ─────
  Salz: p(500, 'g', 0.39, 1460, 1460, 'Pck'),
  Pfeffer: p(50, 'g', 1.49, 730, 730, 'Dose'),
  'Pfeffer weiß': p(40, 'g', 1.79, 730, 730, 'Dose'),
  Muskatnuss: p(30, 'g', 1.39, 730, 730, 'Dose'),
  'Paprikapulver edelsüß': p(50, 'g', 1.29, 730, 730, 'Dose'),
  'Paprikapulver rosenscharf': p(50, 'g', 1.29, 730, 730, 'Dose'),
  Kümmel: p(40, 'g', 1.19, 730, 730, 'Dose'),
  Kreuzkümmel: p(35, 'g', 1.49, 730, 730, 'Dose'),
  Majoran: p(15, 'g', 0.99, 730, 730, 'Dose'),
  'Oregano getrocknet': p(15, 'g', 0.99, 730, 730, 'Dose'),
  Lorbeerblatt: p(10, 'g', 0.99, 730, 730, 'Dose'),
  Nelke: p(25, 'g', 1.29, 730, 730, 'Dose'),
  'Zimt gemahlen': p(45, 'g', 1.29, 730, 730, 'Dose'),
  Zimtstange: p(20, 'g', 1.49, 730, 730, 'Dose'),
  Sternanis: p(20, 'g', 1.29, 730, 730, 'Dose'),
  Currypulver: p(40, 'g', 1.29, 730, 730, 'Dose'),
  'Chili getrocknet': p(15, 'g', 1.29, 730, 730, 'Tüte'),
  Chiliflocken: p(25, 'g', 1.29, 730, 730, 'Dose'),
  Wacholderbeere: p(25, 'g', 1.29, 730, 730, 'Dose'),
}

/** Zutatenspezifische Umrechnungen: Rezepteinheit → Basiseinheit des Produkts */
export const CONVERT: Record<string, Record<string, number>> = {
  Bacon: { Scheibe: 12.5 },
  Kochschinken: { Scheibe: 25 },
  'Erdnüsse geröstet': { EL: 10 },
  Paniermehl: { EL: 8 },
  Pinienkerne: { EL: 10 },
  Walnusskerne: { EL: 8 },
  Lachsfilet: { Stk: 125 },
  Salsiccia: { Stk: 100 },
  Salbei: { Blatt: 1 / 15 },
  'Toskanisches Brot': { Scheibe: 40 },
  Ciabatta: { Stk: 10, g: 1 / 30 },
  Weißkohl: { Stk: 1500 },
  Zwiebel: { g: 1 / 100, kg: 10 },
  Möhre: { g: 1 / 100 },
  Butter: { EL: 15 },
  Butterschmalz: { EL: 13 },
  Haferflocken: { EL: 10 },
  Backkakao: { TL: 1 / 3 },
  Kidneybohnen: { Dose: 250 },
  Kopfsalat: { g: 1 / 300 },
  'Gehackte Tomaten': { g: 1 / 400 },
  Kichererbsen: { g: 1 / 240 },
  // zusammengeführte Schnitzel & Tomate (Stück statt Gramm)
  Kalbsschnitzel: { g: 1 / 150 },
  Schweineschnitzel: { g: 1 / 150 },
  Tomate: { g: 1 / 120 },
  // Grundzutaten: Löffel & Prisen in die Packungseinheit
  Honig: { EL: 20, TL: 7 },
  Zucker: { EL: 12, TL: 4, Prise: 1 },
  Puderzucker: { EL: 10 },
  Weizenmehl: { EL: 10 },
  Speisestärke: { EL: 10, TL: 3 },
  Backpulver: { TL: 0.3 },
  Trockenhefe: { Pck: 7, TL: 3 },
}

// ───────────── Backen & Desserts (src/data/extra) ─────────────

/** Produkte aus src/data/extra, die es schon gab (Fehler in check-data – der eingebaute Eintrag gilt) */
export const EXTRA_PRODUCT_DUPLICATES: string[] = []
for (const [n, pr] of Object.entries(EXTRA_PRODUCTS)) {
  if (PRODUCTS[n]) EXTRA_PRODUCT_DUPLICATES.push(n)
  else PRODUCTS[n] = { ...pr }
}
for (const [n, c] of Object.entries(EXTRA_CONVERT)) if (!CONVERT[n]) CONVERT[n] = c
for (const [n, c] of Object.entries(UNIT_CONVERT)) CONVERT[n] = { ...c, ...CONVERT[n] }

const GENERIC_UNITS: Record<string, Record<string, number>> = { kg: { g: 1000 }, l: { ml: 1000 }, EL: { g: 15, ml: 15 }, TL: { g: 5, ml: 5 } }

/** Warenwert eines ganzen Rezepts (alle Zutaten mit Produkt, auch Mehl & Zucker) – Preis des selbstgebackenen Ergebnisses */
export function batchCost(r: RawRecipe): number {
  let sum = 0
  for (const i of r.ingredients) {
    if (i.amount == null) continue
    const name = SHOP_ALIAS[i.name] ?? i.name
    const pr = PRODUCTS[name]
    if (!pr || !(pr.pack > 0)) continue
    const f = i.unit === pr.unit ? 1 : CONVERT[name]?.[i.unit] ?? GENERIC_UNITS[i.unit]?.[pr.unit]
    if (f != null) sum += ((i.amount * f) / pr.pack) * pr.price
  }
  return sum / (r.servings ?? 1)
}

// Ergebnis jedes Back-Rezepts als Produkt: Packung = ein Rezept (Brotlaib in Scheiben), Preis = Warenwert der Zutaten
for (const { recipe, name } of EXTRA_YIELDS) {
  if (PRODUCTS[name]) continue
  const st = yieldStock(recipe.kind, recipe.yields!)
  // BBQ-Reste: nur der Anteil der Ladung, der in den Vorrat geht (`share`)
  PRODUCTS[name] = { pack: st.amount, unit: st.unit, price: Math.round(batchCost(recipe) * (recipe.yields!.share ?? 1) * 100) / 100, shelf: recipe.yields!.shelf }
  // Scheiben: g/kg aus dem Scheibengewicht; eigene Umrechnungen aus der Gruppe (z. B. 1 Stk Ciabatta = 8,7 Scheiben) bleiben
  if (st.unit === 'Scheibe') CONVERT[name] = { ...CONVERT[name], g: 1 / sliceG(recipe.yields), kg: 1000 / sliceG(recipe.yields) }
}

/** Packungsname im Produkt → Rezept-Einheiten, die genau diese Packung meinen */
const PACK_UNITS: Record<string, string[]> = {
  Stk: ['Stk'], Stück: ['Stk'], Kopf: ['Stk'], Knolle: ['Stk'], Kugel: ['Stk'], Würfel: ['Stk'], Ring: ['Stk'], Laib: ['Stk'], Rolle: ['Stk', 'Pck'],
  Bund: ['Bund'], Glas: ['Glas'], Dose: ['Dose'], Becher: ['Becher', 'Pck'],
  Pck: ['Pck'], Packung: ['Pck'], Beutel: ['Pck'], Tüte: ['Pck'], Schale: ['Pck'], Netz: ['Pck'], 'Tetra-Pack': ['Pck'], Tafel: ['Pck'],
}

/** „1 Dose Kokosmilch“ = die Packung aus dem Produktverzeichnis: Inhalt in dessen Einheit (Brühe nicht: 1 Glas Pulver ist kein Glas Brühe) */
export function packContent(name: string, unit: string): { amount: number; unit: string } | undefined {
  const p = PRODUCTS[name]
  if (!p?.packName || p.unit === unit || p.yields || !PACK_UNITS[p.packName]?.includes(unit)) return undefined
  return { amount: p.pack, unit: p.unit }
}
