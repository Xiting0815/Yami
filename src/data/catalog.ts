import type { ShopCat } from '../types'
import { EXTRA_CATALOG, EXTRA_NON_VEG, EXTRA_SPICES, EXTRA_YIELDS } from './extra'

/**
 * Zutatenkatalog: jede Zutat aus den Rezepten gehört genau einer Einkaufslisten-Kategorie an.
 * `npm run check-data` prüft, dass alle Rezeptzutaten hier eingetragen sind.
 */
const groups: Record<ShopCat, string[]> = {
  gemuese: [
    'Banane', 'Ananas', 'Apfel', 'Apfel säuerlich', 'Aubergine', 'Basilikum', 'Birne', 'Blattspinat frisch', 'Blumenkohl', 'Bohnenkraut',
    'Brokkoli', 'Champignons', 'Champignons braun', 'Chicorée', 'Chili rot', 'Datteltomaten', 'Dill',
    'Feldsalat', 'Frühlingszwiebel', 'Grüne Bohnen', 'Grünkohl', 'Hokkaido-Kürbis', 'Ingwer',
    'Kaffirlimettenblätter', 'Kartoffeln festkochend', 'Kartoffeln mehligkochend', 'Kirschtomaten', 'Knoblauch',
    'Knollensellerie', 'Kohlrabi', 'Kopfsalat', 'Koriander', 'Kräuter für Grüne Soße', 'Kräuterseitlinge', 'Lauch',
    'Limette', 'Majoran frisch', 'Möhre', 'Radieschen', 'Paprika gelb', 'Paprika grün',
    'Paprika rot', 'Petersilie', 'Rosenkohl', 'Rosmarin', 'Rote Bete gekocht', 'Rotkohl', 'Rucola', 'Salatgurke',
    'Salbei', 'Schalotte', 'Schnittlauch', 'Shiitake', 'Sojasprossen', 'Spargel weiß',
    'Staudensellerie', 'Steckrübe', 'Thai-Basilikum', 'Thymian', 'Tomate',
    'Weißkohl', 'Wirsing', 'Orange', 'Zitrone', 'Zitrone unbehandelt', 'Zitronengras', 'Zucchini', 'Zuckerschoten', 'Zwiebel',
    'Zwiebel rot', 'Maronen vorgegart',
  ],
  konserven: [
    'Chiasamen', 'Leinsamen geschrotet', 'Haselnusskerne', 'Kidneybohnen',
    'Apfelmus', 'Bambussprossen', 'Bier hell', 'Borlotti-Bohnen', 'Cannellini-Bohnen',
    'Corned Beef', 'Dunkelbier', 'Erdnüsse geröstet', 'Gehackte Tomaten', 'Geschälte Tomaten', 'Getrocknete Tomaten in Öl',
    'Gewürzgurke', 'Kapern', 'Kartoffelknödel halb und halb', 'Kichererbsen', 'Kürbiskerne', 'Mais', 'Mandeln', 'Oliven schwarz', 'Passierte Tomaten',
    'Pfeffer grün eingelegt', 'Pinienkerne', 'Pistazien', 'Rahmmais', 'Röstzwiebeln', 'Rotwein', 'Sake', 'Sardellenfilet',
    'Sauerkraut', 'Sesam',
    'Steinpilze getrocknet', 'Thunfisch in Olivenöl', 'Tomatenmark',
    'Walnusskerne', 'Metaxa', 'Weinbrand', 'Weiße Bohnen', 'Weißwein', 'Wodka',
  ],
  // Abschnitte seit Dez. 2026 (Saucen & International, Nudeln/Reis/Mehl, Gewürze, Backzutaten, Süßes & Aufstriche, Fisch & Meeresfrüchte).
  // Grundzutat/Gewürz hängt nicht am Abschnitt, sondern an QTY_STAPLES/SPICES weiter unten.
  saucen: [
    'Austernsauce', 'Currypaste grün', 'Currypaste Massaman', 'Currypaste rot', 'Fischsauce', 'Garnelenpaste', 'Gochujang',
    'Kecap Manis', 'Kokosmilch', 'Mayonnaise', 'Meerrettich gerieben', 'Mirin', 'Pesto Genovese', 'Reisessig', 'Tamarindenpaste',
    'BBQ-Sauce', 'Senf grobkörnig', 'Senf mittelscharf', 'Senf süß', 'Sojasauce', 'Tomatenketchup', 'Worcestersauce',
    'Fischfond', 'Kalbsfond', 'Rinderfond', 'Lammfond', 'Gemüsebrühe', 'Hühnerbrühe', 'Rinderbrühe', 'Gemüsebrühe Pulver',
    'Gemüsebrühe Würfel', 'Gemüsebrühe flüssig', 'Hühnerbrühe Pulver', 'Hühnerbrühe Würfel', 'Hühnerbrühe flüssig',
    'Rinderbrühe Pulver', 'Rinderbrühe Würfel', 'Rinderbrühe flüssig',
  ],
  nudeln: [
    'Haferflocken', 'Jasminreis', 'Langkornreis', 'Perlgraupen', 'Polenta', 'Risottoreis', 'Sushireis', 'Weizenmehl Tipo 00',
    'Tellerlinsen', 'Schälerbsen gelb', 'Paniermehl', 'Panko', 'Bandnudeln', 'Bucatini', 'Cannelloni', 'Ditalini', 'Kritharaki',
    'Fettuccine', 'Fusilli', 'Lasagneplatten', 'Linguine', 'Mie-Nudeln', 'Nudeln', 'Orecchiette', 'Penne', 'Reisbandnudeln',
    'Rigatoni', 'Spaghetti', 'Suppennudeln', 'Tagliatelle', 'Ziti', 'Weizenmehl',
  ],
  backen: [
    'Trockenhefe', 'Backkakao', 'Palmzucker', 'Kokosraspeln', 'Rosinen', 'Backpulver', 'Puderzucker', 'Speisestärke', 'Vanillezucker', 'Zucker',
  ],
  gewuerze: [
    'Safranfäden', 'Zimt gemahlen', 
    'Kreuzkümmel', 'Chili getrocknet', 'Chiliflocken', 'Currypulver', 'Kümmel', 'Kümmel gemahlen', 'Lorbeerblatt', 'Majoran',
    'Muskatnuss', 'Nelke', 'Oregano getrocknet', 'Paprikapulver edelsüß', 'Paprikapulver rosenscharf', 'Pfeffer',
    'Pfeffer schwarz grob', 'Pfeffer weiß', 'Pfefferkörner', 'Salz', 'Sternanis', 
    'Wacholderbeere', 'Zimtstange', 
  ],
  // Schokolade, Kekse und süße Aufstriche
  suesses: ['Printen', 'Zuckerrübensirup', 'Erdnussmus'],
  fisch: [
    'Doradenfilet', 'Kabeljaufilet', 'Lachsfilet', 'Matjesfilet', 'Miesmuscheln', 'Nordseekrabben', 'Zanderfilet', 'Rollmops',
    'Scholle küchenfertig', 'Seelachsfilet', 'Venusmuscheln',
  ],
  backwaren: ['Burger-Brötchen', 'Laugenbrezel', 'Pitabrot', 'Vollkornbrot', 'Vollkorn-Knäckebrot', 'Vollkorn-Tortilla','Brötchen vom Vortag', 'Ciabatta', 'Toastbrot', 'Toskanisches Brot', 'Weißbrot'],
  molkerei: [
    'Cheddar', 'Skyr', 'Camembert', 'Magerquark', 'Hüttenkäse', 'Eiklar', 'Hummus',
    'Bergkäse', 'Butter', 'Butterschmalz', 'Ei', 'Tzatziki', 'Eigelb',
    'Ei hart gekocht', 'Emmentaler', 'Emmentaler gerieben', 'Feta', 'Flammkuchenteig', 'Burrata', 'Gnocchi', 'Gorgonzola dolce', 'Gouda gerieben', 'Gruyère', 'Hefe frisch', 'Joghurt natur', 'Kartoffelsalat',
    'Maultaschen', 'Milch', 'Mozzarella', 'Parmigiano Reggiano', 'Pecorino Romano', 'Provolone', 'Ravioli Ricotta-Spinat frisch',
    'Crème fraîche', 'Sauce Hollandaise', 'Frischkäse', 'Mascarpone', 'Ricotta', 'Ricotta salata', 'Sahne', 'Saure Sahne', 'Schmand', 'Schmelzkäse',
    'Schupfnudeln', 'Schweineschmalz', 'Spätzle frisch', 'Speisequark', 'Tofu natur', 'Tortellini frisch',
  ],
  fleisch: [
    'Bacon', 'Blutwurst', 'Bockwurst', 'Bratwurst', 'Cabanossi', 'Fleischwurst', 'Guanciale',
    'Gänsekeule', 'Entenbrust', 'Entenkeule', 'Gyros-Fleisch gewürzt', 'Kalbsbraten',
    'Hackfleisch gemischt', 'Hähnchenbrustfilet', 'Hähnchenflügel', 'Hähnchenschenkel', 'Hähnchenschenkelfilet',
    'Kalbsbrät', 'Kalbshaxe in Scheiben', 'Kalbskotelett', 'Kalbsleber',
    'Kalbsschnitzel', 'Kalbsschnitzel klein', 'Kasseler Kotelett', 'Kasseler Nacken', 'Katenschinken', 'Kochschinken',
    'Lammschulter', 'Leberkäse', 'Markknochen', 'Mettenden', 'Mortadella', 'Nürnberger Rostbratwürstchen', 'Pancetta', 'Parmaschinken',
    'Rinderbraten aus der Keule', 'Rindergulasch', 'Rinderhackfleisch', 'Rinderhüfte', 'Rinderleber', 'Rinderroulade',
    'Rinderroulade dünn', 'Putenbrust', 'Rumpsteak', 'Salami', 'Salami piccante', 'Salsiccia', 'Schweinebauch', 'Schweinebauch dünn geschnitten', 'Schweinebauch geräuchert', 'Schweinefilet',
    'Schweinegulasch', 'Schweinehackfleisch', 'Schweinekotelett', 'Schweinenacken',
    'Schweineschnitzel', 'Schweineschnitzel klein', 'Schweineschulter mit Schwarte', 'Schweinshaxe hinten',
    'Speckwürfel', 'Suppenfleisch Rind', 'Tafelspitz', 'Wiener Würstchen',
    // Braten & Schmorstücke (gehoben) und Knochen für Fonds
    'Rinderfilet', 'Roastbeef', 'Schäufele', 'Schweinebauch mit Schwarte',
    'Lammkeule ohne Knochen', 'Lammhaxe', 'Rinderknochen', 'Kalbsknochen', 'Lammknochen',
  ],
  tk: [
    'Beerenmischung TK', 'Heidelbeeren TK', 'Himbeeren TK', 'Mango TK',
    'Blattspinat TK', 'Erbsen TK', 'Erbsen und Möhren TK', 'Garnelen roh TK',
    'Pommes frites TK', 'Kroketten TK', 'Rahmspinat TK',
    // selbst gekocht (Grundrezepte), portionsweise eingefroren
    'Rinderfond selbstgemacht', 'Kalbsfond selbstgemacht', 'Lammfond selbstgemacht',
  ],
  vorrat: [
    'Apfelessig', 'Frittieröl',
    'Balsamico-Essig', 'Honig', 'Kürbiskernöl', 'Leinöl', 'Olivenöl', 'Rotweinessig', 'Sesamöl',
    'Sonnenblumenöl', 'Weißweinessig',
  ],
}

