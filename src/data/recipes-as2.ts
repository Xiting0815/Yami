import type { DeviceSetting, DeviceStep } from '../types'
import { prod, r, type RawRecipe } from './define'
import { bora, vzug } from './device-helpers'
import type { ExtraIngredients } from './extra/types'

/**
 * Asiatische Küche, Teil 2 (Dez. 2026, Wunsch des Nutzers): Ramen und Suppen ohne Kokosmilch und Erdnussbutter, dazu
 * Klassiker vom Asia-Imbiss. Alle Mengen für 2 Portionen.
 *
 * Text und Geräte-Einstellung stehen zusammen in einem Schritt; `klassisch` nur, wo der Text ein Gerät nennt. Daraus entstehen
 * `recipesAs2` (klassische Schritte) und `DEVICE_STEPS_AS2`. Neue Zutaten unten in `as2Zutaten`: Namen und Einheit wie
 * bei den importierten Rezepten, damit Vorrat und Einkaufsliste zusammenpassen.
 */
interface Schritt { text: string; settings?: DeviceSetting[]; klassisch?: string }

const LANG = 365
const b = (level: string, minutes?: number, note?: string): DeviceSetting => bora(level, { minutes, note })
const wok = b('9', 2, 'Wok vorheizen')

/** Reis im CombiSteamer; klassisch im Topf */
const reis = (sorte: string, g: number, wasser: number, minuten = 22): Schritt => ({
  text: `Den ${sorte} in einem Sieb waschen, bis das Wasser klar abläuft. Den Wasserbehälter des CombiSteamers füllen. Den Reis mit ${wasser} ml Wasser in eine flache Schale geben, auf den gelochten Garbehälter auf Ebene 2 stellen und ${minuten} Minuten dämpfen.`,
  settings: [vzug('steamer', 'Dämpfen', 100, { minutes: minuten, note: 'Ebene 2' })],
  klassisch: `Den ${sorte} (${g} g) waschen, bis das Wasser klar abläuft, und mit ${wasser + 50} ml Wasser zugedeckt bei kleiner Hitze 15 Minuten garen. Vom Herd nehmen und 10 Minuten ziehen lassen.`,
})

const GERICHTE: { rezept: RawRecipe; schritte: Schritt[] }[] = []
const g = (id: string, title: string, type: RawRecipe['type'], time: number, ingredients: string, schritte: Schritt[], img: string) =>
  GERICHTE.push({ rezept: r(id, title, 'as', type, time, ingredients, schritte.map((s) => s.klassisch ?? s.text), img), schritte })

// ───────────── Ramen und Suppen ─────────────

