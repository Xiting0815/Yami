import type { DeviceSetting, DeviceStep } from '../../types'

/** Geräte-Schritte (Rezept-ID → Schritte), Gruppe: as. Stil siehe docs/geraete/regeln.md */

// kleine Helfer, damit die Einstellungen lesbar bleiben
const bora = (level: string, minutes?: number, note?: string): DeviceSetting => ({
  device: 'bora',
  mode: 'Kochzone',
  level,
  ...(minutes ? { minutes } : {}),
  ...(note ? { note } : {}),
})
const steamer = (mode: string, temp: number, minutes?: number, note?: string, core?: number): DeviceSetting => ({
  device: 'steamer',
  mode,
  temp,
  ...(minutes ? { minutes } : {}),
  ...(core ? { core } : {}),
  ...(note ? { note } : {}),
})
const airfryer = (temp: number, minutes: number, note?: string): DeviceSetting => ({
  device: 'airfryer',
  mode: 'Heissluft',
  temp,
  minutes,
  ...(note ? { note } : {}),
})
/** Reis im CombiSteamer (flache Form, Wasser 1:1,5; Sushireis etwas weniger) */
const rice = (sorte: string, wasser: number, vorher?: string): DeviceStep => ({
  text: `${vorher ? `${vorher} den` : 'Den'} Wasserbehälter des CombiSteamers füllen. Den ${sorte} in einem Sieb unter kaltem Wasser waschen, bis das Wasser klar abläuft, mit ${wasser} ml Wasser und etwas Salz in eine flache Schale geben, auf den gelochten Garbehälter auf Ebene 2 stellen und dämpfen.`,
  settings: [steamer('Dämpfen', 100, 22, 'Ebene 2')],
})