/**
 * Grundzutaten gibt es in zwei Arten:
 * – Mengen-Grundzutaten (Öl, Brühe, Mehl, Zucker, Saucen …): wie normale Zutaten im Vorrat mit Menge geführt (`QTY_STAPLES`)
 * – Gewürze: nur Status „da“ / „alle“, ohne Mengen (`SPICES`)
 *
 * Entscheidung (Dez. 2026): Grundzutat sein ist vom Einkaufs-Abschnitt entkoppelt. Früher hieß „Kategorie 'vorrat'“ automatisch
 * Grundzutat; seit es „Saucen & International“, „Nudeln, Reis & Mehl“ und „Gewürze“ gibt, dürfen Sojasauce, Mehl oder
 * Pfeffer dort einsortiert werden, ohne ihr Vorrats-Verhalten zu verlieren. Maßgeblich sind diese beiden Mengen plus – für
 * Zusatzdateien und eigene Zutaten – alles, was (noch) unter 'vorrat' steht. Abfragen immer über `isStaple` / `isQtyStaple` /
 * `isSpice` in src/staples.ts, nie über `CATALOG[n] === 'vorrat'`.
 */
export const SPICES = new Set([
  'Salz', 'Pfeffer', 'Pfeffer schwarz grob', 'Pfeffer weiß', 'Pfefferkörner', 'Muskatnuss', 'Paprikapulver edelsüß',
  'Paprikapulver rosenscharf', 'Kümmel', 'Kümmel gemahlen', 'Kreuzkümmel', 'Majoran', 'Oregano getrocknet', 'Lorbeerblatt',
  'Nelke', 'Zimt gemahlen', 'Zimtstange', 'Sternanis', 'Currypulver',
  'Chili getrocknet', 'Chiliflocken', 'Wacholderbeere',
  // neue Gewürze aus src/data/extra (BBQ-Rubs, Cajun …)
  ...EXTRA_SPICES,
])

