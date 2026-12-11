import type { DeviceStep } from '../../types'
import { famag } from '../device-helpers'

/** Geräte-Schritte (Rezept-ID → Schritte), Gruppe: bf. Stil siehe docs/geraete/regeln.md */
export const DEVICE_STEPS: Record<string, DeviceStep[]> = {
  // ───────────── Süß & kalt (nur Mischen, kein Gerät) ─────────────
  'oats-apfel-zimt': [
    { text: 'Haferflocken, Chiasamen und Zimt ins Glas geben.' },
    { text: 'Skyr und Milch dazu und gründlich verrühren, bis keine trockenen Flocken mehr zu sehen sind.' },
    { text: 'Apfel erst morgens frisch reiben oder würfeln, so bleibt er knackig. Alternativ am Prep-Tag würfeln und mit etwas Zitronensaft beträufeln.' },
    { text: 'Deckel drauf und in den Kühlschrank.' },
  ],

  'oats-beeren': [
    { text: 'Haferflocken, Chiasamen, Skyr, Milch und Honig im Glas verrühren.' },
    { text: 'Gefrorene Beerenmischung obenauf geben. Die Beeren tauen über Nacht auf und färben die Oats.' },
    { text: 'Verschließen und kühl stellen.' },
  ],

  'oats-schoko-banane': [
    { text: 'Haferflocken, Chiasamen und Backkakao im Glas mischen.' },
    { text: 'Skyr und Milch einrühren, bis eine glatte Schoko-Masse entsteht.' },
    { text: 'Banane erst morgens in Scheiben schneiden. Sie wird sonst braun.' },
    { text: 'Verschließen und kühl stellen.' },
  ],

  'oats-karottenkuchen': [
    { text: 'Möhre fein reiben.' },
    { text: 'Mit Haferflocken, Chiasamen, Rosinen, Zimt, Skyr und Milch im Glas verrühren.' },
    { text: 'Walnüsse grob hacken und separat in ein kleines Döschen geben, damit sie knackig bleiben.' },
    { text: 'Kühl stellen.' },
  ],

  'oats-erdnuss-apfel': [
    { text: 'Erdnussmus mit der Milch glatt rühren.' },
    { text: 'Haferflocken, Chiasamen und Skyr dazugeben und gut verrühren.' },
    { text: 'Verschließen und kühl stellen. Den Apfel ganz lassen und erst morgens frisch würfeln, sonst wird er braun.' },
  ],

  'oats-mango-kokos': [
    { text: 'Haferflocken, Chiasamen, Skyr und Milch im Glas verrühren.' },
    { text: 'Gefrorene Mangowürfel und Kokosraspeln obenauf geben.' },
    { text: 'Verschließen und kühl stellen.' },
  ],

  'oats-himbeer-cheesecake': [
    { text: 'Magerquark mit Milch, Honig und Zimt cremig rühren.' },
    { text: 'Haferflocken und Chiasamen unterrühren und ins Glas füllen.' },
    { text: 'Gefrorene Himbeeren obenauf geben.' },
    { text: 'Verschließen und kühl stellen.' },
  ],

  'chia-beeren': [
    { text: 'Chiasamen mit Milch und Honig verrühren, 10 Minuten quellen lassen und nochmals kräftig umrühren, damit nichts klumpt.' },
    { text: 'Skyr in das Glas schichten, Chia-Pudding darauf geben.' },
    { text: 'Gefrorene Beerenmischung obenauf geben.' },
    { text: 'Verschließen. Hält bis zu 5 Tage im Kühlschrank.' },
  ],

  'chia-mango': [
    { text: 'Chiasamen mit Milch und Honig verrühren, 10 Minuten quellen lassen und nochmals umrühren.' },
    { text: 'Skyr und Chia-Pudding ins Glas schichten.' },
    { text: 'Gefrorene Mango obenauf geben.' },
    { text: 'Verschließen. Hält bis zu 5 Tage im Kühlschrank.' },
  ],

  'chia-schoko': [
    { text: 'Backkakao mit etwas Milch glatt rühren, dann restliche Milch, Honig und Chiasamen einrühren.' },
    { text: 'Nach 10 Minuten nochmals umrühren und mit dem Skyr ins Glas schichten.' },
    { text: 'Verschließen und kühl stellen. Die Banane ganz lassen und erst morgens in Scheiben schneiden, sonst wird sie braun.' },
  ],

  // Nur Haferflocken und Walnüsse werden trocken geröstet: BORA auf mittlerer Stufe
  'quark-bowl-apfel': [
    {
      text: 'Haferflocken und Walnusskerne ohne Fett in einer Pfanne goldbraun rösten. Mit Zimt und Honig mischen und abkühlen lassen. Separat in ein Döschen füllen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', minutes: 4, note: 'trocken rösten' }],
    },
    { text: 'Magerquark mit Leinsamen und einem Schuss Wasser cremig rühren und in die Dose füllen.' },
    { text: 'Den Apfel erst morgens frisch würfeln, sonst wird er braun.' },
    { text: 'Kühl stellen.' },
  ],

  'skyr-birne': [
    { text: 'Skyr mit Leinsamen, Haferflocken und Zimt verrühren.' },
    { text: 'In die Dose füllen, die Birne bleibt ganz (sie wird sonst braun).' },
    { text: 'Kühl stellen. Die Flocken werden über Nacht schön weich.' },
  ],

  'bircher': [
    { text: 'Haferflocken mit Milch und Leinsamen 10 Minuten einweichen.' },
    { text: 'Apfel grob reiben und sofort mit dem Saft der Zitrone mischen, damit er nicht braun wird. Mit dem Skyr zu den Flocken geben und locker unterrühren.' },
    { text: 'Haselnusskerne grob hacken und separat einpacken, damit sie knackig bleiben.' },
    { text: 'Ins Glas füllen und kühl stellen.' },
  ],

  // ───────────── Herzhaft ─────────────
  'eiermuffins-spinat-feta': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen, Muffinform fetten oder Silikonförmchen nehmen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'Den Spinat auftauen (am besten am Vorabend in den Kühlschrank legen oder kurz in der Mikrowelle auftauen) und mit den Händen kräftig ausdrücken, sonst werden die Muffins wässrig. Paprika klein würfeln.' },
    { text: 'Eier und Hüttenkäse verquirlen, salzen und pfeffern. Spinat, Paprika und zerbröselten Feta unterrühren.' },
    {
      text: 'In 3 Mulden pro Portion füllen und im Combair 20 Minuten backen, bis sie gestockt sind.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 20 }],
    },
    { text: 'Muffins ganz abkühlen lassen. Möhre in Sticks schneiden, Muffins, Möhrensticks und Vollkornbrot zusammen in eine Dose packen und im Kühlschrank aufbewahren. Auf der Arbeit kalt essen oder kurz in der Mikrowelle aufwärmen.' },
  ],

  'eiermuffins-schinken': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen, Muffinform fetten oder Silikonförmchen nehmen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'Schinken, Paprika und Frühlingszwiebel klein schneiden.' },
    { text: 'Eier verquirlen, mit Salz und Pfeffer würzen und mit Schinken und Gemüse mischen. In 3 Mulden pro Portion füllen und mit Gouda bestreuen.' },
    {
      text: 'Im Combair 20 Minuten backen und abkühlen lassen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 20 }],
    },
    { text: 'Möhre in Sticks schneiden und mit Muffins und Vollkornbrot in eine Dose packen. Im Kühlschrank aufbewahren und auf der Arbeit kalt essen oder kurz in der Mikrowelle aufwärmen.' },
  ],

  // Pfanne: Paprika kurz anbraten, Rührei und Bohnen auf dem BORA
  burrito: [
    {
      text: 'Paprika würfeln und in einer beschichteten Pfanne kurz anbraten.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: 'kurz anbraten' }],
    },
    {
      text: 'Eier verquirlen, mit Salz und Pfeffer würzen, zur Paprika geben und unter Rühren stocken lassen, bis ein lockeres Rührei entsteht.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', note: 'Rührei' }],
    },
    {
      text: 'Kidneybohnen in einem Sieb abspülen und mit passierten Tomaten und Paprikapulver in einem kleinen Topf kurz erwärmen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '3', minutes: 3 }],
    },
    { text: 'Tortilla mit Rührei, Bohnen und Gouda füllen, die Seiten einklappen und fest aufrollen.' },
    { text: 'Abkühlen lassen, erst in Backpapier und dann in Alufolie wickeln und in den Kühlschrank legen. Burritos für Do/Fr einfrieren. Auf der Arbeit die Alufolie abnehmen und den Burrito im Backpapier in der Mikrowelle erwärmen.' },
  ],

  // Hähnchen in der Pfanne auf dem BORA (mittlere Hitze)
  'wrap-haehnchen': [
    {
      text: 'Hähnchen mit Paprikapulver, Salz und Pfeffer würzen und in einer beschichteten Pfanne bei mittlerer Hitze 5–6 Minuten je Seite durchbraten. Abkühlen lassen und in Streifen schneiden.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: '5–6 Min. je Seite' }],
    },
    { text: 'Gurke und Paprika in Streifen, die Möhre in Sticks schneiden. Kopfsalat waschen und gut trocken tupfen.' },
    { text: 'Tortilla, Hummus, Hähnchen, Salat und Gemüse getrennt einpacken und im Kühlschrank aufbewahren. Erst auf der Arbeit den Wrap mit Hummus bestreichen, füllen und aufrollen, dann weicht nichts durch.' },
  ],

  'huettenkaese-glas': [
    { text: 'Kirschtomaten, Gurke und Paprika klein würfeln, Schnittlauch fein schneiden.' },
    { text: 'Hüttenkäse mit Schnittlauch, Leinsamen, Salz und Pfeffer verrühren.' },
    { text: 'Gemüse unten ins Glas, Hüttenkäse darüber, verschließen und kühl stellen. Knäckebrot separat einpacken, damit es knusprig bleibt.' },
  ],

  // Eier im CombiSteamer vorheizen und dämpfen, Rest kalt
  'brot-box': [
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Möhre, Paprika und Gurke in Sticks schneiden.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, note: 'Wasserbehälter füllen' }],
    },
    {
      text: 'Eier 10 Minuten im Dampf hart garen, abschrecken (kurz in kaltes Wasser legen, so lassen sie sich später leichter pellen) und ungeschält im Kühlschrank aufbewahren.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 10 }],
    },
    { text: 'Hüttenkäse mit Salz und Pfeffer würzen und mit Rohkost und Vollkornbrot in eine Dose packen. Kühl stellen.' },
  ],

  'frittata-stuecke': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen. Eine kleine Auflaufform mit Backpapier auslegen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'Zucchini, Paprika und Zwiebel würfeln und in der Form verteilen.' },
    { text: 'Eier verquirlen, mit Salz und Pfeffer würzen und darüber gießen. Feta darüber bröseln.' },
    {
      text: 'In den Combair schieben und 25 Minuten backen, bis die Eiermasse in der Mitte fest ist. Abkühlen lassen, in Portionsstücke schneiden, mit dem Vollkornbrot in die Dose packen und im Kühlschrank aufbewahren.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 25 }],
    },
  ],

  // Linsen auf dem BORA kochen, Ei im CombiSteamer
  'linsen-ei-salat': [
    {
      text: 'Tellerlinsen mit reichlich Wasser (ohne Salz) in einem Topf aufkochen, dann bei Stufe 3 ca. 20 Minuten bissfest köcheln lassen. Abgießen und abkühlen lassen.',
      settings: [
        { device: 'bora', mode: 'Kochzone', level: 'Power', note: 'aufkochen' },
        { device: 'bora', mode: 'Kochzone', level: '3', minutes: 20, note: 'bissfest' },
      ],
    },
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Ei 10 Minuten hart dämpfen und kurz in kaltes Wasser legen.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 10, note: 'Wasserbehälter füllen' }],
    },
    { text: 'Kirschtomaten halbieren, Gurke würfeln, Petersilie hacken. Olivenöl, Essig und Senf verrühren, mit Linsen, Tomaten, Gurke und Petersilie mischen und mit Salz und Pfeffer würzen.' },
    { text: 'Ins Glas füllen, Feta darüber bröseln, Ei ungeschält dazulegen und kühl stellen.' },
  ],

  // ───────────── Warm (Mikrowelle auf der Arbeit) ─────────────
  'baked-oats-blaubeer': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen. Banane zerdrücken und mit Ei, Skyr, Milch, Haferflocken, Chiasamen und Backpulver verrühren.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'In ofenfeste Gläser oder Förmchen füllen und Heidelbeeren hineindrücken.' },
    {
      text: 'In den Combair stellen und 25 Minuten backen, bis die Oberfläche goldbraun und in der Mitte fest ist.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 25 }],
    },
    { text: 'Abkühlen lassen, verschließen und im Kühlschrank aufbewahren. Portionen für Do/Fr einfrieren. Auf der Arbeit in der Mikrowelle erwärmen.' },
  ],

  'baked-oats-apfel': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen. Den halben Apfel reiben, die andere Hälfte würfeln.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'Geriebenen Apfel mit Ei, Skyr, Milch, Haferflocken, Leinsamen, Zimt und Backpulver verrühren.' },
    { text: 'In ofenfeste Gläser füllen und die Apfelwürfel obenauf verteilen.' },
    {
      text: 'In den Combair stellen und 25 Minuten backen, bis die Mitte fest ist. Abkühlen lassen, verschließen und im Kühlschrank aufbewahren. Auf der Arbeit in der Mikrowelle erwärmen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 25 }],
    },
  ],

  // Nur Mischen: die Flocken bleiben trocken im Glas
  'porridge-glas': [
    { text: 'Haferflocken, Leinsamen und Zimt trocken ins Glas geben (hält ewig).' },
    { text: 'Skyr in ein kleines Döschen, den Apfel ganz lassen.' },
    { text: 'Milch auf der Arbeit aus dem Kühlschrank nehmen oder im Fläschchen mitnehmen. Dort Milch zu den Flocken gießen und in der Mikrowelle erwärmen.' },
  ],

  // Ei im CombiSteamer, Haferbrei auf dem BORA
  'savory-oats': [
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Ei 10 Minuten hart dämpfen und kurz in kaltes Wasser legen.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 10, note: 'Wasserbehälter füllen' }],
    },
    {
      text: 'Haferflocken in der Gemüsebrühe mit Spinat und Leinsamen aufkochen, dann 3 Minuten köcheln lassen. Hüttenkäse unterrühren und pfeffern.',
      settings: [
        { device: 'bora', mode: 'Kochzone', level: 'Power', note: 'aufkochen' },
        { device: 'bora', mode: 'Kochzone', level: '3', minutes: 3, note: 'köcheln' },
      ],
    },
    { text: 'Ins Glas füllen, abkühlen lassen und mit dem ungeschälten Ei im Kühlschrank aufbewahren. Auf der Arbeit in der Mikrowelle erwärmen.' },
  ],

  // Zwiebel, Paprika und Gewürze im Öl auf dem BORA, dann Sauce und Eier
  'shakshuka-glas': [
    {
      text: 'Zwiebel und Paprika würfeln und im Olivenöl in einer Pfanne weich dünsten. Paprikapulver edelsüß und Kreuzkümmel kurz mitrösten.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', note: 'andünsten' }],
    },
    {
      text: 'Gehackte Tomaten und abgespülte Kichererbsen zugeben und 10 Minuten einkochen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', minutes: 10, note: 'einkochen' }],
    },
    {
      text: 'Mit Salz und Pfeffer würzen. Eier verquirlen, in die Sauce gießen und unter Rühren stocken lassen, bis keine flüssigen Stellen mehr zu sehen sind.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '3', note: 'unter Rühren' }],
    },
    { text: 'In Gläser füllen, Feta darüber bröseln, abkühlen lassen und im Kühlschrank aufbewahren. Auf der Arbeit in der Mikrowelle erwärmen.' },
  ],

  'quarkauflauf': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen. Magerquark, Ei, Haferflocken, Leinsamen, Zimt und Backpulver verrühren.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'Den Apfel entkernen und in dünne Scheiben schneiden. Die Masse in eine kleine Auflaufform füllen und die Apfelscheiben obenauf legen.' },
    {
      text: 'In den Combair schieben und 30 Minuten backen, bis der Auflauf goldbraun und in der Mitte fest ist.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 30 }],
    },
    { text: 'Abkühlen lassen, in Portionsstücke schneiden und in Dosen im Kühlschrank aufbewahren. Kalt essen oder auf der Arbeit kurz in der Mikrowelle erwärmen.' },
  ],

  // ───────────── Weitere Meal-Prep-Frühstücke (süß 6, herzhaft 6) ─────────────
  // Hefeteig im Famag, Baozi im CombiSteamer dämpfen, Füllung roh
  'baozi-schwein': [
    {
      text: 'Weizenmehl, Trockenhefe, Zucker, Salz und Milch im Famag 8 Minuten langsam zu einem glatten, weichen Teig kneten (bei nur einer Portion von Hand kneten). Zugedeckt gehen lassen, bis er sich verdoppelt hat (ca. 45 Minuten).',
      settings: [famag(8, { mode: 'Kneten langsam' })],
    },
    { text: 'Chinakohl fein hacken, mit einer Prise Salz mischen, kurz stehen lassen und kräftig ausdrücken. Frühlingszwiebel und Ingwer fein hacken.' },
    { text: 'Schweinehackfleisch mit Chinakohl, Frühlingszwiebel, Ingwer, Sojasauce, Shaoxing-Reiswein und Sesamöl kräftig verkneten.' },
    { text: 'Den Teig in 3 Stücke teilen, jedes zu einem Kreis ausrollen, Füllung in die Mitte setzen und oben zu einem Beutel zusammenfalten. Auf Backpapier 10 Minuten ruhen lassen.' },
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen und die Baozi auf Backpapier im gelochten Garbehälter 18 Minuten dämpfen.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 18, note: 'Wasserbehälter füllen, Ebene 2' }],
    },
    { text: 'Abkühlen lassen und in eine Dose legen. Baozi für Do/Fr einfrieren. Auf der Arbeit gekühlt 1 Minute bei 600 W in der Mikrowelle erwärmen, gefroren 2 Minuten, mit einem feuchten Küchenpapier abgedeckt.' },
  ],

  // Reis und Hähnchen sanft auf dem BORA, Ei im CombiSteamer
  'congee-haehnchen': [
    {
      text: 'Jasminreis kurz abspülen, mit Hühnerbrühe und einigen Ingwerscheiben aufkochen und bei kleiner Hitze 28 Minuten köcheln lassen, dabei gelegentlich umrühren.',
      settings: [
        { device: 'bora', mode: 'Kochzone', level: 'Power', note: 'aufkochen' },
        { device: 'bora', mode: 'Kochzone', level: '2', minutes: 28, note: 'köcheln' },
      ],
    },
    {
      text: 'Das Hähnchenschenkelfilet in Streifen schneiden und 12 Minuten im Congee gar ziehen lassen, bis der Reis zerfällt und ein dicker Brei entsteht. Hähnchen herausnehmen und mit zwei Gabeln zerzupfen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '2', minutes: 12, note: 'gar ziehen' }],
    },
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Das Ei 10 Minuten hart dämpfen und kurz in kaltes Wasser legen.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 10, note: 'Wasserbehälter füllen' }],
    },
    { text: 'Congee mit Sojasauce und weißem Pfeffer abschmecken, Hähnchen und Sesamöl unterrühren und ins Glas füllen. Frühlingszwiebel in Ringen separat einpacken, das Ei ungeschält dazulegen.' },
    { text: 'Abkühlen lassen, verschließen und kühlen. Congee für Do/Fr einfrieren. Auf der Arbeit einen Schuss Wasser dazugeben und 3 Minuten bei 600 W in der Mikrowelle erwärmen (nach der Hälfte umrühren), dann Ei pellen und mit der Frühlingszwiebel obendrauf geben.' },
  ],

  // Blätterteig im Combair, Spinat und Zwiebel in der Pfanne
  'boerek-schnecken': [
    {
      text: 'Blattspinat auftauen und sehr gut ausdrücken. Zwiebel fein würfeln und im Olivenöl in einer Pfanne glasig dünsten.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', note: 'Zwiebel glasig' }],
    },
    {
      text: 'Den Combair auf 200 °C Heißluft vorheizen. Spinat, Zwiebel, zerbröselten Feta und das halbe Ei verrühren und mit Muskatnuss, Salz und Pfeffer würzen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 200, note: 'vorheizen' }],
    },
    { text: 'Blätterteig ausrollen, Füllung bis auf einen schmalen Rand verstreichen und von der langen Seite her aufrollen. Die Rolle in 2 Scheiben schneiden und mit der Schnittfläche nach oben auf ein Blech mit Backpapier legen. Das übrige halbe Ei verquirlen und die Schnecken damit bestreichen.' },
    {
      text: 'Das Blech in den Combair schieben und 20 Minuten goldbraun backen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 200, minutes: 20, note: 'Ebene 2' }],
    },
    { text: 'Auf einem Gitter ganz auskühlen lassen und in eine Dose legen. Für Do/Fr einfrieren. Auf der Arbeit gekühlt 40 Sekunden bei 600 W in der Mikrowelle erwärmen, gefroren 1,5 Minuten.' },
  ],

  // Mürbeteig kühlen, vorbacken und backen im Combair
  'quiche-lorraine': [
    { text: 'Weizenmehl, kalte Butterstücke, Salz und 1 EL kaltes Wasser rasch zu einem Mürbeteig verkneten, flach drücken und 30 Minuten kühlen.' },
    {
      text: 'Den Combair auf 180 °C Heißluft vorheizen. Den Teig ausrollen, eine kleine Tarteform damit auskleiden, mehrmals einstechen und 12 Minuten vorbacken.',
      settings: [
        { device: 'combair', mode: 'Heißluft', temp: 180, note: 'vorheizen' },
        { device: 'combair', mode: 'Heißluft', temp: 180, minutes: 12, note: 'vorbacken, Ebene 2' },
      ],
    },
    {
      text: 'Speckwürfel ohne Fett in einer Pfanne knusprig auslassen und auf dem Teigboden verteilen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: 'Speck auslassen' }],
    },
    {
      text: 'Ei, Sahne und Milch verquirlen, mit Muskatnuss, Salz und Pfeffer würzen und über den Speck gießen. Im Combair 25 Minuten backen, bis die Masse gestockt und leicht gebräunt ist.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 180, minutes: 25 }],
    },
    { text: 'Auskühlen lassen, in Stücke schneiden und in eine Dose legen. Für Do/Fr einfrieren. Auf der Arbeit gekühlt 1 Minute bei 600 W in der Mikrowelle erwärmen, gefroren 2,5 Minuten bei 360 W.' },
  ],

  // Kartoffeln auf dem BORA, Muffins im Combair
  'kartoffel-speck-muffins': [
    {
      text: 'Die mehligkochenden Kartoffeln schälen, in Stücke schneiden und in Salzwasser aufkochen, dann 15 Minuten weich garen. Abgießen und kurz ausdampfen lassen.',
      settings: [
        { device: 'bora', mode: 'Kochzone', level: 'Power', note: 'aufkochen' },
        { device: 'bora', mode: 'Kochzone', level: '6', minutes: 15, note: 'weich garen' },
      ],
    },
    {
      text: 'Speckwürfel mit der gewürfelten Zwiebel ohne Fett in einer Pfanne knusprig ausbraten.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: 'knusprig' }],
    },
    {
      text: 'Den Combair auf 180 °C Heißluft vorheizen. Kartoffeln grob zerstampfen, Speck-Zwiebel-Mischung, Ei, geriebenen Bergkäse und Schnittlauch unterrühren und mit Muskatnuss, Salz und Pfeffer würzen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 180, note: 'vorheizen' }],
    },
    {
      text: 'In 3 gefettete Mulden einer Muffinform füllen und im Combair 25 Minuten backen, bis die Ränder goldbraun sind.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 180, minutes: 25 }],
    },
    { text: 'Abkühlen lassen und in eine Dose legen. Für Do/Fr einfrieren. Auf der Arbeit gekühlt 50 Sekunden bei 600 W in der Mikrowelle erwärmen, gefroren 2 Minuten. Dazu passt etwas Gewürzgurke.' },
  ],

  // Reis im CombiSteamer, Braten im Wok-Stil auf dem BORA
  'egg-fried-rice-glas': [
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Jasminreis mit der anderthalbfachen Menge Wasser in einer flachen Schale auf dem gelochten Garbehälter 22 Minuten dämpfen. Ausbreiten und rasch abkühlen lassen, am besten über Nacht gekühlt, dann klebt er nicht.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 22, note: 'Wasserbehälter füllen' }],
    },
    {
      text: 'Erbsen und Möhren TK im Sonnenblumenöl in einer Pfanne kurz anbraten, Kochschinken in Würfeln und den Reis dazugeben und unter Rühren heiß werden lassen. Dabei den Abzug eine Stufe höher stellen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '8', note: 'unter Rühren' }],
    },
    { text: 'Den Reis an den Rand schieben, die Eier in die Mitte schlagen und stocken lassen, dann alles untermischen.' },
    { text: 'Mit Sojasauce, Sesamöl und Pfeffer abschmecken und die Frühlingszwiebel in Ringen unterheben.' },
    { text: 'Rasch abkühlen lassen, ins Glas füllen und sofort kühlen. Für Do/Fr einfrieren. Auf der Arbeit 2,5 Minuten bei 600 W in der Mikrowelle erwärmen (nach der Hälfte umrühren), gefroren 4 Minuten. Reis nicht lange warm stehen lassen.' },
  ],

  // Milchreis auf dem BORA, Kompott daneben
  'milchreis-pflaumen': [
    {
      text: 'Milch mit Zucker, Vanillezucker und Salz aufkochen, den Milchreis einrühren und bei kleiner Hitze 35 Minuten quellen lassen, dabei häufig rühren, damit nichts anbrennt.',
      settings: [
        { device: 'bora', mode: 'Kochzone', level: 'Power', note: 'aufkochen' },
        { device: 'bora', mode: 'Kochzone', level: '2', minutes: 35, note: 'quellen, häufig rühren' },
      ],
    },
    {
      text: 'Backpflaumen halbieren und mit Apfelsaft und Zimtstange 10 Minuten weich köcheln, bis ein dickflüssiges Kompott entsteht.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '3', minutes: 10, note: 'köcheln' }],
    },
    { text: 'Den Milchreis ins Glas füllen, abkühlen lassen und das Kompott darauf geben. Verschließen und kühlen.' },
    { text: 'Auf der Arbeit kalt essen oder 1,5 Minuten bei 600 W in der Mikrowelle erwärmen, vorher einen Schuss Milch einrühren, weil der Reis im Kühlschrank nachquillt.' },
  ],

  'griessbrei-beeren': [
    {
      text: 'Beerenmischung mit Honig in einem kleinen Topf 5 Minuten köcheln, bis ein dickflüssiges Kompott entsteht, und ins Glas füllen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', minutes: 5, note: 'köcheln' }],
    },
    {
      text: 'Milch mit Zucker, Vanillezucker und Salz aufkochen, Hartweizengrieß unter Rühren einrieseln lassen und bei kleiner Hitze 5 Minuten quellen lassen.',
      settings: [
        { device: 'bora', mode: 'Kochzone', level: 'Power', note: 'aufkochen' },
        { device: 'bora', mode: 'Kochzone', level: '2', minutes: 5, note: 'quellen, rühren' },
      ],
    },
    { text: 'Den Brei auf das Kompott geben, abkühlen lassen und verschließen.' },
    { text: 'Auf der Arbeit kalt essen oder 1,5 Minuten bei 600 W in der Mikrowelle erwärmen und mit einem Schuss Milch glatt rühren, denn der Brei zieht im Kühlschrank an.' },
  ],

  'bananenbrot-scheiben': [
    {
      text: 'Den Combair auf 170 °C Heißluft vorheizen. Sehr reife Bananen mit der Gabel zerdrücken und Butter schmelzen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, note: 'vorheizen' }],
    },
    { text: 'Banane mit Ei, flüssiger Butter und Honig verrühren.' },
    { text: 'Weizenvollkornmehl, Haferflocken, Backpulver, Zimt und Salz mischen, zur Bananenmasse geben und kurz unterrühren. Gehackte Walnusskerne unterheben.' },
    {
      text: 'In eine mit Backpapier ausgelegte Kastenform füllen und im Combair 45 Minuten backen, bis ein Holzstäbchen sauber herauskommt.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 170, minutes: 45, note: 'Ebene 2' }],
    },
    { text: 'Auskühlen lassen, in Scheiben schneiden und in eine Dose legen. Die Scheiben für Do/Fr einzeln einfrieren. Auf der Arbeit kalt essen oder 20 Sekunden bei 600 W in der Mikrowelle erwärmen, gefroren 45 Sekunden.' },
  ],

  // Granola im Combair, Joghurt und Beeren nur ins Glas
  'granola-joghurt-beeren': [
    { text: 'Haferflocken, gehackte Mandeln, Kürbiskerne und Zimt mischen.' },
    {
      text: 'Den Combair auf 150 °C Heißluft vorheizen. Honig und Sonnenblumenöl unter die Haferflocken-Mischung rühren, bis alles leicht glänzt, und auf einem Blech mit Backpapier verteilen.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 150, note: 'vorheizen' }],
    },
    {
      text: 'Im Combair 25 Minuten goldbraun backen, nach der Hälfte einmal wenden. Auskühlen lassen, dabei wird das Granola knusprig.',
      settings: [{ device: 'combair', mode: 'Heißluft', temp: 150, minutes: 25, note: 'Ebene 2' }],
    },
    { text: 'Skyr mit den gefrorenen Himbeeren ins Glas füllen. Das Granola getrennt in einem Döschen einpacken (hält mehrere Wochen) und erst auf der Arbeit über den Skyr streuen, sonst weicht es auf.' },
  ],

  // Kartoffeln im CombiSteamer, Küchlein in der Pfanne
  'quarkkeulchen': [
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen. Die geschälten Kartoffeln in Stücken 20 Minuten dämpfen, ausdampfen lassen und zerstampfen. Speisequark in einem Tuch gut abtropfen lassen.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 20, note: 'Wasserbehälter füllen' }],
    },
    { text: 'Kartoffeln mit Speisequark, Ei, Weizenmehl, Zucker, Rosinen, Schale der Zitrone, Zimt und Salz zu einem weichen Teig verrühren.' },
    {
      text: 'Aus dem Teig 3 flache Küchlein formen und im Butterschmalz bei mittlerer Hitze je Seite 4 Minuten goldbraun braten.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: 'je Seite 4 Min.' }],
    },
    { text: 'Auf Küchenpapier abtropfen und abkühlen lassen. In eine Dose legen, den Apfel getrennt einpacken. Für Do/Fr einfrieren. Auf der Arbeit gekühlt 45 Sekunden bei 600 W in der Mikrowelle erwärmen, gefroren 1,5 Minuten, den Apfel frisch in Spalten dazu essen.' },
  ],

  'pfannkuchen-roellchen': [
    { text: 'Weizenmehl, Ei, Milch und Salz glatt verrühren und 10 Minuten quellen lassen.' },
    {
      text: 'Butter in einer beschichteten Pfanne erhitzen und aus dem Teig 3 dünne Pfannkuchen ausbacken. Auskühlen lassen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: 'je Seite ca. 1 Min.' }],
    },
    { text: 'Magerquark mit Honig und Zimt verrühren. Die Pfannkuchen mit Quark und Pflaumenmus bestreichen und fest aufrollen.' },
    { text: 'Die Rollen in Stücke schneiden, in eine Dose legen und kühl stellen. Auf der Arbeit kalt essen oder 30 Sekunden bei 600 W in der Mikrowelle erwärmen, der Quark wird dabei nur lauwarm.' },
  ],

  // ───────────── Wraps und Bagels (morgens in 5 Minuten) ─────────────
  'wrap-ruehrei-schinken': [
    {
      text: 'Eier verquirlen, mit Salz und Pfeffer würzen und in der Butter in einer beschichteten Pfanne bei kleiner Hitze zu lockerem Rührei stocken lassen. Ganz abkühlen lassen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', note: 'Rührei' }],
    },
    { text: 'Kochschinken in Streifen schneiden. Rührei, Schinken und geriebenen Gouda zusammen in eine Dose füllen.' },
    { text: 'Vollkorn-Tortilla und Kopfsalat getrennt einpacken. Der Salat bleibt ungewaschen, damit er knackig bleibt. Morgens Salat waschen, alles in die Tortilla rollen und 45 Sekunden bei 600 W in der Mikrowelle erwärmen.' },
  ],

  'wrap-caesar-haehnchen': [
    {
      text: 'Hähnchenbrustfilet mit Olivenöl, Salz und Pfeffer einreiben. Den Wasserbehälter des CombiSteamers füllen und das Hähnchen 18 Minuten dämpfen. Abkühlen lassen und in Streifen schneiden.',
      settings: [{ device: 'steamer', mode: 'Dämpfen', temp: 100, minutes: 18, note: 'Wasserbehälter füllen, Kern 68–72 °C' }],
    },
    { text: 'Mayonnaise, Joghurt, Zitronensaft, Senf und fein gehackten Knoblauch verrühren, Parmigiano Reggiano fein reiben und unterrühren. Mit Salz und Pfeffer abschmecken.' },
    { text: 'Hähnchen und Dressing getrennt in Dosen packen, Vollkorn-Tortilla und Kopfsalat dazu. Morgens Salat waschen, Dressing auf die Tortilla streichen, Hähnchen und Salat darauf geben und einrollen.' },
  ],

  'wrap-falafel-hummus': [
    { text: 'Die getrockneten Kichererbsen am Vorabend in reichlich Wasser einweichen und abgießen (nicht kochen).' },
    { text: 'Kichererbsen mit Zwiebel, Knoblauch, Petersilie, Koriander, Kreuzkümmel, Salz und Pfeffer fein hacken oder grob pürieren. Weizenmehl und Backpulver unterkneten und die Masse 10 Minuten ruhen lassen.' },
    {
      text: 'Den Combair auf 200 °C Heißluft vorheizen. Aus der Masse 3 Bällchen formen, flach drücken, mit Olivenöl bestreichen und auf einem Blech mit Backpapier im Combair 20 Minuten backen, nach 10 Minuten wenden.',
      settings: [
        { device: 'combair', mode: 'Heißluft', temp: 200, note: 'vorheizen' },
        { device: 'combair', mode: 'Heißluft', temp: 200, minutes: 20, note: 'Ebene 2, nach 10 Min. wenden' },
      ],
    },
    { text: 'Falafel abkühlen lassen und in eine Dose legen. Für Do/Fr einfrieren. Vollkorn-Tortilla, Hummus, Gurke, Tomate und Kopfsalat getrennt einpacken. Gurke und Tomate erst morgens schneiden.' },
  ],

  'bagel-ei-bacon-kaese': [
    {
      text: 'Bacon in einer Pfanne knusprig braten und auf Küchenpapier abtropfen lassen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '5', note: 'knusprig' }],
    },
    {
      text: 'Den Combair auf 180 °C Heißluft vorheizen. Eier verquirlen, mit Salz und Pfeffer würzen, in eine kleine, gefettete Form gießen und im Combair 15 Minuten stocken lassen. Abkühlen lassen und in Stücke in Bagel-Größe schneiden.',
      settings: [
        { device: 'combair', mode: 'Heißluft', temp: 180, note: 'vorheizen' },
        { device: 'combair', mode: 'Heißluft', temp: 180, minutes: 15, note: 'Ebene 2' },
      ],
    },
    { text: 'Ei, Bacon und Käse in eine Dose packen, den Bagel ungeschnitten dazulegen. Morgens den Bagel belegen und 40 Sekunden bei 600 W in der Mikrowelle erwärmen.' },
  ],

  'bagel-erdnuss-banane': [
    { text: 'Bagels aufschneiden und einzeln in Gefrierbeutel legen. Für Mo/Di im Kühlschrank lassen, den Rest einfrieren.' },
    { text: 'Erdnussmus mit Honig und einer Prise Zimt glatt rühren und in ein Döschen füllen.' },
    { text: 'Die Banane ganz lassen. Morgens die Bagelhälften 20 Sekunden bei 600 W in der Mikrowelle erwärmen, mit der Erdnussmus-Mischung bestreichen und mit Bananenscheiben belegen.' },
  ],

  'wrap-apfel-zimt-quark': [
    { text: 'Magerquark mit Honig, Zimt und Rosinen verrühren und in ein Döschen füllen.' },
    {
      text: 'Walnusskerne grob hacken und ohne Fett in einer Pfanne leicht rösten. Abkühlen lassen und separat einpacken.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', minutes: 3, note: 'trocken rösten' }],
    },
    { text: 'Vollkorn-Tortilla und den ganzen Apfel dazu einpacken. Morgens den Apfel grob reiben, die Tortilla mit dem Quark bestreichen, Apfel und Walnüsse darauf geben und einrollen.' },
  ],

  'bagel-frischkaese-birne': [
    { text: 'Bagels aufschneiden und einzeln in Gefrierbeutel legen. Für Mo/Di im Kühlschrank lassen, den Rest einfrieren.' },
    { text: 'Frischkäse mit Honig und einer Prise Zimt cremig rühren und in ein Döschen füllen. Walnusskerne hacken und in ein zweites Döschen geben.' },
    { text: 'Die Birne ganz lassen. Morgens die Bagelhälften 20 Sekunden bei 600 W in der Mikrowelle erwärmen, mit dem Frischkäse bestreichen, Birnenscheiben und Walnüsse darauf legen.' },
  ],

  'wrap-skyr-heidelbeer': [
    {
      text: 'Haferflocken mit der Hälfte des Honigs in einer Pfanne ohne Fett goldbraun rösten. Abkühlen lassen und in ein Döschen füllen.',
      settings: [{ device: 'bora', mode: 'Kochzone', level: '4', minutes: 4, note: 'trocken rösten' }],
    },
    { text: 'Skyr mit dem übrigen Honig verrühren und in ein Döschen füllen. Heidelbeeren aus dem Gefrierfach in ein drittes Döschen geben, sie tauen bis zum Morgen an.' },
    { text: 'Vollkorn-Tortilla dazu einpacken. Morgens die Heidelbeeren 30 Sekunden bei 600 W in der Mikrowelle erwärmen, Skyr auf die Tortilla streichen, Beeren und Hafercrunch darauf geben und einrollen.' },
  ],
}
