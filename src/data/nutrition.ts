/**
 * Nährwerte pro 100 g (bzw. 100 ml) – Richtwerte nach USDA FoodData Central / gängigen Nährwerttabellen.
 * [kcal, Eiweiß g, Fett g, Kohlenhydrate g, Ballaststoffe g]
 *
 * Fleisch mit Knochen/Muscheln mit Schale sind auf das Einkaufsgewicht bezogen (essbarer Anteil eingerechnet).
 */
import { sliceG, type RawRecipe } from './define'
import { CATALOG, SHOP_ALIAS, isMeatOrFishCat } from './catalog'
import { EXTRA_GRAMS, EXTRA_NUTRI, EXTRA_YIELDS } from './extra'
import { UNIT_GRAMS } from './unit-weights'

type N = [number, number, number, number, number]

export const NUTRI: Record<string, N> = {
  // ───── Gemüse, Obst & Kräuter ─────
  Ananas: [50, 0.5, 0.1, 12, 1.4],
  Apfel: [52, 0.3, 0.2, 12, 2.4],
  'Apfel säuerlich': [52, 0.3, 0.2, 12, 2.4],
  Aubergine: [25, 1, 0.2, 3, 2.5],
  Banane: [89, 1.1, 0.3, 20, 2.6],
  Basilikum: [23, 3.2, 0.6, 1, 1.6],
  Birne: [57, 0.4, 0.1, 13, 3.1],
  'Blattspinat frisch': [23, 2.9, 0.4, 1.4, 2.2],
  Blumenkohl: [25, 1.9, 0.3, 3, 2],
  Bohnenkraut: [30, 2, 1, 4, 4],
  Brokkoli: [34, 2.8, 0.4, 4, 2.6],
  Champignons: [22, 3.1, 0.3, 0.6, 1.5],
  'Champignons braun': [22, 3.1, 0.3, 0.6, 1.5],
  Chicorée: [17, 1.3, 0.2, 2.3, 1.3],
  'Chili rot': [40, 1.9, 0.4, 7, 1.5],
  Datteltomaten: [18, 0.9, 0.2, 3, 1.2],
  Dill: [43, 3.5, 1.1, 5, 2.1],
  Feldsalat: [21, 2, 0.4, 0.7, 1.5],
  Frühlingszwiebel: [32, 1.8, 0.2, 5, 2.6],
  'Grüne Bohnen': [31, 1.8, 0.2, 5, 3.4],
  Grünkohl: [49, 4.3, 0.9, 2.5, 4.2],
  'Hokkaido-Kürbis': [63, 1.7, 0.6, 12, 2.5],
  Ingwer: [80, 1.8, 0.8, 15, 2],
  Kaffirlimettenblätter: [50, 2, 1, 8, 5],
  'Kartoffeln festkochend': [75, 2, 0.1, 15, 2.1],
  'Kartoffeln mehligkochend': [77, 2, 0.1, 16, 2.1],
  Kirschtomaten: [18, 0.9, 0.2, 3, 1.2],
  Knoblauch: [149, 6.4, 0.5, 28, 2],
  Knollensellerie: [42, 1.5, 0.3, 6, 4.2],
  Kohlrabi: [27, 1.7, 0.1, 4, 1.4],
  Kopfsalat: [14, 1.2, 0.2, 1.1, 1.4],
  Koriander: [23, 2.1, 0.5, 0.9, 2.8],
  'Kräuter für Grüne Soße': [35, 3, 0.6, 3, 3],
  Kräuterseitlinge: [35, 2.5, 0.4, 4, 2.3],
  Lauch: [31, 1.5, 0.3, 6, 2.2],
  Limette: [30, 0.7, 0.2, 8, 2.8],
  'Majoran frisch': [40, 3, 1, 4, 4],
  Möhre: [41, 0.9, 0.2, 7, 2.8],
  'Paprika gelb': [31, 1, 0.3, 5, 2.1],
  'Paprika grün': [20, 0.9, 0.2, 3, 1.7],
  'Paprika rot': [31, 1, 0.3, 5, 2.1],
  Petersilie: [36, 3, 0.8, 4, 4],
  Rosenkohl: [43, 3.4, 0.3, 5, 3.8],
  Rosmarin: [130, 3, 6, 15, 14],
  'Rote Bete gekocht': [44, 1.7, 0.2, 8, 2],
  Rotkohl: [29, 1.4, 0.2, 5, 2.5],
  Radieschen: [15, 1, 0.1, 2, 1.6],
  Rucola: [25, 2.6, 0.7, 2, 1.6],
  Salatgurke: [15, 0.6, 0.1, 2, 0.5],
  Salbei: [60, 3.5, 3, 6, 10],
  Schalotte: [72, 2.5, 0.1, 15, 3.2],
  Schnittlauch: [30, 3.3, 0.7, 2, 2.5],
  Shiitake: [34, 2.2, 0.5, 5, 2.5],
  Sojasprossen: [30, 3, 0.2, 4, 1.8],
  'Spargel weiß': [18, 1.9, 0.1, 2, 1.4],
  Staudensellerie: [16, 0.7, 0.2, 1.4, 1.6],
  Steckrübe: [37, 1.1, 0.2, 6, 2.3],
  'Thai-Basilikum': [23, 3.2, 0.6, 1, 1.6],
  Thymian: [100, 5, 2, 10, 14],
  Tomate: [18, 0.9, 0.2, 3, 1.2],
  Weißkohl: [25, 1.3, 0.1, 4, 2.5],
  Wirsing: [31, 3, 0.4, 3, 2.6],
  Zitrone: [29, 1.1, 0.3, 3, 2.8],
  'Zitrone unbehandelt': [29, 1.1, 0.3, 3, 2.8],
  Zitronengras: [99, 1.8, 0.5, 25, 0],
  Zucchini: [19, 1.6, 0.4, 2, 1.1],
  Zuckerschoten: [42, 2.8, 0.2, 7, 2.6],
  Zwiebel: [40, 1.1, 0.1, 9, 1.7],
  'Zwiebel rot': [40, 1.1, 0.1, 9, 1.7],

  // ───── Konserven & Trockenware ─────
  Apfelmus: [70, 0.2, 0.1, 16, 1.4],
  Austernsauce: [120, 2, 0.3, 25, 0.3],
  Backkakao: [360, 20, 11, 11, 30],
  Bambussprossen: [19, 1.7, 0.2, 2, 2.2],
  'Bier hell': [43, 0.5, 0, 3.6, 0],
  'Borlotti-Bohnen': [110, 7.5, 0.5, 15, 6],
  'Cannellini-Bohnen': [110, 7, 0.4, 15, 6],
  Chiasamen: [490, 17, 31, 8, 34],
  'Corned Beef': [210, 25, 12, 0.5, 0],
  'Currypaste grün': [120, 2, 5, 15, 4],
  'Currypaste Massaman': [150, 2, 8, 18, 4],
  'Currypaste rot': [120, 2, 5, 15, 4],
  Dunkelbier: [48, 0.5, 0, 4, 0],
  Erdnussmus: [610, 25, 50, 13, 7],
  'Erdnüsse geröstet': [600, 25, 50, 12, 8],
  Fischfond: [15, 2.5, 0.3, 0.5, 0],
  Fischsauce: [35, 5, 0, 3.6, 0],
  Garnelenpaste: [140, 25, 2, 5, 0],
  'Gehackte Tomaten': [21, 1.2, 0.2, 3.5, 1.2],
  'Geschälte Tomaten': [21, 1.2, 0.2, 3.5, 1.2],
  'Getrocknete Tomaten in Öl': [210, 5, 14, 13, 6],
  Gewürzgurke: [20, 0.6, 0.1, 3.5, 1],
  Gochujang: [210, 4, 1.5, 45, 3],
  Haferflocken: [370, 13.5, 7, 58, 10],
  Haselnusskerne: [650, 15, 61, 10, 8],
  Jasminreis: [350, 7, 0.6, 78, 1.3],
  Kalbsfond: [15, 2, 0.3, 1, 0],
  Kapern: [23, 2.4, 0.9, 5, 3.2],
  'Kartoffelknödel halb und halb': [350, 7, 0.8, 77, 6],
  'Kecap Manis': [260, 3, 0, 60, 0],
  Kichererbsen: [120, 7, 2, 15, 6],
  Kidneybohnen: [110, 8, 0.5, 15, 6.5],
  Kokosmilch: [180, 1.8, 18, 3, 0],
  Kokosraspeln: [660, 6, 64, 7, 14],
  Kürbiskerne: [560, 30, 46, 5, 6],
  Langkornreis: [350, 7, 0.7, 78, 1.4],
  'Leinsamen geschrotet': [450, 20, 35, 2, 27],
  Mais: [80, 2.5, 1.2, 15, 2.5],
  Mandeln: [580, 21, 50, 8, 12],
  Mayonnaise: [680, 1, 75, 1.5, 0],
  'Meerrettich gerieben': [70, 1.5, 1, 10, 3],
  Mirin: [240, 0.3, 0, 43, 0],
  'Oliven schwarz': [115, 0.8, 11, 3, 3],
  Palmzucker: [380, 0, 0, 95, 0],
  Paniermehl: [360, 11, 2, 73, 4],
  Panko: [370, 10, 3, 75, 3],
  'Passierte Tomaten': [30, 1.3, 0.2, 5, 1.3],
  Perlgraupen: [350, 10, 1.2, 72, 8],
  'Pesto Genovese': [450, 5, 45, 5, 2],
  'Pfeffer grün eingelegt': [40, 1.5, 0.5, 7, 3],
  Pinienkerne: [670, 14, 68, 4, 4],
  Pistazien: [600, 20, 50, 18, 10],
  Polenta: [360, 8, 1.2, 77, 3.5],
  Rahmmais: [75, 1.8, 0.5, 16, 1.5],
  Reisessig: [20, 0, 0, 5, 0],
  Rinderfond: [10, 1.5, 0.3, 0.5, 0],
  Lammfond: [15, 2, 0.5, 0.5, 0],
  'Rinderfond selbstgemacht': [20, 3, 0.7, 0.5, 0],
  'Kalbsfond selbstgemacht': [18, 3, 0.5, 0.5, 0],
  'Lammfond selbstgemacht': [22, 3, 1, 0.5, 0],
  'Maronen vorgegart': [180, 2.5, 1.5, 37, 6],
  Laugenbrezel: [270, 8, 2.5, 54, 2.5],
  // Fleisch für Braten; mit Knochen bezogen aufs Einkaufsgewicht
  Rinderfilet: [120, 21, 4, 0, 0],
  Roastbeef: [140, 22, 5.5, 0, 0],
  Schäufele: [200, 14, 16, 0, 0],
  'Schweinebauch mit Schwarte': [300, 16, 26, 0, 0],
  'Lammkeule ohne Knochen': [180, 19, 11.5, 0, 0],
  Lammhaxe: [150, 15, 10, 0, 0],
  // Knochen: nur für den Fond, gegessen wird der Fond (eigene Nährwerte oben)
  Rinderknochen: [70, 6, 5, 0, 0],
  Kalbsknochen: [60, 6, 4, 0, 0],
  Lammknochen: [80, 6, 6, 0, 0],
  Risottoreis: [350, 7, 0.6, 78, 1.2],
  Rosinen: [300, 3, 0.5, 66, 4],
  Röstzwiebeln: [600, 6, 44, 40, 5],
  Rotwein: [85, 0, 0, 2.6, 0],
  Safranfäden: [310, 11, 6, 65, 4],
  Sake: [130, 0.5, 0, 5, 0],
  Sardellenfilet: [210, 29, 10, 0, 0],
  Sauerkraut: [20, 1.5, 0.3, 1, 2.5],
  'Schälerbsen gelb': [340, 23, 1.4, 50, 15],
  Sesam: [570, 18, 50, 12, 12],
  'Steinpilze getrocknet': [300, 35, 3, 20, 25],
  Sushireis: [350, 7, 0.6, 78, 1.2],
  Tamarindenpaste: [240, 2.5, 0.5, 57, 5],
  Tellerlinsen: [340, 24, 1.5, 49, 17],
  'Thunfisch in Olivenöl': [190, 26, 9, 0, 0],
  Tomatenmark: [82, 4.3, 0.5, 13, 4],
  Walnusskerne: [650, 15, 65, 7, 6],
  Metaxa: [230, 0, 0, 1, 0],
  Weinbrand: [230, 0, 0, 1, 0],
  'Weiße Bohnen': [110, 7, 0.5, 15, 6],
  Weißwein: [70, 0.1, 0, 2.6, 0],
  'Weizenmehl Tipo 00': [350, 11, 1.2, 72, 3],
  Wodka: [230, 0, 0, 0, 0],
  Zuckerrübensirup: [300, 1, 0, 73, 0],

  // ───── Backwaren ─────
  'Brötchen vom Vortag': [260, 8.5, 1.5, 52, 3],
  'Burger-Brötchen': [270, 9, 4.5, 49, 2.5],
  Ciabatta: [260, 9, 3, 50, 2.5],
  Printen: [380, 6, 4, 78, 3],
  Toastbrot: [260, 8, 4, 47, 3],
  'Toskanisches Brot': [250, 8, 1, 52, 3],
  Vollkornbrot: [210, 7, 1.5, 38, 8],
  'Vollkorn-Knäckebrot': [340, 10, 2, 63, 17],
  'Vollkorn-Tortilla': [300, 9, 6, 48, 7],
  Weißbrot: [250, 8, 1.5, 50, 2.8],

  // ───── Käse, Nudeln & Molkerei ─────
  Bandnudeln: [370, 14, 3, 69, 3],
  Bucatini: [355, 12.5, 1.5, 71, 3],
  Cannelloni: [355, 12.5, 1.5, 71, 3],
  Ditalini: [355, 12.5, 1.5, 71, 3],
  Fettuccine: [370, 14, 3, 69, 3],
  Fusilli: [355, 12.5, 1.5, 71, 3],
  Lasagneplatten: [355, 12.5, 1.5, 71, 3],
  Linguine: [355, 12.5, 1.5, 71, 3],
  'Mie-Nudeln': [370, 12, 2, 73, 3],
  Nudeln: [355, 12.5, 1.5, 71, 3],
  Orecchiette: [355, 12.5, 1.5, 71, 3],
  Penne: [355, 12.5, 1.5, 71, 3],
  Kritharaki: [355, 12.5, 1.5, 71, 3],
  Tzatziki: [120, 3.5, 10, 4, 0.3],
  Pitabrot: [275, 9, 1.2, 55, 2.5],
  Orange: [47, 0.9, 0.1, 9, 2.4],
  Reisbandnudeln: [360, 6, 0.5, 82, 1.5],
  Rigatoni: [355, 12.5, 1.5, 71, 3],
  Spaghetti: [355, 12.5, 1.5, 71, 3],
  Suppennudeln: [360, 12, 2.5, 70, 3],
  Tagliatelle: [370, 14, 3, 69, 3],
  Ziti: [355, 12.5, 1.5, 71, 3],
  Bergkäse: [400, 29, 32, 0, 0],
  Butter: [740, 0.7, 82, 0.6, 0],
  Butterschmalz: [900, 0, 99.5, 0, 0],
  Ei: [143, 12.6, 9.5, 0.7, 0],
  'Ei hart gekocht': [143, 12.6, 9.5, 0.7, 0],
  Eigelb: [320, 16, 27, 3.6, 0],
  Eiklar: [48, 11, 0.2, 0.7, 0],
  Emmentaler: [380, 29, 30, 0, 0],
  Cheddar: [400, 25, 33, 1, 0],
  'Emmentaler gerieben': [380, 29, 30, 0, 0],
  Feta: [260, 17, 21, 0.7, 0],
  Flammkuchenteig: [300, 7, 9, 47, 2],
  Gnocchi: [150, 3.5, 0.3, 33, 1.8],
  'Gorgonzola dolce': [350, 19, 30, 0, 0],
  'Gouda gerieben': [360, 25, 29, 0, 0],
  Gruyère: [410, 29, 32, 0.4, 0],
  'Hefe frisch': [100, 12, 1.5, 3, 7],
  Trockenhefe: [325, 40, 7.6, 41, 27],
  Hummus: [230, 7, 17, 10, 6],
  Hüttenkäse: [100, 12, 4.5, 3, 0],
  'Joghurt natur': [62, 3.5, 3.5, 4.5, 0],
  Kartoffelsalat: [150, 2, 9, 13, 1.5],
  Magerquark: [67, 12, 0.2, 4, 0],
  Maultaschen: [220, 10, 8, 25, 2],
  Milch: [47, 3.4, 1.5, 4.9, 0],
  Mozzarella: [250, 18, 19, 1, 0],
  Burrata: [230, 9, 20, 2, 0],
  'Parmigiano Reggiano': [400, 33, 29, 0, 0],
  'Pecorino Romano': [390, 28, 31, 0, 0],
  Provolone: [350, 26, 27, 2, 0],
  'Ravioli Ricotta-Spinat frisch': [230, 9, 7, 32, 2.5],
  Ricotta: [150, 9, 11, 3, 0],
  'Ricotta salata': [300, 20, 24, 1, 0],
  Sahne: [290, 2.4, 30, 3, 0],
  'Saure Sahne': [120, 3, 10, 4, 0],
  'Crème fraîche': [290, 2.4, 30, 3, 0],
  'Sauce Hollandaise': [200, 1.3, 20, 3.5, 0.1],
  Frischkäse: [250, 6, 23, 3, 0],
  Mascarpone: [420, 4.5, 43, 4, 0],
  Schmand: [240, 2.5, 24, 3.5, 0],
  Schmelzkäse: [280, 13, 24, 5, 0],
  Schupfnudeln: [170, 4, 1.5, 35, 2],
  Schweineschmalz: [900, 0, 99, 0, 0],
  Skyr: [63, 11, 0.2, 4, 0],
  'Spätzle frisch': [180, 7, 2.5, 32, 1.5],
  Speisequark: [110, 11, 5, 3.5, 0],
  'Tofu natur': [140, 15, 8, 1, 1],
  'Tortellini frisch': [280, 11, 8, 40, 2.5],

  // ───── Fleisch & Fisch ─────
  Bacon: [400, 15, 37, 1, 0],
  Blutwurst: [330, 15, 30, 1, 0],
  Bockwurst: [270, 13, 24, 1, 0],
  Bratwurst: [290, 14, 26, 1, 0],
  Cabanossi: [400, 20, 35, 1, 0],
  Doradenfilet: [120, 20, 4, 0, 0],
  Fleischwurst: [280, 12, 26, 0.5, 0],
  Guanciale: [650, 8, 69, 0, 0],
  'Hackfleisch gemischt': [250, 18, 20, 0, 0],
  Hähnchenbrustfilet: [110, 23, 1.5, 0, 0],
  Hähnchenflügel: [190, 18, 13, 0, 0],
  Hähnchenschenkel: [150, 13, 10, 0, 0],
  Hähnchenschenkelfilet: [160, 18, 9, 0, 0],
  Gänsekeule: [150, 12, 11, 0, 0],
  Entenbrust: [190, 18, 13, 0, 0],
  Entenkeule: [130, 12, 9, 0, 0],
  'Gyros-Fleisch gewürzt': [190, 19, 12, 1, 0],
  Kalbsbraten: [110, 20, 3, 0, 0],
  Kabeljaufilet: [80, 18, 0.7, 0, 0],
  Kalbsbrät: [230, 13, 20, 1, 0],
  'Kalbshaxe in Scheiben': [110, 15, 5, 0, 0],
  Kalbskotelett: [130, 18, 6, 0, 0],
  Kalbsleber: [130, 20, 4, 4, 0],
  Kalbsschnitzel: [110, 21, 2, 0, 0],
  'Kalbsschnitzel klein': [110, 21, 2, 0, 0],
  'Kasseler Kotelett': [170, 20, 10, 0, 0],
  'Kasseler Nacken': [190, 19, 13, 0, 0],
  Katenschinken: [250, 25, 16, 0, 0],
  Kochschinken: [120, 20, 4, 1, 0],
  Lachsfilet: [200, 20, 13, 0, 0],
  Lammschulter: [230, 17, 18, 0, 0],
  Leberkäse: [300, 12, 28, 0.5, 0],
  Markknochen: [100, 2, 10, 0, 0],
  Matjesfilet: [260, 16, 22, 0, 0],
  Mettenden: [330, 15, 30, 0, 0],
  Miesmuscheln: [20, 3, 0.5, 1, 0],
  Nordseekrabben: [90, 19, 1.5, 0, 0],
  'Nürnberger Rostbratwürstchen': [300, 13, 27, 1, 0],
  Pancetta: [450, 14, 44, 0, 0],
  Parmaschinken: [260, 26, 18, 0, 0],
  'Rinderbraten aus der Keule': [130, 21, 5, 0, 0],
  Rindergulasch: [140, 20, 6.5, 0, 0],
  Rinderhackfleisch: [250, 18, 20, 0, 0],
  Putenbrust: [105, 24, 1, 0, 0],
  Zanderfilet: [85, 19, 0.8, 0, 0],
  Camembert: [300, 20, 24, 0.5, 0],
  Rinderhüfte: [120, 22, 3.5, 0, 0],
  Rinderleber: [135, 20, 3.6, 4, 0],
  Rinderroulade: [130, 21, 5, 0, 0],
  'Rinderroulade dünn': [130, 21, 5, 0, 0],
  Rollmops: [160, 13, 10, 4, 0],
  Rumpsteak: [160, 22, 8, 0, 0],
  Salami: [400, 20, 35, 1, 0],
  'Salami piccante': [400, 20, 35, 1, 0],
  Mortadella: [310, 15, 27, 1, 0],
  Salsiccia: [300, 15, 26, 1, 0],
  'Scholle küchenfertig': [45, 9, 1, 0, 0],
  Schweinebauch: [330, 15, 30, 0, 0],
  'Schweinebauch dünn geschnitten': [330, 15, 30, 0, 0],
  'Schweinebauch geräuchert': [330, 15, 30, 0, 0],
  Schweinefilet: [110, 21, 2, 0, 0],
  Schweinegulasch: [150, 20, 8, 0, 0],
  Schweinehackfleisch: [260, 17, 21, 0, 0],
  Schweinekotelett: [180, 18, 12, 0, 0],
  Schweinenacken: [200, 17, 15, 0, 0],
  Schweineschnitzel: [110, 22, 2, 0, 0],
  'Schweineschnitzel klein': [110, 22, 2, 0, 0],
  'Schweineschulter mit Schwarte': [220, 17, 17, 0, 0],
  'Schweinshaxe hinten': [110, 10, 8, 0, 0],
  Seelachsfilet: [80, 18, 0.9, 0, 0],
  Speckwürfel: [350, 15, 32, 0, 0],
  'Suppenfleisch Rind': [170, 19, 10, 0, 0],
  Tafelspitz: [140, 21, 6, 0, 0],
  Venusmuscheln: [20, 3, 0.4, 1, 0],
  'Wiener Würstchen': [260, 13, 23, 0.5, 0],

  // ───── Tiefkühl ─────
  'Beerenmischung TK': [45, 1, 0.4, 7, 4.5],
  'Blattspinat TK': [20, 2.5, 0.4, 0.6, 2],
  'Erbsen TK': [80, 5.5, 0.4, 12, 5],
  'Erbsen und Möhren TK': [60, 3.5, 0.3, 9, 4],
  'Garnelen roh TK': [70, 16, 0.8, 0, 0],
  'Heidelbeeren TK': [55, 0.7, 0.6, 11, 3],
  'Himbeeren TK': [45, 1.3, 0.3, 5, 5],
  'Mango TK': [60, 0.6, 0.2, 14, 1.6],
  'Pommes frites TK': [150, 2.5, 5, 24, 2.5],
  'Kroketten TK': [190, 3.5, 8, 26, 2.5],
  'Rahmspinat TK': [70, 3, 4.5, 3, 2],

  // ───── Vorrat ─────
  Apfelessig: [20, 0, 0, 1, 0],
  Backpulver: [50, 0, 0, 12, 0],
  'Chili getrocknet': [320, 12, 14, 50, 30],
  Chiliflocken: [320, 12, 14, 50, 30],
  Currypulver: [330, 13, 14, 25, 33],
  Frittieröl: [880, 0, 100, 0, 0],
  Gemüsebrühe: [5, 0.3, 0.3, 0.4, 0],
  Honig: [305, 0.4, 0, 76, 0],
  Hühnerbrühe: [10, 1, 0.4, 0.5, 0],
  Kreuzkümmel: [375, 18, 22, 34, 10],
  Kümmel: [330, 20, 15, 34, 38],
  'Kümmel gemahlen': [330, 20, 15, 34, 38],
  Kürbiskernöl: [880, 0, 100, 0, 0],
  Leinöl: [880, 0, 100, 0, 0],
  Lorbeerblatt: [310, 8, 8, 50, 26],
  Majoran: [270, 13, 7, 20, 40],
  Muskatnuss: [525, 6, 36, 49, 21],
  Nelke: [275, 6, 13, 30, 34],
  Olivenöl: [880, 0, 100, 0, 0],
  'Oregano getrocknet': [265, 9, 4, 25, 43],
  'Paprikapulver edelsüß': [330, 14, 13, 20, 35],
  'Paprikapulver rosenscharf': [330, 14, 13, 20, 35],
  Pfeffer: [250, 10, 3, 39, 25],
  'Pfeffer schwarz grob': [250, 10, 3, 39, 25],
  'Pfeffer weiß': [300, 10, 2, 45, 26],
  Pfefferkörner: [250, 10, 3, 39, 25],
  Puderzucker: [400, 0, 0, 100, 0],
  Rinderbrühe: [8, 1, 0.3, 0.3, 0],
  Rotweinessig: [20, 0, 0, 0.3, 0],
  'Balsamico-Essig': [90, 0.5, 0, 17, 0],
  Salz: [0, 0, 0, 0, 0],
  'Senf grobkörnig': [110, 7, 6, 5, 4],
  'Senf mittelscharf': [90, 6, 4, 5, 3],
  'Senf süß': [180, 5, 4, 30, 3],
  Sesamöl: [880, 0, 100, 0, 0],
  Sojasauce: [60, 8, 0, 6, 0],
  Sonnenblumenöl: [880, 0, 100, 0, 0],
  Speisestärke: [350, 0.3, 0.1, 86, 0],
  Sternanis: [340, 18, 16, 35, 15],
  Tomatenketchup: [110, 1.5, 0.2, 25, 0.5],
  'BBQ-Sauce': [150, 1, 0.5, 34, 0.5],
  Vanillezucker: [400, 0, 0, 100, 0],
  Wacholderbeere: [350, 4, 16, 45, 0],
  Weißweinessig: [20, 0, 0, 0.3, 0],
  Weizenmehl: [340, 10, 1, 71, 4],
  Worcestersauce: [80, 0, 0, 19, 0],
  'Zimt gemahlen': [250, 4, 1.2, 55, 53],
  Zimtstange: [250, 4, 1.2, 55, 53],
  Zucker: [400, 0, 0, 100, 0],
}