/**
 * Mengen-Grundzutaten (Stand: alle Nicht-Gewürze, die bis Dez. 2026 unter 'vorrat' standen – auch aus src/data/extra und
 * selbstgemachte Ergebnisse wie „BBQ-Sauce selbstgemacht“). Bleiben Grundzutat, egal in welchem Abschnitt sie stehen.
 */
export const QTY_STAPLES = new Set([
  'BBQ-Sauce', 'Backpulver', 'Apfelessig', 'Frittieröl', 'Gemüsebrühe', 'Honig', 'Hühnerbrühe', 'Kürbiskernöl', 'Leinöl',
  'Balsamico-Essig', 'Olivenöl', 'Puderzucker', 'Rinderbrühe', 'Rotweinessig', 'Senf grobkörnig', 'Senf mittelscharf', 'Senf süß', 'Sesamöl',
  'Sojasauce', 'Sonnenblumenöl', 'Speisestärke', 'Tomatenketchup', 'Vanillezucker', 'Weißweinessig', 'Weizenmehl',
  'Worcestersauce', 'Zucker',
  'Gemüsebrühe Pulver', 'Gemüsebrühe Würfel', 'Gemüsebrühe flüssig', 'Hühnerbrühe Pulver', 'Hühnerbrühe Würfel',
  'Hühnerbrühe flüssig', 'Rinderbrühe Pulver', 'Rinderbrühe Würfel', 'Rinderbrühe flüssig',
  // aus src/data/extra
  'Roggenmehl', 'Dinkelmehl', 'Dinkelvollkornmehl', 'Hartweizengrieß', 'Backnatron', 'Weizenvollkornmehl', 'Brauner Zucker',
  'Bittermandelaroma', 'Ancho-Chili getrocknet', 'Guajillo-Chili getrocknet', 'BBQ-Rub', 'SPG-Rub', 'Honig-Senf-Sauce',
  'Carolina-Vinegar-Sauce', 'Alabama White Sauce', 'Burgersauce', 'Chipotle-Mayo', 'Ranch-Dressing', 'Chili-Honig', 'Ahornsirup',
  'Hot Sauce', 'Meersalz grob',
  // selbstgemacht (Ergebnisse aus src/data/extra/bbq/rubs-saucen.ts)
  'BBQ-Sauce selbstgemacht', 'BBQ-Rub selbstgemacht', 'SPG-Rub selbstgemacht', 'Magic Dust selbstgemacht',
  'Cajun-Gewürz selbstgemacht', 'Carolina-Gold-Sauce selbstgemacht', 'Carolina-Vinegar-Sauce selbstgemacht',
  'Alabama White Sauce selbstgemacht', 'Burgersauce selbstgemacht', 'Chipotle-Mayo selbstgemacht', 'Ranch-Dressing selbstgemacht',
  'Chili-Honig selbstgemacht',
])