export const DEVICE_STEPS: Record<string, DeviceStep[]> = {

  'pad-thai': [
    {
      text: 'Die Reisbandnudeln 20 Minuten in lauwarmem Wasser einweichen, bis sie biegsam, aber noch fest sind, dann abgießen. Tamarindenpaste, Fischsauce und Palmzucker zu einer Sauce verrühren. Tofu würfeln, Knoblauch hacken, Frühlingszwiebeln in Stücke schneiden, die Garnelen auftauen und trocken tupfen.',
    },
    {
      text: 'Den Wok 2 Minuten vorheizen. Tofuwürfel und Knoblauch im heißen Sonnenblumenöl braten, dann die Garnelen zugeben.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 4, 'Abzug Power')],
    },
    {
      text: 'Nudeln und Sauce zugeben und braten, bis die Nudeln weich sind. Zur Seite schieben, die Eier in den Wok schlagen, stocken lassen und unterheben.',
      settings: [bora('8', 5)],
    },
    {
      text: 'Sojasprossen und Frühlingszwiebeln untermischen. Mit gehackten gerösteten Erdnüssen, Limettenspalten und Chiliflocken servieren.',
      settings: [bora('8', 1)],
    },
  ],

  'gruenes-curry': [
    rice('Jasminreis', 225),
    {
      text: 'Die Kokosmilchdose nicht schütteln und die feste Creme oben abschöpfen. Diesen dicken Teil der Kokosmilch mit der grünen Currypaste im Wok einkochen, bis sich das Öl trennt (kleine Fettaugen auf der Oberfläche) und die Paste duftet.',
      settings: [bora('6', 5, 'einkochen')],
    },
    {
      text: 'Das Hähnchenbrustfilet in Streifen zugeben und rundum anbraten.',
      settings: [bora('7', 4)],
    },
    {
      text: 'Restliche Kokosmilch, die Aubergine in Würfeln und die Kaffirlimettenblätter zugeben und 10 Minuten köcheln lassen. Die Zuckerschoten die letzten 2 Minuten mitgaren.',
      settings: [bora('4', 10, 'köcheln')],
    },
    {
      text: 'Mit Fischsauce und Palmzucker abschmecken, das Thai-Basilikum unterziehen und mit dem Reis servieren.',
      settings: [bora('Warmhalten', undefined, 'Basilikum unterziehen')],
    },
  ],

  'rotes-curry': [
    rice('Jasminreis', 225),
    {
      text: 'Die rote Currypaste mit etwas Kokosmilch im Wok anrösten, bis sie duftet.',
      settings: [bora('6', 2, 'anrösten')],
    },
    {
      text: 'Paprika in Streifen, Ananas in Stücke schneiden, Bambussprossen abtropfen lassen. Restliche Kokosmilch, Kaffirlimettenblätter, Paprika, Bambussprossen und Ananas zugeben und 8 Minuten köcheln lassen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('4', 8, 'köcheln')],
    },
    {
      text: 'Die aufgetauten Garnelen zugeben und 3 Minuten gar ziehen lassen, bis sie rosa sind.',
      settings: [bora('Simmern', 3, 'gar ziehen')],
    },
    {
      text: 'Mit Fischsauce und Palmzucker abschmecken, das Thai-Basilikum zugeben und mit dem Reis servieren.',
    },
  ],

  'tom-kha-gai': [
    {
      text: 'Das Zitronengras andrücken und in Stücke schneiden, den Ingwer in Scheiben schneiden. Mit den Kaffirlimettenblättern in Hühnerbrühe und Kokosmilch aufkochen.',
      settings: [bora('Power', undefined, 'aufkochen')],
    },
    {
      text: 'Das Hähnchenbrustfilet in dünnen Scheiben und die Champignons zugeben und 10 Minuten sanft köcheln lassen.',
      settings: [bora('Simmern', 10, 'sanft köcheln')],
    },
    {
      text: 'Vom Herd nehmen und mit Fischsauce, Limettensaft, Palmzucker und zerdrückten roten Chilis abschmecken.',
    },
    {
      text: 'Mit Koriander servieren. Zitronengras und Ingwer werden nicht mitgegessen.',
    },
  ],

  'pad-kra-pao': [
    rice('Jasminreis', 225),
    {
      text: 'Das Hähnchenschenkelfilet grob hacken. Knoblauch und rote Chilis im Mörser zerstoßen.',
    },
    {
      text: 'Die Eier einzeln in reichlich heißem Sonnenblumenöl als Spiegeleier mit knusprigem Rand braten (das Eigelb bleibt flüssig) und herausnehmen.',
      settings: [bora('8', 1, 'Wok vorheizen'), bora('7', 3, 'Spiegelei')],
    },
    {
      text: 'Knoblauch und Chili kurz anbraten, das Hähnchen zugeben und scharf braten. Dazu den Abzug eine Stufe höher stellen.',
      settings: [bora('9', 4, 'Abzug Power')],
    },
    {
      text: 'Austernsauce, Sojasauce, Fischsauce und Zucker zugeben, das Basilikum unterheben und mit dem Reis und dem Spiegelei servieren.',
      settings: [bora('7', 1)],
    },
  ],

  massaman: [
    {
      text: 'Die Kokosmilchdose nicht schütteln und die feste Creme oben abschöpfen. Die Massaman-Currypaste mit diesem dicken Teil der Kokosmilch im Topf anrösten, bis sie duftet. Das Rindergulasch zugeben und anbraten.',
      settings: [bora('6', 3, 'anrösten'), bora('7', 5, 'Fleisch anbraten')],
    },
    {
      text: 'Restliche Kokosmilch, 200 ml Wasser und die Zimtstange zugeben, aufkochen und zugedeckt 75 Minuten schmoren.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('2', 75, 'Deckel drauf')],
    },
    {
      text: 'Kartoffeln schälen und in 3 cm große Stücke, Zwiebel in Spalten schneiden. Mit den Erdnüssen zugeben und weitere 25 Minuten garen, bis die Kartoffeln weich sind.',
      settings: [bora('3', 25, 'Deckel drauf')],
    },
    rice('Jasminreis', 225, 'Sobald die Kartoffeln im Topf sind,'),
    {
      text: 'Mit Fischsauce, Palmzucker und Tamarindenpaste süß-sauer-salzig abschmecken und mit dem Reis servieren.',
    },
  ],

  'teriyaki-huhn': [
    {
      text: 'Sojasauce, Mirin, Sake und Zucker verrühren.',
    },
    rice('Sushireis', 180),
    {
      text: 'Den Brokkoli in Röschen teilen. In den letzten 8 Minuten der Reisgarzeit auf einem zweiten gelochten Garbehälter auf Ebene 3 zum Reis in den CombiSteamer schieben und bissfest dämpfen.',
      settings: [steamer('Dämpfen', 100, 8, 'Ebene 3, gelocht')],
    },
    {
      text: 'Das Hähnchenschenkelfilet mit der Hautseite nach unten im Sonnenblumenöl knusprig braten, wenden und fertig garen.',
      settings: [bora('8', 2, 'Pfanne vorheizen'), bora('5', 10, 'Haut knusprig')],
    },
    {
      text: 'Überschüssiges Fett abgießen, die Sauce zugeben und einkochen, bis das Fleisch glänzend glasiert ist.',
      settings: [bora('6', 3, 'einkochen')],
    },
    {
      text: 'Das Fleisch in Scheiben schneiden, mit Sesam bestreuen und mit dem Reis und dem gedämpften Brokkoli servieren.',
    },
  ],

  yakisoba: [
    {
      text: 'Die Mie-Nudeln nach Packungsanweisung in kochendem Wasser garen, kalt abschrecken und abtropfen lassen. Für die Sauce Worcestersauce, Sojasauce, Tomatenketchup und Zucker verrühren.',
      settings: [bora('Power', undefined, 'Wasser aufkochen'), bora('7', 4, 'Nudeln')],
    },
    {
      text: 'Den Schweinebauch in Stücke schneiden und im Sonnenblumenöl knusprig braten.',
      settings: [bora('8', 2, 'Pfanne vorheizen'), bora('7', 5, 'knusprig')],
    },
    {
      text: 'Zwiebel, Möhrenstreifen und Weißkohl zugeben und 3 Minuten braten.',
      settings: [bora('8', 3)],
    },
    {
      text: 'Die Nudeln mit einem Schuss Wasser zugeben und lockern.',
      settings: [bora('7', 2)],
    },
    {
      text: 'Die Sauce untermischen und mit Frühlingszwiebeln und Sesam servieren.',
      settings: [bora('7', 1)],
    },
  ],

  bibimbap: [
    {
      text: 'Die Rinderhüfte in dünne Streifen schneiden und mit 2 EL Sojasauce, Zucker, Knoblauch und Sesamöl marinieren.',
    },
    rice('Sushireis', 180),
    {
      text: 'In den letzten 3 Minuten der Reisgarzeit Spinat und Sojasprossen auf einen zweiten gelochten Garbehälter legen, auf Ebene 3 zum Reis schieben und dämpfen, bis der Spinat zusammenfällt. Getrennt mit etwas Sesamöl und Salz würzen.',
      settings: [steamer('Dämpfen', 100, 3, 'Ebene 3, gelocht')],
    },
    {
      text: 'Möhre, Zucchini und Shiitake in feine Streifen schneiden und nacheinander im Sonnenblumenöl jeweils kurz bissfest anbraten, damit jede Zutat ihren Geschmack behält.',
      settings: [bora('7', 6, 'Pfanne')],
    },
    {
      text: 'Das Fleisch in der sehr heißen Pfanne scharf anbraten. Dazu den Abzug eine Stufe höher stellen. Dann in derselben Pfanne die Eier als Spiegeleier braten, das Eigelb soll flüssig bleiben.',
      settings: [bora('9', 3, 'Abzug Power'), bora('5', 3, 'Spiegeleier')],
    },
    {
      text: 'Den Reis in Schüsseln geben, Gemüse und Fleisch darauf anrichten und das Ei obenauf legen. Mit Gochujang (koreanische Chilipaste) und Sesam servieren und am Tisch alles vermengen.',
    },
  ],

  bulgogi: [
    {
      text: 'Die Rinderhüfte hauchdünn schneiden. Leicht angefroren geht es am besten.',
    },
    {
      text: 'Birne, Knoblauch und Ingwer reiben und mit Sojasauce, Zucker und Sesamöl mischen. Die Zwiebel in feine Streifen schneiden. Fleisch und Zwiebelstreifen darin mindestens 30 Minuten marinieren.',
    },
    rice('Sushireis', 180),
    {
      text: 'Das Fleisch portionsweise in der sehr heißen Pfanne mit etwas Sonnenblumenöl scharf braten. Dazu den Abzug eine Stufe höher stellen. Die Frühlingszwiebeln in Stücke schneiden und kurz mitbraten.',
      settings: [bora('9', 2, 'Pfanne vorheizen'), bora('9', 6, 'Abzug Power')],
    },
    {
      text: 'Mit Sesam bestreuen und mit dem Reis und den gewaschenen, trocken geschüttelten Kopfsalatblättern zum Einwickeln servieren.',
    },
  ],

  'pho-bo': [
    {
      text: 'Zwiebel und Ingwer halbieren und in einer Pfanne ohne Fett schwarz rösten. Die Gewürze (Sternanis, Zimtstange, Nelken) kurz mitrösten.',
      settings: [bora('8', 8, 'Pfanne, ohne Fett')],
    },
    {
      text: 'Suppenfleisch und Markknochen in kochendem Wasser blanchieren und abspülen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('6', 5, 'blanchieren')],
    },
    {
      text: 'Fleisch und Knochen mit 2,5 l Wasser, Zwiebel, Ingwer und Gewürzen aufkochen und 2,5 Stunden offen leise köcheln lassen. Aufsteigenden Schaum abschöpfen, damit die Brühe klar bleibt. Dann durch ein Sieb abseihen, das Suppenfleisch in Scheiben schneiden und die Brühe mit Fischsauce und Zucker abschmecken.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('Simmern', 150, 'leise köcheln')],
    },
    {
      text: 'Die Reisbandnudeln 20 Minuten in lauwarmem Wasser einweichen und in kochendem Wasser kurz garen, bis sie weich sind. Die rohe Rinderhüfte hauchdünn schneiden (leicht angefroren geht es am besten) – sie gart erst in der heißen Brühe.',
      settings: [bora('7', 3, 'Nudeln')],
    },
    {
      text: 'Nudeln, gekochtes und rohes Fleisch in Schüsseln geben und mit kochender Brühe übergießen. Mit Sojasprossen, Thai-Basilikum, Koriander, Limettenspalten und Chili in Ringen servieren.',
      settings: [bora('Power', undefined, 'Brühe aufkochen')],
    },
  ],

  'nasi-goreng': [
    rice('Jasminreis', 225),
    {
      text: 'Den gedämpften Reis kalt werden lassen. Am besten schon am Vortag zubereiten und kalt stellen.',
    },
    {
      text: 'Schalotten, Knoblauch, rote Chili und Garnelenpaste zu einer Paste zerstoßen.',
    },
    {
      text: 'Das Hähnchenbrustfilet in kleine Würfel schneiden und im Sonnenblumenöl braten, die Paste zugeben und anrösten.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('8', 5)],
    },
    {
      text: 'Den Reis zugeben und mit Kecap Manis und Sojasauce bei hoher Hitze braten. Dazu den Abzug eine Stufe höher stellen.',
      settings: [bora('9', 4, 'Abzug Power')],
    },
    {
      text: 'Die Eier als Spiegeleier braten. Salatgurke und Tomaten in Scheiben schneiden und den Reis mit Spiegelei, Gurken- und Tomatenscheiben und Röstzwiebeln servieren.',
      settings: [bora('5', 3, 'Spiegeleier')],
    },
  ],

  'bami-goreng': [
    {
      text: 'Die Mie-Nudeln in sprudelndem Wasser garen und abschrecken.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('7', 4, 'Nudeln')],
    },
    {
      text: 'Das Schweinefilet in Streifen im Sonnenblumenöl braten, dann Knoblauch und rote Chili zugeben.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 4, 'Abzug Power')],
    },
    {
      text: 'Weißkohl, Möhre und Lauch in feine Streifen schneiden, zugeben und bissfest braten. Die Eier verquirlen, unterrühren und stocken lassen.',
      settings: [bora('8', 4)],
    },
    {
      text: 'Nudeln, Kecap Manis und Sojasauce untermischen und mit Röstzwiebeln servieren.',
      settings: [bora('8', 2)],
    },
  ],

  'katsu-curry': [
    rice('Sushireis', 180),
    {
      text: 'Zwiebel, Möhre und Kartoffel würfeln, im Topf anbraten, mit der Hühnerbrühe aufgießen und 15 Minuten köcheln lassen.',
      settings: [bora('5', 4, 'anbraten'), bora('Power', undefined, 'aufkochen'), bora('4', 15, 'köcheln')],
    },
    {
      text: 'Für die Curry-Roux die Butter in einer kleinen Pfanne schmelzen, 2 EL Mehl einrühren und 5 Minuten hellbraun rösten. Das Currypulver 30 Sekunden mitrösten.',
      settings: [bora('3', 5, 'Roux rösten')],
    },
    {
      text: 'Die Roux nach und nach in die Brühe rühren, Sojasauce und Honig zugeben und unter Rühren 5 Minuten köcheln lassen, bis die Sauce dick ist.',
      settings: [bora('3', 5, 'Sauce eindicken')],
    },
    {
      text: 'Die Schweineschnitzel salzen, im restlichen Mehl wenden, durch das verquirlte Ei ziehen und im Panko (grobes japanisches Paniermehl) wenden, die Panade gut andrücken.',
    },
    {
      text: 'Den Airfryer vorheizen. Die Schnitzel in den Korb legen, mit etwas Frittieröl einsprühen und goldbraun garen. Einmal wenden.',
      settings: [airfryer(180, 12, 'vorheizen, 1× wenden')],
    },
    {
      text: 'Die Schnitzel in Streifen schneiden und mit Curry und Reis anrichten.',
    },
  ],
}