// Brühen als Pulver, Würfel oder flüssig: Nährwerte je ml fertiger Brühe wie die Rezept-Brühe
for (const b of ['Gemüsebrühe', 'Hühnerbrühe', 'Rinderbrühe']) for (const f of ['Pulver', 'Würfel', 'flüssig']) NUTRI[`${b} ${f}`] = NUTRI[b]

/** Gramm pro Einheit, zutatenspezifisch (sonst gelten die Standardwerte unten) */
export const GRAMS: Record<string, Record<string, number>> = {
  Ananas: {}, Apfel: { Stk: 180 }, 'Apfel säuerlich': { Stk: 180 }, Aubergine: { Stk: 300 }, Banane: { Stk: 120 },
  Birne: { Stk: 180 }, Radieschen: { Bund: 100 }, Blumenkohl: { Stk: 800 }, Chicorée: { Stk: 120 }, 'Chili rot': { Stk: 15 },
  Frühlingszwiebel: { Stk: 20 }, Kohlrabi: { Stk: 250 }, Kopfsalat: { Stk: 300 },
  Lauch: { Stk: 200 }, Limette: { Stk: 60 }, Möhre: { Stk: 100 }, 'Paprika gelb': { Stk: 160 }, 'Paprika grün': { Stk: 160 },
  'Paprika rot': { Stk: 160 }, Salatgurke: { Stk: 400 }, Schalotte: { Stk: 30 },
  Staudensellerie: { Stk: 40 }, Tomate: { Stk: 120 }, Weißkohl: { Stk: 1500 }, Zitrone: { Stk: 60 },
  'Zitrone unbehandelt': { Stk: 60 }, Zitronengras: { Stk: 5 }, Zucchini: { Stk: 250 }, Zwiebel: { Stk: 100 },
  'Zwiebel rot': { Stk: 100 }, 'Kräuter für Grüne Soße': { Bund: 200 }, Salbei: { Bund: 15, Blatt: 1 },
  Kaffirlimettenblätter: { Blatt: 0.3 },
  Orange: { Stk: 200 }, Pitabrot: { Stk: 60 }, Gänsekeule: { Stk: 450 }, Entenkeule: { Stk: 300 },
  Apfelmus: { Glas: 700 }, 'Borlotti-Bohnen': { Dose: 240 }, 'Cannellini-Bohnen': { Dose: 240 }, Kichererbsen: { Dose: 240 },
  'Weiße Bohnen': { Dose: 240 }, Kidneybohnen: { Dose: 250 }, Mais: { Dose: 285 }, Rahmmais: { Dose: 425 },
  'Gehackte Tomaten': { Dose: 400 }, 'Geschälte Tomaten': { Dose: 400 }, 'Thunfisch in Olivenöl': { Dose: 150 },
  Gewürzgurke: { Stk: 50 }, Sardellenfilet: { Stk: 4 }, 'Kartoffelknödel halb und halb': { Pck: 230 },
  Backkakao: { EL: 6, TL: 2 }, 'Erdnüsse geröstet': { EL: 10 }, Haferflocken: { EL: 10 }, Paniermehl: { EL: 8 },
  Pinienkerne: { EL: 10 }, Walnusskerne: { EL: 8 }, Kürbiskerne: { EL: 10 }, Röstzwiebeln: { EL: 5 }, Sesam: { TL: 3 },
  Kapern: { EL: 10, TL: 3 },
  'Brötchen vom Vortag': { Stk: 55 }, Ciabatta: { Stk: 300, Scheibe: 30 }, Printen: { Stk: 20 }, Toastbrot: { Scheibe: 25 },
  'Toskanisches Brot': { Scheibe: 40 }, Weißbrot: { Scheibe: 30 }, Vollkornbrot: { Scheibe: 50 },
  'Vollkorn-Knäckebrot': { Scheibe: 10 }, 'Vollkorn-Tortilla': { Stk: 62 },
  Cannelloni: { Stk: 10 }, Lasagneplatten: { Stk: 20 }, Ei: { Stk: 60 }, 'Ei hart gekocht': { Stk: 60 }, Eigelb: { Stk: 18 },
  Emmentaler: { Scheibe: 20 }, Cheddar: { Scheibe: 20 }, 'Burger-Brötchen': { Stk: 70 }, Flammkuchenteig: { Pck: 260 }, Maultaschen: { Stk: 60 }, Butter: { EL: 15 },
  Butterschmalz: { EL: 13 }, Schweineschmalz: { EL: 13 },
  Bacon: { Scheibe: 12.5 }, Bockwurst: { Stk: 100 }, Bratwurst: { Stk: 100 }, Cabanossi: { Stk: 100 }, Doradenfilet: { Stk: 130 },
  Hähnchenschenkel: { Stk: 250 }, 'Kalbshaxe in Scheiben': { Stk: 350 }, Kalbskotelett: { Stk: 300 }, Kalbsschnitzel: { Stk: 150 },
  'Kalbsschnitzel klein': { Stk: 80 }, Kochschinken: { Scheibe: 25 }, Lachsfilet: { Stk: 125 }, Leberkäse: { Scheibe: 125 },
  Markknochen: { Stk: 300 }, Matjesfilet: { Stk: 50 }, Mettenden: { Stk: 75 }, 'Nürnberger Rostbratwürstchen': { Stk: 25 },
  Parmaschinken: { Scheibe: 10 }, Rinderroulade: { Stk: 180 }, 'Rinderroulade dünn': { Stk: 100 },
  Rollmops: { Stk: 80 }, Rumpsteak: { Stk: 220 }, Salsiccia: { Stk: 100 }, 'Scholle küchenfertig': { Stk: 350 },
  Schweinekotelett: { Stk: 200 }, Schweineschnitzel: { Stk: 150 }, 'Schweineschnitzel klein': { Stk: 80 },
  'Schweinshaxe hinten': { Stk: 1000 }, 'Wiener Würstchen': { Stk: 50 }, Lammhaxe: { Stk: 400 }, Laugenbrezel: { Stk: 85 },
  'Chili getrocknet': { Stk: 0.5 }, Lorbeerblatt: { Blatt: 0.2 }, Nelke: { Stk: 0.1 }, Sternanis: { Stk: 0.5 },
  Wacholderbeere: { Stk: 0.2 }, Zimtstange: { Stk: 2 }, Vanillezucker: { Pck: 8 },
  Honig: { EL: 20, TL: 7 }, Zucker: { EL: 12, TL: 4 }, Puderzucker: { EL: 10 }, Weizenmehl: { EL: 10 },
  Speisestärke: { EL: 10, TL: 3 }, Tomatenmark: { EL: 15 }, Austernsauce: { EL: 18 },
  Fischsauce: { EL: 18 }, 'Kecap Manis': { EL: 18 }, Gochujang: { EL: 18 },
  Zuckerrübensirup: { EL: 20 }, Garnelenpaste: { TL: 5 },
  'Paprikapulver edelsüß': { EL: 7, TL: 2.5 }, 'Paprikapulver rosenscharf': { EL: 7, TL: 2.5 }, Currypulver: { EL: 6, TL: 2 },
  'Zimt gemahlen': { TL: 2.5 }, Backpulver: { TL: 4, Pck: 15 }, Trockenhefe: { Pck: 7, TL: 3 },
}