/** Fleisch oder Fisch (für Vegetarisch, Einfrieren, Eiweiß-Zutat …) – Fisch hat seit Dez. 2026 einen eigenen Abschnitt */
export const isMeatOrFishCat = (cat: ShopCat | undefined) => cat === 'fleisch' || cat === 'fisch'

/** Brühen: Rezeptname → Formen im Vorrat (Pulver, Würfel, flüssig – alles in ml fertiger Brühe) */
export const BROTH_FORMS: Record<string, string[]> = {
  Gemüsebrühe: ['Gemüsebrühe Pulver', 'Gemüsebrühe Würfel', 'Gemüsebrühe flüssig'],
  Hühnerbrühe: ['Hühnerbrühe Pulver', 'Hühnerbrühe Würfel', 'Hühnerbrühe flüssig'],
  Rinderbrühe: ['Rinderbrühe Pulver', 'Rinderbrühe Würfel', 'Rinderbrühe flüssig'],
}

export const CATALOG: Record<string, ShopCat> = {}
for (const [cat, names] of Object.entries(groups) as [ShopCat, string[]][]) {
  for (const n of names) CATALOG[n] = cat
}

/** Zutaten aus src/data/extra, die es schon gab (Fehler in check-data – der eingebaute Eintrag gilt) */
export const EXTRA_DUPLICATES: string[] = []
for (const [cat, names] of Object.entries(EXTRA_CATALOG) as [ShopCat, string[]][])
  for (const n of names) {
    if (CATALOG[n]) EXTRA_DUPLICATES.push(n)
    else CATALOG[n] = cat
  }
