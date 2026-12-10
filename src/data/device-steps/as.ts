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
const combair = (mode: string, temp: number, minutes?: number, note?: string, core?: number): DeviceSetting => ({
  device: 'combair',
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
  'gong-bao': [
    {
      text: 'Das Hähnchenbrustfilet in 1,5 cm große Würfel schneiden, mit 1 EL Sojasauce, Shaoxing-Reiswein und 1 TL Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).',
    },
    {
      text: 'Knoblauch und Ingwer fein hacken, die Frühlingszwiebeln in 2 cm lange Stücke schneiden. Für die Sauce 2 EL Sojasauce, Chinkiang-Essig, Zucker, 1 TL Speisestärke und 3 EL Wasser verrühren.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Wok 2 Minuten vorheizen. Das Sonnenblumenöl zugeben und die getrockneten Chilis mit dem Szechuanpfeffer 30 Sekunden anrösten, bis sie duften.',
      settings: [bora('9', 3, 'Wok vorheizen')],
    },
    {
      text: 'Das Hähnchen zugeben und unter Rühren in 3 Minuten goldbraun braten. Dazu den Abzug eine Stufe höher stellen.',
      settings: [bora('9', 3, 'Abzug Power')],
    },
    {
      text: 'Knoblauch, Ingwer und Frühlingszwiebeln zugeben. Die Sauce noch einmal umrühren (die Stärke setzt sich ab), angießen und kurz eindicken, bis sie glänzt. Die gerösteten Erdnüsse unterheben und mit dem Reis servieren.',
      settings: [bora('7', 1, 'eindicken')],
    },
  ],

  'mapo-tofu': [
    rice('Jasminreis', 225),
    {
      text: 'Den Tofu in Würfel schneiden und 2 Minuten in leicht gesalzenem, siedendem Wasser ziehen lassen. Dann abgießen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('Simmern', 2, 'Tofu ziehen lassen')],
    },
    {
      text: 'Knoblauch und Ingwer fein hacken. Das Schweinehackfleisch im Sonnenblumenöl knusprig braten. Doubanjiang (scharfe, fermentierte Bohnenpaste), fermentierte schwarze Bohnen, Knoblauch und Ingwer zugeben und braten, bis das Öl rot wird.',
      settings: [bora('7', 6, 'Hack knusprig'), bora('5', 1, 'Paste braten')],
    },
    {
      text: 'Hühnerbrühe und Sojasauce angießen, den Tofu vorsichtig zugeben und 5 Minuten köcheln lassen. Die Speisestärke mit 2 EL kaltem Wasser glatt rühren, unter vorsichtigem Schwenken einlaufen lassen und aufkochen, bis die Sauce sämig ist.',
      settings: [bora('4', 5, 'köcheln')],
    },
    {
      text: 'Den Szechuanpfeffer in einer kleinen Pfanne ohne Fett rösten, bis er duftet, dann mörsern. Die Frühlingszwiebeln in Ringe schneiden und beides über das Mapo Tofu streuen. Mit dem Reis servieren.',
      settings: [bora('4', 1, 'ohne Fett')],
    },
  ],

  'gu-lao-rou': [
    {
      text: 'Den Schweinenacken in mundgerechte Stücke schneiden, mit Salz und Ei mischen und in Speisestärke wenden.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Airfryer vorheizen. Das Fleisch in den Korb legen, mit etwas Frittieröl einsprühen und knusprig garen. Dabei zweimal schütteln.',
      settings: [airfryer(190, 14, 'vorheizen, 2× schütteln')],
    },
    {
      text: 'Für die Sauce Tomatenketchup, Reisessig, Zucker, Sojasauce, 1 TL Speisestärke und 4 EL Wasser verrühren. Paprika und Zwiebel in mundgerechte Stücke, die Ananas in Würfel schneiden.',
    },
    {
      text: 'Den Wok vorheizen. Paprika, Zwiebel und Ananas mit etwas Frittieröl im heißen Wok unter ständigem Rühren kurz braten (pfannenrühren), sie sollen knackig bleiben. Die Sauce noch einmal umrühren, zugeben und eindicken, bis sie glänzt. Das Fleisch unterheben und sofort servieren.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('6', 1, 'eindicken')],
    },
  ],

  'yangzhou-reis': [
    rice('Jasminreis', 225),
    {
      text: 'Den gedämpften Reis kalt werden lassen und mit den Fingern auflockern. Am besten schon am Vortag zubereiten und kalt stellen.',
    },
    {
      text: 'Die Eier im heißen Wok in 1 EL Sonnenblumenöl zu Rührei braten und herausnehmen. Die aufgetauten, trocken getupften Garnelen kurz anbraten, bis sie rosa sind, und ebenfalls herausnehmen.',
      settings: [bora('9', 1, 'Wok vorheizen'), bora('7', 3, 'Rührei, Garnelen')],
    },
    {
      text: 'Das restliche Öl erhitzen und den Reis unter ständigem Rühren braten, bis die Körner einzeln sind und in der Pfanne leicht hüpfen. Dazu den Abzug eine Stufe höher stellen.',
      settings: [bora('9', 4, 'Abzug Power')],
    },
    {
      text: 'Kochschinken, Erbsen, Garnelen und Ei zugeben. Mit Sojasauce, Salz und weißem Pfeffer würzen und mit den Frühlingszwiebeln in Ringen servieren.',
      settings: [bora('7', 2)],
    },
  ],

  'chow-mein': [
    {
      text: 'Die Mie-Nudeln in reichlich Wasser nach Packungsanweisung garen, abschrecken und mit etwas Sonnenblumenöl mischen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('7', 4, 'Nudeln garen')],
    },
    {
      text: 'Das Hähnchenbrustfilet in Streifen schneiden, mit 1 EL Sojasauce und der Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig). Möhre und Chinakohl in feine Streifen schneiden, Knoblauch hacken, Frühlingszwiebeln in Ringe schneiden.',
    },
    {
      text: 'Den Wok 2 Minuten vorheizen. Das Hähnchen im restlichen Öl braten, dann Knoblauch, Möhrenstreifen und Chinakohl zugeben.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 4, 'Abzug Power')],
    },
    {
      text: 'Nudeln, Sojasprossen, Sojasauce, dunkle Sojasauce und Austernsauce zugeben und kräftig durchschwenken. Mit Sesamöl und Frühlingszwiebeln servieren.',
      settings: [bora('9', 2)],
    },
  ],

  'rind-brokkoli': [
    {
      text: 'Die Rinderhüfte quer zur Faser in dünne Scheiben schneiden. Mit Sojasauce, Shaoxing-Reiswein und 1 TL Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Brokkoli in Röschen teilen. Wenn der Reis noch 6 Minuten braucht, den Brokkoli auf einem zweiten gelochten Garbehälter auf Ebene 3 zum Reis in den CombiSteamer schieben und bissfest dämpfen. Knoblauch und Ingwer fein hacken.',
      settings: [steamer('Dämpfen', 100, 6, 'Ebene 3, gelocht')],
    },
    {
      text: 'Den Wok 2 Minuten vorheizen. Das Fleisch im Sonnenblumenöl 1 Minute scharf anbraten und herausnehmen. Dazu den Abzug eine Stufe höher stellen.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('Power', 1, 'Abzug Power')],
    },
    {
      text: 'Knoblauch, Ingwer und Brokkoli im Wok braten. Fleisch, Austernsauce, Zucker und 1 TL Speisestärke (mit 1 EL kaltem Wasser glatt verrührt) zugeben, kurz eindicken und mit dem Reis servieren.',
      settings: [bora('9', 3), bora('7', 1, 'eindicken')],
    },
  ],

  'hui-guo-rou': [
    {
      text: 'Den Schweinebauch mit dem Ingwer in Scheiben in einem Topf mit Wasser bedecken, aufkochen und 20 Minuten leise köcheln lassen. Dann abkühlen lassen (kalt lässt er sich besser schneiden) und in hauchdünne Scheiben schneiden.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('3', 20, 'köcheln')],
    },
    rice('Jasminreis', 225),
    {
      text: 'Die Scheiben im Wok mit dem Sonnenblumenöl braten, bis sie sich wölben und das Fett austritt.',
      settings: [bora('7', 6, 'Wok vorheizen')],
    },
    {
      text: 'Doubanjiang und fermentierte schwarze Bohnen zugeben und braten, bis das Öl rot wird.',
      settings: [bora('6', 2)],
    },
    {
      text: 'Spitzpaprika in Stücke und Frühlingszwiebeln in 4 cm lange Stücke schneiden, mit Shaoxing-Reiswein und Zucker zugeben und unter ständigem Rühren kurz braten. Mit dem Reis servieren.',
      settings: [bora('9', 2, 'Abzug Power')],
    },
  ],

  'tomaten-ei': [
    rice('Jasminreis', 225),
    {
      text: 'Die Eier mit einer Prise Salz verquirlen. Die Tomaten in Spalten schneiden.',
    },
    {
      text: 'Den Wok vorheizen. Das Sonnenblumenöl zugeben und die Eier zu großen, weichen Flocken stocken lassen. Dann herausnehmen.',
      settings: [bora('9', 1, 'Wok vorheizen'), bora('7', 1, 'Ei stocken')],
    },
    {
      text: 'Die Tomaten im Wok braten, bis sie Saft ziehen. Zucker, Tomatenketchup und Salz zugeben.',
      settings: [bora('7', 3)],
    },
    {
      text: 'Die Eier zurückgeben, kurz durchschwenken und mit den Frühlingszwiebeln und dem Reis servieren. Das chinesische Hausmannsgericht schlechthin.',
      settings: [bora('6', 1)],
    },
  ],

  'yu-xiang-qiezi': [
    {
      text: 'Die Auberginen in fingerdicke Stifte schneiden, salzen und 15 Minuten ziehen lassen. Dann trocken tupfen.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Airfryer vorheizen. Die Auberginenstifte mit 2 EL Sonnenblumenöl mischen, in den Korb geben und weich garen. Dabei zweimal schütteln.',
      settings: [airfryer(200, 12, 'vorheizen, 2× schütteln')],
    },
    {
      text: 'Chinkiang-Essig, Sojasauce, Zucker, Speisestärke und 4 EL Wasser verrühren.',
    },
    {
      text: 'Das Schweinehackfleisch im restlichen Öl anbraten. Doubanjiang, Knoblauch und Ingwer zugeben und braten, bis es duftet.',
      settings: [bora('8', 4, 'Pfanne vorheizen'), bora('5', 1)],
    },
    {
      text: 'Die Auberginen und die Sauce zugeben, kurz eindicken und mit den Frühlingszwiebeln und dem Reis servieren.',
      settings: [bora('6', 2, 'eindicken')],
    },
  ],

  'dan-dan-mian': [
    {
      text: 'Das Schweinehackfleisch im Sonnenblumenöl knusprig braten und mit 1 EL Sojasauce würzen.',
      settings: [bora('7', 6, 'Pfanne vorheizen')],
    },
    {
      text: 'Sesampaste, restliche Sojasauce, Chinkiang-Essig, Chiliöl, Zucker, Knoblauch und gemörserten Szechuanpfeffer zu einer Sauce verrühren und auf zwei Schüsseln verteilen.',
    },
    {
      text: 'Die Weizennudeln in sprudelndem Wasser kochen. In den letzten 2 Minuten den Pak Choi mitgaren.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('7', 5, 'Nudeln, Pak Choi')],
    },
    {
      text: 'Die Nudeln mit etwas Kochwasser auf die Sauce geben. Hack, gehackte Erdnüsse und Frühlingszwiebeln darauf verteilen und vor dem Essen alles vermengen.',
    },
  ],

  'cashew-huhn': [
    {
      text: 'Das Hähnchenbrustfilet würfeln, mit 1 EL Sojasauce, Shaoxing-Reiswein und 1 TL Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig). Paprika und Zwiebel in Stücke schneiden, Knoblauch hacken.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Die Cashewkerne in einer trockenen Pfanne goldbraun rösten und herausnehmen.',
      settings: [bora('4', 3, 'Pfanne, ohne Fett')],
    },
    {
      text: 'Den Wok 2 Minuten vorheizen. Das Hähnchen im Sonnenblumenöl braten, dann Paprika, Zwiebel und Knoblauch zugeben.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 5, 'Abzug Power')],
    },
    {
      text: 'Restliche Sojasauce, Austernsauce und 1 TL Speisestärke (mit 1 EL kaltem Wasser glatt verrührt) zugeben und kurz eindicken. Die Cashews unterheben und mit dem Reis servieren.',
      settings: [bora('7', 1, 'eindicken')],
    },
  ],

  'char-siu': [
    {
      text: 'Den Schweinenacken längs in 2 dicke Streifen schneiden. Hoisinsauce, Sojasauce, 1 EL Honig, Shaoxing-Reiswein, Fünf-Gewürze-Pulver und Knoblauch verrühren und das Fleisch darin mindestens 2 Stunden, besser über Nacht, marinieren.',
    },
    {
      text: 'Den Combair vorheizen. Das Fleisch auf einem Gitter über einem Blech mit etwas Wasser auf Ebene 2 schieben, rösten und zwischendurch mehrmals mit Marinade bestreichen. Den Kerntemperaturfühler in die dickste Stelle stecken.',
      settings: [combair('Heißluft', 180, 35, 'vorheizen, Ebene 2', 75)],
    },
    rice('Jasminreis', 225, 'Während das Fleisch röstet,'),
    {
      text: 'Wenn das Fleisch die Kerntemperatur erreicht hat, den Combair auf Grill Stufe 3 umschalten und 3 Minuten vorheizen. Das Fleisch mit dem restlichen Honig bestreichen, auf Ebene 3 schieben und unter dem Grill 3 Minuten karamellisieren. Dabei nicht aus den Augen lassen, Honig verbrennt schnell.',
      settings: [{ device: 'combair', mode: 'Grill', minutes: 3, note: 'Stufe 3 (stark), Ebene 3, 3 Min. vorheizen' }],
    },
    {
      text: 'Den Pak Choi auf einem gelochten Garbehälter 4 Minuten im CombiSteamer dämpfen, solange das Fleisch ruht.',
      settings: [steamer('Dämpfen', 100, 4, 'gelochten Garbehälter')],
    },
    {
      text: 'Das Fleisch in Scheiben schneiden und mit dem Reis und dem Pak Choi mit Austernsauce servieren.',
    },
  ],

  'hong-shao-rou': [
    {
      text: 'Den Schweinebauch in 3 cm große Würfel schneiden, in kochendem Wasser kurz blanchieren und abtropfen lassen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('6', 3, 'blanchieren')],
    },
    {
      text: 'Das Sonnenblumenöl und den Kandiszucker im Wok erhitzen, bis der Zucker karamellisiert. Das Fleisch darin rundum glasieren.',
      settings: [bora('5', 6, 'Zucker karamellisieren')],
    },
    {
      text: 'Den Ingwer in Scheiben, die Frühlingszwiebeln in lange Stücke schneiden. Shaoxing-Reiswein, beide Sojasaucen, Sternanis, Zimtstange, Ingwer, Frühlingszwiebeln und so viel heißes Wasser zugeben, dass das Fleisch knapp bedeckt ist. Zugedeckt 75 Minuten schmoren, bis sich das Fleisch mit einem Stäbchen leicht durchstechen lässt.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('2', 75, 'Deckel drauf')],
    },
    rice('Jasminreis', 225, 'Etwa 25 Minuten vor Ende der Schmorzeit'),
    {
      text: 'Den Deckel abnehmen und die Sauce einkochen, bis sie glänzend am Fleisch haftet. Mit dem Reis servieren.',
      settings: [bora('7', 8, 'einkochen')],
    },
  ],

  jiaozi: [
    {
      text: 'Den Chinakohl fein hacken, salzen, 10 Minuten ziehen lassen und kräftig ausdrücken.',
    },
    {
      text: 'Frühlingszwiebeln fein hacken, Ingwer fein reiben. Das Schweinehackfleisch mit Kohl, Frühlingszwiebeln, Ingwer, Sojasauce, Sesamöl, Shaoxing-Reiswein und 2 EL Wasser in eine Richtung rühren, bis die Masse bindet.',
    },
    {
      text: 'Je 1 TL Füllung auf ein Jiaozi-Teigblatt geben, den Rand befeuchten, zu einem Halbmond falten und die Ränder in Falten andrücken.',
    },
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Die Jiaozi mit etwas Abstand auf ein gelochtes, geöltes oder mit Backpapier belegtes Blech setzen, auf Ebene 2 schieben und dämpfen.',
      settings: [steamer('Dämpfen', 100, 12, 'Ebene 2')],
    },
    {
      text: 'Chinkiang-Essig und Chiliöl zu einem Dip verrühren und die Jiaozi damit servieren.',
    },
  ],

  zhajiangmian: [
    {
      text: 'Das Schweinehackfleisch im Sonnenblumenöl braten, bis es Farbe hat. Den Knoblauch zugeben.',
      settings: [bora('7', 6, 'Pfanne vorheizen')],
    },
    {
      text: 'Gelbe Sojabohnenpaste, Hoisinsauce, Sojasauce, Zucker und 100 ml Wasser zugeben und 10 Minuten dicklich einkochen.',
      settings: [bora('4', 10, 'köcheln')],
    },
    {
      text: 'Die Weizennudeln in sprudelndem Wasser kochen. Die Sojasprossen in den letzten 30 Sekunden mitgaren und die Gurke in feine Stifte schneiden.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('7', 5, 'Nudeln garen')],
    },
    {
      text: 'Die Nudeln mit Sauce, Gurke und Sprossen anrichten und am Tisch vermengen.',
    },
  ],

  'ingwer-huhn': [
    {
      text: 'Das Hähnchenschenkelfilet in Stücke schneiden, mit 1 EL Sojasauce, Shaoxing-Reiswein und Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Ingwer in feine Streifen, die Frühlingszwiebeln in 4 cm lange Stücke schneiden.',
    },
    {
      text: 'Den Ingwer im heißen Sonnenblumenöl anbraten, das Hähnchen zugeben und goldbraun braten.',
      settings: [bora('8', 2, 'Pfanne vorheizen'), bora('7', 6, 'goldbraun')],
    },
    {
      text: 'Frühlingszwiebeln, restliche Sojasauce, Austernsauce, Zucker und 3 EL Wasser zugeben und kurz glasieren. Mit dem Reis servieren.',
      settings: [bora('6', 2, 'glasieren')],
    },
  ],

  'pfeffer-rind': [
    {
      text: 'Die Rinderhüfte quer zur Faser in Streifen schneiden, mit Sojasauce, Shaoxing-Reiswein und 1 TL Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig). Zwiebel und Paprika in Stücke schneiden.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Wok 2 Minuten vorheizen. Das Rind im Sonnenblumenöl sehr heiß scharf anbraten und herausnehmen. Dazu den Abzug eine Stufe höher stellen.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('Power', 1, 'Abzug Power')],
    },
    {
      text: 'Zwiebel und grüne Paprika im Wok braten, dann den grob gestoßenen schwarzen Pfeffer kurz mitrösten.',
      settings: [bora('9', 3)],
    },
    {
      text: 'Fleisch, Austernsauce, dunkle Sojasauce, Zucker und 1 TL Speisestärke (mit 1 EL kaltem Wasser glatt verrührt) zugeben und glasieren. Mit dem Reis servieren.',
      settings: [bora('7', 1, 'glasieren')],
    },
  ],

  'gedaempfter-fisch': [
    {
      text: 'Ingwer und Frühlingszwiebeln in feine Streifen schneiden.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Wenn der Reis noch 10 Minuten braucht: Die Doradenfilets auf einen Teller legen und mit der Hälfte des Ingwers belegen. Den Teller auf Ebene 3 zum Reis in den CombiSteamer stellen, den Pak Choi daneben auf einen gelochten Garbehälter legen und beides dämpfen, bis der Fisch weiß und nicht mehr glasig ist.',
      settings: [steamer('Dämpfen', 90, 10, 'Ebene 3, Fisch')],
    },
    {
      text: 'Die Flüssigkeit vom Teller abgießen. Sojasauce mit Zucker und 2 EL Wasser erwärmen und über den Fisch geben. Mit restlichem Ingwer und Frühlingszwiebeln belegen.',
      settings: [bora('3', 1, 'Sauce erwärmen')],
    },
    {
      text: 'Das Sonnenblumenöl in einem kleinen Topf stark erhitzen und zischend über den Fisch gießen. Mit Koriander servieren.',
      settings: [bora('Power', 2, 'Öl erhitzen')],
    },
  ],

  'gan-bian-dou': [
    {
      text: 'Die grünen Bohnen putzen und gut trocknen.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Airfryer vorheizen. Die Bohnen mit 2 EL Sonnenblumenöl mischen, in den Korb geben und garen, bis sie schrumpelig sind und Blasen werfen. Dabei zweimal schütteln.',
      settings: [airfryer(200, 10, 'vorheizen, 2× schütteln')],
    },
    {
      text: 'Das Schweinehackfleisch mit getrockneten Chilis, Szechuanpfeffer, Knoblauch und Ingwer im restlichen Öl knusprig braten.',
      settings: [bora('8', 2, 'Pfanne vorheizen'), bora('6', 5, 'knusprig')],
    },
    {
      text: 'Die Bohnen zurückgeben und mit Sojasauce, Shaoxing-Reiswein, Zucker und Salz durchschwenken. Mit dem Reis servieren.',
      settings: [bora('8', 1)],
    },
  ],

  'pak-choi-shiitake': [
    {
      text: 'Den Tofu in 2 cm große Würfel schneiden, gut trocken tupfen und im Sonnenblumenöl rundum goldbraun braten. Dann herausnehmen.',
      settings: [bora('8', 2, 'Pfanne vorheizen'), bora('6', 6, 'goldbraun')],
    },
    rice('Jasminreis', 225),
    {
      text: 'Die Shiitake in Scheiben schneiden, den Knoblauch hacken und beides braten.',
      settings: [bora('7', 4)],
    },
    {
      text: 'Den Pak Choi halbiert zugeben und 2 Minuten braten.',
      settings: [bora('8', 2)],
    },
    {
      text: 'Tofu, Austernsauce, Sojasauce und die Speisestärke (mit 2 EL kaltem Wasser glatt verrührt) zugeben, kurz eindicken und mit Sesamöl beträufeln. Mit dem Reis servieren.',
      settings: [bora('5', 1, 'eindicken')],
    },
  ],

  'zitronen-huhn': [
    {
      text: 'Das Hähnchenbrustfilet in Streifen schneiden, salzen, durch das Ei ziehen und in 4 EL Speisestärke wenden.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Airfryer vorheizen. Die Hähnchenstreifen nebeneinander in den Korb legen, mit etwas Frittieröl einsprühen und goldbraun und knusprig garen. Einmal wenden.',
      settings: [airfryer(190, 12, 'vorheizen, 1× wenden')],
    },
    {
      text: 'Den Saft der Zitronen mit Zucker, Sojasauce, 50 ml Wasser und 1 EL Speisestärke aufkochen, bis die Sauce glasig eindickt.',
      settings: [bora('7', 3, 'aufkochen')],
    },
    {
      text: 'Das Hähnchen mit der Sauce übergießen und mit Zitronenscheiben, Frühlingszwiebeln und dem Reis servieren.',
    },
  ],

  'cola-wings': [
    {
      text: 'Die Hähnchenflügel am Gelenk teilen und mit dem Sonnenblumenöl mischen.',
    },
    rice('Jasminreis', 225),
    {
      text: 'Den Airfryer vorheizen. Die Flügel in zwei Portionen im Korb goldbraun garen, dabei zweimal schütteln.',
      settings: [airfryer(200, 16, 'vorheizen, je Portion')],
    },
    {
      text: 'Ingwer, Sternanis, Cola und beide Sojasaucen in einer großen Pfanne aufkochen und 10 Minuten offen köcheln lassen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('4', 10, 'köcheln')],
    },
    {
      text: 'Die Flügel zugeben und bei hoher Hitze einkochen, bis die Sauce klebrig glänzt. Mit Frühlingszwiebeln und dem Reis servieren.',
      settings: [bora('8', 5, 'einkochen')],
    },
  ],

  'lu-rou-fan': [
    {
      text: 'Den Schweinebauch in kleine Würfel schneiden. Die Schalotten in Ringe schneiden und im Sonnenblumenöl knusprig braten.',
      settings: [bora('6', 6, 'Schalotten knusprig')],
    },
    {
      text: 'Das Fleisch zugeben und anbraten, bis das Fett austritt.',
      settings: [bora('7', 6)],
    },
    {
      text: 'Beide Sojasaucen, Shaoxing-Reiswein, Kandiszucker, Fünf-Gewürze-Pulver und 400 ml Wasser zugeben, aufkochen und zugedeckt 60 Minuten schmoren.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('2', 60, 'Deckel drauf')],
    },
    {
      text: 'Etwa 25 Minuten vor Ende der Schmorzeit den Wasserbehälter des CombiSteamers füllen. Den Jasminreis mit 225 ml Wasser in eine flache Schale geben, auf den gelochten Garbehälter stellen und mit den Eiern auf Ebene 3 dämpfen. Die Eier nach 11 Minuten abschrecken und pellen, den Reis ausdämpfen lassen.',
      settings: [steamer('Dämpfen', 100, 22, 'Reis + Eier')],
    },
    {
      text: 'Die gepellten Eier in den letzten 15 Minuten zum Fleisch geben. Den Pak Choi in einem Topf mit kochendem Wasser 1 bis 2 Minuten blanchieren (kurz sprudelnd kochen) und abtropfen lassen.',
      settings: [bora('6', 2, 'Pak Choi blanchieren')],
    },
    {
      text: 'Das Fleisch über den Reis geben und mit halbierten Schmor-Eiern und dem Pak Choi servieren.',
    },
  ],

  'suan-la-tang': [
    {
      text: 'Die Mu-Err-Pilze 20 Minuten in warmem Wasser einweichen, harte Stellen abschneiden und die Pilze in Streifen schneiden. Schweineschnitzel, Tofu und Bambussprossen in feine Streifen schneiden.',
    },
    {
      text: 'Die Hühnerbrühe aufkochen. Fleisch, Pilze und Bambus 5 Minuten garen, dann den Tofu zugeben.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('4', 5, 'köcheln')],
    },
    {
      text: 'Mit Sojasauce, Chinkiang-Essig und weißem Pfeffer kräftig abschmecken. Die Speisestärke mit 4 EL kaltem Wasser glatt rühren, einrühren und aufkochen, bis die Suppe leicht sämig ist.',
      settings: [bora('4', 1, 'binden')],
    },
    {
      text: 'Das Ei verquirlen und in dünnem Strahl unter langsamem Rühren in die heiße Suppe laufen lassen, so dass feine Flocken entstehen. Mit Chiliöl und Frühlingszwiebeln servieren.',
      settings: [bora('Warmhalten', undefined, 'Ei einrühren')],
    },
  ],

  'wan-tan-suppe': [
    {
      text: 'Das Schweinehackfleisch mit gehackten Garnelen, Frühlingszwiebeln, Ingwer, 1 EL Sojasauce und Sesamöl verrühren.',
    },
    {
      text: 'Je 1 TL Füllung auf ein Wan-Tan-Teigblatt setzen, den Rand befeuchten und zu kleinen Säckchen zusammendrücken.',
    },
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Die Wan Tans mit Abstand auf ein gelochtes, geöltes Blech setzen, auf Ebene 2 schieben und dämpfen.',
      settings: [steamer('Dämpfen', 100, 8, 'Ebene 2')],
    },
    {
      text: 'Die Hühnerbrühe mit restlicher Sojasauce und weißem Pfeffer aufkochen. Den Pak Choi darin 2 Minuten garen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('4', 2, 'Pak Choi')],
    },
    {
      text: 'Die gedämpften Wan Tans in die Brühe geben und servieren.',
    },
  ],

  'mais-suppe': [
    {
      text: 'Das Hähnchenbrustfilet fein hacken.',
    },
    {
      text: 'Den Ingwer in Scheiben schneiden und mit der Hühnerbrühe aufkochen. Hähnchen, Rahmmais und den abgetropften Mais zugeben und 5 Minuten köcheln lassen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('4', 5, 'köcheln')],
    },
    {
      text: 'Die Speisestärke mit 4 EL kaltem Wasser glatt rühren, einrühren und aufkochen, bis die Suppe leicht sämig ist. Ingwer entfernen, mit Salz und weißem Pfeffer würzen.',
      settings: [bora('4', 1, 'binden')],
    },
    {
      text: 'Die Eier verquirlen und unter langsamem Rühren in dünnem Strahl einlaufen lassen, sodass feine Flocken entstehen. Mit Sesamöl und Frühlingszwiebeln in Ringen servieren.',
      settings: [bora('Warmhalten', undefined, 'Ei einlaufen lassen')],
    },
  ],

  'niu-rou-mian': [
    {
      text: 'Die Rinderbeinscheibe in große Würfel schneiden, kurz in kochendem Wasser blanchieren und abspülen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('6', 3, 'blanchieren')],
    },
    {
      text: 'Ingwer in Scheiben schneiden, Knoblauch andrücken, die Tomate vierteln. Doubanjiang, Ingwer und Knoblauch im Sonnenblumenöl rösten, bis das Öl rot wird. Fleisch, Sternanis, Zimtstange, Sojasauce, dunkle Sojasauce, Shaoxing-Reiswein, Tomate und 1,5 l Wasser zugeben.',
      settings: [bora('6', 3, 'rösten'), bora('Power', undefined, 'aufkochen')],
    },
    {
      text: 'Zugedeckt etwa 2 Stunden schmoren, bis das Fleisch zart ist und sich mit einer Gabel leicht zerteilen lässt. Ab 90 Minuten eine Garprobe machen.',
      settings: [bora('2', 120, 'Deckel drauf')],
    },
    {
      text: 'Kurz vor dem Servieren einen zweiten Topf Wasser aufkochen und erst den Pak Choi 1 bis 2 Minuten, dann darin die Weizennudeln nach Packungsangabe garen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('7', 4, 'Nudeln')],
    },
    {
      text: 'Nudeln und Pak Choi in Schüsseln geben, mit Brühe und Fleisch übergießen und mit Frühlingszwiebeln bestreuen.',
    },
  ],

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
      text: 'Das Zitronengras andrücken und in Stücke schneiden, den Galgant in Scheiben schneiden. Mit den Kaffirlimettenblättern in Hühnerbrühe und Kokosmilch aufkochen.',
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
      text: 'Mit Koriander servieren. Zitronengras und Galgant werden nicht mitgegessen.',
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
      text: 'Austernsauce, Sojasauce, Fischsauce und Zucker zugeben, das Thai-Basilikum unterheben und mit dem Reis und dem Spiegelei servieren.',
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

  'shoyu-ramen': [
    {
      text: 'Den Ingwer in Scheiben schneiden. Den Schweinebauch mit 3 EL Sojasauce, Mirin, Ingwer und 300 ml Wasser aufkochen und zugedeckt 60 Minuten schmoren. Dann in Scheiben schneiden und den Schmorsud aufbewahren.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('2', 60, 'Deckel drauf')],
    },
    {
      text: 'Während der Schweinebauch schmort, den Wasserbehälter des CombiSteamers füllen und die Eier auf dem gelochten Garbehälter wachsweich dämpfen. Sofort in Eiswasser abschrecken, damit das Eigelb flüssig bleibt, pellen und 30 Minuten in etwas Schmorsud marinieren.',
      settings: [steamer('Dämpfen', 100, 7, 'wachsweich')],
    },
    {
      text: 'Die Hühnerbrühe mit Knoblauch, 2 EL Sojasauce und einem Schuss Schmorsud aufkochen.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('3', 5, 'köcheln')],
    },
    {
      text: 'Die Ramen-Nudeln in sprudelndem Wasser kochen und in Schüsseln geben.',
      settings: [bora('Power', undefined, 'aufkochen'), bora('7', 4, 'Nudeln')],
    },
    {
      text: 'Die Nudeln mit der Brühe übergießen. Mit Schweinebauch, halbierten Eiern, Sojasprossen, Frühlingszwiebeln in Ringen, Nori in Streifen und Sesamöl belegen.',
    },
  ],

  yakisoba: [
    {
      text: 'Den Schweinebauch in Stücke schneiden und im Sonnenblumenöl knusprig braten.',
      settings: [bora('8', 2, 'Pfanne vorheizen'), bora('7', 5, 'knusprig')],
    },
    {
      text: 'Zwiebel, Möhrenstreifen und Weißkohl zugeben und 3 Minuten braten.',
      settings: [bora('8', 3)],
    },
    {
      text: 'Die Yakisoba-Nudeln mit einem Schuss Wasser zugeben und lockern.',
      settings: [bora('7', 2)],
    },
    {
      text: 'Yakisoba-Sauce untermischen und mit Frühlingszwiebeln und Sesam servieren.',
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
      text: 'Zwiebel, Möhre und Kartoffel würfeln, im Topf anbraten, mit 500 ml Wasser aufgießen und 15 Minuten köcheln lassen.',
      settings: [bora('5', 4, 'anbraten'), bora('Power', undefined, 'aufkochen'), bora('4', 15, 'köcheln')],
    },
    {
      text: 'Vom Herd nehmen, die Curry-Würfel darin auflösen und unter Rühren noch 5 Minuten köcheln lassen, bis die Sauce dick ist.',
      settings: [bora('3', 5, 'Sauce eindicken')],
    },
    {
      text: 'Die Schweineschnitzel salzen, im Mehl wenden, durch das verquirlte Ei ziehen und im Panko (grobes japanisches Paniermehl) wenden, die Panade gut andrücken.',
    },
    {
      text: 'Den Airfryer vorheizen. Die Schnitzel in den Korb legen, mit etwas Frittieröl einsprühen und goldbraun garen. Einmal wenden.',
      settings: [airfryer(180, 12, 'vorheizen, 1× wenden')],
    },
    {
      text: 'Die Schnitzel in Streifen schneiden und mit Curry und Reis anrichten.',
    },
  ],

  'knusprige-ente-suess-sauer': [
    {
      text: 'Die Entenkeulen mit Salz, Fünf-Gewürze-Pulver, Shaoxing-Reiswein, 2 EL Sojasauce und Ingwerscheiben einreiben und 30 Minuten marinieren.',
    },
    {
      text: 'Den Combair vorheizen. Die Keulen in einer Form auf Ebene 2 schieben und weich garen, bis das Fleisch sehr zart ist. Den Kerntemperaturfühler in die dickste Stelle der Keule stecken.',
      settings: [combair('Heißluft feucht', 150, 75, 'vorheizen, Ebene 2', 88)],
    },
    {
      text: 'Etwa 30 Minuten vor Ende der Garzeit den Wasserbehälter des CombiSteamers füllen. Den Jasminreis mit 300 ml Wasser und etwas Salz in eine flache Schale geben, auf den gelochten Garbehälter auf Ebene 2 stellen und dämpfen.',
      settings: [steamer('Dämpfen', 100, 22, 'Ebene 2')],
    },
    {
      text: 'Die Keulen kurz abkühlen lassen, trocken tupfen und mit dem größten Teil der Speisestärke bestäuben (1 TL für die Soße zurückbehalten).',
    },
    {
      text: 'Den Airfryer vorheizen. Die Keulen mit etwas Frittieröl einsprühen, in den Korb legen und knusprig garen. Dann in Stücke schneiden.',
      settings: [airfryer(190, 10, 'vorheizen, 1× wenden')],
    },
    {
      text: 'Paprika, Ananas und Zwiebel in Stücke schneiden. Tomatenketchup, Reisessig, Zucker, 1 TL Sojasauce und 100 ml Wasser verrühren.',
    },
    {
      text: 'Das Gemüse im Wok in wenig Öl 2 Minuten anbraten, die Soße zugeben und aufkochen. Die zurückbehaltene Speisestärke mit 1 EL kaltem Wasser glatt rühren, einrühren und die Soße leicht binden.',
      settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 2), bora('6', 2, 'aufkochen')],
    },
    {
      text: 'Die Entenstücke auf dem Reis anrichten und die Soße darübergeben.',
    },
  ],
  // ───────────── Leicht & sättigend ─────────────
  'haehnchen-brokkoli-kanton': [
    { text: 'Das Hähnchen in dünne Scheiben schneiden, mit Reiswein, 1 EL Sojasauce und der Hälfte der Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).' },
    rice('Jasminreis', 180),
    { text: 'Den Brokkoli in Röschen teilen. In den letzten 6 Minuten der Reisgarzeit auf einem zweiten gelochten Garbehälter auf Ebene 3 zum Reis in den CombiSteamer geben. Knoblauch und Ingwer fein hacken.', settings: [steamer('Dämpfen', 100, 6, 'Ebene 3, Brokkoli')] },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen, das Hähnchen 3 Minuten anbraten, Knoblauch und Ingwer kurz mitbraten.', settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 3, 'Abzug höher')] },
    { text: 'Den Brokkoli zugeben. Hühnerbrühe, restliche Sojasauce, Austernsauce und restliche Speisestärke verrühren, in den Wok gießen und 2 Minuten eindicken lassen. Mit Sesamöl abschmecken und mit dem Reis servieren.', settings: [bora('6', 2, 'eindicken')] },
  ],
  'rind-gemuese-wok': [
    { text: 'Das Rindfleisch quer zur Faser in dünne Scheiben schneiden, mit Sojasauce, Reiswein, Speisestärke und Pfeffer mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).' },
    rice('Jasminreis', 180),
    { text: 'Paprika in Streifen, Möhre in dünne Scheiben schneiden, Zuckerschoten putzen, Knoblauch und Ingwer hacken.' },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen und das Rindfleisch in zwei Portionen je 1 Minute anbraten, dann herausnehmen. Beim scharfen Anbraten den Abzug eine Stufe höher stellen.', settings: [bora('9', 2, 'Wok vorheizen, Abzug höher'), bora('9', 2, 'zwei Portionen')] },
    { text: 'Möhre, Paprika und Zuckerschoten mit Knoblauch und Ingwer 3 Minuten unter Rühren braten. Fleisch und Austernsauce zugeben, 1 Minute schwenken und mit Sesamöl abschmecken. Mit dem Reis servieren.', settings: [bora('9', 3), bora('8', 1, 'schwenken')] },
  ],
  'seelachs-shiitake-pakchoi': [
    { text: 'Ingwer und Frühlingszwiebeln in feine Streifen schneiden. Shiitake in Scheiben, Pak Choi in Viertel schneiden.' },
    rice('Jasminreis', 180),
    { text: 'Den Seelachs auf einen tiefen Teller legen, mit den Shiitake und der Hälfte des Ingwers belegen und mit dem Reiswein beträufeln. Wenn der Reis noch 10 Minuten braucht, den Teller auf Ebene 3 zum Reis in den CombiSteamer stellen und dämpfen, bis der Fisch weiß und nicht mehr glasig ist. Den Pak Choi daneben auf den gelochten Garbehälter legen und die letzten 5 Minuten mitdämpfen.', settings: [steamer('Dämpfen', 90, 10, 'Ebene 3, Fisch'), steamer('Dämpfen', 90, 5, 'Pak Choi dazu')] },
    { text: 'Sojasauce, Sesamöl und Zucker verrühren, über den Fisch geben und mit Frühlingszwiebeln, restlichem Ingwer und Koriander servieren. Dazu den Reis.' },
  ],
  'haehnchen-chop-suey': [
    { text: 'Das Hähnchen in dünne Streifen schneiden, mit 1 EL Sojasauce und der Hälfte der Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).' },
    { text: 'Die Mie-Nudeln nach Packungsanweisung garen und abgießen.', settings: [bora('Power', undefined, 'aufkochen'), bora('7', 4, 'Nudeln')] },
    { text: 'Chinakohl in Streifen, Möhre in Stifte, Champignons in Scheiben schneiden. Frühlingszwiebeln in Ringe, Knoblauch fein hacken.' },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen, das Hähnchen 3 Minuten anbraten und herausnehmen. Möhre, Champignons und Knoblauch 3 Minuten braten, Chinakohl und Sojasprossen 2 Minuten mitbraten.', settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 3, 'Hähnchen'), bora('9', 5, 'Gemüse')] },
    { text: 'Hühnerbrühe, restliche Sojasauce, Austernsauce und restliche Speisestärke verrühren, zugeben und kurz binden. Hähnchen und Nudeln unterheben und mit Frühlingszwiebeln servieren.', settings: [bora('6', 2, 'binden')] },
  ],
  'pute-paprika-cashew': [
    { text: 'Die Putenbrust in Würfel schneiden, mit 1 EL Sojasauce und der Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).' },
    rice('Jasminreis', 180),
    { text: 'Paprika, Zucchini und Zwiebel in Stücke schneiden, Knoblauch hacken. Die Cashewkerne in einer trockenen Pfanne rösten.', settings: [bora('4', 3, 'Cashewkerne ohne Fett')] },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen, die Pute 3 Minuten anbraten und herausnehmen. Das Gemüse mit dem Knoblauch 4 Minuten braten.', settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 3, 'Pute'), bora('9', 4, 'Gemüse')] },
    { text: 'Die Pute, restliche Sojasauce, Hoisinsauce und 3 EL Wasser zugeben, 1 Minute schwenken, die Cashewkerne unterheben und mit dem Reis servieren.', settings: [bora('8', 1, 'schwenken')] },
  ],

  // ───────────── China, weitere Regionen ─────────────
  'shui-zhu-rou': [
    { text: 'Das Schweinefilet quer zur Faser in 3 mm dünne Scheiben schneiden, mit Speisestärke, Shaoxing-Reiswein und Sojasauce mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es in der Brühe zart).' },
    rice('Jasminreis', 225),
    { text: 'Knoblauch und Ingwer fein hacken, den Chinakohl in Streifen schneiden. Chinakohl und Sojasprossen mit 1 EL Sonnenblumenöl im Wok 2 Minuten anbraten und in eine tiefe Schüssel legen.', settings: [bora('9', 2, 'Wok vorheizen')] },
    { text: 'Weitere 2 EL Sonnenblumenöl im Wok erhitzen. Das Doubanjiang (scharfe Bohnenpaste, im Asia-Laden; die Sorte aus Pixian ist das Original) mit Knoblauch und Ingwer 1 Minute braten, bis das Öl rot wird. Die Hühnerbrühe angießen und aufkochen.', settings: [bora('5', 1, 'Paste braten'), bora('Power', undefined, 'aufkochen')] },
    { text: 'Die Brühe auf einem leichten Sieden halten, die Fleischscheiben einzeln einlegen und 1 bis 2 Minuten ziehen lassen, bis sie nicht mehr rosa sind (Garprobe: eine Scheibe durchschneiden). Fleisch samt Brühe über das Gemüse in der Schüssel gießen.', settings: [bora('3', 2, 'sieden, nicht sprudeln')] },
    { text: 'Getrocknete Chilis (ganz lassen) und Szechuanpfeffer im restlichen EL Öl bei kleiner Hitze 1 Minute rösten, bis sie duften und nicht dunkel werden. Das heiße Öl samt Gewürzen über das Fleisch gießen, es zischt. Mit dem Reis servieren; die Chilis liegen zum Aromatisieren drin und werden nicht gegessen. Schärfe: scharf (4 von 5). Den Abzug eine Stufe höher stellen.', settings: [bora('3', 1, 'Abzug höher')] },
  ],
  'la-zi-ji': [
    { text: 'Das Hähnchenschenkelfilet in 2 cm große Würfel schneiden, mit Shaoxing-Reiswein, Sojasauce, Speisestärke und 1 EL Sonnenblumenöl mischen und 15 Minuten ziehen lassen.' },
    rice('Jasminreis', 225),
    { text: 'Den Airfryer vorheizen, die Hähnchenwürfel in einer Lage in den Korb legen und garen, nach 6 Minuten schütteln, bis sie goldbraun und durchgegart sind (Garprobe: ein Würfel in der Mitte weiß).', settings: [airfryer(200, 12, 'vorheizen, nach 6 Min. schütteln')] },
    { text: 'Die getrockneten Chilis mit der Schere in 2 cm lange Stücke schneiden und die Kerne zum Teil ausschütteln. Knoblauch in Scheiben, Ingwer in Streifen, Frühlingszwiebeln in Ringe schneiden.' },
    { text: 'Die restlichen 2 EL Sonnenblumenöl im Wok bei mittlerer Hitze erhitzen, Chilis und Szechuanpfeffer 1 Minute rösten, bis sie duften und nicht dunkel werden. Den Abzug eine Stufe höher stellen.', settings: [bora('4', 1, 'Chilis rösten, Abzug höher')] },
    { text: 'Knoblauch und Ingwer 30 Sekunden mitbraten, die Hähnchenwürfel zugeben, mit Zucker und einer Prise Salz 1 Minute schwenken. Frühlingszwiebeln und Sesam darüberstreuen und mit dem Reis servieren. Beim Essen die Hähnchenstücke zwischen den Chilis suchen. Schärfe: sehr scharf (5 von 5).', settings: [bora('9', 1, 'schwenken')] },
  ],
  'yu-xiang-rou-si': [
    { text: 'Die Mu-Err-Pilze in warmem Wasser 20 Minuten einweichen. Den Schweinenacken in dünne Streifen schneiden, mit Speisestärke und Shaoxing-Reiswein mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).' },
    rice('Jasminreis', 225),
    { text: 'Mu-Err-Pilze, Bambussprossen und Möhre in feine Streifen schneiden, Knoblauch und Ingwer hacken, Frühlingszwiebeln in Ringe schneiden. Chinkiang-Essig (dunkler Reisessig, im Asia-Laden), Zucker, Sojasauce und 3 EL Wasser verrühren.' },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen, das Fleisch 2 Minuten braten und herausnehmen.', settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 2, 'Fleisch')] },
    { text: 'Doubanjiang (scharfe Bohnenpaste, im Asia-Laden), Knoblauch und Ingwer bei mittlerer Hitze 1 Minute braten, bis das Öl rot wird. Möhre, Pilze und Bambus 2 Minuten mitbraten.', settings: [bora('5', 3, 'Paste braten')] },
    { text: 'Das Fleisch zugeben, die Sauce noch einmal umrühren und angießen. 1 Minute eindicken lassen, bis sie glänzt. Mit Frühlingszwiebeln und dem Reis servieren. Der Name stammt von der Würzung, die in Sichuan sonst für Fisch benutzt wird: Es ist kein Fisch drin. Schärfe: mittel (2 von 5).', settings: [bora('7', 1, 'eindicken')] },
  ],
  'dongpo-rou': [
    { text: 'Den Schweinebauch mit Schwarte in 5 cm große Blöcke schneiden, in kochendem Wasser 5 Minuten blanchieren und abtropfen lassen.', settings: [bora('Power', undefined, 'aufkochen'), bora('6', 5, 'blanchieren')] },
    { text: 'Das Sonnenblumenöl in einer Pfanne erhitzen und die Blöcke zuerst auf der Schwartenseite, dann rundum goldbraun anbraten.', settings: [bora('6', 8, 'Schwarte zuerst')] },
    { text: 'Ingwer in Scheiben, Frühlingszwiebeln in lange Stücke schneiden. Die Hälfte davon auf den Boden einer Schale mit Deckel legen, die Blöcke mit der Schwarte nach oben daraufsetzen. Shaoxing-Reiswein, beide Sojasaucen und Kandiszucker zugeben, den Rest Ingwer und Frühlingszwiebeln darüberlegen.' },
    { text: 'Den Wasserbehälter des CombiSteamers füllen. Die zugedeckte Schale auf den gelochten Garbehälter auf Ebene 2 stellen und dämpfen, bis das Fleisch mit einem Stäbchen ohne Widerstand durchsticht und die Schwarte zittert wie Gelee.', settings: [steamer('Dämpfen', 100, 150, 'Ebene 2, Schale mit Deckel')] },
    rice('Jasminreis', 225),
    { text: 'Die Blöcke vorsichtig herausheben. Den Sud durch ein Sieb in eine Pfanne gießen und 5 Minuten zu einer glänzenden Sauce einkochen. Den Pak Choi halbieren und in den letzten 5 Minuten mit dem Reis dämpfen. Fleisch mit Sauce, Pak Choi und Reis servieren. Das Gericht ist nach Su Dongpo benannt, dem Dichter aus Hangzhou. Schärfe: mild.', settings: [bora('6', 5, 'Sud einkochen'), steamer('Dämpfen', 100, 5, 'Pak Choi')] },
  ],
  'bai-qie-ji': [
    { text: 'Die Hähnchenschenkel mit Salz und der Hälfte des Shaoxing-Reisweins einreiben und 15 Minuten ruhen lassen.' },
    rice('Jasminreis', 225),
    { text: 'Die Schenkel mit der Hautseite nach oben auf einen tiefen Teller legen und zum Reis auf Ebene 3 in den CombiSteamer stellen. Dämpfen, bis der Saft am Knochen klar ist (Garprobe: Der Saft läuft beim Einstechen am Knochen klar ab).', settings: [steamer('Dämpfen', 100, 25, 'Ebene 3')] },
    { text: 'Ingwer und Frühlingszwiebeln sehr fein hacken, mit 1 TL Salz und dem Zucker in eine hitzefeste Schüssel geben.' },
    { text: 'Das Sonnenblumenöl in einem Topf stark erhitzen, bis ein Stück Frühlingszwiebel sofort brutzelt, und über die Ingwer-Zwiebel-Mischung gießen. Sie sprudelt auf, das Öl nimmt das Aroma auf.', settings: [bora('7', 3, 'Öl erhitzen')] },
    { text: 'Den restlichen Reiswein mit Sojasauce mischen. Den Pak Choi halbieren und in den letzten 5 Minuten neben dem Hähnchen dämpfen. Das Fleisch vom Knochen lösen oder mit dem Knochen in Stücke hacken, Ingwer-Frühlingszwiebel-Öl darübergeben und mit Sojasauce-Mischung, Pak Choi und Reis servieren. Das Fleisch darf warm bis lauwarm sein. Schärfe: mild.', settings: [steamer('Dämpfen', 100, 5, 'Pak Choi')] },
  ],
  'zi-ran-yang-rou': [
    { text: 'Die Lammkeule quer zur Faser in dünne Scheiben schneiden (angefroren geht es leichter), mit Sojasauce, Shaoxing-Reiswein und Speisestärke mischen und 15 Minuten ziehen lassen.' },
    rice('Jasminreis', 225),
    { text: 'Kreuzkümmel und Szechuanpfeffer in einer trockenen Pfanne rösten, bis sie duften, und im Mörser grob zerstoßen. Zwiebel in Streifen, Knoblauch in Scheiben, Frühlingszwiebeln in Stücke schneiden, Koriander grob hacken.', settings: [bora('4', 2, 'Gewürze trocken rösten')] },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen, das Lamm in zwei Portionen je 1 Minute anbraten. Den Abzug eine Stufe höher stellen.', settings: [bora('9', 2, 'Wok vorheizen, Abzug höher'), bora('9', 2, 'zwei Portionen')] },
    { text: 'Zwiebel und Knoblauch zum Lamm geben und 2 Minuten braten, bis die Zwiebel glasig wird. Gewürze, Chiliflocken und eine Prise Salz zugeben, 1 Minute schwenken, dann Frühlingszwiebeln unterheben. Mit Koriander und dem Reis servieren. Das Gericht kommt aus Xi\'an und der muslimischen Küche Nordwestchinas. Schärfe: mittel bis scharf (3 von 5).', settings: [bora('9', 3, 'schwenken')] },
  ],
  'nong-jia-xiao-chao-rou': [
    { text: 'Den Schweinebauch in 3 cm lange Streifen schneiden. Spitzpaprika und rote Chilis in Ringe, Knoblauch in Scheiben schneiden.' },
    rice('Jasminreis', 225),
    { text: 'Den Wok erhitzen, das Sonnenblumenöl zugeben und den Bauch bei mittlerer Hitze 5 Minuten braten, bis das Fett austritt und die Ränder knusprig werden.', settings: [bora('9', 2, 'Wok vorheizen'), bora('6', 5, 'Fett auslassen')] },
    { text: 'Fermentierte schwarze Bohnen (im Asia-Laden), Knoblauch und rote Chilis zugeben und 1 Minute braten. Den Spitzpaprika zugeben und bei starker Hitze 3 Minuten braten, bis er Blasen wirft. Den Abzug eine Stufe höher stellen.', settings: [bora('9', 4, 'Abzug höher')] },
    { text: 'Mit Sojasauce, dunkler Sojasauce, Shaoxing-Reiswein und Zucker ablöschen, 30 Sekunden schwenken und mit dem Reis servieren. Hunan würzt mit frischen Chilis statt Sichuanpfeffer. Schärfe: scharf (4 von 5).', settings: [bora('9', 1, 'schwenken')] },
  ],
  'mala-xiang-guo': [
    { text: 'Das Rind quer zur Faser in dünne Scheiben schneiden, mit 1 EL Sojasauce und 1 EL Sonnenblumenöl mischen und 15 Minuten ziehen lassen. Die Mu-Err-Pilze in warmem Wasser 20 Minuten einweichen und zerpflücken.' },
    rice('Jasminreis', 225),
    { text: 'Die Kartoffeln in 3 mm dicke Scheiben, den Tofu in Würfel schneiden, beides mit 1 EL Sonnenblumenöl mischen. Im vorgeheizten Airfryer in einer Lage garen, nach 8 Minuten schütteln, bis die Kartoffeln gar und die Ränder braun sind (Garprobe: Kartoffelscheibe mit der Gabel einstechen).', settings: [airfryer(200, 16, 'vorheizen, nach 8 Min. schütteln')] },
    { text: 'Knoblauch und Ingwer hacken, Brokkoli in kleine Röschen teilen. Die restlichen 2 EL Sonnenblumenöl im Wok bei mittlerer Hitze erhitzen. Chilis, Szechuanpfeffer und Doubanjiang (scharfe Bohnenpaste, im Asia-Laden) 1 Minute braten, bis das Öl rot wird, dann Knoblauch und Ingwer zugeben. Den Abzug eine Stufe höher stellen.', settings: [bora('5', 2, 'Wok vorheizen, Abzug höher')] },
    { text: 'Das Rind zugeben und 1 Minute braten. Brokkoli, Mu-Err-Pilze und Sojasprossen zugeben und 3 Minuten unter Rühren braten.', settings: [bora('8', 4, 'Rind und Gemüse')] },
    { text: 'Kartoffeln und Tofu unterheben, mit restlicher Sojasauce, Zucker und Chiliöl würzen und 1 Minute schwenken. Sesam und grob gehackten Koriander darüberstreuen und mit dem Reis servieren. Trockentopf heißt, dass die Sauce am Gemüse haftet statt in Brühe zu schwimmen. Schärfe: sehr scharf (5 von 5).', settings: [bora('8', 1, 'schwenken')] },
  ],
  'di-san-xian': [
    { text: 'Die Kartoffeln schälen und in 2 cm große Stücke, die Aubergine in 3 cm große Stücke schneiden. Beides mit 2 EL Sonnenblumenöl mischen und im vorgeheizten Airfryer in einer Lage garen, nach 9 Minuten schütteln, bis die Kartoffeln gar und die Auberginenstücke goldbraun sind (Garprobe: Kartoffelstück mit der Gabel einstechen). Im Original wird frittiert, der Airfryer nimmt weniger Öl auf.', settings: [airfryer(200, 18, 'vorheizen, nach 9 Min. schütteln')] },
    rice('Jasminreis', 225),
    { text: 'Die grüne Paprika in 3 cm große Stücke schneiden, den Knoblauch hacken. Sojasauce, Zucker, Speisestärke und Gemüsebrühe verrühren.' },
    { text: 'Das restliche EL Sonnenblumenöl im Wok stark erhitzen, Knoblauch 20 Sekunden und die Paprika 2 Minuten braten, bis sie Blasen wirft.', settings: [bora('9', 2, 'Wok vorheizen'), bora('9', 3, 'Paprika')] },
    { text: 'Kartoffeln und Aubergine zugeben, die Sauce noch einmal umrühren (die Stärke setzt sich ab) und angießen. 1 Minute eindicken lassen, bis sie glänzt, und mit dem Reis servieren. Di San Xian heißt „drei Frischen aus der Erde“. Schärfe: mild.', settings: [bora('7', 1, 'eindicken')] },
  ],
  'guo-bao-rou': [
    { text: 'Das Schweinefilet quer zur Faser in 5 mm dünne Scheiben schneiden und mit etwas Salz mischen. 5 EL Speisestärke mit 5 EL Wasser zu einem dicken Teig wie Naturjoghurt verrühren und das Fleisch darin wenden, bis jede Scheibe dick überzogen ist.' },
    rice('Jasminreis', 225),
    { text: 'Möhre in dünne Streifen, Ingwer in feine Streifen, Frühlingszwiebeln in Stücke schneiden. Essig, Zucker, Sojasauce, 1 TL Speisestärke und 3 EL Wasser verrühren.' },
    { text: 'Das Frittieröl im Topf auf 175 °C erhitzen (ein Holzstäbchen wirft Blasen). Die Fleischscheiben in drei Portionen je 3 Minuten frittieren und auf einem Gitter abtropfen lassen. Dazu den Abzug eine Stufe höher stellen.', settings: [bora('7', 4, 'Öl auf 175 °C, Abzug höher'), bora('7', 9, 'drei Portionen')] },
    { text: 'Alle Scheiben nochmals 1 Minute im 175 °C heißen Öl knusprig frittieren und herausnehmen.', settings: [bora('7', 1, 'zweites Frittieren')] },
    { text: 'Reisessig-Mischung mit Möhre, Ingwer und Frühlingszwiebeln im Wok aufkochen, bis sie eindickt und glänzt. Das Fleisch einlegen, 20 Sekunden wenden, Koriander darüberstreuen und sofort mit dem Reis servieren. Dongbei ist der Nordosten Chinas; die Sauce ist heller und saurer als die Version mit Ketchup. Schärfe: mild.', settings: [bora('6', 2, 'Sauce eindicken')] },
  ],
  'shizi-tou': [
    { text: 'Ingwer in Scheiben und die Frühlingszwiebeln in Stücke schneiden, mit 4 EL Wasser im Mörser zerdrücken und durch ein Sieb drücken (das Ingwerwasser nimmt dem Hackfleisch den Geruch und macht es locker).' },
    { text: 'Das Schweinehackfleisch in eine Schüssel geben und mit Ei, Shaoxing-Reiswein, 1 EL Sojasauce, Speisestärke, Salz, weißem Pfeffer und dem Ingwerwasser 3 Minuten in eine Richtung kräftig rühren, bis die Masse klebt. Vier große Bällchen formen.' },
    rice('Jasminreis', 225),
    { text: 'Das Sonnenblumenöl in einem breiten Topf erhitzen und die Bällchen rundum goldbraun anbraten, dann herausnehmen.', settings: [bora('6', 8, 'rundum anbraten')] },
    { text: 'Den Chinakohl in grobe Stücke schneiden und in den Topf schichten, die Bällchen daraufsetzen. Hühnerbrühe, restliche Sojasauce und Zucker angießen, aufkochen und mit Deckel schmoren, bis die Bällchen zart und durchgegart sind (Garprobe: Bällchen halbieren, die Mitte ist hell).', settings: [bora('Power', undefined, 'aufkochen'), bora('2', 45, 'Deckel drauf')] },
    { text: 'Die Bällchen mit dem weich geschmorten Kohl und etwas Brühe in tiefen Tellern anrichten und mit dem Reis servieren. Die Bällchen heißen Löwenkopf, der Kohl ist die Mähne. Schärfe: mild.' },
  ],
  'bang-bang-ji': [
    { text: 'Ingwer in Scheiben schneiden, mit dem Shaoxing-Reiswein über das Hähnchenbrustfilet geben und 10 Minuten ziehen lassen.' },
    rice('Jasminreis', 225),
    { text: 'Das Hähnchen auf einen Teller legen, zum Reis auf Ebene 3 in den CombiSteamer stellen und dämpfen, bis die Mitte weiß und nicht mehr rosa ist (Garprobe: das dickste Stück einschneiden). Dann abkühlen lassen.', settings: [steamer('Dämpfen', 100, 18, 'Ebene 3')] },
    { text: 'Die Salatgurke in Stifte schneiden und auf einem Teller anrichten. Das abgekühlte Hähnchen mit der Gabel in Fasern zupfen und darauflegen.' },
    { text: 'Knoblauch und Frühlingszwiebeln fein hacken. Szechuanpfeffer im Mörser zerstoßen. Sesampaste, Erdnussmus, Sojasauce, Chinkiang-Essig (dunkler Reisessig, im Asia-Laden), Zucker, Chiliöl, Knoblauch und Szechuanpfeffer mit 2 EL Wasser zu einer glatten Sauce verrühren.' },
    { text: 'Die Sauce über das Hähnchen geben, mit den Frühlingszwiebeln bestreuen und mit dem Reis servieren. Der Name stammt vom Klopfen des Fleisches mit einem Stock. Das Hähnchen wird kalt gegessen, der Reis warm. Schärfe: mittel (2 von 5), der Szechuanpfeffer kribbelt auf der Zunge.' },
  ],
  'cong-bao-niu-rou': [
    { text: 'Das Rind quer zur Faser in dünne Scheiben schneiden, mit 1 EL Sojasauce, Shaoxing-Reiswein und Speisestärke mischen und 15 Minuten ziehen lassen (die Stärke legt sich als dünner Mantel ums Fleisch und hält es beim scharfen Braten saftig).' },
    rice('Jasminreis', 225),
    { text: 'Die Frühlingszwiebeln schräg in 4 cm lange Stücke, die Zwiebel in Streifen schneiden, den Ingwer fein hacken.' },
    { text: 'Das Sonnenblumenöl im Wok stark erhitzen, das Rind in zwei Portionen je 1 Minute braten und herausnehmen. Dazu den Abzug eine Stufe höher stellen.', settings: [bora('9', 2, 'Wok vorheizen, Abzug höher'), bora('9', 2, 'zwei Portionen')] },
    { text: 'Zwiebel und Ingwer 2 Minuten braten, bis die Zwiebel an den Rändern braun wird. Die Frühlingszwiebeln zugeben und 1 Minute mitbraten.', settings: [bora('9', 3, 'Zwiebeln')] },
    { text: 'Das Rind mit restlicher Sojasauce, dunkler Sojasauce und Zucker zugeben, 30 Sekunden schwenken, mit Sesamöl abschmecken und mit dem Reis servieren. Die Frühlingszwiebeln sind hier das Gemüse, nicht die Garnitur. Schärfe: mild.', settings: [bora('9', 1, 'schwenken')] },
  ],
  'peking-entenbrust': [
    { text: 'Das Weizenmehl mit 100 ml kochendem Wasser verrühren, zu einem glatten Teig kneten und mit einem feuchten Tuch bedeckt 20 Minuten ruhen lassen (heißes Wasser macht den Teig weich und dehnbar).' },
    { text: 'Die Haut der Entenbrüste rautenförmig einritzen, ohne das Fleisch zu verletzen. Mit Salz, Fünf-Gewürze-Pulver und Shaoxing-Reiswein einreiben und 20 Minuten ruhen lassen. Honig und Sojasauce verrühren.' },
    { text: 'Den Teig in 8 Stücke teilen, jedes zu einer dünnen Scheibe (10 cm) ausrollen und je zwei Scheiben mit etwas Sesamöl bestreichen, aufeinanderlegen und noch dünner ausrollen. Portionsweise in einer trockenen Pfanne backen, bis sich Blasen bilden (zusammen etwa 8 Minuten), dann voneinander lösen und warm halten.', settings: [bora('4', 8, 'Pfannkuchen trocken backen')] },
    { text: 'Die Entenbrüste mit der Hautseite nach unten in eine kalte, ofenfeste Pfanne legen und bei mittlerer Hitze 8 Minuten braten, bis die Haut goldbraun ist und das Fett ausgetreten ist. Das Fett abgießen, die Brüste wenden und 1 Minute auf der Fleischseite braten. Den Combair auf 200 °C Heißluft vorheizen.', settings: [bora('4', 8, 'kalt starten, Haut unten'), combair('Heißluft', 200, undefined, 'vorheizen')] },
    { text: 'Die Haut mit der Honig-Sojasauce-Mischung bestreichen und die Pfanne in den vorgeheizten Combair auf Ebene 2 schieben, bis die Kerntemperatur 58 °C erreicht (rosa, wie üblich bei Entenbrust).', settings: [combair('Heißluft', 200, 8, 'Ebene 2, Pfanne', 58)] },
    { text: 'Die Salatgurke und Frühlingszwiebeln in Stifte schneiden. Die Entenbrust 5 Minuten ruhen lassen, quer in dünne Scheiben schneiden und mit Pfannkuchen, Hoisinsauce, Gurke und Frühlingszwiebel servieren; jeder bestreicht einen Pfannkuchen mit Hoisinsauce, legt Ente und Gemüse hinein und rollt ihn zusammen. Schärfe: mild.' },
  ],
  'tang-cu-pai-gu': [
    { text: 'Die Spareribs in 4 cm lange Stücke teilen (der Metzger sägt sie auf Bestellung), in kochendem Wasser 5 Minuten blanchieren und abtropfen lassen. Der Schaum trägt Eiweißreste und trübt sonst den Sud.', settings: [bora('Power', undefined, 'aufkochen'), bora('6', 5, 'blanchieren')] },
    { text: 'Ingwer in Scheiben, Frühlingszwiebeln in lange Stücke schneiden. Das Sonnenblumenöl im Topf erhitzen und die Rippchen 5 Minuten rundum anbraten.', settings: [bora('6', 5, 'Rippchen anbraten')] },
    { text: 'Shaoxing-Reiswein, beide Sojasaucen, Chinkiang-Essig (dunkler Reisessig, im Asia-Laden), Zucker, Ingwer und Frühlingszwiebeln zugeben, so viel heißes Wasser angießen, dass die Rippchen knapp bedeckt sind, und zugedeckt schmoren, bis das Fleisch fast vom Knochen fällt.', settings: [bora('Power', undefined, 'aufkochen'), bora('2', 45, 'Deckel drauf')] },
    rice('Jasminreis', 225),
    { text: 'Den Deckel abnehmen, den Sud bei starker Hitze unter häufigem Wenden 8 bis 10 Minuten zu einer klebrigen, dunklen Glasur einkochen, bis sie die Rippchen überzieht. Den Pak Choi halbieren und mit dem Reis in den letzten 5 Minuten dämpfen. Rippchen mit Pak Choi und Reis servieren. Schärfe: mild.', settings: [bora('7', 9, 'Deckel ab, einkochen'), steamer('Dämpfen', 100, 5, 'Pak Choi')] },
  ],
}