/** Standard-Gramm je Einheit, wenn nichts Zutatenspezifisches hinterlegt ist */
export const DEFAULT_GRAMS: Record<string, number> = {
  g: 1, kg: 1000, ml: 1, l: 1000, EL: 12, TL: 4, Prise: 0.5, Zehe: 4, Bund: 25, Zweig: 1, Blatt: 0.3, Scheibe: 25,
  Dose: 400, Glas: 400, Becher: 200, Pck: 200,
}

/** Fett zum Ausbacken: nur ein Teil landet im Essen */
export const FRYING_FATS = new Set(['Frittieröl', 'Butterschmalz', 'Sonnenblumenöl', 'Olivenöl', 'Schweineschmalz'])

// ───────────── Backen & Desserts (src/data/extra) ─────────────

/** Nährwerte/Gewichte aus src/data/extra, die es schon gab (Fehler in check-data – der eingebaute Eintrag gilt) */
export const EXTRA_NUTRI_DUPLICATES: string[] = []
for (const [n, v] of Object.entries(EXTRA_NUTRI)) {
  if (NUTRI[n]) EXTRA_NUTRI_DUPLICATES.push(n)
  else NUTRI[n] = v
}
for (const [n, g] of Object.entries(EXTRA_GRAMS)) if (!GRAMS[n]) GRAMS[n] = g
// übliche Gewichte je Einheit (Ingwer 1 Stk …) ergänzen – vorhandene Werte gehen vor
for (const [n, g] of Object.entries(UNIT_GRAMS)) GRAMS[n] = { ...g, ...GRAMS[n] }