// Ergebnisse von Backen & Desserts (z. B. „Bienenstich (selbstgebacken)“) liegen unter Backwaren,
// BBQ-Reste (vakuumiert eingefroren) unter Tiefkühl, Rubs/Saucen dort, wo `yields.cat` sagt
for (const { name, recipe } of EXTRA_YIELDS) if (!CATALOG[name]) CATALOG[name] = recipe.yields?.cat ?? 'backwaren'

/** Varianten, die auf der Einkaufsliste zusammengefasst werden */
export const SHOP_ALIAS: Record<string, string> = {
  Eigelb: 'Ei',
  'Apfel säuerlich': 'Apfel',
  'Ei hart gekocht': 'Ei',
  'Kalbsschnitzel klein': 'Kalbsschnitzel',
  'Schweineschnitzel klein': 'Schweineschnitzel',
  'Zitrone unbehandelt': 'Zitrone',
  // Gewürz-Varianten teilen sich einen Status / eine Packung
  'Pfeffer schwarz grob': 'Pfeffer',
  Pfefferkörner: 'Pfeffer',
  'Kümmel gemahlen': 'Kümmel',
  // Frittieröl ist Sonnenblumenöl
  Frittieröl: 'Sonnenblumenöl',
}

/**
 * Zusammengeführte Doppelungen (alter Name → neuer Name). Gespeicherte Stände (Vorrat, eigene Rezepte,
 * Preise …) werden beim Laden umbenannt; Mengen rechnet die App in die Einheit des neuen Produkts um.
 */
export const RENAMED: Record<string, string> = {
  'Kalbfleisch Schnitzel': 'Kalbsschnitzel',
  'Schweinefleisch Schnitzel': 'Schweineschnitzel',
  'Tomaten reif': 'Tomate',
  'Lauchzwiebel dick': 'Frühlingszwiebel',
  'Fabes getrocknet': 'Weiße Bohnen getrocknet',
  // aus Importen als eigene Zutat angelegt, gibt es aber schon
  Salccica: 'Salsiccia',
  Rindshackfleisch: 'Rinderhackfleisch',
  'Shiitake Pilze': 'Shiitake',
  Sesamkörner: 'Sesam',
  'Stange Staudensellerie': 'Staudensellerie',
  'Gochujang-Paste': 'Gochujang',
  'Ketjap Manis': 'Kecap Manis',
  'Skyr natur': 'Skyr',
  'Passata di Pomodoro': 'Passierte Tomaten',
  'Geschälte Gambas': 'Garnelen roh TK',
  Mungobohnensprossen: 'Sojasprossen',
  'Quick Cooking Noodles': 'Mie-Nudeln',
  'Saft von 1 Limette': 'Limette',
  Vollmilch: 'Milch',
  'Handvoll Edamame': 'Edamame',
}

/** Nicht-vegetarische Zutaten außerhalb der Fleisch/Fisch-Kategorie */
export const NON_VEG = new Set([
  'Corned Beef', 'Sardellenfilet', 'Thunfisch in Olivenöl', 'Fischsauce', 'Austernsauce', 'Garnelenpaste',
  'Rinderfond', 'Kalbsfond', 'Fischfond', 'Hühnerbrühe', 'Rinderbrühe', 'Garnelen roh TK',
  'Schweineschmalz', 'Lammfond', 'Rinderfond selbstgemacht', 'Kalbsfond selbstgemacht', 'Lammfond selbstgemacht',
  'Hühnerbrühe Pulver', 'Hühnerbrühe Würfel', 'Hühnerbrühe flüssig',
  'Rinderbrühe Pulver', 'Rinderbrühe Würfel', 'Rinderbrühe flüssig',
  ...EXTRA_NON_VEG,
])
/** kein Fleisch, kein Fisch, keine Fleischbrühe unter den Zutaten */
export const isVegetarian = (ingredients: { name: string }[]): boolean => !ingredients.some((i) => isMeatOrFishCat(CATALOG[i.name]) || NON_VEG.has(i.name))
// Ergebnisse aus Rezepten mit Fleisch (z. B. „Pulled Pork (vakuumiert)“, Rub mit Speck) sind nicht vegetarisch – zwei Durchgänge,
// falls ein Ergebnis aus einem anderen Ergebnis entsteht
for (let pass = 0; pass < 2; pass++)
  for (const { name, recipe } of EXTRA_YIELDS)
    if (!isVegetarian(recipe.ingredients)) NON_VEG.add(name)
