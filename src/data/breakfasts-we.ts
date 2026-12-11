import { fruehstueck as f } from './define'

/**
 * Wochenend-Frühstück: Samstag/Sonntag zu Hause, frisch zubereitet und gern aufwendiger – ausgewogen süß und herzhaft.
 * Zutaten für 2 Personen (eine Rezeptmenge = 2 Portionen). Nicht in der Mo–Fr-Prep-Auswahl (das sind src/data/breakfasts.ts).
 * Geräte-Schritte: src/data/device-steps/bfwe.ts. Neue Zutaten: src/data/extra/zutaten-we.ts. Fotos: scripts/fotos-neu-we.md.
 */
export const breakfastsWe = [
  // ───────────── Herzhaft ─────────────
  f('wefr-shakshuka', 'Shakshuka (Eier in Paprika-Tomaten-Sauce) mit Fladenbrot', { style: 'herzhaft', cuisine: 'gr', time: 35 },
    '2 EL Olivenöl | 1 Stk Zwiebel | 1 Stk Paprika rot | 2 Zehe Knoblauch | 1 TL Kreuzkümmel | 1 TL Paprikapulver edelsüß | 1 Prise Chiliflocken | 1 Dose Geschälte Tomaten | 4 Stk Ei | 60 g Feta | 0.5 Bund Petersilie | 2 Stk Pitabrot | Salz | Pfeffer',
    [
      'Zwiebel und Paprika in Streifen schneiden, Knoblauch fein hacken.',
      'Olivenöl in einer großen Pfanne erhitzen, Zwiebel und Paprika darin weich braten. Knoblauch, Kreuzkümmel, Paprikapulver und Chiliflocken kurz mitrösten.',
      'Geschälte Tomaten dazugeben, zerdrücken, salzen, pfeffern und 10 Minuten offen köcheln lassen.',
      'Vier Mulden in die Sauce drücken, je ein Ei hineinschlagen und zugedeckt 6–8 Minuten stocken lassen, bis das Eiweiß fest und das Eigelb noch weich ist.',
      'Pitabrot kurz aufbacken. Feta darüberbröseln, mit Petersilie bestreuen und in der Pfanne servieren.',
    ]),

  f('wefr-eggs-benedict', 'Eggs Benedict mit Sauce Hollandaise', { style: 'herzhaft', cuisine: 'us', time: 40 },
    '2 Stk English Muffins | 4 Scheibe Kochschinken | 4 Stk Ei | 2 Stk Eigelb | 120 g Butter | 0.5 Stk Zitrone | 2 EL Weißweinessig | 1 Prise Cayennepfeffer | 0.5 Bund Schnittlauch | Salz | Pfeffer',
    [
      'Butter schmelzen. Eigelb mit 2 EL Wasser und dem Saft der halben Zitrone über einem heißen Wasserbad dick-cremig aufschlagen.',
      'Vom Wasserbad nehmen, die warme Butter erst tropfenweise, dann in dünnem Strahl unterschlagen. Mit Salz und Cayennepfeffer abschmecken.',
      'Wasser mit dem Weißweinessig aufkochen, die Hitze reduzieren. Jedes Ei einzeln in eine Tasse schlagen, ins siedende Wasser gleiten lassen und 3–4 Minuten pochieren.',
      'English Muffins halbieren und toasten, Kochschinken kurz mit erwärmen.',
      'Muffinhälften mit Kochschinken und je einem Ei belegen, mit Hollandaise überziehen, mit Pfeffer und Schnittlauch bestreuen.',
    ]),

  f('wefr-huevos-rancheros', 'Huevos rancheros (Spiegeleier auf Maistortillas mit Salsa ranchera und schwarzen Bohnen)', { style: 'herzhaft', cuisine: 'us', time: 35 },
    '4 Stk Maistortillas | 4 Stk Ei | 1 Dose Schwarze Bohnen | 3 Stk Tomate | 1 Stk Zwiebel | 2 Zehe Knoblauch | 1 Stk Jalapeño | 0.5 Bund Koriander | 1 Stk Limette | 3 EL Sonnenblumenöl | 1 TL Kreuzkümmel | 50 g Feta | Salz',
    [
      'Tomaten, eine halbe Zwiebel, Jalapeño und Knoblauch grob pürieren, in etwas Öl 10 Minuten zur Salsa einkochen und salzen.',
      'Restliche Zwiebel würfeln und glasig braten, schwarze Bohnen mit Flüssigkeit und Kreuzkümmel zugeben, köcheln und grob zerdrücken.',
      'Maistortillas in einer trockenen Pfanne kurz erwärmen.',
      'Die Eier im restlichen Öl als Spiegeleier braten.',
      'Tortillas mit Bohnen bestreichen, Spiegeleier darauf, Salsa darüber. Mit Feta, Koriander und Limette servieren.',
    ]),

  f('wefr-strapatsada', 'Strapatsada (griechisches Rührei mit Tomaten und Feta)', { style: 'herzhaft', cuisine: 'gr', time: 25 },
    '4 Stk Tomate | 4 Stk Ei | 100 g Feta | 3 EL Olivenöl | 1 TL Oregano getrocknet | 4 Scheibe Weißbrot | Salz | Pfeffer',
    [
      'Tomaten halbieren und an der groben Reibe bis auf die Haut reiben.',
      'Olivenöl erhitzen, die geriebenen Tomaten salzen und einkochen, bis kaum Flüssigkeit übrig ist.',
      'Eier verquirlen, zugießen und bei kleiner Hitze cremig stocken lassen.',
      'Feta und Oregano unterheben, pfeffern.',
      'Mit geröstetem Weißbrot servieren.',
    ]),

  f('wefr-migas', 'Migas extremeñas (gebratene Brotkrumen mit Chorizo, Speck und Spiegelei)', { style: 'herzhaft', cuisine: 'es', time: 45 },
    '8 Scheibe Weißbrot | 100 g Chorizo | 80 g Speckwürfel | 4 Zehe Knoblauch | 1 Stk Paprika grün | 1 TL Paprikapulver geräuchert | 5 EL Olivenöl | 2 Stk Ei | Salz',
    [
      'Am Vorabend das Weißbrot klein würfeln, mit etwas Salzwasser beträufeln und in einem Tuch über Nacht ruhen lassen.',
      'Paprika in Streifen und Chorizo in Scheiben schneiden, Knoblauch andrücken.',
      'Olivenöl erhitzen, Knoblauch und Paprika braten, dann Speckwürfel und Chorizo mitbraten und herausnehmen.',
      'Das Brot im Fett 15–20 Minuten unter ständigem Wenden goldbraun und locker braten.',
      'Paprikapulver unterrühren, alles zurück in die Pfanne geben und durchschwenken.',
      'Eier als Spiegeleier braten und auf die Migas setzen.',
    ]),

  f('wefr-hash-browns', 'Hash Browns mit Bacon und Spiegelei', { style: 'herzhaft', cuisine: 'us', time: 45 },
    '600 g Kartoffeln mehligkochend | 150 g Bacon | 4 Stk Ei | 3 EL Butterschmalz | 0.5 Bund Schnittlauch | Salz | Pfeffer | Tomatenketchup',
    [
      'Kartoffeln schälen, grob raspeln, in einem Tuch kräftig auswringen und mit Salz und Pfeffer würzen.',
      'Bacon knusprig braten.',
      'Butterschmalz erhitzen, die Kartoffeln flach hineindrücken und ohne Rühren goldbraun braten, dann vierteln, wenden und fertig braten.',
      'Eier als Spiegeleier braten.',
      'Mit Bacon und Schnittlauch anrichten, Tomatenketchup dazu.',
    ]),

  f('wefr-cong-you-bing', 'Cong you bing (chinesische Frühlingszwiebel-Pfannkuchen) mit Ei', { style: 'herzhaft', cuisine: 'as', time: 60 },
    '250 g Weizenmehl | 4 Stk Frühlingszwiebel | 4 EL Sonnenblumenöl | 1 TL Fünf-Gewürze-Pulver | 2 Stk Ei | 2 EL Sojasauce | 1 EL Chinkiang-Essig | 1 TL Chiliöl | Salz',
    [
      'Weizenmehl mit etwas Salz, 100 ml kochendem und 50 ml kaltem Wasser zu einem weichen Teig kneten und 30 Minuten ruhen lassen.',
      'Frühlingszwiebeln in Ringe schneiden. 2 EL Öl mit 1 EL Mehl und Fünf-Gewürze-Pulver zur Paste rühren.',
      'Teig in 4 Stücke teilen, dünn ausrollen, mit Paste bestreichen, mit Frühlingszwiebeln bestreuen, aufrollen, zur Schnecke drehen und flach ausrollen.',
      'Fladen im restlichen Öl goldbraun braten, nach dem Wenden verquirlte Eier darunter stocken lassen.',
      'Sojasauce, Chinkiang-Essig und Chiliöl zum Dip verrühren und dazu servieren.',
    ]),

  // ───────────── Süß ─────────────
  f('wefr-pancakes', 'Buttermilch-Pancakes mit Ahornsirup und Heidelbeeren', { style: 'suess', cuisine: 'us', time: 30 },
    '200 g Weizenmehl | 1 EL Zucker | 1 TL Backpulver | 0.5 TL Backnatron | 1 Prise Salz | 300 ml Buttermilch | 1 Stk Ei | 30 g Butter | 125 g Heidelbeeren TK | 4 EL Ahornsirup',
    [
      'Weizenmehl, Zucker, Backpulver, Backnatron und Salz mischen.',
      'Butter schmelzen, mit Buttermilch und Ei verquirlen, zu den trockenen Zutaten geben und nur kurz verrühren. 10 Minuten ruhen lassen.',
      'Je Pancake 3 EL Teig in die leicht gefettete Pfanne geben, Heidelbeeren daraufstreuen, backen, bis Bläschen entstehen, wenden und fertig backen.',
      'Fertige Pancakes warm halten.',
      'Gestapelt mit Ahornsirup servieren.',
    ]),

  f('wefr-arme-ritter', 'Arme Ritter mit Zimtzucker und Kirschkompott', { style: 'suess', cuisine: 'de', time: 30 },
    '4 Stk Brötchen vom Vortag | 250 ml Milch | 2 Stk Ei | 1 Pck Vanillezucker | 30 g Butter | 3 EL Zucker | 1 TL Zimt gemahlen | 1 Glas Sauerkirschen | 1 TL Speisestärke',
    [
      'Sauerkirschen abtropfen lassen, den Saft mit etwas Zucker aufkochen, mit angerührter Speisestärke binden und die Kirschen unterheben.',
      'Brötchen halbieren. Milch, Eier und Vanillezucker verquirlen und die Hälften darin einweichen.',
      'Butter aufschäumen lassen und die Brötchen je Seite 3 Minuten goldbraun braten.',
      'Restlichen Zucker mit Zimt mischen, die heißen Arme Ritter darin wälzen und mit dem Kompott servieren.',
    ]),

  f('wefr-palatschinken', 'Palatschinken mit Marillenmarmelade', { style: 'suess', cuisine: 'de', time: 35 },
    '150 g Weizenmehl | 300 ml Milch | 2 Stk Ei | 1 Prise Salz | 1 EL Zucker | 30 g Butter | 6 EL Aprikosenmarmelade | 1 EL Puderzucker',
    [
      'Weizenmehl, Milch, Eier, Zucker und Salz glatt rühren und 20 Minuten quellen lassen.',
      'Butter schmelzen, einen Teil unter den Teig rühren.',
      'Dünne Palatschinken in der mit Butter ausgepinselten Pfanne backen und warm halten.',
      'Mit Aprikosenmarmelade bestreichen, einrollen und mit Puderzucker bestäuben.',
    ]),

  f('wefr-dutch-baby', 'Dutch Baby (Ofenpfannkuchen aus der Eisenpfanne) mit Himbeeren', { style: 'suess', cuisine: 'us', time: 35 },
    '3 Stk Ei | 160 ml Milch | 70 g Weizenmehl | 1 EL Zucker | 1 Pck Vanillezucker | 1 Prise Salz | 40 g Butter | 200 g Himbeeren TK | 0.5 Stk Zitrone | 1 EL Puderzucker',
    [
      'Eine Eisenpfanne im Ofen auf 220 °C vorheizen. Himbeeren auftauen lassen.',
      'Eier, Milch, Weizenmehl, Zucker, Vanillezucker und Salz zu einem glatten Teig mixen.',
      'Butter in der heißen Pfanne schmelzen und den Teig hineingießen.',
      '18–20 Minuten backen, bis der Rand hoch aufgegangen und goldbraun ist.',
      'Mit Himbeeren, Zitronensaft und Puderzucker sofort servieren.',
    ]),

  f('wefr-quarkkeulchen', 'Quarkkeulchen mit Apfelmus', { style: 'suess', cuisine: 'de', time: 60 },
    '400 g Kartoffeln mehligkochend | 250 g Magerquark | 1 Stk Ei | 80 g Weizenmehl | 50 g Zucker | 1 Pck Vanillezucker | 40 g Rosinen | 0.5 Stk Zitrone unbehandelt | 1 Prise Salz | 3 EL Butterschmalz | 1 TL Zimt gemahlen | 0.5 Glas Apfelmus',
    [
      'Kartoffeln mit Schale garen (am besten am Vortag), pellen, durch die Presse drücken und abkühlen lassen.',
      'Rosinen einweichen, Zitronenschale abreiben.',
      'Kartoffeln mit Magerquark, Ei, Weizenmehl, Zucker, Vanillezucker, Zitrone und Salz verkneten, Rosinen unterarbeiten und flache Taler formen.',
      'In Butterschmalz je Seite 4 Minuten goldbraun braten.',
      'Mit Zimt bestreuen und mit Apfelmus servieren.',
    ]),

  f('wefr-bougatsa', 'Bougatsa (griechische Grießcreme im Filoteig)', { style: 'suess', cuisine: 'gr', time: 75 },
    '250 g Filoteig | 500 ml Milch | 70 g Hartweizengrieß | 70 g Zucker | 1 Pck Vanillezucker | 2 Stk Ei | 80 g Butter | 1 EL Puderzucker | 1 TL Zimt gemahlen',
    [
      'Milch mit Zucker und Vanillezucker aufkochen, Hartweizengrieß einrieseln lassen und zu einer dicken Creme kochen.',
      'Etwas Butter einrühren, leicht abkühlen lassen und die verquirlten Eier unterrühren.',
      'Die Hälfte der Filoteig-Blätter einzeln mit geschmolzener Butter bestrichen in eine Form legen, Creme einfüllen, mit den übrigen Blättern abdecken.',
      'Im Ofen bei 180 °C 35–40 Minuten goldbraun backen.',
      'Warm mit Puderzucker und Zimt bestreut servieren.',
    ]),

  f('wefr-maritozzi', 'Maritozzi con la panna (römische Hefebrötchen mit Sahne)', { style: 'suess', cuisine: 'it', time: 120 },
    '250 g Weizenmehl | 100 ml Milch | 10 g Hefe frisch | 40 g Zucker | 1 Stk Ei | 40 g Butter | 1 Stk Orange | 1 Prise Salz | 1 EL Honig | 250 ml Sahne | 1 Pck Vanillezucker | 1 EL Puderzucker',
    [
      'Am Vorabend Hefe in lauwarmer Milch auflösen, mit Weizenmehl, Zucker, Ei, Orangenschale, Salz und weicher Butter zu einem glatten Teig kneten und über Nacht im Kühlschrank gehen lassen.',
      'Morgens 6 Kugeln formen und 60–90 Minuten gehen lassen.',
      'Bei 180 °C 15 Minuten goldbraun backen und mit Honigwasser bestreichen.',
      'Sahne mit Vanillezucker steif schlagen, die abgekühlten Brötchen einschneiden, füllen und mit Puderzucker bestäuben.',
    ]),
]