const gramsLocal = (name: string, amount: number, unit: string): number | null => {
  const sp = GRAMS[name]?.[unit]
  if (sp != null) return amount * sp
  if (unit === 'Stk') return null
  const d = DEFAULT_GRAMS[unit]
  return d != null ? amount * d : null
}

/**
 * BBQ (`bbq({ fatLoss })`): Anteil des Fleischfetts, der beim Smoken abtropft/ausgelassen wird (0–0,4).
 * Gilt nur für Zutaten aus „Fleisch & Fisch“; je Gramm verlorenem Fett 9 kcal weniger.
 */
export function lostFat(name: string, fatGrams: number, fatLoss?: number): number {
  return fatLoss && isMeatOrFishCat(CATALOG[name]) ? fatGrams * Math.min(0.4, Math.max(0, fatLoss)) : 0
}

/** Summe der Nährwerte und Rohgewicht eines ganzen Rezepts */
function batchTotals(r: RawRecipe): { n: N; grams: number } {
  const n: N = [0, 0, 0, 0, 0]
  let grams = 0
  for (const i of r.ingredients) {
    if (i.amount == null) continue
    const v = NUTRI[i.name] ?? NUTRI[SHOP_ALIAS[i.name] ?? '']
    const g0 = gramsLocal(i.name, i.amount, i.unit)
    if (g0 == null) continue
    // Lake/Marinade (`eaten`): nur der verzehrte Anteil zählt für Gewicht und Nährwerte
    const g = g0 * Math.min(1, Math.max(0, r.eaten?.[i.name] ?? 1))
    grams += g
    if (!v) continue
    for (let k = 0; k < 5; k++) n[k] += (v[k] * g) / 100
    const lost = lostFat(i.name, (v[2] * g) / 100, r.fatLoss)
    n[2] -= lost
    n[0] -= lost * 9
  }
  return { n, grams }
}

// Ergebnis jedes Back-Rezepts: Nährwerte pro 100 g und Gewicht je Stück/Portion/Scheibe
// (Gewicht: Brot laut Rezept in g, sonst Rohgewicht der Zutaten, Gebackenes −10 % Backverlust)
for (const { recipe, name } of EXTRA_YIELDS) {
  const y = recipe.yields!
  const { n: all, grams: allG } = batchTotals(recipe)
  // BBQ-Reste: nur der Anteil der Ladung im Vorrat (`share`), Gewicht des Rests steht in `amount` (g)
  const share = y.share ?? 1
  const n = all.map((v) => v * share) as N
  const grams = allG * share
  const weight = y.unit === 'g' || y.unit === 'ml' ? y.amount : grams * (recipe.kind === 'dessert' || recipe.kind === 'salat' ? 1 : 0.9)
  if (!GRAMS[name]) GRAMS[name] = y.unit === 'g' ? (recipe.kind === 'brot' ? { Scheibe: sliceG(y) } : {}) : y.unit === 'ml' ? {} : { [y.unit]: weight / y.amount }
  if (!NUTRI[name] && weight > 0) NUTRI[name] = n.map((v) => Math.round((v / weight) * 1000) / 10) as N
}