g('miso-ramen', 'Miso-Ramen aus Sapporo mit Hackfleisch, Mais und Butter', 'suppe', 35,
  '200 g Ramen | 200 g Schweinehackfleisch | 600 ml Hühnerbrühe | 60 g Miso Paste | 1 EL Sojasauce | 1 EL Sake | 1 TL Zucker | 1 TL Sambal Oelek | 2 Zehe Knoblauch | 15 g Ingwer | 200 g Weißkohl | 150 g Sojasprossen | 0.5 Dose Mais | 2 Stk Ei | 20 g Butter | 3 Stk Frühlingszwiebel | 2 TL Sesam | 1 EL Sesamöl | 1 EL Sonnenblumenöl | 0.5 TL MSG',
  [
    { text: 'Den Knoblauch und den Ingwer fein reiben, den Weißkohl in grobe Stücke und die Frühlingszwiebeln in Ringe schneiden. Den Mais abtropfen lassen, den Sesam im Mörser grob zerstoßen. Miso Paste, Sake, Zucker und Sambal Oelek verrühren.' },
    { text: 'Die Eier in kochendem Wasser 7 Minuten wachsweich kochen, kalt abschrecken und pellen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('6', 7, 'Eier')] },
    { text: 'Den Wok 2 Minuten vorheizen. Das Schweinehackfleisch im Sonnenblumenöl krümelig und braun braten. Knoblauch und Ingwer kurz mitbraten, dann Weißkohl und Sojasprossen 2 Minuten bei starker Hitze mitbraten. Das Gemüse soll noch Biss haben.', settings: [wok, b('9', 6, 'Abzug Power')] },
    { text: 'Die Miso-Mischung an den heißen Rand des Woks geben und kurz anrösten. Mit der Hühnerbrühe und 300 ml Wasser ablöschen und einmal aufkochen, dann nur noch heiß halten, sonst verliert das Miso sein Aroma. Sesam und MSG einrühren, erst jetzt mit der Sojasauce abschmecken.', settings: [b('9', 3, 'aufkochen'), b('Warmhalten')] },
    { text: 'Die Ramen in reichlich ungesalzenem Wasser nach Packungsangabe bissfest kochen und gut abtropfen lassen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 3, 'Nudeln')] },
    { text: 'Die Nudeln auf zwei Schüsseln verteilen und mit Brühe, Hackfleisch und Gemüse auffüllen. Mit Mais, halbierten Eiern, Frühlingszwiebeln, je einem Stück Butter und dem Sesamöl servieren. Tipp: Die Butter erst am Tisch in der Suppe schmelzen lassen. Butter und Mais sind eine bekannte Variante aus Hokkaido.' },
  ], 'miso ramen corn butter')

g('shoyu-ramen', 'Shoyu-Ramen mit Chashu-Schweinebauch und mariniertem Ei', 'suppe', 185,
  '500 g Hähnchenflügel | 300 g Schweinebauch | 1 Stk Zwiebel | 20 g Ingwer | 3 Zehe Knoblauch | 4 Stk Frühlingszwiebel | 5 g Dashi-Pulver | 100 ml Sojasauce | 4 EL Mirin | 3 EL Sake | 1 EL Zucker | 2 Stk Ei | 200 g Ramen | 60 g Bambussprossen | 1 Blatt Nori | 1 EL Sesamöl',
  [
    { text: 'Hähnchenflügel und Schweinebauch in einen Topf mit kochendem Wasser geben, 3 Minuten sprudelnd kochen, abgießen und kalt abspülen. Das hält die Brühe klar. Die Zwiebel halbieren, den Ingwer in Scheiben schneiden, das Weiße der Frühlingszwiebeln abschneiden und das Grün in feine Ringe schneiden.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 3, 'abkochen')] },
    { text: 'Hähnchenflügel und Schweinebauch mit 1,8 l frischem Wasser, Zwiebel, Ingwer, Knoblauch und dem Weißen der Frühlingszwiebeln aufkochen. 2 Stunden offen ganz leise ziehen lassen und den Schaum abschöpfen. Die Brühe darf nicht sprudeln, sonst wird sie trüb.', settings: [b('Power', undefined, 'aufkochen'), b('Simmern', 120, 'offen ziehen lassen')] },
    { text: 'Inzwischen die Eier in kochendem Wasser 7 Minuten wachsweich kochen, kalt abschrecken und pellen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('6', 7, 'Eier')] },
    { text: 'Den weichen Schweinebauch aus der Brühe nehmen. Sojasauce, Mirin, Sake und Zucker in einem kleinen Topf aufkochen, das Fleisch einlegen und 10 Minuten köcheln lassen, dabei oft wenden. Das Fleisch herausnehmen, die Würzsauce etwas abkühlen lassen und die gepellten Eier mindestens 20 Minuten hineinlegen.', settings: [b('4', 10, 'oft wenden')] },
    { text: 'Die Brühe durch ein feines Sieb gießen und mit dem Dashi-Pulver aufkochen. Den Schweinebauch in Scheiben schneiden und in einer heißen Pfanne ohne Fett 2 Minuten bräunen. Die Eier herausnehmen und die Würzsauce noch einmal aufkochen. Das Fleisch der Hähnchenflügel abzupfen.', settings: [b('9', undefined, 'Brühe aufkochen'), b('8', 2, 'Fleisch bräunen')] },
    { text: 'Die Ramen in reichlich ungesalzenem Wasser nach Packungsangabe bissfest kochen und gut abtropfen lassen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 3, 'Nudeln')] },
    { text: 'In jede Schüssel 3 EL Würzsauce und die Hälfte vom Sesamöl geben und mit 350 ml heißer Brühe aufgießen. Nudeln, Schweinebauch, Hähnchenfleisch, halbierte Eier, Bambussprossen, Frühlingszwiebelgrün und je ein halbes Blatt Nori darauflegen. Übrige Brühe einfrieren. Tipp: Brühe und Fleisch schon sonntags kochen und die Eier über Nacht in der Würzsauce lassen, dann stehen die Ramen abends in 15 Minuten auf dem Tisch.' },
  ], 'shoyu ramen chashu')

g('curry-udon', 'Curry-Udon mit Rindfleisch', 'suppe', 30,
  '400 g Udon-Nudeln | 200 g Rinderhüfte | 1 Stk Zwiebel | 1 Stk Möhre | 5 g Dashi-Pulver | 30 g Butter | 3 EL Weizenmehl | 1.5 EL Currypulver | 3 EL Sojasauce | 2 EL Mirin | 1 TL Zucker | 2 Stk Frühlingszwiebel | 1 EL Sonnenblumenöl',
  [
    { text: 'Die Rinderhüfte quer zur Faser hauchdünn schneiden, 20 Minuten angefroren geht es am leichtesten. Zwiebel in Spalten, Möhre in dünne Scheiben und Frühlingszwiebeln schräg in Ringe schneiden. Das Dashi-Pulver in 800 ml heißem Wasser auflösen.' },
    { text: 'Zwiebel und Möhre im Sonnenblumenöl 4 Minuten andünsten. Die Brühe zugießen und 8 Minuten köcheln lassen.', settings: [b('6', 4, 'andünsten'), b('4', 8, 'köcheln')] },
    { text: 'In einem kleinen Topf die Butter schmelzen und das Weizenmehl darin unter Rühren 3 Minuten hellbraun rösten. Das Currypulver kurz mitrösten, bis es duftet. Mit einer Kelle Brühe glatt rühren.', settings: [b('4', 3, 'Mehlschwitze')] },
    { text: 'Currymischung, Sojasauce, Mirin und Zucker in die Suppe rühren und köcheln lassen, bis sie sämig ist. Die Rinderhüfte einlegen und 2 Minuten mitziehen lassen.', settings: [b('4', 5, 'sämig köcheln'), b('3', 2, 'Fleisch')] },
    { text: 'Die Udon-Nudeln in kochendem Wasser 2 Minuten erhitzen, bis sie sich voneinander lösen, und abtropfen lassen. Getrocknete Udon brauchen länger, dann gilt die Packung.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 2, 'Nudeln')] },
    { text: 'Die Nudeln in Schüsseln geben, die Currysuppe darübergießen und mit Frühlingszwiebeln bestreuen. Tipp: Die Suppe schmeckt am nächsten Tag noch runder. Ein Rest passt auch über Reis.' },
  ], 'curry udon')

g('tonjiru', 'Tonjiru (japanischer Miso-Eintopf mit Schweinebauch)', 'suppe', 40,
  '200 g Schweinebauch dünn geschnitten | 250 g Kartoffeln festkochend | 1 Stk Möhre | 200 g Rettich | 1 Stk Zwiebel | 100 g Shiitake | 150 g Tofu natur | 10 g Ingwer | 5 g Dashi-Pulver | 60 g Miso Paste | 1 EL Sesamöl | 2 Stk Frühlingszwiebel | 1 Prise Chiliflocken | 150 g Sushireis',
  [
    reis('Sushireis', 150, 200),
    { text: 'Den Schweinebauch in 3 cm breite Stücke schneiden. Kartoffeln würfeln, Möhre und Rettich in dünne Viertelscheiben, Zwiebel und Shiitake in Streifen und Frühlingszwiebeln in Ringe schneiden. Den Ingwer reiben, den Tofu würfeln.' },
    { text: 'Den Schweinebauch im Sesamöl anbraten, bis er Farbe bekommt. Zwiebel, Möhre, Rettich, Kartoffeln und Shiitake zugeben und 3 Minuten mitbraten.', settings: [b('8', 4, 'Fleisch anbraten'), b('7', 3, 'Gemüse')] },
    { text: '900 ml Wasser und das Dashi-Pulver zugeben, aufkochen und 15 Minuten köcheln lassen, bis Kartoffeln und Rettich weich sind. Den Schaum abschöpfen. In den letzten Minuten den Tofu zugeben.', settings: [b('Power', undefined, 'aufkochen'), b('4', 15, 'köcheln')] },
    { text: 'Den Topf vom Herd nehmen. Die Miso Paste in einer Kelle Brühe glatt rühren und mit dem Ingwer unterrühren. Danach nicht mehr kochen lassen.' },
    { text: 'Mit Frühlingszwiebeln und Chiliflocken bestreuen und servieren. Tipp: Eine halbe Stunde zugedeckt stehen lassen und vorsichtig erwärmen, dann nehmen die Kartoffeln den Geschmack besser auf.' },
  ], 'tonjiru pork miso soup')

g('budae-jjigae', 'Budae-jjigae (koreanischer Eintopf mit Wurst, Kimchi und Ramen)', 'suppe', 30,
  '150 g Ramen | 2 Stk Wiener Würstchen | 150 g Frühstücksfleisch | 150 g Kimchi | 200 g Tofu natur | 100 g Champignons | 1 Stk Zwiebel | 2 Stk Frühlingszwiebel | 3 Zehe Knoblauch | 1 EL Gochujang | 1 EL Gochugaru | 1 EL Sojasauce | 1 TL Zucker | 350 ml Hühnerbrühe | 2 Scheibe Cheddar',
  [
    { text: 'Knoblauch pressen und mit Gochujang, Gochugaru, Sojasauce und Zucker zu einer Würzpaste verrühren.' },
    { text: 'Wiener Würstchen schräg in Scheiben, Frühstücksfleisch und Tofu in 1 cm dicke Scheiben schneiden. Champignons und Zwiebel in Scheiben, Frühlingszwiebeln in Stücke und den Kimchi klein schneiden.' },
    { text: 'Wurst, Frühstücksfleisch, Kimchi, Tofu, Champignons und Zwiebel nebeneinander in einen breiten, flachen Topf legen. Die Würzpaste in die Mitte geben, die Hühnerbrühe und 350 ml Wasser zugießen und aufkochen. 10 Minuten köcheln lassen.', settings: [b('9', 4, 'aufkochen'), b('5', 10, 'köcheln')] },
    { text: 'Die Ramen in die Mitte legen und 4 Minuten mitkochen, dabei die Nudeln auflockern. Ist zu wenig Flüssigkeit im Topf, etwas heißes Wasser nachgießen.', settings: [b('6', 4, 'Nudeln')] },
    { text: 'Den Cheddar auflegen, kurz schmelzen lassen, mit Frühlingszwiebeln bestreuen und direkt aus dem Topf essen. Tipp: In Korea kommen oft noch zwei Löffel Baked Beans hinein, sie machen die Brühe süßer und sämiger.' },
  ], 'budae jjigae')

g('kimchi-jjigae', 'Kimchi-jjigae (Kimchi-Eintopf mit Schweinebauch und Tofu)', 'suppe', 50,
  '300 g Kimchi | 250 g Schweinebauch | 200 g Tofu natur | 1 Stk Zwiebel | 2 Stk Frühlingszwiebel | 2 Zehe Knoblauch | 1 EL Gochugaru | 1 EL Gochujang | 1 EL Fischsauce | 1 TL Zucker | 3 g Dashi-Pulver | 1 EL Sesamöl | 150 g Sushireis',
  [
    reis('Sushireis', 150, 200),
    { text: 'Den Schweinebauch in mundgerechte Stücke schneiden. Kimchi grob schneiden und den Saft auffangen. Zwiebel in Streifen, Frühlingszwiebeln in Ringe und Tofu in Scheiben schneiden, den Knoblauch hacken.' },
    { text: 'Den Schweinebauch im Sesamöl 5 Minuten anbraten. Den Kimchi mit dem Zucker zugeben und 5 Minuten mitbraten, bis er weich wird. Das nimmt ihm die spitze Säure.', settings: [b('7', 5, 'Fleisch'), b('6', 5, 'Kimchi')] },
    { text: 'Zwiebel, Knoblauch, Gochugaru, Gochujang und Fischsauce unterrühren. Kimchi-Saft, 500 ml Wasser und Dashi-Pulver zugeben, aufkochen und 20 Minuten zugedeckt köcheln lassen.', settings: [b('9', undefined, 'aufkochen'), b('4', 20, 'Deckel drauf')] },
    { text: 'Den Tofu einlegen und 5 Minuten mitziehen lassen.', settings: [b('3', 5)] },
    { text: 'Mit Frühlingszwiebeln bestreuen und heiß servieren. Tipp: Je älter und saurer der Kimchi, desto besser der Eintopf. Ein offenes Glas, das zum Rohessen schon zu sauer ist, passt hier genau.' },
  ], 'kimchi jjigae')

g('bun-bo-hue', 'Bún bò Huế (scharfe Rindersuppe mit Zitronengras)', 'suppe', 165,
  '500 g Suppenfleisch Rind | 1 Stk Markknochen | 3 Stk Zitronengras | 1 Stk Zwiebel | 20 g Ingwer | 1 TL Garnelenpaste | 3 EL Fischsauce | 1 EL Zucker | 2 Stk Schalotte | 3 Zehe Knoblauch | 2 TL Chiliflocken | 1 TL Paprikapulver edelsüß | 2 EL Sonnenblumenöl | 200 g Reisnudeln dünn | 100 g Sojasprossen | 1 Stk Limette | 0.5 Bund Thai-Basilikum | 0.5 Bund Koriander | 0.5 TL MSG',
  [
    { text: 'Suppenfleisch und Markknochen in einen Topf mit kochendem Wasser geben, 5 Minuten kochen, abgießen und kalt abspülen. Das Zitronengras mit dem Messerrücken flach klopfen, von einer Stange das weiche Innere fein hacken und beiseitestellen. Zwiebel halbieren, Ingwer in Scheiben schneiden.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 5, 'abkochen')] },
    { text: 'Fleisch und Knochen mit 2 l Wasser, dem geklopften Zitronengras, Zwiebel und Ingwer aufkochen und 2 Stunden offen leise köcheln lassen. Den Schaum abschöpfen.', settings: [b('Power', undefined, 'aufkochen'), b('Simmern', 120, 'leise köcheln')] },
    { text: 'Die Garnelenpaste in etwas heißer Brühe auflösen und mit 2 EL Fischsauce und dem Zucker in den Topf geben. Sie riecht zuerst streng, in der Suppe wird daraus eine tiefe Würze.' },
    { text: 'Schalotten und Knoblauch hacken und mit dem gehackten Zitronengras im Sonnenblumenöl 4 Minuten goldgelb braten. Vom Herd ziehen, Chiliflocken und Paprikapulver einrühren und das rote Würzöl beiseitestellen.', settings: [b('5', 4, 'goldgelb')] },
    { text: 'Die Reisnudeln in kochendem Wasser nach Packungsangabe garen, die Sojasprossen in den letzten 30 Sekunden mitkochen. Kalt abspülen und abtropfen lassen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 4, 'Nudeln')] },
    { text: 'Das Fleisch in Scheiben schneiden. Die Brühe durch ein Sieb gießen, das Würzöl einrühren, mit MSG und der restlichen Fischsauce abschmecken und noch einmal aufkochen.', settings: [b('Power', undefined, 'aufkochen')] },
    { text: 'Nudeln, Sojasprossen und Fleisch in große Schüsseln geben und mit der kochenden Brühe übergießen. Thai-Basilikum, Koriander und Limettenspalten dazu reichen. Tipp: Im Original kommen dicke, runde Reisnudeln aus dem Asialaden hinein, und in Huế kocht oft ein Stück Schweinshaxe mit.' },
  ], 'bun bo hue')

g('soto-ayam', 'Soto Ayam (indonesische Hühnersuppe mit Kurkuma und Glasnudeln)', 'suppe', 70,
  '2 Stk Hähnchenschenkel | 100 g Glasnudeln | 2 Stk Ei | 4 Stk Schalotte | 3 Zehe Knoblauch | 20 g Ingwer | 2 TL Kurkuma gemahlen | 1 TL Koriandersamen gemahlen | 0.5 TL Kreuzkümmel | 2 Stk Zitronengras | 4 Blatt Kaffirlimettenblätter | 1 Stk Staudensellerie | 100 g Sojasprossen | 1 Stk Limette | 2 EL Röstzwiebeln | 1 TL Sambal Oelek | 2 EL Sonnenblumenöl | Salz | Pfeffer weiß',
  [
    { text: 'Schalotten, Knoblauch, Ingwer, Kurkuma, Koriandersamen, Kreuzkümmel und 1 EL vom Sonnenblumenöl zu einer feinen Paste pürieren. Das Zitronengras flach klopfen.' },
    { text: 'Die Paste im restlichen Öl 5 Minuten anbraten, bis sie duftet und dunkler wird. Zitronengras und Kaffirlimettenblätter zugeben.', settings: [b('5', 5, 'unter Rühren')] },
    { text: 'Die Hähnchenschenkel einlegen, 1,2 l Wasser und 1,5 TL Salz zugeben, aufkochen und 35 Minuten leise köcheln lassen, bis sich das Fleisch leicht vom Knochen löst.', settings: [b('Power', undefined, 'aufkochen'), b('3', 35, 'leise köcheln')] },
    { text: 'Inzwischen die Eier in kochendem Wasser 9 Minuten kochen, abschrecken und pellen. Die Glasnudeln 10 Minuten in heißem Wasser einweichen. Den Staudensellerie in feine Ringe schneiden, das Grün hacken.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('6', 9, 'Eier')] },
    { text: 'Die Hähnchenschenkel herausnehmen, das Fleisch vom Knochen zupfen. Die Suppe durch ein Sieb gießen, mit Salz und weißem Pfeffer abschmecken, wieder aufkochen und die Sojasprossen darin 1 Minute mitkochen.', settings: [b('9', 1, 'aufkochen, Sprossen')] },
    { text: 'Glasnudeln und Fleisch in Schüsseln geben und mit der kochenden Suppe übergießen. Mit halbierten Eiern, Sellerie, Röstzwiebeln, Limettenspalten und Sambal Oelek servieren. Tipp: Das gezupfte Fleisch kurz in etwas Öl knusprig braten, so machen es viele Garküchen auf Java.' },
  ], 'soto ayam')

// ───────────── Pfanne, Schüssel, Schmortopf ─────────────

g('gyudon', 'Gyudon (japanische Reisschale mit Rind und Zwiebeln)', 'haupt', 30,
  '150 g Sushireis | 300 g Rinderhüfte | 2 Stk Zwiebel | 2 g Dashi-Pulver | 3 EL Sojasauce | 2 EL Mirin | 2 EL Sake | 1 EL Zucker | 10 g Ingwer | 2 Stk Ei | 1 Stk Frühlingszwiebel | 1 TL Sesam',
  [
    reis('Sushireis', 150, 200),
    { text: 'Die Rinderhüfte quer zur Faser hauchdünn schneiden, 20 Minuten angefroren geht es am leichtesten. Zwiebeln in Streifen und Frühlingszwiebel in Ringe schneiden, den Ingwer reiben.' },
    { text: 'Die Eier in kochendem Wasser 6 Minuten kochen, kalt abschrecken und pellen. Das Eigelb soll noch flüssig sein.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('6', 6, 'Eier')] },
    { text: '150 ml Wasser, Dashi-Pulver, Sojasauce, Mirin, Sake, Zucker und Ingwer in einer Pfanne aufkochen. Die Zwiebeln darin 6 Minuten weich köcheln.', settings: [b('5', 6, 'köcheln')] },
    { text: 'Das Rindfleisch locker darauf verteilen und 3 Minuten ziehen lassen, bis es gerade nicht mehr rosa ist. Länger wird es zäh.', settings: [b('4', 3)] },
    { text: 'Den Reis in Schüsseln geben, Fleisch, Zwiebeln und reichlich Sauce darüber verteilen. Mit Ei, Frühlingszwiebel und Sesam servieren. Tipp: Eingelegter roter Ingwer (Beni Shoga) aus dem Asialaden gehört in Japan dazu und gibt Säure.' },
  ], 'gyudon')

g('dakgalbi', 'Dakgalbi (scharfe koreanische Hähnchenpfanne mit Süßkartoffel)', 'haupt', 45,
  '400 g Hähnchenschenkelfilet | 300 g Süßkartoffel | 250 g Weißkohl | 1 Stk Zwiebel | 2 Stk Frühlingszwiebel | 2 EL Gochujang | 1 EL Gochugaru | 2 EL Sojasauce | 1 EL Mirin | 1 EL Zucker | 3 Zehe Knoblauch | 10 g Ingwer | 1 EL Sesamöl | 1 EL Sonnenblumenöl | 100 g Mozzarella',
  [
    { text: 'Knoblauch und Ingwer reiben und mit Gochujang, Gochugaru, Sojasauce, Mirin, Zucker und Sesamöl verrühren. Das Hähnchen in mundgerechte Stücke schneiden, mit der Hälfte der Marinade mischen und 15 Minuten ziehen lassen.' },
    { text: 'Die Süßkartoffel schälen und in 5 mm dicke Stifte schneiden. Weißkohl in grobe Stücke, Zwiebel in Spalten und Frühlingszwiebeln in Stücke schneiden. Den Mozzarella würfeln.' },
    { text: 'Eine große Pfanne vorheizen. Das Hähnchen im Sonnenblumenöl 4 Minuten anbraten, dann Süßkartoffel, Weißkohl und Zwiebel zugeben.', settings: [b('8', 4, 'Brücke für die große Pfanne')] },
    { text: 'Die restliche Marinade mit 80 ml Wasser verrühren und zugießen. Zugedeckt 10 Minuten garen, dabei öfter wenden. Dann offen braten, bis die Sauce klebt, die Süßkartoffel weich und das Hähnchen ganz durch ist.', settings: [b('5', 10, 'Deckel drauf'), b('7', 3, 'offen')] },
    { text: 'Frühlingszwiebeln unterheben, den Mozzarella in die Mitte geben und schmelzen lassen. Direkt aus der Pfanne essen. Tipp: Klassisch kommen noch koreanische Reiskuchen (Tteok) hinein. Ist am Ende Sauce übrig, gekochten Reis hineingeben und knusprig anbraten. In Korea ist das der zweite Gang.', settings: [b('3', 2, 'Käse schmelzen')] },
  ], 'dakgalbi')

g('bun-cha', 'Bún chả (gebratene Hackbällchen mit Reisnudeln und Kräutern)', 'haupt', 45,
  '300 g Schweinehackfleisch | 150 g Schweinebauch dünn geschnitten | 2 Stk Schalotte | 3 Zehe Knoblauch | 4 EL Fischsauce | 3 EL Zucker | 1 Stk Limette | 2 EL Reisessig | 1 Stk Chili rot | 1 Stk Möhre | 150 g Reisnudeln dünn | 0.5 Stk Kopfsalat | 0.5 Bund Minze | 0.5 Bund Koriander | 1 EL Sonnenblumenöl | Pfeffer',
  [
    { text: 'Schalotten und 2 Zehen Knoblauch fein hacken. Schweinehackfleisch und Schweinebauch getrennt mit je der Hälfte der Schalotten, der Hälfte vom gehackten Knoblauch, je 1 TL Zucker, 1,5 TL Fischsauce und Pfeffer mischen. Aus dem Hack flache Bällchen formen und alles 15 Minuten ziehen lassen.' },
    { text: 'Für die Sauce die restliche Fischsauce, den restlichen Zucker, Reisessig, den Saft der Limette und 200 ml warmes Wasser verrühren, bis sich der Zucker löst. Die dritte Knoblauchzehe fein hacken, Chili in Ringe und Möhre in feine Scheiben schneiden und alles hineingeben.' },
    { text: 'Die Reisnudeln in kochendem Wasser nach Packungsangabe garen, kalt abspülen und abtropfen lassen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 4, 'Nudeln')] },
    { text: 'Die Hackbällchen im Sonnenblumenöl 8 Minuten rundum dunkelbraun braten, bis sie innen durch sind. Den Schweinebauch in derselben Pfanne 4 Minuten knusprig braten.', settings: [b('7', 8, 'Hackbällchen'), b('8', 4, 'Schweinebauch, Abzug Power')] },
    { text: 'Fleisch in Schalen geben und mit der lauwarmen Sauce übergießen. Reisnudeln, Kopfsalat, Minze und Koriander dazu stellen, jeder tunkt selbst. Tipp: Vom Grill schmeckt es am nächsten am Original aus Hanoi. Ein kleiner Schuss vom Bratfett in der Sauce bringt auch in der Küche etwas davon.' },
  ], 'bun cha hanoi')

g('bo-kho', 'Bò kho (vietnamesischer Rinderschmortopf mit Baguette)', 'haupt', 155,
  '600 g Rindergulasch | 3 Stk Möhre | 2 Stk Zitronengras | 2 Stk Sternanis | 1 Stk Zimtstange | 20 g Ingwer | 3 Zehe Knoblauch | 2 Stk Schalotte | 2 EL Tomatenmark | 2 EL Fischsauce | 1 EL Sojasauce | 1 EL Zucker | 1 TL Fünf-Gewürze-Pulver | 1 TL Paprikapulver edelsüß | 600 ml Rinderbrühe | 2 EL Sonnenblumenöl | 1 Stk Limette | 0.5 Bund Thai-Basilikum | 1 Stk Baguette',
  [
    { text: 'Ingwer, Knoblauch und Schalotten hacken. Das Rindfleisch mit Fischsauce, Sojasauce, Zucker, Fünf-Gewürze-Pulver, Paprikapulver und der Hälfte von Ingwer und Knoblauch mischen und 20 Minuten ziehen lassen. Das Zitronengras flach klopfen.' },
    { text: 'Das Fleisch aus der Marinade nehmen, abtropfen lassen und in zwei Portionen im Sonnenblumenöl kräftig anbraten.', settings: [b('8', 8, 'in zwei Portionen')] },
    { text: 'Schalotten, restlichen Ingwer und Knoblauch zugeben und kurz mitbraten. Das Tomatenmark einrühren und dunkel anrösten.', settings: [b('6', 3)] },
    { text: 'Rinderbrühe, Marinade, Zitronengras, Sternanis und Zimtstange zugeben, aufkochen und zugedeckt 80 Minuten schmoren.', settings: [b('9', undefined, 'aufkochen'), b('3', 80, 'Deckel drauf')] },
    { text: 'Die Möhren in dicke Stücke schneiden, zugeben und offen 25 Minuten weiterschmoren, bis das Fleisch zerfällt und die Sauce leicht sämig ist.', settings: [b('4', 25, 'offen')] },
    { text: 'Zitronengras, Sternanis und Zimtstange herausnehmen. Mit Thai-Basilikum, Limettenspalten und dem Baguette zum Tunken servieren. Tipp: Am nächsten Tag schmeckt der Schmortopf noch besser, ideal zum Vorkochen am Sonntag. Statt Baguette passen auch Reisbandnudeln.' },
  ], 'bo kho beef stew')

// ───────────── Klassiker vom Asia-Imbiss ─────────────

g('eiernudeln-haehnchen', 'Gebratene Eiernudeln mit Hähnchen (Asia-Imbiss)', 'haupt', 30,
  '200 g Mie-Nudeln | 300 g Hähnchenbrustfilet | 2 TL Speisestärke | 2 Stk Ei | 150 g Weißkohl | 1 Stk Möhre | 1 Stk Zwiebel | 100 g Sojasprossen | 3 Stk Frühlingszwiebel | 2 Zehe Knoblauch | 3 EL Helle Sojasauce | 1 EL Dunkle Sojasauce | 1 EL Austernsauce | 1 TL Zucker | 0.5 TL MSG | 1 TL Sesamöl | 4 EL Sonnenblumenöl | Pfeffer weiß',
  [
    { text: 'Die Mie-Nudeln (Eiernudeln) 1 Minute kürzer kochen, als auf der Packung steht. Kalt abspülen, sehr gut abtropfen lassen und mit dem Sesamöl mischen, damit sie nicht kleben.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 3, 'Nudeln')] },
    { text: 'Das Hähnchen in dünne Streifen schneiden und mit 1 EL heller Sojasauce und der Speisestärke mischen. Weißkohl und Möhre in feine Streifen, Zwiebel in Spalten und Frühlingszwiebeln in Stücke schneiden, den Knoblauch hacken. Restliche helle Sojasauce, dunkle Sojasauce, Austernsauce, Zucker und MSG verrühren.' },
    { text: 'Den Wok 2 Minuten vorheizen. Die Eier verquirlen, in 1 EL Sonnenblumenöl kurz stocken lassen und herausnehmen. Das Hähnchen in 1 EL Öl 4 Minuten braten, bis es durch ist, und ebenfalls herausnehmen.', settings: [wok, b('9', 5, 'Abzug Power')] },
    { text: 'Zwiebel, Möhre und Weißkohl in 1 EL Öl 3 Minuten bei voller Hitze braten, den Knoblauch kurz mitbraten.', settings: [b('9', 3)] },
    { text: 'Das restliche Öl und die Nudeln zugeben und 2 Minuten braten, ohne ständig zu rühren, damit sie Röststellen bekommen. Die Sauce an den Rand des Woks gießen und alles mischen.', settings: [b('9', 2)] },
    { text: 'Hähnchen, Ei, Sojasprossen und Frühlingszwiebeln kurz unterheben, mit weißem Pfeffer abschmecken und sofort servieren. Tipp: Die Nudeln schon am Vortag kochen und kalt stellen, dann kleben sie nicht und bekommen Röststellen. Mit Schweinefilet statt Hähnchen geht es genauso.', settings: [b('9', 1)] },
  ], 'chicken chow mein')

g('eiernudeln-schwein-hoisin', 'Eiernudeln mit Schweinefleisch und Hoisin-Sauce', 'haupt', 30,
  '200 g Mie-Nudeln | 300 g Schweinefilet | 2 TL Speisestärke | 1 Stk Paprika rot | 1 Stk Pak Choi | 1 Stk Zwiebel | 3 Stk Frühlingszwiebel | 2 Zehe Knoblauch | 15 g Ingwer | 4 EL Hoisinsoße | 2 EL Helle Sojasauce | 1 EL Reisessig | 1 TL Sambal Oelek | 1 TL Sesamöl | 3 EL Sonnenblumenöl | 2 TL Sesam',
  [
    { text: 'Die Mie-Nudeln (Eiernudeln) 1 Minute kürzer kochen, als auf der Packung steht. Kalt abspülen, sehr gut abtropfen lassen und mit dem Sesamöl mischen.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 3, 'Nudeln')] },
    { text: 'Das Schweinefilet in dünne Streifen schneiden und mit 1 EL heller Sojasauce und der Speisestärke mischen. Paprika und Zwiebel in Streifen, Pak Choi und Frühlingszwiebeln in Stücke schneiden, Knoblauch und Ingwer hacken. Hoisinsoße, restliche helle Sojasauce, Reisessig, Sambal Oelek und 3 EL Wasser verrühren.' },
    { text: 'Den Wok 2 Minuten vorheizen. Das Fleisch in der Hälfte vom Sonnenblumenöl 4 Minuten kräftig braten, bis es durch ist, und herausnehmen.', settings: [wok, b('9', 4, 'Abzug Power')] },
    { text: 'Paprika und Zwiebel im restlichen Öl 2 Minuten braten. Knoblauch, Ingwer und die Pak-Choi-Stiele kurz mitbraten.', settings: [b('9', 3)] },
    { text: 'Nudeln, Pak-Choi-Blätter, Fleisch und Sauce zugeben und 2 Minuten unter Wenden braten, bis die Sauce an den Nudeln glänzt.', settings: [b('9', 2)] },
    { text: 'Mit Frühlingszwiebeln und Sesam bestreuen. Tipp: Die Sauce erst zum Schluss zugeben, Hoisin enthält viel Zucker und brennt schnell an. Hähnchen passt genauso gut.' },
  ], 'hoisin pork noodles')

g('schwein-suess-sauer', 'Schweinefleisch süß-sauer mit Ananas (Asia-Imbiss)', 'haupt', 45,
  '150 g Jasminreis | 400 g Schweinenacken | 1 Stk Ei | 80 g Kartoffelstärke | 1 EL Helle Sojasauce | 1 Stk Paprika rot | 1 Stk Paprika grün | 1 Stk Zwiebel | 150 g Ananas | 2 Zehe Knoblauch | 3 EL Tomatenketchup | 4 EL Reisessig | 4 EL Zucker | 2 TL Speisestärke | 0.5 TL MSG | 1 EL Sonnenblumenöl | Frittieröl | 0.5 TL Salz | Pfeffer weiß',
  [
    reis('Jasminreis', 150, 225),
    { text: 'Den Schweinenacken in 2 cm große Würfel schneiden und mit heller Sojasauce, Ei, Salz und weißem Pfeffer mischen. Paprika, Zwiebel und Ananas in mundgerechte Stücke schneiden, den Knoblauch hacken.' },
    { text: 'Tomatenketchup, Reisessig, Zucker, MSG, Speisestärke und 100 ml Wasser glatt rühren.' },
    { text: 'Das Fleisch in der Kartoffelstärke wälzen und gut andrücken. Das Frittieröl 3 cm hoch in einem hohen Topf auf 170 °C erhitzen, den Topf höchstens zur Hälfte füllen und nicht allein lassen. Das Fleisch in zwei Portionen je 5 Minuten goldgelb ausbacken und abtropfen lassen.', settings: [b('8', 5, 'je Portion, Abzug Power')] },
    { text: 'Das Öl auf 190 °C erhitzen und das Fleisch noch einmal in zwei Portionen je 1 Minute ausbacken. Beim zweiten Mal wird die Kruste knusprig.', settings: [b('9', 1, 'je Portion, zweites Mal')] },
    { text: 'Zwiebel und Paprika im Sonnenblumenöl 2 Minuten bei starker Hitze braten, Knoblauch und Ananas kurz mitbraten. Die Sauce umrühren, zugießen und aufkochen, bis sie glänzt und dick wird.', settings: [b('9', 2), b('7', 2, 'Sauce')] },
    { text: 'Das Fleisch kurz in der Sauce schwenken und sofort servieren. Tipp: Kartoffelstärke bleibt länger knusprig als Mehl. Wer es wie am Imbiss getrennt mag, reicht die Sauce extra. Mit Hähnchen statt Schwein geht es genauso.' },
  ], 'sweet and sour pork')

g('ente-gebratene-nudeln', 'Knusprige Ente auf gebratenen Nudeln (Asia-Imbiss)', 'haupt', 100,
  '2 Stk Entenkeule | 2 TL Fünf-Gewürze-Pulver | 1 TL Salz | 200 g Mie-Nudeln | 200 g Weißkohl | 1 Stk Möhre | 100 g Sojasprossen | 3 Stk Frühlingszwiebel | 2 Zehe Knoblauch | 2 EL Helle Sojasauce | 1 EL Dunkle Sojasauce | 1 EL Austernsauce | 2 EL Hoisinsoße | 1 TL Sesamöl | 2 EL Sonnenblumenöl',
  [
    { text: 'Die Entenkeulen trocken tupfen, die Haut mehrmals einstechen und rundum mit Salz und Fünf-Gewürze-Pulver einreiben. Den Wasserbehälter des CombiSteamers füllen. Die Keulen auf den gelochten Garbehälter legen, das Edelstahlblech darunterschieben und 60 Minuten dämpfen.', settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 60, note: 'Edelstahlblech darunter' })], klassisch: 'Die Entenkeulen trocken tupfen, die Haut mehrmals einstechen und rundum mit Salz und Fünf-Gewürze-Pulver einreiben. In einem Dämpfeinsatz über kochendem Wasser zugedeckt 60 Minuten dämpfen.' },
    { text: 'Inzwischen die Mie-Nudeln (Eiernudeln) 1 Minute kürzer kochen, als auf der Packung steht. Kalt abspülen, gut abtropfen lassen und mit dem Sesamöl mischen. Weißkohl und Möhre in feine Streifen, Frühlingszwiebeln in Stücke schneiden, den Knoblauch hacken.', settings: [b('Power', undefined, 'Wasser aufkochen'), b('7', 3, 'Nudeln')] },
    { text: 'Die Keulen gut trocken tupfen und 10 Minuten ausdampfen lassen. Den Airfryer vorheizen und die Keulen mit der Haut nach oben bei 190 °C 15 Minuten knusprig braten.', settings: [{ device: 'airfryer', mode: 'Heissluft', temp: 190, minutes: 15, note: 'Haut nach oben' }], klassisch: 'Die Keulen gut trocken tupfen und 10 Minuten ausdampfen lassen. Mit der Haut nach oben im vorgeheizten Ofen bei 220 °C Ober-/Unterhitze 20 Minuten knusprig braten.' },
    { text: 'Den Wok 2 Minuten vorheizen. Weißkohl und Möhre im Sonnenblumenöl 3 Minuten braten, den Knoblauch kurz mitbraten. Nudeln, helle Sojasauce, dunkle Sojasauce und Austernsauce zugeben und 3 Minuten braten. Sojasprossen und Frühlingszwiebeln unterheben.', settings: [wok, b('9', 6, 'Abzug Power')] },
    { text: 'Das Entenfleisch vom Knochen lösen und in Streifen schneiden, auf die Nudeln legen und die Hoisinsoße darüberträufeln. Tipp: Die Ente am Vortag dämpfen und offen im Kühlschrank trocknen lassen, dann wird die Haut am knusprigsten. Gekühlte Keulen brauchen beim Knusprigbraten etwa 5 Minuten länger.' },
  ], 'crispy duck fried noodles')

g('rind-zwiebeln-wok', 'Rindfleisch mit Zwiebeln aus dem Wok (Asia-Imbiss)', 'haupt', 40,
  '150 g Jasminreis | 300 g Rinderhüfte | 3 Stk Zwiebel | 3 Stk Frühlingszwiebel | 2 g Backnatron | 4 TL Speisestärke | 2 EL Helle Sojasauce | 1 EL Dunkle Sojasauce | 2 EL Austernsauce | 1 EL Shaoxing-Reiswein | 1 TL Zucker | 2 Zehe Knoblauch | 10 g Ingwer | 100 ml Rinderbrühe | 3 EL Sonnenblumenöl | 0.5 TL MSG | Pfeffer schwarz grob',
  [
    reis('Jasminreis', 150, 225),
    { text: 'Die Rinderhüfte quer zur Faser in dünne Scheiben schneiden. Mit Backnatron, 1 EL heller Sojasauce, der Hälfte der Speisestärke und 2 EL Wasser verkneten und 15 Minuten ziehen lassen. Das Natron macht das Fleisch zart wie im Imbiss.' },
    { text: 'Zwiebeln in Spalten und Frühlingszwiebeln in Stücke schneiden, Knoblauch und Ingwer hacken. Restliche helle Sojasauce, dunkle Sojasauce, Austernsauce, Shaoxing-Reiswein, Zucker, MSG, Rinderbrühe und restliche Speisestärke verrühren.' },
    { text: 'Den Wok 2 Minuten vorheizen. Das Fleisch in zwei Portionen in 2 EL Sonnenblumenöl je 2 Minuten scharf anbraten und herausnehmen.', settings: [wok, b('9', 4, 'zwei Portionen, Abzug Power')] },
    { text: 'Die Zwiebeln im restlichen Öl 4 Minuten braten, bis sie braune Ränder haben. Knoblauch und Ingwer kurz mitbraten. Die Sauce umrühren, zugießen und aufkochen, bis sie andickt.', settings: [b('9', 4), b('7', 2, 'Sauce')] },
    { text: 'Fleisch und Frühlingszwiebeln unterheben, kräftig mit grobem schwarzem Pfeffer würzen und sofort servieren. Tipp: Das Fleisch nur kurz in der Sauce wenden, sonst gart es nach und wird zäh.' },
  ], 'beef and onion stir fry')

g('sauer-scharf-suppe', 'Sauer-scharfe Suppe mit Schweinefleisch und Ei', 'suppe', 35,
  '150 g Schweinefilet | 150 g Tofu natur | 10 g Mu-Err-Pilze getrocknet | 100 g Shiitake | 100 g Bambussprossen | 1 Stk Möhre | 900 ml Hühnerbrühe | 2 EL Helle Sojasauce | 1 TL Dunkle Sojasauce | 5 EL Reisessig | 1 TL Zucker | 1 TL Sambal Oelek | 30 g Speisestärke | 2 Stk Ei | 1 TL Sesamöl | 2 Stk Frühlingszwiebel | 1 TL Pfeffer weiß',
  [
    { text: 'Die Mu-Err-Pilze 20 Minuten in heißem Wasser einweichen, abspülen, harte Stellen entfernen und in Streifen schneiden. Schweinefilet, Tofu, Shiitake, Bambussprossen und Möhre in feine Streifen, Frühlingszwiebeln in Ringe schneiden.' },
    { text: 'Hühnerbrühe, helle und dunkle Sojasauce, Zucker und Sambal Oelek aufkochen. Mu-Err-Pilze, Shiitake, Bambussprossen und Möhre zugeben und 5 Minuten köcheln lassen.', settings: [b('Power', undefined, 'aufkochen'), b('5', 5, 'köcheln')] },
    { text: 'Schweinefilet und Tofu zugeben und 3 Minuten mitgaren, bis das Fleisch durch ist.', settings: [b('4', 3)] },
    { text: 'Die Speisestärke mit 5 EL kaltem Wasser verrühren, einrühren und kurz aufkochen, bis die Suppe bindet.', settings: [b('6', 2, 'binden')] },
    { text: 'Die Eier verquirlen und in dünnem Strahl in die leise köchelnde Suppe laufen lassen. Erst nach ein paar Sekunden langsam umrühren, so entstehen feine Fäden.', settings: [b('3', 1)] },
    { text: 'Vom Herd nehmen, Reisessig und weißen Pfeffer einrühren und mit Sesamöl und Frühlingszwiebeln servieren. Tipp: Essig und Pfeffer immer erst zum Schluss zugeben, beide verlieren beim Kochen an Kraft. Mit dunklem Reisessig (Chinkiang) schmeckt die Suppe am nächsten am Original.' },
  ], 'hot and sour soup')

export const recipesAs2: RawRecipe[] = GERICHTE.map((x) => x.rezept)
export const DEVICE_STEPS_AS2: Record<string, DeviceStep[]> = Object.fromEntries(
  GERICHTE.map((x) => [x.rezept.id, x.schritte.map(({ text, settings }) => ({ text, ...(settings ? { settings } : {}) }))]),
)

/** Neue Zutaten (zentral eingetragen über src/data/extra/index.ts) */
export const as2Zutaten: ExtraIngredients = {
  catalog: {
    gemuese: ['Pak Choi', 'Rettich', 'Süßkartoffel', 'Minze', 'Kimchi'],
    konserven: ['Nori', 'Frühstücksfleisch', 'Mu-Err-Pilze getrocknet'],
    saucen: ['Miso Paste', 'Dashi-Pulver', 'Helle Sojasauce', 'Dunkle Sojasauce', 'Hoisinsoße', 'Sambal Oelek', 'Shaoxing-Reiswein'],
    nudeln: ['Ramen', 'Udon-Nudeln', 'Glasnudeln', 'Reisnudeln dünn'],
    backen: ['Kartoffelstärke'],
    gewuerze: ['MSG', 'Gochugaru', 'Kurkuma gemahlen', 'Koriandersamen gemahlen', 'Fünf-Gewürze-Pulver'],
    backwaren: ['Baguette'],
  },
  products: {
    'Pak Choi': prod(2, 'Stk', 1.99, 5, 4, 'Pck'),
    Rettich: prod(400, 'g', 1.29, 10, 5, 'Stk'),
    Süßkartoffel: prod(1000, 'g', 1.99, 21, 5, 'Netz'),
    Minze: prod(1, 'Bund', 1.29, 5),
    Kimchi: prod(300, 'g', 3.49, 60, 30, 'Glas'),
    Nori: prod(10, 'Blatt', 2.49, LANG, 90, 'Pck'),
    Frühstücksfleisch: prod(200, 'g', 1.99, LANG, 3, 'Dose'),
    'Mu-Err-Pilze getrocknet': prod(50, 'g', 1.99, LANG, LANG, 'Beutel'),
    'Miso Paste': prod(300, 'g', 3.99, 180, 180, 'Becher'),
    'Dashi-Pulver': prod(60, 'g', 3.49, LANG, LANG, 'Pck'),
    'Helle Sojasauce': prod(500, 'g', 2.99, LANG, LANG, 'Flasche'),
    'Dunkle Sojasauce': prod(500, 'g', 2.99, LANG, LANG, 'Flasche'),
    Hoisinsoße: prod(250, 'g', 2.49, LANG, 180, 'Flasche'),
    'Sambal Oelek': prod(200, 'g', 1.49, LANG, 180, 'Glas'),
    'Shaoxing-Reiswein': prod(600, 'g', 3.99, LANG, LANG, 'Flasche'),
    Ramen: prod(250, 'g', 1.99, LANG, LANG, 'Pck'),
    'Udon-Nudeln': prod(400, 'g', 1.99, 90, 3, 'Pck'),
    Glasnudeln: prod(100, 'g', 1.29, LANG, LANG, 'Pck'),
    'Reisnudeln dünn': prod(400, 'g', 1.99, LANG, LANG, 'Pck'),
    Kartoffelstärke: prod(500, 'g', 1.49, LANG, LANG, 'Pck'),
    MSG: prod(100, 'g', 1.49, LANG, LANG, 'Beutel'),
    Gochugaru: prod(100, 'g', 3.49, LANG, LANG, 'Beutel'),
    'Kurkuma gemahlen': prod(40, 'g', 1.19, LANG, LANG, 'Dose'),
    'Koriandersamen gemahlen': prod(35, 'g', 1.29, LANG, LANG, 'Dose'),
    'Fünf-Gewürze-Pulver': prod(40, 'g', 1.99, LANG, LANG, 'Dose'),
    Baguette: prod(1, 'Stk', 0.99, 2),
  },
  // je 100 g: kcal, Eiweiß, Fett, Kohlenhydrate, Ballaststoffe (USDA bzw. Herstellerangaben, gerundet)
  nutrition: {
    'Pak Choi': [13, 1.5, 0.2, 1.2, 1], Rettich: [18, 0.6, 0.1, 2.5, 1.6], Süßkartoffel: [86, 1.6, 0.1, 17, 3], Minze: [44, 3.3, 0.7, 5, 6],
    Kimchi: [20, 1.7, 0.4, 2, 2], Nori: [290, 35, 3, 15, 35], Frühstücksfleisch: [290, 13, 26, 2, 0], 'Mu-Err-Pilze getrocknet': [280, 9, 1, 20, 55],
    'Miso Paste': [198, 12, 6, 22, 5], 'Dashi-Pulver': [230, 24, 0.3, 32, 0], 'Helle Sojasauce': [60, 8, 0, 6, 0.5], 'Dunkle Sojasauce': [100, 7, 0, 18, 0.5],
    Hoisinsoße: [220, 3, 3, 43, 2], 'Sambal Oelek': [60, 1.5, 1.5, 8, 4], 'Shaoxing-Reiswein': [110, 0.8, 0, 4, 0],
    Ramen: [350, 11, 2, 70, 3], 'Udon-Nudeln': [135, 3.5, 0.5, 28, 1.2], Glasnudeln: [350, 0.2, 0.1, 86, 0.5], 'Reisnudeln dünn': [360, 6, 0.6, 81, 1.5],
    Kartoffelstärke: [340, 0.1, 0.1, 83, 0.1], MSG: [280, 0, 0, 0, 0], Gochugaru: [290, 12, 8, 35, 28], 'Kurkuma gemahlen': [310, 10, 3, 45, 22],
    'Koriandersamen gemahlen': [300, 12, 18, 13, 42], 'Fünf-Gewürze-Pulver': [320, 9, 9, 40, 25], Baguette: [265, 8.5, 1.5, 53, 3],
  },
  grams: {
    'Pak Choi': { Stk: 200 }, Rettich: { Stk: 400 }, Süßkartoffel: { Stk: 300 }, Minze: { Bund: 20, Zweig: 2 }, Kimchi: { EL: 20, Glas: 300 }, Nori: { Blatt: 3 },
    'Miso Paste': { EL: 18, TL: 6 }, 'Dashi-Pulver': { TL: 3 }, 'Helle Sojasauce': { EL: 17, TL: 6 }, 'Dunkle Sojasauce': { EL: 18, TL: 6 },
    Hoisinsoße: { EL: 18, TL: 6 }, 'Sambal Oelek': { EL: 16, TL: 5 }, 'Shaoxing-Reiswein': { EL: 15, TL: 5 }, Kartoffelstärke: { EL: 10, TL: 3 },
    MSG: { TL: 4, Prise: 0.5 }, Gochugaru: { EL: 7, TL: 2.5 }, 'Kurkuma gemahlen': { TL: 2.5 }, 'Koriandersamen gemahlen': { TL: 2 },
    'Fünf-Gewürze-Pulver': { TL: 2 }, Baguette: { Stk: 250 },
  },
  convert: {
    'Miso Paste': { EL: 18, TL: 6 }, 'Helle Sojasauce': { EL: 17, TL: 6 }, 'Dunkle Sojasauce': { EL: 18, TL: 6 }, Hoisinsoße: { EL: 18, TL: 6 },
    'Sambal Oelek': { EL: 16, TL: 5 }, Kartoffelstärke: { EL: 10, TL: 3 }, MSG: { TL: 4, Prise: 0.5 }, Gochugaru: { EL: 7, TL: 2.5 },
    'Pak Choi': { g: 1 / 200 }, Baguette: { g: 1 / 250 },
  },
  season: { 'Pak Choi': [5, 6, 7, 8, 9, 10], Rettich: [5, 6, 7, 8, 9, 10] },
  nonVeg: ['Dashi-Pulver', 'Frühstücksfleisch', 'Kimchi'],
  spices: ['Kurkuma gemahlen', 'Koriandersamen gemahlen', 'Fünf-Gewürze-Pulver'],
}
