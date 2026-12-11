import { b } from './define'

/**
 * Meal-Prep-Frühstücke – Mengen für 1 Portion.
 * fridgeDays = Tage haltbar im Kühlschrank ab Zubereitung (am Prep-Sonntag).
 */
export const breakfasts = [
  // ───────────── Süß & kalt ─────────────
  b('oats-apfel-zimt', 'Overnight Oats Apfel-Zimt', 'suess', 5, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Skyr | 100 ml Milch | 10 g Chiasamen | 0.5 Stk Apfel | 1 TL Zimt gemahlen',
    [
      'Haferflocken, Chiasamen und Zimt ins Glas geben.',
      'Skyr und Milch dazu und gründlich verrühren, bis keine trockenen Flocken mehr zu sehen sind.',
      'Apfel erst morgens frisch reiben oder würfeln, so bleibt er knackig. Alternativ am Prep-Tag würfeln und mit etwas Zitronensaft beträufeln.',
      'Deckel drauf und in den Kühlschrank.',
    ],
    'Umrühren, Apfel drüber, kalt essen. Ist es zu fest, einen Schuss Milch dazugeben.', 'overnight oats apple cinnamon'),

  b('oats-beeren', 'Overnight Oats Beeren-Skyr', 'suess', 5, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Skyr | 100 ml Milch | 10 g Chiasamen | 100 g Beerenmischung TK | 1 TL Honig',
    [
      'Haferflocken, Chiasamen, Skyr, Milch und Honig im Glas verrühren.',
      'Gefrorene Beeren obenauf geben. Sie tauen über Nacht auf und färben die Oats.',
      'Verschließen und kühl stellen.',
    ],
    'Einmal durchrühren und kalt genießen.', 'overnight oats berries'),

  b('oats-schoko-banane', 'Overnight Oats Schoko-Banane', 'suess', 5, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Skyr | 100 ml Milch | 10 g Chiasamen | 1 EL Backkakao | 0.5 Stk Banane',
    [
      'Haferflocken, Chiasamen und Backkakao im Glas mischen.',
      'Skyr und Milch einrühren, bis eine glatte Schoko-Masse entsteht.',
      'Banane erst morgens in Scheiben schneiden. Sie wird sonst braun.',
      'Verschließen und kühl stellen.',
    ],
    'Banane in Scheiben obendrauf und umrühren.', 'chocolate overnight oats'),

  b('oats-karottenkuchen', 'Overnight Oats Karottenkuchen', 'suess', 10, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Skyr | 100 ml Milch | 10 g Chiasamen | 0.5 Stk Möhre | 10 g Walnusskerne | 10 g Rosinen | 1 TL Zimt gemahlen',
    [
      'Möhre fein reiben.',
      'Mit Haferflocken, Chiasamen, Rosinen, Zimt, Skyr und Milch im Glas verrühren.',
      'Walnüsse grob hacken und separat in ein kleines Döschen geben, damit sie knackig bleiben.',
      'Kühl stellen.',
    ],
    'Walnüsse drüberstreuen. Schmeckt wie Karottenkuchen.', 'carrot cake overnight oats'),

  b('oats-erdnuss-apfel', 'Overnight Oats Erdnuss-Apfel', 'suess', 5, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Skyr | 100 ml Milch | 10 g Chiasamen | 10 g Erdnussmus | 0.5 Stk Apfel',
    [
      'Erdnussmus mit der Milch glatt rühren.',
      'Haferflocken, Chiasamen und Skyr dazugeben und gut verrühren.',
      'Verschließen und kühl stellen.',
    ],
    'Apfel frisch würfeln und unterheben.', 'peanut butter overnight oats'),

  b('oats-mango-kokos', 'Overnight Oats Mango-Kokos', 'suess', 5, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Skyr | 80 ml Milch | 10 g Chiasamen | 100 g Mango TK | 5 g Kokosraspeln',
    [
      'Haferflocken, Chiasamen, Skyr und Milch im Glas verrühren.',
      'Gefrorene Mangowürfel und Kokosraspeln obenauf geben.',
      'Verschließen und kühl stellen.',
    ],
    'Durchrühren und kalt essen.', 'mango overnight oats'),

  b('oats-himbeer-cheesecake', 'Overnight Oats Himbeer-Cheesecake', 'suess', 5, 3, false, 'Glas',
    '40 g Haferflocken | 150 g Magerquark | 100 ml Milch | 10 g Chiasamen | 100 g Himbeeren TK | 1 TL Honig | 1 Prise Zimt gemahlen',
    [
      'Magerquark mit Milch und Honig cremig rühren.',
      'Haferflocken und Chiasamen unterrühren und ins Glas füllen.',
      'Gefrorene Himbeeren obenauf geben.',
      'Verschließen und kühl stellen.',
    ],
    'Durchrühren. Schmeckt wie Käsekuchen mit Himbeeren.', 'raspberry overnight oats'),

  b('chia-beeren', 'Chia-Pudding mit Beeren und Skyr', 'suess', 5, 5, false, 'Glas',
    '25 g Chiasamen | 200 ml Milch | 150 g Skyr | 100 g Beerenmischung TK | 1 TL Honig',
    [
      'Chiasamen mit Milch und Honig verrühren, 10 Minuten quellen lassen und nochmals kräftig umrühren, damit nichts klumpt.',
      'Skyr in das Glas schichten, Chia-Pudding darauf geben.',
      'Gefrorene Beeren obenauf geben.',
      'Verschließen. Hält bis zu 5 Tage im Kühlschrank.',
    ],
    'Durchrühren und kalt genießen.', 'chia pudding berries'),

  b('chia-mango', 'Chia-Pudding Mango-Vanille', 'suess', 5, 5, false, 'Glas',
    '25 g Chiasamen | 200 ml Milch | 150 g Skyr | 100 g Mango TK | 1 TL Honig',
    [
      'Chiasamen mit Milch und Honig verrühren, 10 Minuten quellen lassen und nochmals umrühren.',
      'Skyr und Chia-Pudding ins Glas schichten.',
      'Gefrorene Mango obenauf geben.',
      'Verschließen. Hält bis zu 5 Tage im Kühlschrank.',
    ],
    'Durchrühren und kalt genießen.', 'mango chia pudding'),

  b('chia-schoko', 'Schoko-Chia-Pudding mit Banane', 'suess', 5, 4, false, 'Glas',
    '25 g Chiasamen | 200 ml Milch | 150 g Skyr | 1 EL Backkakao | 0.5 Stk Banane | 1 TL Honig',
    [
      'Backkakao mit etwas Milch glatt rühren, dann restliche Milch, Honig und Chiasamen einrühren.',
      'Nach 10 Minuten nochmals umrühren und mit dem Skyr ins Glas schichten.',
      'Verschließen und kühl stellen.',
    ],
    'Banane frisch in Scheiben dazu.', 'chocolate chia pudding'),

  b('quark-bowl-apfel', 'Quark-Bowl Apfel-Zimt mit Hafercrunch', 'suess', 10, 3, false, 'Dose',
    '200 g Magerquark | 1 Stk Apfel | 20 g Haferflocken | 5 g Walnusskerne | 10 g Leinsamen geschrotet | 1 TL Honig | 1 TL Zimt gemahlen',
    [
      'Haferflocken und gehackte Walnüsse ohne Fett in einer Pfanne goldbraun rösten, mit Zimt und Honig mischen und abkühlen lassen. Separat in ein Döschen füllen.',
      'Quark mit Leinsamen und einem Schuss Wasser cremig rühren und in die Dose füllen.',
      'Kühl stellen.',
    ],
    'Apfel frisch würfeln, Crunch drüber.', 'quark apple bowl'),

  b('skyr-birne', 'Skyr-Bowl Birne mit Leinsamen', 'suess', 5, 3, false, 'Dose',
    '200 g Skyr | 1 Stk Birne | 15 g Leinsamen geschrotet | 20 g Haferflocken | 1 Prise Zimt gemahlen',
    [
      'Skyr mit Leinsamen, Haferflocken und Zimt verrühren.',
      'In die Dose füllen, die Birne bleibt ganz (sie wird sonst braun).',
      'Kühl stellen. Die Flocken werden über Nacht schön weich.',
    ],
    'Birne frisch würfeln und unterheben.', 'skyr pear'),

  b('bircher', 'Bircher-Müsli', 'suess', 10, 3, false, 'Glas',
    '35 g Haferflocken | 150 g Skyr | 80 ml Milch | 1 Stk Apfel | 5 g Haselnusskerne | 10 g Leinsamen geschrotet | 0.25 Stk Zitrone',
    [
      'Haferflocken mit Milch und Leinsamen 10 Minuten einweichen.',
      'Apfel grob reiben, sofort mit Zitronensaft mischen und mit Skyr unter die Flocken heben.',
      'Gehackte Haselnüsse separat einpacken.',
      'Ins Glas füllen und kühl stellen.',
    ],
    'Nüsse drüber und kalt essen.', 'bircher muesli'),

  // ───────────── Herzhaft ─────────────
  b('eiermuffins-spinat-feta', 'Eiermuffins Spinat-Feta mit Vollkornbrot', 'herzhaft', 35, 4, true, 'Dose',
    '3 Stk Ei | 40 g Hüttenkäse | 100 g Blattspinat TK | 20 g Feta | 0.25 Stk Paprika rot | 1 Scheibe Vollkornbrot | 1 Stk Möhre | Salz | Pfeffer',
    [
      'Ofen auf 180 °C vorheizen, Muffinform fetten oder Silikonförmchen nehmen.',
      'Spinat auftauen und gut ausdrücken. Paprika klein würfeln.',
      'Eier und Hüttenkäse verquirlen, salzen und pfeffern. Spinat, Paprika und zerbröselten Feta unterrühren.',
      'In 3 Mulden pro Portion füllen und 20 Minuten backen, bis sie gestockt sind. Abkühlen lassen.',
      'Möhre in Sticks schneiden. Muffins, Möhrensticks und Brot zusammen in eine Dose packen.',
    ],
    'Kalt essen oder 40 Sekunden in die Mikrowelle. Dazu Brot und Möhrensticks.', 'egg muffins spinach'),

  b('eiermuffins-schinken', 'Eiermuffins Schinken-Paprika mit Vollkornbrot', 'herzhaft', 35, 4, true, 'Dose',
    '3 Stk Ei | 40 g Kochschinken | 0.5 Stk Paprika rot | 1 Stk Frühlingszwiebel | 15 g Gouda gerieben | 1 Scheibe Vollkornbrot | 1 Stk Möhre | Salz | Pfeffer',
    [
      'Ofen auf 180 °C vorheizen, Muffinform vorbereiten.',
      'Schinken, Paprika und Frühlingszwiebel klein schneiden.',
      'Eier verquirlen, würzen und mit Schinken und Gemüse mischen. In 3 Mulden pro Portion füllen und mit Käse bestreuen.',
      '20 Minuten backen und abkühlen lassen.',
      'Möhre in Sticks schneiden und mit Muffins und Brot in eine Dose packen.',
    ],
    'Kalt oder kurz in der Mikrowelle aufwärmen.', 'egg muffins ham'),

  b('burrito', 'Frühstücks-Burrito mit Ei und Bohnen', 'herzhaft', 30, 4, true, 'Alufolie/Dose',
    '1 Stk Vollkorn-Tortilla | 2 Stk Ei | 60 g Kidneybohnen | 0.25 Stk Paprika rot | 15 g Gouda gerieben | 2 EL Passierte Tomaten | 1 Prise Paprikapulver edelsüß | Salz | Pfeffer',
    [
      'Paprika würfeln und in einer beschichteten Pfanne kurz anbraten.',
      'Eier verquirlen, würzen, dazugeben und zu Rührei stocken lassen.',
      'Bohnen abspülen und mit passierten Tomaten und Paprikapulver kurz erwärmen.',
      'Tortilla mit Rührei, Bohnen und Käse füllen, die Seiten einklappen und fest aufrollen.',
      'Abkühlen lassen und in Backpapier und Alufolie wickeln. Für Do/Fr einfrieren.',
    ],
    'Folie ab, in Backpapier 1,5–2 Minuten in die Mikrowelle (gefroren 3 Minuten).', 'breakfast burrito'),

  b('wrap-haehnchen', 'Vollkorn-Wrap mit Hähnchen und Hummus', 'herzhaft', 25, 3, false, 'Dose',
    '1 Stk Vollkorn-Tortilla | 90 g Hähnchenbrustfilet | 30 g Hummus | 30 g Kopfsalat | 0.25 Stk Salatgurke | 0.25 Stk Paprika rot | 1 Stk Möhre | 0.5 TL Paprikapulver edelsüß | Salz | Pfeffer',
    [
      'Hähnchen mit Paprikapulver, Salz und Pfeffer würzen und in einer beschichteten Pfanne 5–6 Minuten je Seite durchbraten. Abkühlen lassen und in Streifen schneiden.',
      'Gemüse in Streifen schneiden, die Möhre als Sticks.',
      'Hummus und Salat in den Wrap geben. Am besten getrennt einpacken und erst auf der Arbeit füllen, dann weicht nichts durch.',
    ],
    'Wrap mit Hummus bestreichen, Hähnchen und Gemüse rein, aufrollen. Möhrensticks dazu.', 'chicken wrap hummus'),

  b('huettenkaese-glas', 'Hüttenkäse-Glas mit Gemüse und Knäckebrot', 'herzhaft', 10, 3, false, 'Glas',
    '200 g Hüttenkäse | 100 g Kirschtomaten | 0.25 Stk Salatgurke | 0.5 Stk Paprika rot | 0.25 Bund Schnittlauch | 15 g Leinsamen geschrotet | 2 Scheibe Vollkorn-Knäckebrot | Salz | Pfeffer',
    [
      'Gemüse klein würfeln, Schnittlauch fein schneiden.',
      'Hüttenkäse mit Schnittlauch, Leinsamen, Salz und Pfeffer verrühren.',
      'Gemüse unten ins Glas, Hüttenkäse darüber. Knäckebrot separat einpacken.',
    ],
    'Umrühren und mit dem Knäckebrot essen.', 'cottage cheese vegetables'),

  b('brot-box', 'Vollkornbrot-Box mit Ei, Hüttenkäse und Rohkost', 'herzhaft', 15, 3, false, 'Dose',
    '1 Scheibe Vollkornbrot | 2 Stk Ei | 100 g Hüttenkäse | 1 Stk Möhre | 0.5 Stk Paprika rot | 0.25 Stk Salatgurke | Salz | Pfeffer',
    [
      'Eier 9 Minuten hart kochen, abschrecken und ungeschält kühl lagern.',
      'Möhre, Paprika und Gurke in Sticks schneiden.',
      'Hüttenkäse würzen und mit Rohkost und Brot in eine Dose packen.',
    ],
    'Ei pellen, Brot mit Hüttenkäse bestreichen, Rohkost dazu.', 'boiled egg vegetables lunchbox'),

  b('frittata-stuecke', 'Gemüse-Frittata vom Blech mit Vollkornbrot', 'herzhaft', 35, 4, true, 'Dose',
    '3 Stk Ei | 1 Stk Zucchini | 0.5 Stk Paprika rot | 30 g Feta | 0.25 Stk Zwiebel | 1 Scheibe Vollkornbrot | Salz | Pfeffer',
    [
      'Ofen auf 180 °C vorheizen, eine kleine Auflaufform mit Backpapier auslegen.',
      'Zucchini, Paprika und Zwiebel würfeln und auf dem Blech verteilen.',
      'Eier verquirlen, würzen und darüber gießen. Feta darüber bröseln.',
      '25 Minuten backen, abkühlen lassen und in Portionsstücke schneiden.',
    ],
    'Kalt oder 1 Minute in der Mikrowelle aufwärmen, dazu das Brot.', 'vegetable frittata'),

  b('linsen-ei-salat', 'Herzhafter Linsensalat mit Ei und Feta', 'herzhaft', 30, 4, false, 'Glas',
    '50 g Tellerlinsen | 1 Stk Ei | 30 g Feta | 100 g Kirschtomaten | 0.25 Stk Salatgurke | 0.25 Bund Petersilie | 1 TL Olivenöl | 1 TL Weißweinessig | 0.5 TL Senf mittelscharf | Salz | Pfeffer',
    [
      'Linsen ca. 20 Minuten bissfest kochen, abgießen und abkühlen lassen.',
      'Ei 9 Minuten hart kochen.',
      'Öl, Essig und Senf verrühren, mit Linsen, Tomaten, Gurke und Petersilie mischen.',
      'Ins Glas füllen und Feta darüber bröseln. Ei ungeschält dazulegen.',
    ],
    'Ei pellen, halbieren, dazu essen. Herzhaft und hält lange satt.', 'lentil salad egg feta'),

  // ───────────── Warm (Mikrowelle) ─────────────
  b('baked-oats-blaubeer', 'Baked Oats Blaubeere im Glas', 'warm', 35, 4, true, 'Glas (ofenfest)',
    '40 g Haferflocken | 1 Stk Ei | 100 g Skyr | 50 ml Milch | 0.5 Stk Banane | 80 g Heidelbeeren TK | 10 g Chiasamen | 0.5 TL Backpulver',
    [
      'Ofen auf 180 °C vorheizen.',
      'Banane zerdrücken und mit Ei, Skyr, Milch, Haferflocken, Chiasamen und Backpulver verrühren.',
      'In ofenfeste Gläser oder Förmchen füllen und Heidelbeeren hineindrücken.',
      '25 Minuten backen, abkühlen lassen und verschließen. Portionen für Do/Fr einfrieren.',
    ],
    '1 Minute in der Mikrowelle erwärmen. Schmeckt wie warmer Kuchen.', 'baked oats blueberry'),

  b('baked-oats-apfel', 'Baked Oats Apfel-Zimt im Glas', 'warm', 35, 4, true, 'Glas (ofenfest)',
    '40 g Haferflocken | 1 Stk Ei | 100 g Skyr | 50 ml Milch | 1 Stk Apfel | 10 g Leinsamen geschrotet | 1 TL Zimt gemahlen | 0.5 TL Backpulver',
    [
      'Ofen auf 180 °C vorheizen. Den halben Apfel reiben, die andere Hälfte würfeln.',
      'Geriebenen Apfel mit Ei, Skyr, Milch, Haferflocken, Leinsamen, Zimt und Backpulver verrühren.',
      'In ofenfeste Gläser füllen und die Apfelwürfel obenauf verteilen.',
      '25 Minuten backen, abkühlen lassen und verschließen.',
    ],
    '1 Minute in der Mikrowelle erwärmen.', 'baked oats apple'),

  b('porridge-glas', 'Porridge zum Aufwärmen', 'warm', 10, 4, false, 'Glas',
    '40 g Haferflocken | 200 ml Milch | 100 g Skyr | 10 g Leinsamen geschrotet | 1 Stk Apfel | 1 TL Zimt gemahlen',
    [
      'Haferflocken, Leinsamen und Zimt trocken ins Glas geben (hält ewig).',
      'Skyr in ein kleines Döschen, den Apfel ganz lassen.',
      'Milch auf der Arbeit aus dem Kühlschrank nehmen oder im Fläschchen mitnehmen.',
    ],
    'Milch zu den Flocken, 2 Minuten in die Mikrowelle (zwischendurch umrühren), dann Skyr und gewürfelten Apfel unterrühren.', 'porridge apple'),

  b('savory-oats', 'Herzhafter Haferbrei mit Spinat und Ei', 'warm', 15, 3, false, 'Glas',
    '40 g Haferflocken | 200 ml Gemüsebrühe | 150 g Blattspinat TK | 10 g Leinsamen geschrotet | 1 Stk Ei | 100 g Hüttenkäse | Pfeffer',
    [
      'Ei 9 Minuten hart kochen.',
      'Haferflocken in der Brühe mit Spinat und Leinsamen 3 Minuten köcheln, Hüttenkäse unterrühren und pfeffern.',
      'Ins Glas füllen, Ei ungeschält dazu.',
    ],
    '1,5 Minuten in der Mikrowelle erwärmen, Ei pellen und in Scheiben drauf.', 'savory oatmeal egg spinach'),

  b('shakshuka-glas', 'Shakshuka mit Kichererbsen im Glas', 'warm', 30, 3, false, 'Glas',
    '3 Stk Ei | 150 g Gehackte Tomaten | 0.5 Stk Paprika rot | 0.25 Stk Zwiebel | 80 g Kichererbsen | 20 g Feta | 0.5 TL Paprikapulver edelsüß | 1 Prise Kreuzkümmel | 1 TL Olivenöl | Salz | Pfeffer',
    [
      'Zwiebel und Paprika im Öl andünsten, Gewürze kurz mitrösten.',
      'Tomaten und abgespülte Kichererbsen zugeben und 10 Minuten einkochen.',
      'Eier verquirlen, in die Sauce rühren und unter Rühren stocken lassen.',
      'In Gläser füllen und Feta darüber bröseln.',
    ],
    '1,5 Minuten in der Mikrowelle erwärmen.', 'shakshuka'),

  b('quarkauflauf', 'Apfel-Quark-Auflauf (ohne Zucker)', 'warm', 40, 4, true, 'Dose',
    '200 g Magerquark | 1 Stk Ei | 25 g Haferflocken | 0.5 Stk Apfel | 10 g Leinsamen geschrotet | 1 TL Zimt gemahlen | 0.5 TL Backpulver',
    [
      'Ofen auf 180 °C vorheizen.',
      'Quark, Ei, Haferflocken, Leinsamen, Zimt und Backpulver verrühren.',
      'In eine kleine Form füllen, Apfelscheiben obenauf legen.',
      '30 Minuten backen, abkühlen lassen und in Portionsstücke schneiden.',
    ],
    'Kalt oder 1 Minute in der Mikrowelle erwärmen.', 'quark casserole apple'),

  // ───────────── Weitere Meal-Prep-Frühstücke (süß 6, herzhaft 6) ─────────────
  // Herzhaft
  b('baozi-schwein', 'Baozi mit Schweinefleisch und Ingwer (3 Stück)', 'herzhaft', 90, 4, true, 'Dose',
    '90 g Weizenmehl | 2 g Trockenhefe | 50 ml Milch | 1 TL Zucker | 80 g Schweinehackfleisch | 40 g Chinakohl | 1 Stk Frühlingszwiebel | 5 g Ingwer | 1 EL Sojasauce | 1 TL Shaoxing-Reiswein | 1 TL Sesamöl | 1 Prise Salz',
    [
      'Mehl, Trockenhefe, Zucker, Salz und Milch zu einem glatten, weichen Teig kneten. Zugedeckt gehen lassen, bis er sich verdoppelt hat (ca. 45 Minuten).',
      'Chinakohl fein hacken, mit Salz mischen, kurz stehen lassen und kräftig ausdrücken. Frühlingszwiebel und Ingwer fein hacken.',
      'Hackfleisch mit Chinakohl, Frühlingszwiebel, Ingwer, Sojasauce, Reiswein und Sesamöl kräftig verkneten.',
      'Teig in 3 Stücke teilen, jedes zu einem Kreis ausrollen, Füllung in die Mitte setzen und oben zu einem Beutel zusammenfalten.',
      'Auf Backpapier 10 Minuten ruhen lassen und über Dampf 18 Minuten garen.',
      'Abkühlen lassen und in eine Dose legen. Für Do/Fr einfrieren.',
    ],
    'Gekühlt 1 Minute bei 600 W in der Mikrowelle, gefroren 2 Minuten (dazu ein feuchtes Küchenpapier drüberlegen, damit der Teig weich bleibt).', 'baozi pork steamed buns'),

  b('congee-haehnchen', 'Congee mit Hähnchen und Ingwer', 'warm', 60, 4, true, 'Glas',
    '50 g Jasminreis | 350 ml Hühnerbrühe flüssig | 100 g Hähnchenschenkelfilet | 10 g Ingwer | 1 Stk Frühlingszwiebel | 1 Stk Ei | 1 EL Sojasauce | 1 TL Sesamöl | 1 Prise Pfeffer weiß',
    [
      'Reis kurz abspülen. Mit Brühe und Ingwerscheiben aufkochen und bei kleiner Hitze 40 Minuten köcheln lassen, dabei gelegentlich umrühren, bis der Reis zerfällt und ein dicker Brei entsteht.',
      'Hähnchen in Streifen schneiden, in den letzten 12 Minuten im Congee gar ziehen lassen, herausnehmen und mit zwei Gabeln zerzupfen.',
      'Ei 10 Minuten hart kochen.',
      'Congee mit Sojasauce und weißem Pfeffer abschmecken, Hähnchen und Sesamöl unterrühren und ins Glas füllen. Frühlingszwiebel in Ringen separat einpacken.',
      'Ei ungeschält dazulegen. Abkühlen lassen, verschließen und kühlen. Für Do/Fr einfrieren.',
    ],
    'Einen Schuss Wasser dazu, 3 Minuten bei 600 W in der Mikrowelle erwärmen (nach der Hälfte umrühren), Ei pellen, halbieren und mit der Frühlingszwiebel obendrauf geben. Der Brei wird kalt fest und zieht beim Erwärmen wieder an.', 'congee chicken ginger'),

  b('boerek-schnecken', 'Börek-Schnecken mit Spinat und Feta (2 Stück)', 'herzhaft', 50, 4, true, 'Dose',
    '70 g Blätterteig | 80 g Blattspinat TK | 40 g Feta | 0.5 Stk Ei | 0.25 Stk Zwiebel | 1 TL Olivenöl | 1 Prise Muskatnuss | Salz | Pfeffer',
    [
      'Spinat auftauen und sehr gut ausdrücken. Zwiebel fein würfeln und im Öl glasig dünsten.',
      'Spinat, Zwiebel, zerbröselten Feta und die Hälfte des Eis verrühren, mit Muskat, Salz und Pfeffer würzen.',
      'Blätterteig ausrollen, Füllung bis auf einen schmalen Rand verstreichen und von der langen Seite her aufrollen. Rolle in 2 Scheiben schneiden und mit der Schnittfläche nach oben auf ein Blech mit Backpapier legen.',
      'Mit dem übrigen Ei bestreichen und 20 Minuten goldbraun backen.',
      'Auf einem Gitter ganz auskühlen lassen, in eine Dose legen. Für Do/Fr einfrieren.',
    ],
    'Gekühlt 40 Sekunden bei 600 W in der Mikrowelle, gefroren 1,5 Minuten. Der Teig ist danach weicher als frisch gebacken, schmeckt aber gut.', 'spinach feta pastry rolls'),

  b('quiche-lorraine', 'Quiche Lorraine (1 Stück)', 'herzhaft', 75, 4, true, 'Dose',
    '60 g Weizenmehl | 30 g Butter | 40 g Speckwürfel | 1 Stk Ei | 60 ml Sahne | 40 ml Milch | 1 Prise Muskatnuss | Salz | Pfeffer',
    [
      'Mehl, kalte Butterstücke, Salz und 1 EL kaltes Wasser rasch zu einem Mürbeteig verkneten, flach drücken und 30 Minuten kühlen.',
      'Teig ausrollen, eine kleine Tarteform damit auskleiden, mehrmals einstechen und 12 Minuten vorbacken.',
      'Speck ohne Fett knusprig auslassen und auf dem Teigboden verteilen.',
      'Ei, Sahne und Milch verquirlen, mit Muskat, Salz und Pfeffer würzen und darüber gießen. 25 Minuten backen, bis die Masse gestockt und leicht gebräunt ist.',
      'Auskühlen lassen, in Stücke schneiden und in eine Dose legen. Für Do/Fr einfrieren.',
    ],
    'Gekühlt 1 Minute bei 600 W in der Mikrowelle, gefroren 2,5 Minuten bei 360 W. Kalt schmeckt sie auch.', 'quiche lorraine slice'),

  b('kartoffel-speck-muffins', 'Kartoffel-Speck-Muffins mit Schnittlauch (3 Stück)', 'herzhaft', 55, 4, true, 'Dose',
    '200 g Kartoffeln mehligkochend | 30 g Speckwürfel | 1 Stk Ei | 20 g Bergkäse | 0.25 Stk Zwiebel | 0.25 Bund Schnittlauch | 1 Prise Muskatnuss | Salz | Pfeffer',
    [
      'Kartoffeln schälen, in Stücke schneiden und weich garen, abgießen und kurz ausdampfen lassen.',
      'Speck mit der gewürfelten Zwiebel ohne Fett in der Pfanne knusprig ausbraten.',
      'Kartoffeln grob zerstampfen, Speck-Zwiebel-Mischung, Ei, geriebenen Bergkäse und Schnittlauch unterrühren. Mit Muskat, Salz und Pfeffer würzen.',
      'In 3 gefettete Mulden einer Muffinform füllen und 25 Minuten backen, bis die Ränder goldbraun sind.',
      'Abkühlen lassen und in eine Dose legen. Für Do/Fr einfrieren.',
    ],
    'Gekühlt 50 Sekunden bei 600 W in der Mikrowelle, gefroren 2 Minuten. Dazu passt etwas Gewürzgurke.', 'potato bacon muffins'),

  b('egg-fried-rice-glas', 'Egg Fried Rice mit Erbsen und Schinken', 'warm', 30, 3, true, 'Glas',
    '70 g Jasminreis | 2 Stk Ei | 60 g Erbsen und Möhren TK | 30 g Kochschinken | 1 Stk Frühlingszwiebel | 1 EL Sojasauce | 1 TL Sesamöl | 1 TL Sonnenblumenöl | Pfeffer',
    [
      'Reis nach Packungsangabe garen, in einer flachen Schale ausbreiten und rasch abkühlen lassen (am besten über Nacht gekühlt, dann klebt er nicht).',
      'Erbsen und Möhren im Sonnenblumenöl kurz anbraten, Schinkenwürfel und Reis dazugeben und unter Rühren heiß werden lassen.',
      'Reis an den Rand schieben, Eier in die Mitte schlagen und stocken lassen, dann alles untermischen.',
      'Mit Sojasauce, Sesamöl und Pfeffer abschmecken, Frühlingszwiebelringe unterheben.',
      'Rasch abkühlen lassen, ins Glas füllen und sofort kühlen. Für Do/Fr einfrieren.',
    ],
    '2,5 Minuten bei 600 W in der Mikrowelle (nach der Hälfte umrühren), gefroren 4 Minuten. Reis ist empfindlich: nicht lange warm stehen lassen.', 'egg fried rice'),

  // Süß
  b('milchreis-pflaumen', 'Milchreis mit Pflaumenkompott', 'warm', 50, 4, false, 'Glas',
    '60 g Milchreis | 300 ml Milch | 10 g Zucker | 0.5 Pck Vanillezucker | 1 Prise Salz | 40 g Backpflaumen | 50 ml Apfelsaft | 1 Stk Zimtstange',
    [
      'Milch mit Zucker, Vanillezucker und Salz aufkochen, Reis einrühren und bei kleiner Hitze 35 Minuten quellen lassen, dabei häufig rühren, damit nichts anbrennt.',
      'Backpflaumen halbieren und mit Apfelsaft und Zimtstange 10 Minuten weich köcheln, bis ein dickflüssiges Kompott entsteht.',
      'Milchreis ins Glas füllen, abkühlen lassen und das Kompott darauf geben.',
      'Verschließen und kühlen.',
    ],
    'Kalt essen oder 1,5 Minuten bei 600 W in der Mikrowelle, vorher einen Schuss Milch einrühren, weil der Reis im Kühlschrank nachquillt.', 'rice pudding plum compote'),

  b('griessbrei-beeren', 'Grießbrei mit Beerenkompott', 'warm', 25, 4, false, 'Glas',
    '40 g Hartweizengrieß | 250 ml Milch | 10 g Zucker | 0.5 Pck Vanillezucker | 1 Prise Salz | 100 g Beerenmischung TK | 1 TL Honig',
    [
      'Beeren mit Honig in einem kleinen Topf 5 Minuten köcheln, bis ein dickflüssiges Kompott entsteht. Ins Glas füllen.',
      'Milch mit Zucker, Vanillezucker und Salz aufkochen, Grieß unter Rühren einrieseln lassen und bei kleiner Hitze 5 Minuten quellen lassen.',
      'Den Brei auf das Kompott geben, abkühlen lassen und verschließen.',
    ],
    'Kalt essen oder 1,5 Minuten bei 600 W in der Mikrowelle (mit einem Schuss Milch glatt rühren, der Brei zieht im Kühlschrank an).', 'semolina pudding berries'),

  b('bananenbrot-scheiben', 'Bananenbrot mit Walnüssen (3 Scheiben)', 'suess', 65, 4, true, 'Dose',
    '1 Stk Banane | 0.5 Stk Ei | 50 g Weizenvollkornmehl | 20 g Haferflocken | 10 g Walnusskerne | 15 g Butter | 1 EL Honig | 0.5 TL Backpulver | 0.5 TL Zimt gemahlen | 1 Prise Salz',
    [
      'Sehr reife Bananen mit der Gabel zerdrücken. Butter schmelzen.',
      'Banane mit Ei, flüssiger Butter und Honig verrühren.',
      'Mehl, Haferflocken, Backpulver, Zimt und Salz mischen, zur Bananenmasse geben und kurz unterrühren. Gehackte Walnüsse unterheben.',
      'In eine mit Backpapier ausgelegte Kastenform füllen und 45 Minuten backen, bis ein Holzstäbchen sauber herauskommt.',
      'Auskühlen lassen, in Scheiben schneiden. Die Scheiben für Do/Fr einzeln einfrieren.',
    ],
    'Kalt oder 20 Sekunden bei 600 W in der Mikrowelle (gefroren 45 Sekunden). Passt gut mit etwas Skyr.', 'banana bread slices'),

  b('granola-joghurt-beeren', 'Skyr mit selbstgemachtem Granola und Himbeeren', 'suess', 40, 5, false, 'Glas',
    '40 g Haferflocken | 10 g Mandeln | 1 EL Kürbiskerne | 1 EL Honig | 1 TL Sonnenblumenöl | 1 TL Zimt gemahlen | 200 g Skyr | 100 g Himbeeren TK',
    [
      'Haferflocken, gehackte Mandeln, Kürbiskerne und Zimt mischen.',
      'Honig und Öl unterrühren, bis alles leicht glänzt, und auf einem Blech mit Backpapier verteilen.',
      '25 Minuten goldbraun backen, nach der Hälfte einmal wenden. Auskühlen lassen, dabei wird das Granola knusprig.',
      'Skyr mit gefrorenen Himbeeren ins Glas füllen. Granola in einem Döschen getrennt einpacken (hält sich gut mehrere Wochen).',
    ],
    'Granola erst auf der Arbeit über den Skyr streuen, sonst weicht es auf.', 'granola yogurt berries'),

  b('quarkkeulchen', 'Quarkkeulchen mit Apfel (3 Stück)', 'warm', 50, 4, true, 'Dose',
    '120 g Kartoffeln mehligkochend | 125 g Speisequark | 0.5 Stk Ei | 30 g Weizenmehl | 10 g Zucker | 10 g Rosinen | 0.25 Stk Zitrone unbehandelt | 1 TL Zimt gemahlen | 1 Prise Salz | 10 g Butterschmalz | 1 Stk Apfel',
    [
      'Kartoffeln schälen, weich garen, abgießen, ausdampfen lassen und zerstampfen. Quark in einem Tuch gut abtropfen lassen.',
      'Kartoffeln mit Quark, Ei, Mehl, Zucker, Rosinen, Zitronenschale, Zimt und Salz zu einem weichen Teig verrühren.',
      'Aus dem Teig 3 flache Küchlein formen und im Butterschmalz bei mittlerer Hitze je Seite 4 Minuten goldbraun braten.',
      'Auf Küchenpapier abtropfen und abkühlen lassen. In eine Dose legen, den Apfel getrennt einpacken. Für Do/Fr einfrieren.',
    ],
    'Gekühlt 45 Sekunden bei 600 W in der Mikrowelle, gefroren 1,5 Minuten. Den Apfel frisch in Spalten dazu essen.', 'quarkkeulchen'),

  b('pfannkuchen-roellchen', 'Pfannkuchen-Röllchen mit Quark und Pflaumenmus', 'suess', 30, 4, false, 'Dose',
    '50 g Weizenmehl | 1 Stk Ei | 120 ml Milch | 5 g Butter | 1 Prise Salz | 100 g Magerquark | 1 EL Pflaumenmus | 1 TL Honig | 1 TL Zimt gemahlen',
    [
      'Mehl, Ei, Milch und Salz glatt verrühren und 10 Minuten quellen lassen.',
      'Butter in einer beschichteten Pfanne erhitzen und aus dem Teig 3 dünne Pfannkuchen ausbacken. Auskühlen lassen.',
      'Quark mit Honig und Zimt verrühren. Pfannkuchen mit Quark und Pflaumenmus bestreichen und fest aufrollen.',
      'Rollen in Stücke schneiden und in eine Dose legen. Kühl stellen.',
    ],
    'Kalt essen oder 30 Sekunden bei 600 W in der Mikrowelle, der Quark wird dabei nur lauwarm.', 'pancake rolls quark'),

  // ───────────── Wraps und Bagels: morgens in 5 Minuten fertig (Arbeitsfrühstück Mo–Fr) ─────────────
  // Sonntag wird nur Haltbares vorbereitet, frische und wässrige Zutaten (Salat, Gurke, Tomate, Obst) kommen erst morgens dazu.
  // Herzhaft
  b('wrap-ruehrei-schinken', 'Rührei-Wrap mit Schinken und Käse', 'herzhaft', 15, 4, false, 'Dose',
    '1 Stk Vollkorn-Tortilla | 3 Stk Ei | 40 g Kochschinken | 20 g Gouda gerieben | 5 g Butter | 30 g Kopfsalat | Salz | Pfeffer',
    [
      'Sonntag vorbereiten: Eier verquirlen, mit Salz und Pfeffer würzen und in der Butter in einer beschichteten Pfanne zu lockerem Rührei stocken lassen. Ganz abkühlen lassen.',
      'Sonntag vorbereiten: Kochschinken in Streifen schneiden. Rührei, Schinken und geriebenen Gouda zusammen in eine Dose füllen.',
      'Tortilla und Kopfsalat getrennt einpacken. Der Salat bleibt ungewaschen, damit er knackig bleibt.',
    ],
    'Morgens (5 Min.): Salat waschen und trocken schütteln, Rührei mit Schinken und Käse auf die Tortilla geben, Salat dazu und einrollen. Der Wrap kommt 45 Sekunden bei 600 W in die Mikrowelle.', 'scrambled egg ham wrap', true),

  b('wrap-caesar-haehnchen', 'Hähnchen-Caesar-Wrap', 'herzhaft', 30, 3, false, 'Dose',
    '1 Stk Vollkorn-Tortilla | 100 g Hähnchenbrustfilet | 30 g Kopfsalat | 15 g Parmigiano Reggiano | 1 EL Mayonnaise | 1 EL Joghurt natur | 0.25 Stk Zitrone | 0.5 TL Senf mittelscharf | 0.5 Zehe Knoblauch | 1 TL Olivenöl | Salz | Pfeffer',
    [
      'Sonntag vorbereiten: Hähnchenbrust mit Olivenöl, Salz und Pfeffer einreiben und gar dämpfen. Abkühlen lassen und in Streifen schneiden.',
      'Sonntag vorbereiten: Mayonnaise, Joghurt, Zitronensaft, Senf und fein gehackten Knoblauch verrühren, Parmesan fein reiben und unterrühren. Salzen und pfeffern.',
      'Hähnchen und Dressing getrennt in Dosen packen, Tortilla und Kopfsalat dazu.',
    ],
    'Morgens (5 Min.): Salat waschen und in Streifen schneiden, Dressing auf die Tortilla streichen, Hähnchen und Salat darauf geben und fest einrollen. Kalt essen.', 'chicken caesar wrap', true),

  b('wrap-falafel-hummus', 'Falafel-Wrap mit Hummus', 'herzhaft', 45, 4, true, 'Dose',
    '1 Stk Vollkorn-Tortilla | 40 g Kichererbsen getrocknet | 0.25 Stk Zwiebel | 0.5 Zehe Knoblauch | 0.25 Bund Petersilie | 0.25 Bund Koriander | 0.5 TL Kreuzkümmel | 1 EL Weizenmehl | 0.25 TL Backpulver | 1 TL Olivenöl | 40 g Hummus | 0.25 Stk Salatgurke | 0.5 Stk Tomate | 20 g Kopfsalat | Salz | Pfeffer',
    [
      'Sonntag vorbereiten: Die getrockneten Kichererbsen am Vorabend in reichlich Wasser einweichen und abgießen (nicht kochen).',
      'Kichererbsen mit Zwiebel, Knoblauch, Petersilie, Koriander, Kreuzkümmel, Salz und Pfeffer fein hacken oder grob pürieren. Mehl und Backpulver unterkneten und die Masse 10 Minuten ruhen lassen.',
      'Daraus 3 Bällchen formen, flach drücken, mit Olivenöl bestreichen und auf einem Blech mit Backpapier backen. Abkühlen lassen und in eine Dose legen. Für Do/Fr einfrieren.',
      'Tortilla, Hummus, Gurke, Tomate und Kopfsalat getrennt einpacken.',
    ],
    'Morgens (5 Min.): Falafel 40 Sekunden bei 600 W in der Mikrowelle erwärmen (gefroren 1,5 Minuten). Tortilla mit Hummus bestreichen, Falafel zerdrücken, Gurke, Tomate und Salat dazu und einrollen.', 'falafel wrap hummus', true),

  b('bagel-ei-bacon-kaese', 'Bagel mit Ei, Bacon und Käse', 'herzhaft', 25, 4, true, 'Dose',
    '1 Stk Bagels | 2 Stk Ei | 30 g Bacon | 1 Scheibe Cheddar | Salz | Pfeffer',
    [
      'Sonntag vorbereiten: Bacon in einer Pfanne knusprig braten und auf Küchenpapier abtropfen lassen.',
      'Sonntag vorbereiten: Eier verquirlen, mit Salz und Pfeffer würzen, in eine kleine Form gießen und stocken lassen. Abkühlen lassen und in Stücke in Bagel-Größe schneiden.',
      'Ei, Bacon und Käse in eine Dose packen, den Bagel ungeschnitten dazulegen. Ei und Bacon halten sich eingefroren länger.',
    ],
    'Morgens (5 Min.): Bagel aufschneiden, mit Ei, Bacon und Cheddar belegen und 40 Sekunden bei 600 W in der Mikrowelle erwärmen, bis der Käse schmilzt.', 'egg bacon cheese bagel', true),

  // Süß
  b('bagel-erdnuss-banane', 'Erdnussbutter-Bananen-Bagel', 'suess', 5, 5, true, 'Gefrierbeutel',
    '1 Stk Bagels | 20 g Erdnussmus | 1 Stk Banane | 1 TL Honig | 1 Prise Zimt gemahlen',
    [
      'Sonntag vorbereiten: Bagels aufschneiden und einzeln in Gefrierbeutel legen. Für Mo/Di im Kühlschrank, den Rest einfrieren.',
      'Sonntag vorbereiten: Erdnussmus mit Honig und Zimt glatt rühren und in ein Döschen füllen.',
      'Die Banane bleibt ganz, sie wird sonst braun.',
    ],
    'Morgens (5 Min.): Bagelhälften 20 Sekunden bei 600 W in der Mikrowelle erwärmen (gefroren 45 Sekunden), mit der Erdnussmus-Mischung bestreichen und mit Bananenscheiben belegen.', 'peanut butter banana bagel', true),

  b('wrap-apfel-zimt-quark', 'Apfel-Zimt-Quark-Wrap', 'suess', 10, 4, false, 'Dose',
    '1 Stk Vollkorn-Tortilla | 120 g Magerquark | 1 TL Honig | 1 TL Zimt gemahlen | 10 g Rosinen | 1 Stk Apfel | 10 g Walnusskerne',
    [
      'Sonntag vorbereiten: Magerquark mit Honig, Zimt und Rosinen verrühren und in ein Döschen füllen.',
      'Sonntag vorbereiten: Walnüsse grob hacken und ohne Fett in einer Pfanne leicht rösten. Abkühlen lassen und separat einpacken, damit sie knackig bleiben.',
      'Tortilla und den ganzen Apfel dazu einpacken.',
    ],
    'Morgens (5 Min.): Apfel grob reiben, Tortilla mit dem Quark bestreichen, Apfel und Walnüsse darauf geben und einrollen. Kalt essen.', 'apple cinnamon quark wrap', true),

  b('bagel-frischkaese-birne', 'Frischkäse-Honig-Bagel mit Birne und Walnüssen', 'suess', 5, 5, true, 'Gefrierbeutel',
    '1 Stk Bagels | 40 g Frischkäse | 1 TL Honig | 1 Prise Zimt gemahlen | 0.5 Stk Birne | 10 g Walnusskerne',
    [
      'Sonntag vorbereiten: Bagels aufschneiden und einzeln in Gefrierbeutel legen. Für Mo/Di im Kühlschrank, den Rest einfrieren.',
      'Sonntag vorbereiten: Frischkäse mit Honig und Zimt cremig rühren und in ein Döschen füllen. Walnüsse hacken und in ein zweites Döschen geben.',
      'Die Birne bleibt ganz, sie wird sonst braun.',
    ],
    'Morgens (5 Min.): Bagelhälften 20 Sekunden bei 600 W in der Mikrowelle erwärmen (gefroren 45 Sekunden), mit dem Frischkäse bestreichen, Birnenscheiben und Walnüsse darauf legen.', 'cream cheese pear walnut bagel', true),

  b('wrap-skyr-heidelbeer', 'Skyr-Heidelbeer-Wrap mit Hafercrunch', 'suess', 15, 4, false, 'Dose',
    '1 Stk Vollkorn-Tortilla | 120 g Skyr | 60 g Heidelbeeren TK | 1 TL Honig | 20 g Haferflocken',
    [
      'Sonntag vorbereiten: Haferflocken mit der Hälfte des Honigs in einer Pfanne ohne Fett goldbraun rösten. Abkühlen lassen und in ein Döschen füllen.',
      'Sonntag vorbereiten: Skyr mit dem übrigen Honig verrühren und in ein Döschen füllen. Heidelbeeren in ein drittes Döschen geben (aus dem Gefrierfach, sie tauen bis zum Morgen an).',
      'Tortilla dazu einpacken.',
    ],
    'Morgens (5 Min.): Heidelbeeren 30 Sekunden bei 600 W in der Mikrowelle erwärmen, Skyr auf die Tortilla streichen, Beeren und Hafercrunch darauf geben und einrollen.', 'skyr blueberry wrap', true),
]
