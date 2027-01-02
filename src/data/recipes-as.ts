import { r } from './define'

// Asiatische Küche (Thailand, Japan, Korea, Vietnam, Indonesien) – alle Mengen für 2 Portionen
export const recipesAs = [
  // ───────────── Thailand ─────────────
  r('pad-thai', 'Pad Thai mit Garnelen', 'as', 'haupt', 30,
    '200 g Reisbandnudeln | 200 g Garnelen roh TK | 100 g Tofu natur | 2 Stk Ei | 150 g Sojasprossen | 3 Stk Frühlingszwiebel | 2 Zehe Knoblauch | 3 EL Tamarindenpaste | 2 EL Fischsauce | 2 EL Palmzucker | 50 g Erdnüsse geröstet | 1 Stk Limette | 2 EL Sonnenblumenöl | Chiliflocken',
    [
      'Nudeln 20 Minuten in lauwarmem Wasser einweichen. Tamarinde, Fischsauce und Zucker verrühren.',
      'Tofuwürfel und Knoblauch im heißen Öl 4 Minuten braten. Garnelen zugeben.',
      'Nudeln und Sauce zugeben und etwa 5 Minuten braten, bis die Nudeln weich sind. Zur Seite schieben, die Eier in die Pfanne schlagen, stocken lassen und unterheben.',
      'Sprossen und Frühlingszwiebeln untermischen. Mit Erdnüssen, Limette und Chiliflocken servieren.',
    ], 'Pad thai'),

  r('gruenes-curry', 'Grünes Thai-Curry mit Hähnchen', 'as', 'haupt', 30,
    '350 g Hähnchenbrustfilet | 400 ml Kokosmilch | 2 EL Currypaste grün | 1 Stk Aubergine | 100 g Zuckerschoten | 2 EL Fischsauce | 1 EL Palmzucker | 4 Blatt Kaffirlimettenblätter | 1 Bund Thai-Basilikum | 150 g Jasminreis',
    [
      'Den Jasminreis nach Packungsangabe kochen.',
      'Den dicken Teil der Kokosmilch mit der Currypaste im Wok einkochen, bis sich das Öl trennt.',
      'Hähnchen in Streifen zugeben und rundum anbraten.',
      'Restliche Kokosmilch, Aubergine in Würfeln und Limettenblätter zugeben und 10 Minuten köcheln lassen. Zuckerschoten 2 Minuten mitgaren.',
      'Mit Fischsauce und Palmzucker abschmecken, Basilikum unterziehen und servieren.',
    ], 'Green curry chicken'),

  r('rotes-curry', 'Rotes Thai-Curry mit Garnelen und Ananas', 'as', 'haupt', 25,
    '300 g Garnelen roh TK | 400 ml Kokosmilch | 2 EL Currypaste rot | 150 g Ananas | 1 Stk Paprika rot | 100 g Bambussprossen | 2 EL Fischsauce | 1 EL Palmzucker | 4 Blatt Kaffirlimettenblätter | 1 Bund Thai-Basilikum | 150 g Jasminreis',
    [
      'Den Jasminreis nach Packungsangabe kochen.',
      'Currypaste mit etwas Kokosmilch anrösten, bis sie duftet.',
      'Restliche Kokosmilch, Limettenblätter, Paprika, Bambus und Ananas zugeben und 8 Minuten köcheln lassen.',
      'Garnelen zugeben und 3 Minuten gar ziehen lassen.',
      'Mit Fischsauce und Zucker abschmecken, Basilikum zugeben und servieren.',
    ], 'Red curry prawns'),

  r('tom-kha-gai', 'Tom Kha Gai (Kokos-Hühnersuppe)', 'as', 'suppe', 30,
    '250 g Hähnchenbrustfilet | 400 ml Kokosmilch | 400 ml Hühnerbrühe | 2 Stk Zitronengras | 30 g Ingwer | 4 Blatt Kaffirlimettenblätter | 150 g Champignons | 3 EL Fischsauce | 2 Stk Limette | 1 TL Palmzucker | 2 Stk Chili rot | 0.5 Bund Koriander',
    [
      'Zitronengras andrücken und in Stücke schneiden, Ingwer in Scheiben schneiden. Mit Limettenblättern in Brühe und Kokosmilch aufkochen.',
      'Hähnchen in dünnen Scheiben und Champignons zugeben und 10 Minuten sanft köcheln lassen.',
      'Vom Herd nehmen und mit Fischsauce, Limettensaft, Zucker und zerdrückten Chilis abschmecken.',
      'Mit Koriander servieren. Zitronengras und Ingwer werden nicht mitgegessen. Im Original kommt Galgant statt Ingwer hinein.',
    ], 'Tom kha gai'),

  r('pad-kra-pao', 'Pad Kra Pao mit Spiegelei', 'as', 'haupt', 30,
    '300 g Hähnchenschenkelfilet | 4 Zehe Knoblauch | 4 Stk Chili rot | 1 Bund Basilikum | 2 EL Austernsauce | 1 EL Sojasauce | 1 EL Fischsauce | 1 TL Zucker | 2 Stk Ei | 3 EL Sonnenblumenöl | 150 g Jasminreis',
    [
      'Den Jasminreis nach Packungsangabe kochen.',
      'Hähnchen grob hacken. Knoblauch und Chili im Mörser zerstoßen.',
      'Spiegeleier in reichlich heißem Öl 3 Minuten mit knusprigem Rand braten.',
      'Knoblauch und Chili kurz anbraten, Hähnchen zugeben und 4 Minuten scharf braten.',
      'Saucen und Zucker zugeben, Basilikum unterheben und mit Spiegelei servieren.',
    ], 'Pad kra pao'),

  r('massaman', 'Massaman-Curry mit Rind und Kartoffeln', 'as', 'haupt', 120,
    '400 g Rindergulasch | 400 ml Kokosmilch | 3 EL Currypaste Massaman | 300 g Kartoffeln festkochend | 1 Stk Zwiebel | 40 g Erdnüsse geröstet | 2 EL Fischsauce | 1 EL Palmzucker | 2 EL Tamarindenpaste | 1 Stk Zimtstange | 150 g Jasminreis',
    [
      'Currypaste mit dem dicken Teil der Kokosmilch anrösten. Fleisch zugeben und anbraten.',
      'Restliche Kokosmilch, 200 ml Wasser und Zimt zugeben und zugedeckt 75 Minuten schmoren.',
      'Kartoffeln und Zwiebel in Stücken und die Erdnüsse zugeben und 25 Minuten garen.',
      'Sobald die Kartoffeln im Topf sind, den Jasminreis nach Packungsangabe kochen.',
      'Mit Fischsauce, Zucker und Tamarinde süß-sauer-salzig abschmecken und servieren.',
    ], 'Massaman curry'),

  // ───────────── Japan / Korea / Vietnam / Indonesien ─────────────
  r('teriyaki-huhn', 'Chicken Teriyaki mit Reis und Brokkoli', 'as', 'haupt', 25,
    '400 g Hähnchenschenkelfilet | 4 EL Sojasauce | 3 EL Mirin | 2 EL Sake | 1 EL Zucker | 300 g Brokkoli | 1 TL Sesam | 1 EL Sonnenblumenöl | 150 g Sushireis',
    [
      'Sojasauce, Mirin, Sake und Zucker verrühren.',
      'Den Sushireis nach Packungsangabe kochen.',
      'Den Brokkoli in Röschen teilen und 8 Minuten bissfest dämpfen.',
      'Hähnchen mit der Hautseite nach unten im Öl 6 Minuten knusprig braten, wenden und 4 bis 5 Minuten fertig garen.',
      'Überschüssiges Fett abgießen, Sauce zugeben und einkochen, bis das Fleisch glänzend glasiert ist.',
      'In Scheiben schneiden, mit Sesam bestreuen und servieren.',
    ], 'Chicken teriyaki'),

  r('yakisoba', 'Yakisoba mit Schweinefleisch und Kohl', 'as', 'haupt', 20,
    '200 g Mie-Nudeln | 200 g Schweinebauch dünn geschnitten | 150 g Weißkohl | 1 Stk Möhre | 1 Stk Zwiebel | 2 EL Worcestersauce | 1 EL Sojasauce | 1 EL Tomatenketchup | 1 TL Zucker | 1 EL Sonnenblumenöl | 2 Stk Frühlingszwiebel | 1 TL Sesam',
    [
      'Nudeln nach Packungsanweisung garen, kalt abschrecken und abtropfen lassen. Für die Sauce Worcestersauce, Sojasauce, Ketchup und Zucker verrühren.',
      'Fleisch in Stücke schneiden und im Öl 5 Minuten knusprig braten.',
      'Zwiebel, Möhrenstreifen und Kohl zugeben und 3 Minuten braten.',
      'Nudeln mit einem Schuss Wasser zugeben und lockern.',
      'Sauce untermischen und mit Frühlingszwiebeln und Sesam servieren.',
    ], 'Yakisoba'),

  r('bibimbap', 'Bibimbap mit Rindfleisch und Gemüse', 'as', 'haupt', 40,
    '200 g Rinderhüfte | 150 g Sushireis | 200 g Blattspinat frisch | 1 Stk Möhre | 150 g Sojasprossen | 1 Stk Zucchini | 100 g Shiitake | 2 Stk Ei | 2 EL Gochujang | 3 EL Sojasauce | 1 EL Sesamöl | 1 TL Zucker | 2 Zehe Knoblauch | 1 TL Sesam | 2 EL Sonnenblumenöl',
    [
      'Reis 15 Minuten kochen. Rind in dünne Streifen schneiden und mit 2 EL Sojasauce, Zucker, Knoblauch und Sesamöl marinieren.',
      'Gemüse jeweils separat zubereiten: Spinat und Sprossen 1 Minute blanchieren und mit Sesamöl und Salz würzen. Möhre, Zucchini und Shiitake in Streifen kurz anbraten.',
      'Fleisch scharf anbraten. Spiegeleier 3 Minuten braten.',
      'Reis in Schüsseln geben, Gemüse und Fleisch darauf anrichten, Ei obenauf legen und mit Gochujang und Sesam servieren. Am Tisch alles vermengen.',
    ], 'Bibimbap'),

  r('bulgogi', 'Bulgogi (Koreanisches mariniertes Rindfleisch)', 'as', 'haupt', 30,
    '400 g Rinderhüfte | 1 Stk Birne | 4 EL Sojasauce | 1 EL Zucker | 1 EL Sesamöl | 3 Zehe Knoblauch | 15 g Ingwer | 1 Stk Zwiebel | 3 Stk Frühlingszwiebel | 1 TL Sesam | 1 Stk Kopfsalat | 1 EL Sonnenblumenöl | 150 g Sushireis',
    [
      'Rind hauchdünn schneiden (leicht angefroren geht es am besten).',
      'Birne, Knoblauch und Ingwer reiben und mit Sojasauce, Zucker und Sesamöl mischen. Fleisch und Zwiebelstreifen darin mindestens 30 Minuten marinieren.',
      'Den Sushireis nach Packungsangabe kochen.',
      'In einer sehr heißen Pfanne portionsweise je 2 bis 3 Minuten scharf braten. Frühlingszwiebeln zugeben.',
      'Mit Sesam bestreuen und mit Salatblättern zum Einwickeln servieren.',
    ], 'Bulgogi'),

  r('pho-bo', 'Phở Bò (Vietnamesische Rindfleisch-Nudelsuppe)', 'as', 'suppe', 180,
    '500 g Suppenfleisch Rind | 1 Stk Markknochen | 200 g Rinderhüfte | 1 Stk Zwiebel | 40 g Ingwer | 3 Stk Sternanis | 1 Stk Zimtstange | 4 Stk Nelke | 3 EL Fischsauce | 1 EL Zucker | 200 g Reisbandnudeln | 150 g Sojasprossen | 1 Bund Thai-Basilikum | 0.5 Bund Koriander | 1 Stk Limette | 1 Stk Chili rot',
    [
      'Zwiebel und Ingwer halbieren und in einer Pfanne ohne Fett schwarz rösten. Gewürze kurz anrösten.',
      'Suppenfleisch und Knochen blanchieren, abspülen und mit 2,5 l Wasser, Zwiebel, Ingwer und Gewürzen 2,5 Stunden leise köcheln lassen. Abseihen und mit Fischsauce und Zucker abschmecken.',
      'Nudeln 20 Minuten in lauwarmem Wasser einweichen und kurz kochen. Die rohe Hüfte hauchdünn schneiden.',
      'Nudeln, gekochtes und rohes Fleisch in Schüsseln geben und mit kochender Brühe übergießen. Mit Sprossen, Kräutern, Limette und Chili servieren.',
    ], 'Pho bo'),

  r('nasi-goreng', 'Nasi Goreng mit Spiegelei', 'as', 'haupt', 25,
    '150 g Jasminreis | 200 g Hähnchenbrustfilet | 3 Stk Schalotte | 2 Zehe Knoblauch | 1 Stk Chili rot | 2 EL Kecap Manis | 1 EL Sojasauce | 1 TL Garnelenpaste | 2 Stk Ei | 0.5 Stk Salatgurke | 2 Stk Tomate | 2 EL Sonnenblumenöl | 2 EL Röstzwiebeln',
    [
      'Reis am besten am Vortag 15 Minuten kochen und kalt stellen. Schalotten, Knoblauch, Chili und Garnelenpaste zu einer Paste zerstoßen.',
      'Hähnchenwürfel im Öl 5 Minuten braten, Paste zugeben und anrösten.',
      'Reis zugeben und mit Kecap Manis und Sojasauce bei hoher Hitze 4 Minuten braten.',
      'Mit Spiegelei, Gurken- und Tomatenscheiben und Röstzwiebeln servieren.',
    ], 'Nasi goreng'),

  r('bami-goreng', 'Bami Goreng', 'as', 'haupt', 25,
    '250 g Mie-Nudeln | 250 g Schweinefilet | 150 g Weißkohl | 1 Stk Möhre | 1 Stk Lauch | 2 Zehe Knoblauch | 1 Stk Chili rot | 3 EL Kecap Manis | 1 EL Sojasauce | 2 Stk Ei | 2 EL Sonnenblumenöl | 2 EL Röstzwiebeln',
    [
      'Nudeln nach Packungsangabe garen und abschrecken.',
      'Fleisch in Streifen im Öl 4 Minuten braten, Knoblauch und Chili zugeben.',
      'Gemüse in Streifen zugeben und 4 Minuten bissfest braten. Eier unterrühren und stocken lassen.',
      'Nudeln, Kecap Manis und Sojasauce untermischen und mit Röstzwiebeln servieren.',
    ], 'Bami goreng'),

  r('katsu-curry', 'Japanisches Katsu-Curry', 'as', 'haupt', 45,
    '2 Stk Schweineschnitzel | 1 Stk Ei | 4 EL Weizenmehl | 80 g Panko | 30 g Butter | 2 EL Currypulver | 500 ml Hühnerbrühe | 1 EL Sojasauce | 1 TL Honig | 1 Stk Zwiebel | 1 Stk Möhre | 150 g Kartoffeln festkochend | 300 ml Frittieröl | 150 g Sushireis',
    [
      'Den Sushireis nach Packungsangabe kochen.',
      'Zwiebel, Möhre und Kartoffel würfeln, im Topf anbraten, mit der Hühnerbrühe aufgießen und 15 Minuten köcheln lassen.',
      'Für die Curry-Roux die Butter in einer kleinen Pfanne schmelzen, 2 EL Mehl einrühren und bei kleiner Hitze 5 Minuten hellbraun rösten. Das Currypulver 30 Sekunden mitrösten.',
      'Die Roux nach und nach in die Brühe rühren, Sojasauce und Honig zugeben und unter Rühren 5 Minuten köcheln lassen, bis die Sauce dick ist.',
      'Schnitzel salzen, im restlichen Mehl wenden und durch Ei und Panko ziehen.',
      'In 2 cm Öl je Seite 3 Minuten goldbraun ausbacken.',
      'Schnitzel in Streifen schneiden und mit dem Curry anrichten.',
    ], 'Katsu curry'),
]
