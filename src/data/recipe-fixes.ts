/**
 * Einmalige Korrekturen an importierten Rezepten (Dez. 2026): fehlende Mengen und Schritte, doppelte und falsch erkannte Zutaten.
 * Angewendet beim Prüfen des Zustands (`sanitize`, src/store.ts), je Rezept-Id. `was` ist die Prüfsumme des importierten Textes:
 * Wurde das Rezept inzwischen geändert, passiert nichts – und nach der Korrektur auch nicht noch einmal.
 *
 * Schreibweise: Zutaten mit „|“ getrennt; `S:` vor Zutat oder Schritt = gehört zur Sättigungsbeilage, `G:` = zum Gemüse (`sides` = Namen).
 */
import type { Cuisine, CustomIngredient, CustomRecipe, DeviceStep, DishType, SideMark, SideSlot } from '../types'
import { parseIngredient } from './define'
import { fixDeviceSteps } from './recipe-fixes-devices'

export interface RecipeFix {
  was: string
  title?: string
  cuisine?: Cuisine
  type?: DishType
  meal?: CustomRecipe['meal']
  time?: number
  servings?: number
  sides?: { S?: string; G?: string }
  breakfast?: { container?: string; morning?: string }
  ingredients: string
  steps: string[]
}

const RICE = 'S:Reis nach Packungsangabe kochen.'

export const RECIPE_FIXES: Record<string, RecipeFix> = {
  'my-3aew110x': {
    was: '18gx9nfxlaiat', servings: 2,
    ingredients: '170 g Spaghetti|100 g Guanciale|3 Stk Ei|80 g Pecorino Romano|Pfeffer|Salz',
    steps: [
      'Schwarte vom Guanciale entfernen und den Guanciale in Streifen schneiden.',
      'Guanciale ohne Öl in eine kalte Pfanne geben und bei wenig Hitze etwa 10 Minuten knusprig auslassen. Guanciale herausnehmen, das Fett in der Pfanne lassen.',
      'Spaghetti in wenig gesalzenem Wasser al dente kochen. Etwa 150 ml Nudelwasser aufheben.',
      'Pecorino fein reiben. 1 ganzes Ei und 2 Eigelb mit dem Pecorino und reichlich schwarzem Pfeffer in einer Metallschüssel verrühren.',
      'Einen Löffel vom ausgelassenen Fett unter die Creme rühren.',
      'Die Schüssel kurz über das heiße Nudelwasser halten und rühren, bis die Creme glatt ist. Bei Bedarf einen Schuss Nudelwasser zugeben. Sie darf nicht stocken.',
      'Pfanne vom Herd nehmen. Spaghetti, die Hälfte des Guanciale und einen Schuss Nudelwasser im Fett schwenken.',
      'Die Creme zugeben und rühren, bis sie die Nudeln überzieht. Der Herd bleibt aus, sonst wird es Rührei.',
      'Mit dem restlichen Guanciale, Pfeffer und etwas Pecorino anrichten. Salz erst nach dem Probieren.',
    ],
  },
  'my-b11u9fsd': {
    was: '1sm34jk19k2ox8', servings: 4, time: 40,
    ingredients: '1 EL Olivenöl|225 g Rinderhackfleisch|225 g Salsiccia|1 Stk Zwiebel|4 Zehe Knoblauch|1 EL Italienische Kräuter|1 TL Chiliflocken|1 TL Salz|0.5 TL Pfeffer|2 EL Tomatenmark|1 Dose Geschälte Tomaten|950 ml Hühnerbrühe|1 Bund Basilikum|8 Stk Lasagneplatten|120 ml Sahne|240 g Mozzarella|60 g Parmigiano Reggiano|240 g Ricotta',
    steps: [
      'Zwiebel fein würfeln, Knoblauch hacken, Salsiccia aus der Pelle drücken. Lasagneplatten in mundgerechte Stücke brechen.',
      'Olivenöl in einem großen Topf erhitzen. Hackfleisch und Salsiccia darin etwa 6–8 Minuten krümelig braun braten.',
      'Zwiebel und Knoblauch zugeben und 3 Minuten mitbraten.',
      'Italienische Kräuter, Chiliflocken, Salz, Pfeffer und Tomatenmark einrühren und 1–2 Minuten rösten.',
      'Tomaten zerdrücken und mit der Hühnerbrühe in den Topf geben. 2 Zweige Basilikum einlegen und aufkochen.',
      'Lasagneplatten zugeben und 10–12 Minuten köcheln lassen, bis sie weich sind. Öfter umrühren, damit nichts zusammenklebt.',
      'Basilikumzweige herausnehmen. Sahne, die Hälfte des Mozzarellas, Parmesan und Ricotta unterrühren und nicht mehr kochen lassen.',
      'Mit Salz und Pfeffer abschmecken. Mit dem restlichen Mozzarella und Basilikumblättern servieren.',
    ],
  },
  'my-k1clre4d': {
    was: 'm25xu3uco48b', time: 240, sides: { S: 'Kartoffelpüree' },
    ingredients: '1 kg Rinderschulter|Salz|Pfeffer|2 Stk Zwiebel|3 Zehe Knoblauch|2 Stk Möhre|2 EL Tomatenmark|2 EL Sonnenblumenöl|500 ml Rinderfond|1 Zweig Thymian|1 Zweig Rosmarin|S:800 g Kartoffeln mehligkochend|S:150 ml Milch|S:60 g Butter|S:Muskatnuss',
    steps: [
      'Backofen auf 150 °C Ober-/Unterhitze vorheizen. Zwiebeln, Möhren und Knoblauch schälen und grob schneiden.',
      'Rinderschulter mit Salz und Pfeffer würzen, in einem Bräter im Öl rundherum kräftig anbraten und herausnehmen.',
      'Gemüse und Knoblauch im Bratensatz anrösten.',
      'Tomatenmark zugeben, kurz mitrösten und mit Rinderfond ablöschen.',
      'Fleisch, Thymian und Rosmarin in den Bräter geben und zugedeckt etwa 3–4 Stunden schmoren, bis es sich mühelos zerteilen lässt.',
      'Kräuterzweige entfernen. Fleisch mit zwei Gabeln zupfen, Soße pürieren, bei Bedarf einkochen und mit dem Fleisch vermengen.',
      'S:Kartoffeln schälen, in Salzwasser etwa 20 Minuten weich kochen und abgießen. Mit warmer Milch und Butter stampfen, mit Salz und Muskat abschmecken. Keinen Mixer nehmen, sonst wird das Püree klebrig.',
      'Pulled Beef anrichten und mit der Soße servieren.',
      'Hinweis: Entscheidend ist, wie zart das Fleisch ist, nicht die Uhr. Lässt es sich noch schwer zupfen, weiterschmoren.',
    ],
  },
  'my-8i7n6gk9': {
    was: 't1wywp11i9dpj', type: 'pasta', time: 140,
    ingredients: '1 Stk Möhre|1 Stk Staudensellerie|1 Stk Zwiebel|2 Zehe Knoblauch|4 EL Olivenöl|500 g Rinderhackfleisch|2 EL Tomatenmark|150 ml Rotwein|400 g Passierte Tomaten|200 ml Rinderbrühe|1 Blatt Lorbeerblatt|100 ml Milch|400 g Tagliatelle|Parmigiano Reggiano|Salz|Pfeffer',
    steps: [
      'Möhre und Sellerie putzen, Zwiebel und Knoblauch schälen und alles fein würfeln.',
      'Olivenöl in einem großen Topf erhitzen.',
      'Zwiebel, Möhre und Sellerie bei mittlerer Hitze etwa 5 Minuten andünsten, Knoblauch kurz mitdünsten.',
      'Hackfleisch zugeben und krümelig anbraten, bis es leicht gebräunt ist.',
      'Tomatenmark unterrühren und etwa 2 Minuten mitrösten.',
      'Mit dem Rotwein ablöschen und kurz einkochen lassen.',
      'Passierte Tomaten, Brühe, Milch und Lorbeerblatt zugeben, mit Salz und Pfeffer würzen.',
      'Bei kleiner Hitze 1,5 bis 2 Stunden sanft köcheln lassen und ab und zu umrühren.',
      'Gegen Ende die Tagliatelle in Salzwasser al dente kochen und etwas Nudelwasser aufheben.',
      'Lorbeerblatt entfernen, Soße abschmecken und mit den Nudeln und etwas Nudelwasser vermischen. Mit Parmesan servieren.',
      'Hinweis: Statt Rotwein geht auch Rinderbrühe.',
    ],
  },
  'my-gioe2k36': {
    was: 'x5ssgn1ivy103',
    ingredients: '400 g Champignons|1 Stk Zwiebel|30 g Butter|1 TL Paprikapulver edelsüß|1 Prise Cayennepfeffer|0.5 Bund Schnittlauch|100 g Crème fraîche|60 g Mayonnaise|1 Zehe Knoblauch|0.5 Bund Petersilie|Salz|Pfeffer',
    steps: [
      'Für den Dip Knoblauch pressen und Petersilie fein hacken. Beides mit Crème fraîche und Mayonnaise verrühren, mit Salz und Pfeffer abschmecken und kalt stellen.',
      'Champignons putzen, kleine ganz lassen, große halbieren. Zwiebel in Ringe schneiden, Schnittlauch in Röllchen.',
      'Eine große Pfanne stark erhitzen und die Champignons ohne Fett etwa 5 Minuten braten, bis das Wasser verdampft ist und sie Farbe haben.',
      'Butter und Zwiebel zugeben und bei mittlerer Hitze weitere 6–8 Minuten braten, bis die Zwiebel weich und goldbraun ist.',
      'Mit Paprikapulver, Cayennepfeffer, Salz und Pfeffer würzen und noch 1 Minute durchschwenken.',
      'Mit Schnittlauch bestreuen und mit dem Knoblauchdip servieren.',
      'Hinweis: Dazu passt Brot oder Baguette.',
    ],
  },
  'my-0gz4rsfo': {
    was: '164ns6n16xsedd', time: 20,
    ingredients: '2 Stk Aufbackbrötchen|100 g Kochschinken|100 g Gouda gerieben|8 EL Sauce Hollandaise|1 Stk Frühlingszwiebel',
    steps: [
      'Kochschinken klein schneiden, Frühlingszwiebel in feine Ringe schneiden.',
      'Aufbackbrötchen aufschneiden, das Innere etwas aushöhlen und mit etwa der Hälfte der Hollandaise füllen.',
      'Kochschinken und die Hälfte der Frühlingszwiebel darauf verteilen.',
      'Die restliche Hollandaise mit dem Käse vermengen und daraufgeben. So weht der Käse im Airfryer nicht weg.',
      '10 Minuten bei 180 °C im Airfryer backen, am besten mit der Bake-Funktion.',
      'Mit der restlichen Frühlingszwiebel bestreuen.',
    ],
  },
  'my-ysbgw79e': {
    was: '1ynlddhq6n76d', title: 'Langos mit Quarkteig', time: 35,
    ingredients: '300 g Weizenmehl|500 g Magerquark|1 Pck Backpulver|1 TL Salz|150 g Gouda gerieben|125 g Katenschinken|1 Stk Zwiebel rot|2 Stk Frühlingszwiebel|100 g Joghurt natur|150 g Skyr|1 TL Knoblauchpulver|1 Bund Schnittlauch|Pfeffer',
    steps: [
      'Mehl, Magerquark, Backpulver und Salz zu einem Teig verkneten. Klebt er stark, etwas Mehl zugeben.',
      'Teig in vier Portionen teilen, mit bemehlten Händen zu flachen Fladen formen und auf Backpapier legen.',
      'Im Airfryer bei 200 °C etwa 6–8 Minuten backen, oder im Ofen etwa 20 Minuten bei 200 °C Ober-/Unterhitze, bis die Ränder goldbraun sind.',
      'Joghurt, Skyr, Knoblauchpulver und die Hälfte des fein geschnittenen Schnittlauchs verrühren, mit Salz und Pfeffer abschmecken.',
      'Katenschinken in einer Pfanne kurz knusprig braten. Rote Zwiebel in feine Ringe, Frühlingszwiebeln in Ringe schneiden.',
      'Die heißen Langos mit der Knoblauchsoße bestreichen, sofort den Käse darüberstreuen und mit Schinken, Zwiebeln und Schnittlauch belegen.',
    ],
  },
  'my-b31062o0': {
    was: 'rt7tyx1pt94hv', type: 'pasta', time: 35,
    ingredients: '400 g Paccheri|500 g Garnelen roh TK|500 g Passierte Tomaten|3 Zehe Knoblauch|1 Stk Chili rot|1 Bund Petersilie|4 EL Olivenöl|Salz|Pfeffer',
    steps: [
      'Garnelen auftauen lassen und trocken tupfen. Knoblauch und Chili fein schneiden, Petersilienblätter hacken, Stiele fein schneiden.',
      '3 EL Olivenöl in einer großen Pfanne erhitzen und Knoblauch, Petersilienstiele und Chili kurz anbraten.',
      'Garnelen zugeben, etwa 2 Minuten scharf anbraten und herausnehmen.',
      'Ein Drittel der Garnelen mit etwas passierten Tomaten fein pürieren.',
      'Püree und restliche passierte Tomaten in die Pfanne geben, salzen, pfeffern und 15–20 Minuten bei niedriger Hitze köcheln lassen.',
      'Paccheri in Salzwasser knapp al dente kochen und etwas Nudelwasser aufheben.',
      'Pasta mit etwas Nudelwasser in die Soße geben und darin fertig garen.',
      'Die restlichen Garnelen unterheben und 1–2 Minuten ziehen lassen, bis sie durch sind.',
      'Mit Petersilie und dem restlichen Olivenöl servieren.',
      'Hinweis: Aus Köpfen und Schalen frischer Garnelen lässt sich ein kleiner Fond kochen, mit dem das Püree kräftiger schmeckt.',
    ],
  },
  'my-8k8uk6l7': {
    was: 'pvurbt1m3pohb', title: 'Rouladen-Nudel-Pfanne mit Spitzkohl', time: 110,
    ingredients: '3 Stk Rinderroulade dünn|2 Stk Zwiebel|3 Zehe Knoblauch|150 g Speckwürfel|2 EL Senf mittelscharf|2 EL Tomatenmark|700 ml Rinderbrühe|0.5 Stk Spitzkohl|3 Stk Gewürzgurke|250 g Nudeln|2 EL Sonnenblumenöl|Salz|Pfeffer',
    steps: [
      'Zwiebeln klein schneiden, Knoblauch schälen und halbieren.',
      'Rouladen einrollen und quer in Streifen schneiden.',
      'Fleisch salzen und pfeffern, im Öl von allen Seiten kräftig anbraten und herausnehmen.',
      'Speck in der Pfanne knusprig anbraten.',
      'Zwiebeln und Knoblauch zugeben und kurz andünsten.',
      'Senf und Tomatenmark zugeben und kurz anrösten.',
      'Fleisch samt Saft wieder zugeben und mit der Rinderbrühe aufgießen.',
      'Zugedeckt bei kleiner bis mittlerer Hitze 60–90 Minuten schmoren, bis das Fleisch zart ist. Wird es zu trocken, etwas Wasser zugeben.',
      'Spitzkohl und Gewürzgurken klein schneiden, in die Pfanne geben und zugedeckt weitere 10–12 Minuten köcheln lassen.',
      'Nudeln in Salzwasser nach Packungsangabe kochen.',
      'Nudeln abgießen, unterheben und abschmecken.',
    ],
  },
  'my-87gmy5yk': {
    was: '1en89ss1xw1l8w', type: 'suppe',
    ingredients: '250 g Ramen|1 Stk Pak Choi|5 Zehe Knoblauch|10 g Ingwer|1 EL Currypaste rot|1 EL Miso Paste|2 EL Erdnussbutter|700 ml Hühnerbrühe|300 ml Kokosmilch|200 g Shiitake|400 g Rinderhackfleisch|2 EL Helle Sojasauce|2 EL Dunkle Sojasauce|1 EL Austernsauce|1 EL Süsse Chilisauce|2 Stk Frühlingszwiebel|2 Stk Ei|1 EL Sesam|2 TL Crispy Chiliöl|0.5 Stk Limette|1 EL Sonnenblumenöl|Pfeffer',
    steps: [
      'Eier 6–7 Minuten wachsweich kochen, abschrecken, pellen und halbieren.',
      'Knoblauch und Ingwer fein hacken, Shiitake in Scheiben schneiden, Pak Choi längs vierteln, Frühlingszwiebeln in Ringe schneiden.',
      'Hackfleisch im Öl krümelig braun braten. Helle und dunkle Sojasauce, Austernsauce, süße Chilisauce und Pfeffer unterrühren und kurz einkochen lassen. Herausnehmen.',
      'In derselben Pfanne oder im Topf Knoblauch und Ingwer kurz anbraten.',
      'Currypaste, Miso und Erdnussbutter einrühren und mit der Hühnerbrühe ablöschen.',
      'Kokosmilch zugeben und etwa 5 Minuten köcheln lassen.',
      'Shiitake 4 Minuten mitköcheln, den Pak Choi in den letzten 2 Minuten.',
      'Ramen nach Packungsangabe kochen, abgießen und auf zwei Schüsseln verteilen.',
      'Brühe mit Gemüse darübergießen und mit Hackfleisch, Ei, Frühlingszwiebeln, Crispy Chiliöl, Sesam und einem Spritzer Limettensaft anrichten.',
    ],
  },
  'my-0rm139r2': {
    was: 'e08zef1ijp49z', time: 25,
    ingredients: '250 g Champignons|1 EL Butter|1 EL Sonnenblumenöl|3 EL Sojasauce|2 EL Ahornsirup|200 g Brokkoli|1 Stk Möhre|1 EL Erdnussbutter|200 ml Kokosmilch|400 ml Gemüsebrühe|0.5 Stk Zitrone|200 g Mie-Nudeln|2 EL Röstzwiebeln|2 TL Crispy Chiliöl',
    steps: [
      'Champignons in Scheiben, Brokkoli in kleine Röschen und Möhre in feine Streifen schneiden.',
      'Champignons in Butter und Öl kräftig anbraten. Mit 1 EL Sojasauce und 1 EL Ahornsirup ablöschen, kurz einkochen lassen und herausnehmen.',
      'Brühe und Kokosmilch in derselben Pfanne aufkochen. Brokkoli und Möhre zugeben und 3 Minuten köcheln lassen.',
      'Nudeln einlegen und 4–5 Minuten mitkochen, bis sie gar sind. Dabei auflockern und bei Bedarf etwas Wasser zugeben.',
      'Erdnussbutter, restliche Sojasauce, restlichen Ahornsirup und den Saft der halben Zitrone einrühren, bis die Soße cremig ist.',
      'Champignons wieder zugeben und mit Crispy Chiliöl und Röstzwiebeln servieren.',
    ],
  },
  'my-ac6tpzes': {
    was: '1wi44j11eewn3l', type: 'suppe', time: 20,
    ingredients: '100 g Mie-Nudeln|2 Stk Pak Choi|3 Zehe Knoblauch|1 Stk Zwiebel rot|250 g Champignons|1 Stk Spitzpaprika|2 Stk Ei|2 EL Currypaste rot|2 EL Sojasauce|1 EL Fischsauce|2 TL Teriyaki Sauce|800 ml Gemüsebrühe|400 ml Kokosmilch|1 TL Kokosöl|1 TL Sesam|1 TL Crispy Chiliöl',
    steps: [
      'Eier 6 Minuten weich kochen, abschrecken, pellen und halbieren.',
      'Knoblauch und Zwiebel fein schneiden. Champignons und Paprika in Streifen schneiden, Pak Choi grob schneiden.',
      'Currypaste, Knoblauch und Zwiebel im Kokosöl anbraten.',
      'Kokosmilch, Brühe, Sojasauce, Fischsauce und Teriyaki Sauce zugeben und etwa 2 Minuten aufkochen lassen.',
      'Champignons, Paprika, Pak Choi und Nudeln zugeben und 5 Minuten kochen (oder nach Angabe auf der Nudelpackung).',
      'Mit Ei, Sesam und nach Geschmack Crispy Chiliöl anrichten.',
    ],
  },
  'my-8zontov6': {
    was: '1jvvbc61f6eab4', type: 'pasta',
    ingredients: '300 g Rinderhackfleisch|0.5 TL Backnatron|1 Stk Zwiebel|2 Zehe Knoblauch|10 g Ingwer|2 EL Gochujang|2 EL Dunkle Sojasauce|1 TL Zucker|400 ml Gemüsebrühe|180 g Mie-Nudeln|1 EL Sonnenblumenöl|2 Stk Frühlingszwiebel|1 TL Sesam|2 TL Crispy Chiliöl',
    steps: [
      'Backnatron unter das Rinderhack kneten. Zwiebel, Knoblauch und Ingwer fein hacken.',
      'Fleisch in einer heißen Pfanne im Öl kräftig anbraten, bis es knusprig ist.',
      'Zwiebel, Knoblauch und Ingwer zugeben und kurz mitbraten.',
      'Gochujang, dunkle Sojasauce und Zucker einrühren und mit der Brühe aufgießen.',
      'Mie-Nudeln in die Pfanne geben und einige Minuten köcheln lassen, bis sie gar sind und die Soße eingedickt ist.',
      'Frühlingszwiebeln in lange, feine Streifen schneiden.',
      'Nudeln mit Frühlingszwiebeln, Sesam und Crispy Chiliöl anrichten.',
    ],
  },
  'my-j93pjo2l': {
    was: '1ywxqojk17bs1', cuisine: 'as', time: 75,
    breakfast: { container: 'Dose', morning: 'Hähnchen kurz in der Mikrowelle erwärmen. Tortilla erst dann mit Soße, Slaw und Hähnchen füllen.' },
    ingredients: '1.2 kg Hähnchenschenkelfilet|1.5 TL Salz|2 TL Pfeffer|4 TL Knoblauchpulver|3 TL Zwiebelpulver|8 Zehe Knoblauch|4 EL Sesam|8 TL Honig|5 EL Sojasauce|4 EL Sriracha|8 TL Kecap Manis|7 TL Reisessig|1 TL Fischsauce|160 g Joghurt natur|100 g Mayonnaise|2 EL Milch|240 g Salatgurke|160 g Möhre|160 g Zwiebel rot|8 Stk Weizentortillas|0.5 Bund Petersilie|1 TL Chiliflocken|1 EL Sonnenblumenöl',
    steps: [
      'Fett vom Hähnchen abschneiden und das Fleisch grob in Stücke schneiden. Knoblauch pressen.',
      'Für die Marinade Salz, Pfeffer, 2 TL Knoblauchpulver, Zwiebelpulver, Knoblauch, 2 EL Sesam, 2 EL Honig, Sojasauce, 2 EL Sriracha, 2 EL Kecap Manis, 1 TL Reisessig und Fischsauce mit dem Fleisch mischen.',
      'Abgedeckt mindestens 30 Minuten, besser über Nacht, im Kühlschrank marinieren.',
      'Für den Slaw Gurke, Möhre und Zwiebel in feine Streifen schneiden, mit 4 TL Sesam, 2 EL Reisessig und 4 TL Sriracha mischen und ziehen lassen.',
      'Für die Soße Joghurt, Mayonnaise und je 2 TL Sriracha, Kecap Manis, Honig und Knoblauchpulver glatt rühren. Mit Milch verdünnen.',
      'Hähnchen mit Abstand auf ein großes Blech mit Backpapier legen, mit Öl beträufeln und bei 200 °C Ober-/Unterhitze 25–30 Minuten backen, bis die Marinade dunkel karamellisiert ist.',
      'Hähnchen in Streifen schneiden und abkühlen lassen. Hähnchen, Slaw und Soße getrennt in Dosen in den Kühlschrank stellen.',
      'Zum Essen die Weizentortillas kurz ohne Fett in der Pfanne anrösten. Mit Slaw, Hähnchen und Soße belegen, mit Sesam, Petersilie und Chiliflocken bestreuen, einklappen und aufrollen.',
    ],
  },
  'my-0r3qlyvv': {
    was: 'px8ubwic8eco', type: 'auflauf', time: 55,
    ingredients: '800 g Tomatensoße mit Kräutern|400 ml Kochsahne|1 EL Gemüsebrühe Pulver|800 g Tortellini frisch|200 g Blattspinat frisch|600 g Rinderhackfleisch|1 EL Sonnenblumenöl|2 TL Paprikapulver edelsüß|1 TL Currypulver|Salz|Pfeffer|80 g Mozzarella',
    steps: [
      'Backofen auf 200 °C Ober-/Unterhitze vorheizen.',
      'Hackfleisch im Öl krümelig anbraten und mit Paprikapulver, Currypulver, Salz und Pfeffer würzen.',
      'Tomatensoße, Kochsahne und Gemüsebrühe Pulver in einer großen Auflaufform verrühren.',
      'Tortellini, Spinat und Hackfleisch zugeben und vermengen. Die Tortellini sollten mit Soße bedeckt sein.',
      'Mit Mozzarella bestreuen und etwa 40 Minuten überbacken. Wird der Käse zu dunkel, abdecken.',
      'Hinweis: Reste halten sich 2–3 Tage im Kühlschrank.',
    ],
  },
  'my-3oq9i7n3': {
    was: 'o36xr1ltxgd', type: 'auflauf', time: 35,
    ingredients: '12 Stk TK-Dumplings|400 ml Kokosmilch|2 EL Currypaste rot|0.5 Stk Zitrone|2 EL Sojasauce|1 TL Honig|1 Stk Pak Choi|1 Stk Paprika rot|50 g Edamame|100 g Sojasprossen|2 TL Crispy Chiliöl|1 TL Sesam|0.5 Bund Koriander',
    steps: [
      'Backofen auf 180 °C Umluft vorheizen.',
      'Kokosmilch, Currypaste, Zitronensaft, Sojasauce und Honig verrühren. Ist die Soße sehr dick, einen Schuss Wasser zugeben.',
      'Pak Choi und Paprika klein schneiden und mit Edamame und Sojasprossen in eine Auflaufform geben.',
      'Soße darübergießen und die gefrorenen Dumplings daraufsetzen. Kurz in der Soße wenden, damit sie nicht austrocknen.',
      '15–20 Minuten backen, bis die Dumplings gar sind.',
      'Mit Crispy Chiliöl, Sesam und Koriander anrichten.',
    ],
  },
  'my-d26hjt88': {
    was: '2zaett1nglf2b',
    ingredients: '450 g Salsiccia|225 g Blattspinat frisch|2 Zehe Knoblauch|720 ml Hühnerbrühe|480 ml Sahne|85 g Parmigiano Reggiano|500 g Gnocchi|1 EL Tomatenmark|1 TL Olivenöl|1 TL Salz|1 TL Pfeffer|1 TL Chiliflocken|1 TL Italienische Kräuter|1 TL Oregano getrocknet|1 TL Zwiebelpulver|1 TL Knoblauchpulver|0.5 Bund Petersilie',
    steps: [
      'Knoblauch hacken, Spinat grob schneiden, Salsiccia aus der Pelle drücken.',
      'Olivenöl in einem großen Topf bei mittlerer Hitze erhitzen und den Knoblauch etwa 30 Sekunden dünsten.',
      'Salsiccia zugeben, mit dem Löffel zerteilen und braten, bis sie braun und durchgegart ist.',
      'Tomatenmark, Salz, Pfeffer, Chiliflocken, italienische Kräuter, Oregano, Zwiebelpulver und Knoblauchpulver zugeben, verrühren und 1–2 Minuten mitrösten.',
      'Hühnerbrühe angießen und aufkochen.',
      'Hitze reduzieren, Sahne und Parmesan unterrühren und etwa 10 Minuten sanft köcheln lassen, bis die Suppe sämig ist.',
      'Gnocchi zugeben und 3–5 Minuten garen.',
      'Spinat unterrühren und zusammenfallen lassen. Mit Petersilie und etwas Parmesan servieren.',
    ],
  },
  'my-5rwqevqt': {
    was: 'scfhxi1tz3yt4', time: 100,
    ingredients: '7 Stk Zwiebel|50 g Butter|2 EL Agavendicksaft|3 Zehe Knoblauch|1 EL Weizenmehl|150 ml Weißwein|800 ml Rinderbrühe|2 Blatt Lorbeerblatt|3 Zweig Thymian|1 Zweig Rosmarin|1 EL Worcestersauce|0.5 Stk Baguette|1 EL Olivenöl|200 g Gruyère|0.5 Bund Schnittlauch|Salz|Pfeffer',
    steps: [
      'Zwiebeln in feine Streifen schneiden und mit Butter, Salz, Pfeffer und Agavendicksaft bei mittlerer Hitze 40–50 Minuten langsam karamellisieren lassen. Regelmäßig umrühren.',
      'Nach etwa 25 Minuten den gepressten Knoblauch zugeben.',
      'Mehl unterrühren, kurz anschwitzen und mit Weißwein ablöschen.',
      'Rinderbrühe, Lorbeerblätter, Thymian, Rosmarin und Worcestersauce zugeben und 20–30 Minuten köcheln lassen.',
      'Lorbeer und Kräuterzweige entfernen, mit Salz und Pfeffer abschmecken.',
      'Baguette in Scheiben schneiden, mit Olivenöl bepinseln und bei 200 °C Ober-/Unterhitze 5–7 Minuten goldbraun rösten.',
      'Gruyère reiben. Suppe in ofenfeste Schalen füllen, etwas Käse daraufgeben, Baguettescheiben auflegen und mit dem restlichen Käse bedecken.',
      'Bei 220 °C Oberhitze oder Grill 3–5 Minuten überbacken, bis der Käse goldbraun ist.',
      'Mit Schnittlauch bestreuen.',
      'Hinweis: Statt Agavendicksaft geht auch Honig.',
    ],
  },
  'my-n219mkia': {
    was: '1i1djxw1339ci4', servings: 6, time: 210, sides: { S: 'Kartoffelpüree', G: 'Rosenkohl und Rotkohl' },
    ingredients: '1.5 kg Rinderroulade|6 EL Senf mittelscharf|7 Stk Zwiebel|12 Scheibe Bacon|4 Stk Gewürzgurke|1 Bund Suppengrün|2 EL Tomatenmark|150 ml Rotwein|1 l Rinderfond|4 Blatt Lorbeerblatt|1 TL Piment|1 TL Wacholderbeere|1 EL Balsamico-Essig|1 EL Sojasauce|1 EL Kecap Manis|1 EL Speisestärke|60 g Butter|2 EL Sonnenblumenöl|Salz|Pfeffer|S:2 kg Kartoffeln mehligkochend|S:300 ml Sahne|S:80 g Butter|S:Muskatnuss|G:750 g Rosenkohl|G:1 kg Apfelrotkohl|G:20 g Butter',
    steps: [
      '4 Zwiebeln würfeln und in 20 g Butter langsam weich schmoren. Die übrigen 3 Zwiebeln und das Suppengrün grob schneiden, den Lauch getrennt lassen. Gurken längs in Streifen schneiden.',
      'Rinderrouladen flach klopfen, mit Salz und Pfeffer würzen, mit Senf bestreichen und mit je zwei Scheiben Bacon, Gurken und Schmorzwiebeln belegen.',
      'Aufrollen, mit Garn oder Nadeln fixieren, im Öl rundum scharf anbraten und herausnehmen.',
      'Suppengrün ohne Lauch im Bratensatz kräftig anrösten.',
      'Zwiebeln und Tomatenmark kurz mitrösten.',
      'Rotwein in drei Portionen angießen und jedes Mal einkochen lassen. Vor der letzten Portion Lorbeer, Piment, Wacholderbeeren und Lauch zugeben.',
      'Rouladen zurück in den Topf legen, mit Rinderfond auffüllen und zugedeckt bei 160 °C im Backofen etwa 2 Stunden schmoren.',
      'S:Kartoffeln ungeschält auf einem Bett aus grobem Salz gut eine Stunde mit in den Ofen geben, bis sie weich sind.',
      'S:Kartoffeln halbieren, durch die Kartoffelpresse drücken und mit Butter, warmer Sahne, Salz und Muskat verrühren.',
      'G:Rosenkohl putzen und in Salzwasser etwa 10 Minuten bissfest kochen. Abgießen und in Butter schwenken. Apfelrotkohl in einem Topf bei kleiner Hitze erwärmen.',
      'Rouladen herausnehmen und warm halten. Soße durchsieben und auf die Hälfte einkochen.',
      'Mit Balsamico, Sojasauce und Kecap Manis abschmecken.',
      'Stärke mit etwas kaltem Wasser verrühren, die Soße damit binden und aufkochen. Vom Herd nehmen, 40 g eiskalte Butter einrühren und nicht mehr kochen lassen.',
      'Rouladen mit der Soße servieren.',
    ],
  },
  'my-9ocxo0wl': {
    was: '8ps4n719a0i7f',
    ingredients: '150 g Langkornreis|300 g Rinderhackfleisch|1 Bund Thai-Basilikum|3 Zehe Knoblauch|1 Stk Schalotte|2 Stk Chili rot|2 EL Sojasauce|2 EL Dunkle Sojasauce|2 EL Austernsauce|1 TL MSG|1 TL Zucker|1 EL Fischsauce|2 Stk Ei|5 EL Sonnenblumenöl|Limette',
    steps: [
      'Reis nach Packungsangabe kochen.',
      'Knoblauch, Schalotte und Chili fein hacken, Blätter vom Thai-Basilikum zupfen. Beide Sojasaucen, Austernsauce, Fischsauce, MSG und Zucker verrühren.',
      'Eine Pfanne stark erhitzen, 1 EL Öl hineingeben und das Hackfleisch kräftig anbräunen.',
      'Schalotte, Knoblauch und Chili zugeben und 1–2 Minuten mitbraten.',
      'Soße zugeben und 1–2 Minuten einkochen lassen.',
      'Pfanne vom Herd nehmen und das Thai-Basilikum unterrühren, bis es zusammenfällt.',
      'In einer zweiten Pfanne das restliche Öl stark erhitzen und pro Person ein Ei darin braten, bis der Rand braun und knusprig ist. Dabei heißes Öl über das Eiweiß löffeln.',
      'Reis mit Hackfleisch und Ei anrichten. Wer mag, gibt etwas Limettensaft darüber.',
    ],
  },
  'my-20og0zlb': {
    was: 'a5uedf1cdzri5', time: 35,
    ingredients: '2 Stk Zwiebel|2 Zehe Knoblauch|3 Stk Paprika rot|2 EL Olivenöl|1 kg Gyros-Fleisch gewürzt|2 EL Weizenmehl|2 EL Tomatenmark|800 ml Gemüsebrühe|400 ml Passierte Tomaten|1 Dose Mais|200 ml Sahne|150 g Frischkäse|2 EL Gyros-Gewürz|Salz|Pfeffer',
    steps: [
      'Zwiebeln in Ringe schneiden, Knoblauch klein hacken, Paprika in mundgerechte Stücke schneiden.',
      'Öl in einem großen Topf erhitzen, das Fleisch portionsweise scharf anbraten und herausnehmen.',
      'Zwiebeln, Knoblauch und Paprika 3 Minuten anbraten, mit Mehl bestäuben und das Tomatenmark kurz mitrösten.',
      'Gemüsebrühe und passierte Tomaten zugeben, aufkochen und 10 Minuten bei mittlerer Hitze köcheln lassen.',
      'Gyros, abgetropften Mais, Sahne und Frischkäse unterrühren und noch einmal aufkochen.',
      'Mit Gyros-Gewürz, Salz und Pfeffer abschmecken. Das Fleisch ist schon gewürzt, deshalb erst probieren.',
      'Hinweis: Lässt sich gut am Vortag kochen und aufwärmen.',
    ],
  },
  'my-fra58m2n': {
    was: 'ztpcz7rmqmtj', time: 20,
    ingredients: '1 Stk Zwiebel|2 Zehe Knoblauch|1 EL Currypaste rot|1 EL Sesamöl|500 ml Gemüsebrühe|200 ml Kokosmilch|2 EL Sojasauce|250 g Champignons|1 Stk Pak Choi|1 Pck Bibigo Soup Dumplings|0.5 Bund Koriander|1 TL Crispy Chiliöl|2 Stk Frühlingszwiebel',
    steps: [
      'Zwiebel und Knoblauch fein schneiden, Champignons in Scheiben, Pak Choi grob, Frühlingszwiebeln in Ringe schneiden.',
      'Zwiebel, Knoblauch und Currypaste im Sesamöl bei mittlerer Hitze kurz anbraten.',
      'Gemüsebrühe und Kokosmilch zugeben und aufkochen. Champignons 3 Minuten mitköcheln.',
      'Dumplings zugeben und etwa 5 Minuten kochen lassen. Den Pak Choi in der letzten Minute mitkochen.',
      'Mit Sojasauce abschmecken.',
      'Mit Koriander, Frühlingszwiebeln und Crispy Chiliöl anrichten.',
    ],
  },
  'my-xlt6ir4t': {
    was: '1yc8jow1jws00u', time: 30, sides: { S: 'Reis' },
    ingredients: 'S:150 g Langkornreis|500 g Hähnchenschenkelfilet|2 Stk Ei|80 g Weizenmehl|40 g Speisestärke|1 TL Paprikapulver edelsüß|1 TL Knoblauchpulver|1 TL Salz|300 ml Sonnenblumenöl|100 g Honig|1 TL Chiliflocken|1 EL Sriracha|1 EL Butter|1 TL Weißweinessig|1 Stk Frühlingszwiebel|1 TL Sesam',
    steps: [
      RICE,
      'Hähnchen in mundgerechte Stücke schneiden und leicht salzen.',
      'Eier verquirlen. Mehl, Stärke, Paprikapulver, Knoblauchpulver und Salz mischen. Hähnchen erst ins Ei, dann in die Mehlmischung geben und kräftig andrücken.',
      'In etwa 1 cm heißem Öl portionsweise 5–6 Minuten goldbraun braten, dabei einmal wenden. Auf Küchenpapier abtropfen lassen.',
      'Honig, Chiliflocken, Sriracha, Butter und Essig aufkochen und 1–2 Minuten blubbern lassen.',
      'Hähnchen mit der Honigsoße übergießen und mit Frühlingszwiebel und Sesam bestreuen.',
    ],
  },
  'my-09vn3w9u': {
    was: '2m7vjk1toongq', time: 25,
    ingredients: '300 g Ramen|2 Stk Hähnchenbrustfilet|300 ml Kokosmilch|1 EL Erdnussbutter|3 EL Sojasauce|2 EL Fischsauce|1 Stk Limette|2 Zehe Knoblauch|1 EL Sesamöl|3 TL Crispy Chiliöl|1 TL Paprikapulver edelsüß|100 g Zuckerschoten|0.5 Dose Mais|2 Stk Ei|1 TL Sesam|0.5 Bund Koriander|Salz|Pfeffer',
    steps: [
      'Eier 6–7 Minuten wachsweich kochen, abschrecken, pellen und halbieren. Knoblauch hacken.',
      'Hähnchenbrust waagerecht in dünne Steaks schneiden und mit Salz, Pfeffer und Paprikapulver würzen.',
      'Im Sesamöl von beiden Seiten scharf anbraten und aus dem Topf nehmen.',
      'Im gleichen Topf Knoblauch, 1 TL Crispy Chiliöl und Erdnussbutter kurz anschwitzen.',
      'Mit Kokosmilch und 300 ml Wasser ablöschen und mit Sojasauce, Fischsauce und dem Saft der halben Limette würzen.',
      'Hähnchen in der Soße etwa 3 Minuten ziehen lassen, bis es durch ist, und wieder herausnehmen.',
      'Ramen in der Soße etwa 5 Minuten köcheln lassen, die Zuckerschoten in den letzten 2 Minuten. Wird die Soße zu dick, heißes Wasser zugeben.',
      'Mit Hähnchen, Mais, Ei, Sesam, Koriander, einer Limettenspalte und dem restlichen Crispy Chiliöl anrichten.',
      'Hinweis: Im Original gehört ein mariniertes Ei (Mayak-Ei) dazu. Dafür die gekochten Eier über Nacht in Sojasauce, Wasser und Honig einlegen.',
    ],
  },
  'my-craf5ky8': {
    was: 'jltimr1lg5n0j', time: 45,
    ingredients: '350 g Hähnchenbrustfilet|3 TL Dunkle Sojasauce|1 EL Speisestärke|4 EL Sonnenblumenöl|1 TL Pfeffer weiß|0.5 TL Backnatron|200 g Brokkoli|1 Stk Paprika rot|150 g Champignons|1 Stk Lauch|2 Zehe Knoblauch|1 TL Ingwer|5 EL Hoisinsoße|2 EL Sambal Oelek|2 TL Hühnerbrühe Pulver|1 TL Zucker|1 EL Crispy Chiliöl|Salz',
    steps: [
      'Hähnchenbrust in kleine Stücke schneiden. Mit 2 TL dunkler Sojasauce, Speisestärke, 2 EL Öl, weißem Pfeffer und Backnatron vermengen und mindestens 20 Minuten ziehen lassen.',
      'Brokkoli in kleine Röschen, Paprika in Streifen, Champignons in Scheiben und Lauch in Ringe schneiden.',
      'Fleisch in 1 EL Öl im Wok scharf anbraten, bis es durch ist, und herausnehmen.',
      'Brokkoli und Paprika in derselben Pfanne kurz und kräftig anbraten, bis sie Farbe bekommen, und herausnehmen.',
      'Champignons scharf anbraten, bis sie leicht zusammenfallen. Lauch zugeben, kurz mitbraten und beides herausnehmen.',
      'Das restliche Öl in die Pfanne geben und Ingwer und gepressten Knoblauch kurz anbraten, bis sie duften.',
      'Hoisinsoße und Sambal Oelek zugeben und kurz köcheln lassen.',
      'Hähnchen 1–2 Minuten in der Soße köcheln lassen, dann das Gemüse wieder zugeben.',
      'Hühnerbrühe Pulver, Zucker, 1 TL dunkle Sojasauce und Crispy Chiliöl einrühren und kurz köcheln lassen. Erst am Ende mit Salz abschmecken.',
      'Hinweis: Ist die Soße zu dick, etwas Wasser zugeben. Dazu passt Reis.',
    ],
  },
  'my-youtl2q1': {
    was: '6d19vk5xglmc', type: 'suppe', time: 30,
    ingredients: '200 g Ramen|3 Zehe Knoblauch|1 EL Ingwer|5 Stk Frühlingszwiebel|1 EL Miso Paste|2 EL Erdnussbutter|2 EL Crispy Chiliöl|400 ml Hühnerbrühe|400 ml Kokosmilch|250 g Hackfleisch gemischt|1 EL Sojasauce|1 EL Austernsauce|2 Stk Pak Choi|2 Stk Ei|2 EL Sonnenblumenöl',
    steps: [
      'Eier 6,5–7 Minuten weich kochen, in Eiswasser abkühlen lassen, pellen und halbieren.',
      'Knoblauch und Ingwer fein hacken, Frühlingszwiebeln in Ringe schneiden, Pak Choi längs halbieren.',
      '1 EL Öl in einer Pfanne erhitzen und das Hackfleisch goldbraun anbraten. Sojasauce und Austernsauce unterrühren, bis es glasiert ist. Herausnehmen.',
      'In derselben Pfanne den Pak Choi mit der Schnittseite nach unten goldbraun anrösten.',
      'In einem Topf Knoblauch, Ingwer und etwa die Hälfte der Frühlingszwiebeln im restlichen Öl anschwitzen, bis sie duften.',
      'Miso, Erdnussbutter und 1 EL Crispy Chiliöl unterrühren.',
      'Hühnerbrühe und Kokosmilch angießen, glatt rühren und 5–10 Minuten sanft köcheln lassen.',
      'Ramen nach Packungsangabe kochen, abgießen und auf zwei Schüsseln verteilen.',
      'Brühe darübergießen und mit Hackfleisch, Pak Choi und Ei belegen.',
      'Mit den restlichen Frühlingszwiebeln und Crispy Chiliöl anrichten.',
      'Hinweis: Im Original mit Hähnchenhack.',
    ],
  },
  'my-uevgtqpf': {
    was: '1a1mm6x18s6nc9',
    ingredients: '250 g Mie-Nudeln|3 Stk Frühlingszwiebel|125 g Brokkoli|1 Stk Möhre|0.25 Stk Spitzkohl|1 Stk Zwiebel|2 Stk Ei|100 g Sojasprossen|3 EL Sonnenblumenöl|3 EL Sojasauce|3 EL Dunkle Sojasauce|1 EL Sesamöl|Salz',
    steps: [
      'Nudeln nach Packungsangabe kochen, kalt abschrecken und mit 1 TL Öl vermischen, damit sie nicht kleben.',
      'Grünen Teil der Frühlingszwiebeln in Ringe schneiden und beiseitestellen. Weißen Teil hacken, das restliche Gemüse klein schneiden.',
      'Etwas Öl in einer großen Pfanne erhitzen und zuerst Brokkoli und Möhre anbraten.',
      'Zwiebel, weißen Teil der Frühlingszwiebeln und Spitzkohl zugeben und weiterbraten.',
      'Eier mit etwas Salz verquirlen. Gemüse zur Seite schieben, etwas Öl in die freie Stelle geben, die Eier kurz stocken lassen und mit dem Gemüse vermischen.',
      'Sojasauce, dunkle Sojasauce und Sesamöl verrühren.',
      'Alles zur Seite schieben, Nudeln zugeben, leicht andrücken und etwa 2 Minuten kräftig anbraten.',
      'Soße zugeben und alles vermischen.',
      'Sojasprossen und grüne Frühlingszwiebelringe unterheben und 1 Minute mitbraten.',
    ],
  },
  'my-wpn62ik4': {
    was: '19b25rb17xn257', time: 40, sides: { S: 'Jasminreis' },
    ingredients: '300 g Rinderhüfte|2 EL Sojasauce|2 TL Speisestärke|2 Stk Zwiebel|300 g Brokkoli|80 g Grüne Bohnen|4 EL Helle Sojasauce|1 EL Sesamöl|3 EL Dunkle Sojasauce|50 ml Gemüsebrühe|2 EL Sonnenblumenöl|S:150 g Jasminreis',
    steps: [
      'S:Jasminreis nach Packungsangabe kochen.',
      'Rindfleisch quer zur Faser in dünne Streifen schneiden, mit 2 EL Sojasauce und Speisestärke vermischen und beiseitestellen.',
      'Brokkoli in kleine Röschen teilen, Bohnen putzen, Zwiebeln in Spalten schneiden.',
      'Grüne Bohnen etwa 8 Minuten in Salzwasser kochen und abgießen. Roh sind sie nicht genießbar.',
      'Helle und dunkle Sojasauce, Sesamöl und Gemüsebrühe zu einer Soße verrühren.',
      'Brokkoli in 1 EL Öl anbraten, Bohnen zugeben, 4–5 Minuten weiterbraten und herausnehmen.',
      'Restliches Öl stark erhitzen und das Fleisch darin scharf anbraten. Vor dem ersten Wenden etwa 2–3 Minuten nicht bewegen.',
      'Zwiebeln zugeben und mitbraten.',
      'Soße angießen und kurz aufkochen lassen.',
      'Brokkoli und Bohnen wieder zugeben, durchmischen und abschmecken.',
      'Hinweis: Ohne dunkle Sojasauce 2 TL Zucker in die Soße geben.',
    ],
  },
  'my-0lhslmo1': {
    was: '1fvfatuptxyuc', time: 60, sides: { S: 'Jasminreis', G: 'Wokgemüse' },
    ingredients: '400 g Hähnchenbrustfilet|1 EL Sojasauce|50 ml Milch|180 ml Sprudelwasser|110 g Weizenmehl|60 g Speisestärke|1 TL Backpulver|1 EL Sonnenblumenöl|0.75 TL Salz|500 ml Frittieröl|1 Stk Möhre|50 ml Reisessig|25 g Zucker|4 EL Dunkle Sojasauce|3 EL Helle Sojasauce|1 Zehe Knoblauch|10 g Ingwer|150 ml Hühnerbrühe|S:150 g Jasminreis|G:100 g Champignons|G:1 Stk Möhre|G:1 Stk Paprika rot|G:100 g Zuckerschoten|G:100 g Sojasprossen|G:2 EL Sonnenblumenöl|G:2 EL Sojasauce|G:1 TL Sesamöl',
    steps: [
      'Eine Möhre schälen und in feine Stifte hobeln. Reisessig, 50 ml Wasser, Zucker und 1 Prise Salz verrühren und die Möhre darin bis zum Servieren ziehen lassen.',
      'Hähnchenbrust waagerecht halbieren, mit 1 EL Sojasauce einstreichen und nach Möglichkeit 30 Minuten marinieren.',
      'S:Jasminreis nach Packungsangabe kochen.',
      'Für die Soße Knoblauch und Ingwer fein hacken und mit dunkler und heller Sojasauce und Hühnerbrühe aufkochen. 1 EL Stärke mit etwas kaltem Wasser verrühren, einrühren und kurz köcheln lassen, bis die Soße bindet.',
      'Mehl, restliche Stärke, Backpulver und restliches Salz vermischen. Milch, Sprudelwasser und 1 EL Öl kurz unterrühren.',
      'Frittieröl auf 175–180 °C erhitzen. Hähnchen durch den Teig ziehen und goldbraun und vollständig durchgaren, je nach Dicke etwa 6–8 Minuten.',
      'G:Champignons, Möhre, Paprika und Zuckerschoten klein schneiden und in einer heißen Pfanne mit 2 EL Öl kräftig anbraten.',
      'G:Sojasauce zugeben, zum Schluss die Sojasprossen 1 Minute mitbraten und mit Sesamöl verfeinern.',
      'Hähnchen in Streifen schneiden und mit der Soße und der eingelegten Möhre anrichten.',
    ],
  },
  'my-4pt6sga1': {
    was: 'ay6k82ccodte', time: 50,
    ingredients: '400 g Udon-Nudeln|2 Stk Frühlingszwiebel|3 Stk Champignons|1 Stk Möhre|250 g Brokkoli|1 Stk Paprika rot|1 Stk Chili rot|200 g Rinderfilet|4.5 EL Helle Sojasauce|1 Prise Pfeffer weiß|3 EL Sonnenblumenöl|2 Zehe Knoblauch|0.5 TL Ingwer|2 EL Austernsauce|1 EL Dunkle Sojasauce|1 EL Hoisinsoße|1 EL Brauner Zucker|0.5 EL Honig|1 TL Sesamöl|0.5 EL Reisessig|0.5 EL Crispy Chiliöl|180 ml Rinderbrühe|1 EL Speisestärke',
    steps: [
      'Fleisch in dünne Streifen schneiden, mit 1,5 EL heller Sojasauce, weißem Pfeffer und 1 EL Öl vermengen und etwa 30 Minuten marinieren.',
      'Gemüse waschen und klein schneiden. Frühlingszwiebeln beiseitestellen.',
      'Für die Soße 3 EL helle Sojasauce, Austernsauce, dunkle Sojasauce, Hoisinsoße, Zucker, Honig, Sesamöl, Reisessig, Crispy Chiliöl und Rinderbrühe verrühren.',
      'Speisestärke mit 3 EL kaltem Wasser glatt rühren.',
      '1 EL Öl im Wok erhitzen, das Fleisch 1–2 Minuten scharf anbraten und herausnehmen.',
      'Restliches Öl erhitzen und Champignons, Möhre, Brokkoli, Paprika und Chili anbraten, bis sie etwas weicher werden.',
      'Knoblauch und Ingwer zugeben und kurz mitbraten.',
      'Soße angießen und bei mittlerer Hitze kurz köcheln lassen. Stärkewasser einrühren, bis die Soße andickt.',
      'Udon-Nudeln zugeben, bei Bedarf einen Schuss Wasser, und zugedeckt garen, bis sie sich lösen.',
      'Alles umrühren, bis die Nudeln von der Soße überzogen sind.',
      'Fleisch und Frühlingszwiebeln zugeben und kurz erhitzen.',
    ],
  },
  'my-21xkox4u': {
    was: 'ipzhzx1h5zml',
    ingredients: '250 g Mie-Nudeln|3 Stk Ei|2 Stk Möhre|2 Stk Frühlingszwiebel|2 Zehe Knoblauch|100 g Sojasprossen|2 EL Dunkle Sojasauce|1 EL Sambal Oelek|0.5 TL Salz|0.5 TL Pfeffer weiß|2 EL Austernsauce|0.5 TL MSG|0.5 EL Hoisinsoße|1 TL Sesamöl|3 EL Sonnenblumenöl',
    steps: [
      'Möhren in feine Streifen, Frühlingszwiebeln in Ringe schneiden.',
      'Nudeln 10–20 Minuten in heißes, nicht kochendes Wasser legen, bis sie sich voneinander lösen. Gut abtropfen lassen.',
      'Dunkle Sojasauce, Sambal Oelek, Salz, weißen Pfeffer, Austernsauce, MSG, Hoisinsoße und Sesamöl mit den Nudeln vermengen.',
      'Eier in 1 EL Öl zu Rührei braten und herausnehmen.',
      'Restliches Öl in die Pfanne geben und zuerst die Möhren anbraten.',
      'Sojasprossen und gepressten Knoblauch zugeben und anbraten, bis es duftet.',
      'Nudeln zugeben und 5–7 Minuten braten, dabei immer wieder umrühren.',
      'Frühlingszwiebeln und Ei zugeben und weitere 3–5 Minuten braten.',
    ],
  },
  'my-euvmbvst': {
    was: '1l829in1dh7d7z', time: 35,
    ingredients: '250 g Mie-Nudeln|2 Stk Ei|2 Stk Möhre|2 Stk Frühlingszwiebel|1 Zehe Knoblauch|100 g Sojasprossen|2 EL Dunkle Sojasauce|0.5 EL Sambal Oelek|0.5 TL Salz|0.5 TL Pfeffer weiß|1 EL Austernsauce|0.5 TL MSG|0.5 EL Hoisinsoße|1 TL Sesamöl|2 EL Sonnenblumenöl',
    steps: [
      'Nudeln in einer Schüssel mit kochendem Wasser übergießen und etwa 15 Minuten ziehen lassen, bis sie sich voneinander lösen. Abgießen.',
      'Dunkle Sojasauce, Sambal Oelek, Salz, weißen Pfeffer, Austernsauce, MSG, Hoisinsoße, Sesamöl, 1 EL Öl und den gepressten Knoblauch verrühren und über die Nudeln geben.',
      'Frühlingszwiebeln in Ringe und Möhren in sehr feine Stifte schneiden und zugeben.',
      'Eier in 1 EL Öl zu Rührei braten und mit den Sojasprossen zu den Nudeln geben.',
      'Alles vermengen und bei 180 °C etwa 10 Minuten im Airfryer garen. Zwischendurch zwei- bis dreimal umrühren, damit nichts austrocknet.',
      'Hinweis: Temperatur und Dauer können je nach Airfryer abweichen.',
    ],
  },
  'my-1eaxumuf': {
    was: '69ctio15wffb4', time: 25,
    ingredients: '400 g Rigatoni|500 g Kirschtomaten|250 g Salsiccia|125 g Burrata|1 Zehe Knoblauch|1 Bund Basilikum|30 g Parmigiano Reggiano|5 EL Olivenöl|Salz',
    steps: [
      'Salsiccia aus der Haut lösen, in kleine Stücke zupfen, in 2 EL Olivenöl braun und durch braten und herausnehmen.',
      'Rigatoni in Salzwasser al dente kochen. Etwa 50 ml Nudelwasser aufheben.',
      'Ganze Kirschtomaten mit der Knoblauchzehe in 3 EL Olivenöl 4–5 Minuten anbraten, bis sie aufplatzen, und salzen.',
      'Tomaten und Knoblauch mit der Burrata und dem größten Teil des Basilikums cremig pürieren.',
      'Tomatencreme zurück in die Pfanne geben und die Rigatoni darin schwenken. Mit Nudelwasser cremig rühren.',
      'Salsiccia und geriebenen Parmesan unterheben und mit dem restlichen Basilikum servieren.',
    ],
  },
  'my-z19yo30p': {
    was: '1e5rsay112cl20', type: 'pasta',
    ingredients: '325 g Seidentofu|1 EL Erdnussbutter|2 EL Sojasauce|1 TL Miso Paste|2 TL Reisessig|2 EL Crispy Chiliöl|300 g Rinderhackfleisch|2 Zehe Knoblauch|10 g Ingwer|1 EL Austernsauce|2 TL Mirin|1 EL Sonnenblumenöl|400 g Udon-Nudeln|0.5 Stk Salatgurke|2 Stk Frühlingszwiebel|1 TL Sesam|0.5 Bund Koriander',
    steps: [
      'Seidentofu, Erdnussbutter, 1 EL Sojasauce, Miso und Reisessig im Mixer glatt mixen.',
      'Gurke und Frühlingszwiebeln in feine Streifen schneiden und mischen. Knoblauch und Ingwer fein hacken.',
      'Öl in der Pfanne stark erhitzen, Hackfleisch hineingeben und 2–3 Minuten nicht bewegen, bis es Farbe hat, dann zerteilen.',
      'Mit Mirin ablöschen, Knoblauch, Ingwer, 1 EL Sojasauce und Austernsauce zugeben und 2–3 Minuten weiterbraten.',
      'Udon nach Packungsangabe garen und abgießen.',
      'Udon in Schalen geben. Crispy Chiliöl auf die Tofusoße geben, nicht umrühren, und die Soße über die Nudeln gießen.',
      'Hackfleisch und Gurke daneben anrichten und mit Sesam und Koriander bestreuen.',
      'Hinweis: Die Soße ist kalt. Wer sie warm mag, erwärmt sie kurz, ohne sie zu kochen.',
    ],
  },
  'my-yoz5ex9k': {
    was: 'fgz8a41ugkm98', time: 45,
    ingredients: '15 Stk Burger-Brötchen|500 g Gyros-Fleisch gewürzt|2 Stk Zwiebel|400 g Schmand|200 g Mozzarella|2 Zehe Knoblauch|0.5 Bund Petersilie|100 g Cheddar gerieben|1 EL Sonnenblumenöl|Salz|Pfeffer',
    steps: [
      'Backofen auf 200 °C Ober-/Unterhitze vorheizen. Zwiebeln in Halbmonde schneiden, Petersilie klein hacken, Mozzarella reiben.',
      'Schmand mit Salz, Pfeffer, gepresstem Knoblauch, Petersilie und der Hälfte des Mozzarellas verrühren.',
      'Brötchen halbieren und auf ein mit Backpapier ausgelegtes Blech legen.',
      'Gyros im Öl kräftig anbraten, bis es durch ist. Kurz vor Ende die Zwiebeln zugeben und im Bratensatz mitdünsten. Etwas abkühlen lassen.',
      'Brötchenhälften mit dem Dip bestreichen und Gyros und Zwiebeln darauf verteilen.',
      'Mit dem restlichen Mozzarella und Cheddar bestreuen.',
      '15–20 Minuten backen, bis der Käse geschmolzen und goldbraun ist.',
      'Hinweis: Die Menge reicht für zwei Bleche.',
    ],
  },
  'my-23bc2gic': {
    was: '1mkc86w1f28esu', time: 15,
    ingredients: '2 Scheibe Vollkornbrot|2 EL Frischkäse|1 EL Tomatenmark|80 g Mozzarella|1 TL Pizzagewürz|3 Scheibe Cheddar|4 Scheibe Salami',
    steps: [
      'Mozzarella reiben. Knapp die Hälfte mit Frischkäse, Tomatenmark und Pizzagewürz vermengen und die Brote damit bestreichen.',
      'Cheddar und Salami auf die Brote legen. Ohne Bake-Funktion die Salami unter den Käse legen, damit sie nicht wegweht.',
      '6 Minuten bei 180 °C im Airfryer backen, am besten mit der Bake-Funktion.',
      'Den restlichen Mozzarella daraufgeben und weitere 4 Minuten backen.',
    ],
  },
  'my-sxz5pibs': {
    was: '1ddzdko98thz4', time: 30, sides: { S: 'Reis' },
    ingredients: '600 g Hähnchenbrustfilet|1 EL Olivenöl|2 EL Speisestärke|1 TL Backpulver|Salz|Pfeffer|1 EL Honig|2 EL Sojasauce|1 Stk Limette|1 EL Süß-Sauer-Soße|1 TL Gochujang|1 Zehe Knoblauch|1 TL Tomatenketchup|1 TL Crispy Chiliöl|S:150 g Langkornreis|1 TL Sesam|1 Stk Frühlingszwiebel',
    steps: [
      RICE,
      'Hähnchenbrust in kleine Stücke schneiden und mit Olivenöl, Speisestärke, Backpulver, Salz und Pfeffer vermengen.',
      'Bei 180 °C etwa 7 Minuten im Airfryer backen, wenden und weitere 7 Minuten backen, bis es rundherum knusprig ist.',
      'In einer großen Schüssel 2 EL Wasser, Honig, Sojasauce, den Saft der Limette, Süß-Sauer-Soße, Gochujang, gepressten Knoblauch, Tomatenketchup und Crispy Chiliöl verrühren.',
      'Das heiße Hähnchen in die Soße geben und vermengen, bis jedes Stück glasiert ist.',
      'Mit Sesam und Frühlingszwiebel bestreuen und sofort servieren.',
      'Hinweis: Im Backofen geht es auch, etwa 20–25 Minuten bei 200 °C Umluft.',
    ],
  },
  'my-ivgriw0w': {
    was: '45pg86bi9u9u', type: 'pasta',
    ingredients: '500 g Schweinehackfleisch|2 TL Knoblauchpaste|2 TL Ingwerpaste|2 EL Gochujang|3 EL Sojasauce|2 EL Honig|2 EL Mirin|1 EL Sesamöl|500 ml Hühnerbrühe|250 g Cavatappi|1 TL Sesam|1 Stk Frühlingszwiebel|2 TL Crispy Chiliöl|1 EL Sonnenblumenöl',
    steps: [
      'Hackfleisch in einer großen, tiefen Pfanne im Öl 6–8 Minuten kräftig braun und krümelig braten.',
      'Knoblauchpaste und Ingwerpaste zugeben und 1 Minute mitbraten.',
      'Gochujang, Sojasauce, Honig, Mirin und Sesamöl einrühren und kurz karamellisieren lassen.',
      'Hühnerbrühe angießen und aufkochen. Cavatappi einrühren und zugedeckt bei mittlerer Hitze nach Packungszeit garen, meist 10–12 Minuten. Öfter umrühren und bei Bedarf etwas Wasser zugeben.',
      'Deckel abnehmen und 1–2 Minuten einkochen lassen, bis die Soße klebrig an den Nudeln haftet.',
      'Mit Frühlingszwiebel, Sesam und Crispy Chiliöl anrichten.',
    ],
  },
  'my-8dnuhb2i': {
    was: '2otz7f1ez7n9l', servings: 4, time: 40,
    ingredients: '675 g Hähnchenbrustfilet|4 EL Sojasauce|1 Stk Ei|0.5 TL Salz|0.25 TL Pfeffer|1 TL Knoblauchpulver|60 g Kartoffelstärke|500 ml Frittieröl|60 g Gochujang|2 EL Brauner Zucker|2 EL Honig|1 EL Reisessig|1 EL Tomatenketchup|1 EL Sesamöl|5 Zehe Knoblauch|1 EL Butter',
    steps: [
      'Hähnchenbrust in mundgerechte Würfel schneiden. Mit der Hälfte der Sojasauce, Ei, Salz, Pfeffer und Knoblauchpulver mischen und 15 Minuten ziehen lassen.',
      'Hähnchenstücke in der Kartoffelstärke wenden und überschüssige Stärke abschütteln.',
      'Frittieröl auf 175 °C erhitzen und das Hähnchen portionsweise 4–5 Minuten goldbraun und durch frittieren. Auf Küchenpapier abtropfen lassen.',
      'Knoblauch hacken und in der Butter bei mittlerer Hitze kurz anschwitzen.',
      'Gochujang, restliche Sojasauce, braunen Zucker, Honig, Reisessig, Tomatenketchup und Sesamöl zugeben und 2–3 Minuten einkochen lassen, bis die Soße dicklich ist.',
      'Hähnchen in die Soße geben, vermengen und sofort servieren.',
      'Hinweis: Dazu passt Reis.',
    ],
  },
  'my-mte4u47m': {
    was: 'tqhp7j4upsgt', time: 35,
    ingredients: '300 g Hähnchenbrustfilet|1 Stk Paprika rot|0.25 Stk Chinakohl|0.5 Stk Zucchini|150 g Brokkoli|2 Blatt Kaffirlimettenblätter|1 Stk Zitronengras|200 ml Kokosmilch|100 ml Milch|2 EL Gelbe Currypaste|1 EL Zucker|3 TL Fischsauce|1 TL Hühnerbrühe Pulver|2 TL Speisestärke|2 EL Sonnenblumenöl',
    steps: [
      'Hähnchenbrust in Streifen schneiden, mit 1 TL Fischsauce und 1 TL Speisestärke mischen und 10 Minuten ziehen lassen. Gemüse in mundgerechte Stücke schneiden.',
      '1 EL Öl im Wok erhitzen, Hähnchen rundherum anbraten und herausnehmen.',
      'Brokkoli, Paprika und Zucchini 3–4 Minuten anbraten und herausnehmen.',
      'Restliches Öl erhitzen und das angedrückte Zitronengras und die Kaffirlimettenblätter leicht anschwitzen.',
      'Gelbe Currypaste zugeben und bei niedriger Hitze kurz anbraten.',
      'Kokosmilch und Milch angießen und mit Zucker, 2 TL Fischsauce und Hühnerbrühe Pulver würzen.',
      'Hähnchen, Gemüse und Chinakohl zugeben und etwa 5 Minuten köcheln lassen, bis das Fleisch durch ist.',
      '1 TL Speisestärke mit etwas kaltem Wasser verrühren und die Soße damit andicken. Zitronengras und Limettenblätter herausnehmen.',
      'Hinweis: Dazu passt Jasminreis.',
    ],
  },
  'my-1o93vf64': {
    was: '1ep10s11s0rigr', time: 25,
    ingredients: '150 g Langkornreis|2 Stk Hähnchenbrustfilet|2 Zehe Knoblauch|10 g Ingwer|2 Stk Ei|2 Stk Frühlingszwiebel|2 EL Hoisinsoße|3 TL Helle Sojasauce|1 TL Dunkle Sojasauce|1 TL Austernsauce|1 TL Reisessig|1 TL Speisestärke|3 EL Sonnenblumenöl|1 TL Sesamöl',
    steps: [
      'Reis nach Packungsangabe kochen, am besten schon am Vortag, und im Kühlschrank auskühlen lassen. Kalter Reis klebt beim Braten nicht.',
      'Hoisinsoße, 2 TL helle Sojasauce, dunkle Sojasauce, Austernsauce und Reisessig verrühren.',
      'Hähnchen klein schneiden und mit Speisestärke, 1 TL heller Sojasauce und 1 TL Öl mischen. Knoblauch und Ingwer hacken, Frühlingszwiebeln in Ringe schneiden, Weiß und Grün getrennt.',
      'Im Wok 1 EL Öl erhitzen, Hähnchen 3–4 Minuten goldbraun und durch braten und herausnehmen.',
      'Restliches Öl zugeben, Eier hineingeben und leicht stocken lassen.',
      'Eier beiseiteschieben, weiße Teile der Frühlingszwiebeln, Knoblauch und Ingwer 30 Sekunden anbraten.',
      'Reis zugeben, auflockern und 1–2 Minuten anbraten.',
      'Hähnchen und Soße zugeben und 2–3 Minuten unter Wenden braten.',
      'Grüne Frühlingszwiebeln zugeben und 1 Minute mitbraten. Vom Herd nehmen und mit Sesamöl beträufeln.',
    ],
  },
  'my-9b2rjazv': {
    was: '13ys30jmkzfcj', time: 45,
    ingredients: '0.5 Stk Spitzkohl|400 g Rinderhackfleisch|600 g Kartoffeln festkochend|1 Stk Zwiebel|3 Zehe Knoblauch|3 EL Tomatenmark|800 ml Rinderfond|1 EL Sonnenblumenöl|2 TL Paprikapulver edelsüß|1 TL Currypulver|1 TL Majoran|0.5 TL Chiliflocken|0.5 TL Kreuzkümmel|Salz|Pfeffer|100 g Schmand|0.5 Bund Petersilie',
    steps: [
      'Kartoffeln schälen und in etwa 1,5 cm große Würfel schneiden. Spitzkohl in feine Streifen schneiden, Zwiebel und Knoblauch würfeln.',
      'Hackfleisch in einer großen, tiefen Pfanne im Öl krümelig braun braten.',
      'Zwiebel und Knoblauch zugeben und kurz mitbraten.',
      'Tomatenmark zugeben und anrösten.',
      'Spitzkohl zugeben und mitbraten, bis er etwas zusammenfällt.',
      'Mit Rinderfond aufgießen, Kartoffeln zugeben und zugedeckt bei mittlerer Hitze etwa 15 Minuten köcheln lassen.',
      'Paprikapulver, Currypulver, Majoran, Chiliflocken und Kreuzkümmel zugeben und offen weitere 5–10 Minuten köcheln lassen, bis die Kartoffeln gar sind. Mit Salz und Pfeffer abschmecken.',
      'Mit einem Klecks Schmand und gehackter Petersilie anrichten.',
    ],
  },
  'my-2ujfkv41': {
    was: '1e43rms1oj9s9q', cuisine: 'de', time: 40,
    ingredients: '500 g Hackfleisch gemischt|1 TL Salz|1 TL Pfeffer|1 TL Paprikapulver edelsüß|350 g Nudeln|1 Stk Zwiebel|2 Stk Lauch|1 Pck Petrella Kräuterkäse|1 Pck Petrella Lauch|400 ml Gemüsebrühe|150 ml Sahne|1 TL Café de Paris Gewürz|1 EL Sonnenblumenöl|0.5 Bund Petersilie',
    steps: [
      'Enden vom Lauch abschneiden, Lauch längs aufschneiden, waschen und in 1 cm dicke Ringe schneiden. Zwiebel fein würfeln.',
      'Öl in einer großen Pfanne erhitzen und das Hackfleisch darin scharf anbraten.',
      'Hitze reduzieren, Zwiebel, Salz, Pfeffer und Paprikapulver zugeben und vermischen.',
      'Nach 2–3 Minuten den Lauch zugeben und weitere 2–3 Minuten mitbraten.',
      'Mit Gemüsebrühe ablöschen, aufkochen und zugedeckt 10–15 Minuten bei kleiner Hitze köcheln lassen.',
      'Nudeln in Salzwasser 1 Minute kürzer als angegeben kochen. Etwas Nudelwasser aufheben.',
      'Beide Petrella-Käse in die Soße einrühren.',
      'Mit Café-de-Paris-Gewürz, Salz und Pfeffer abschmecken und mit Sahne und etwas Nudelwasser cremig rühren.',
      'Nudeln unterrühren und 1–2 Minuten ziehen lassen. Mit Petersilie bestreuen.',
    ],
  },
  'my-43w28qar': {
    was: '1u6loyif57te', title: 'Butter Chicken mit Jasminreis & Naan-Brot', time: 75, sides: { S: 'Jasminreis und Naan-Brot' },
    ingredients: '800 g Hähnchenbrustfilet|8 Zehe Knoblauch|150 g Joghurt natur|2.5 TL Salz|3 TL Kreuzkümmel|3.5 TL Garam Masala|3.5 TL Paprikapulver edelsüß|1.5 TL Currypulver|3 Stk Zwiebel rot|3 EL Sonnenblumenöl|700 g Passierte Tomaten|600 ml Sahne|3 EL Mango Chutney|80 g Butter|S:350 g Jasminreis|S:5 Stk Naan-Brot',
    steps: [
      'Hähnchenbrust in etwa 4 cm große Stücke schneiden und den Knoblauch fein hacken.',
      'Hähnchen mit Joghurt, der Hälfte des Knoblauchs, 1,5 TL Salz, 1,5 TL Kreuzkümmel, 2 TL Garam Masala und 2 TL Paprikapulver vermengen und etwa 30 Minuten im Kühlschrank marinieren.',
      'Rote Zwiebeln halbieren und in Scheiben schneiden.',
      '2 EL Öl in einer großen Pfanne erhitzen, das Hähnchen rundherum etwa 5 Minuten kräftig anbraten und herausnehmen.',
      '1 EL Öl in die Pfanne geben und die Zwiebeln anbraten. Restlichen Knoblauch kurz mitbraten.',
      'Passierte Tomaten, Sahne, Butter, Mango Chutney, Currypulver und die restlichen Gewürze zugeben und abgedeckt bei mittlerer Hitze etwa 15 Minuten köcheln lassen.',
      'Soße fein pürieren.',
      'Hähnchen samt Fleischsaft zurück in die Soße geben und bei niedriger Hitze weitere 5 Minuten köcheln lassen, bis es vollständig gar ist.',
      'S:Jasminreis nach Packungsangabe kochen.',
      'S:Naan-Brot im Ofen nach Packungsangabe erwärmen.',
    ],
  },
  'my-6nne1y21': {
    was: '19p327zji8q4v', meal: 'dessert', servings: 6, time: 25,
    ingredients: '250 g Mascarpone|250 g Speisequark|60 g Puderzucker|400 ml Sahne|2 Pck Vanillezucker|1.5 Pck Lotus Biscoff Kekse|150 g Lotus Biscoff Creme|100 ml Milch',
    steps: [
      'Mascarpone mit Speisequark und Puderzucker glatt verrühren.',
      'Sahne mit Vanillezucker steif schlagen und unter die Mascarponecreme heben.',
      'Lotus-Creme etwa 20 Sekunden in der Mikrowelle erwärmen, bis sie flüssig ist.',
      'Einige Kekse für die Dekoration beiseitelegen. Die übrigen kurz in Milch tauchen und den Boden einer Auflaufform damit auslegen.',
      'Kekse mit Mascarponecreme bedecken und flüssige Lotus-Creme darüber verteilen.',
      'So weiterschichten, bis alles aufgebraucht ist. Mit Creme abschließen.',
      'Mindestens 2 Stunden kalt stellen.',
      'Die restlichen Kekse zerbröseln und vor dem Servieren darüberstreuen.',
    ],
  },
  'my-zjjolnmu': {
    was: '1mcybnr1dettxh', time: 35, sides: { S: 'Reis' },
    ingredients: '300 g Garnelen roh TK|1 Stk Zwiebel|1 Stk Paprika rot|1 Zehe Knoblauch|1 TL Ingwer|250 ml Kokosmilch|200 ml Gemüsebrühe|1 TL Currypaste rot|2 EL Tomatenmark|2 EL Sonnenblumenöl|1 TL Currypulver|1 TL Paprikapulver edelsüß|Pfeffer|1 EL Fischsauce|1 Stk Limette|0.5 Bund Petersilie|S:150 g Langkornreis',
    steps: [
      'S:Langkornreis nach Packungsangabe kochen.',
      'Garnelen auftauen lassen und trocken tupfen. Zwiebel fein würfeln, Paprika in Stücke schneiden, Knoblauch und Ingwer fein hacken.',
      'Garnelen mit Pfeffer, Paprikapulver und Currypulver vermengen.',
      '1 EL Öl in einer Pfanne erhitzen, die Garnelen etwa 1 Minute je Seite anbraten und herausnehmen.',
      'Restliches Öl in die Pfanne geben und die Zwiebel darin glasig dünsten.',
      'Paprika, Knoblauch und Ingwer zugeben und etwa 3 Minuten anbraten.',
      'Currypaste und Tomatenmark zugeben und 1–2 Minuten unter Rühren anrösten.',
      'Gemüsebrühe und Kokosmilch einrühren und 8–10 Minuten köcheln lassen, bis die Soße leicht eindickt.',
      'Garnelen zurück in die Soße geben und etwa 2 Minuten ziehen lassen, bis sie durchgehend rosa und nicht mehr glasig sind.',
      'Mit Fischsauce und Limettensaft abschmecken, mit gehackter Petersilie bestreuen und mit dem Reis servieren.',
      'Hinweis: Für mehr Schärfe etwas mehr Currypaste nehmen.',
    ],
  },
  'my-7cuxadef': {
    was: 'o54hx1qn9c2f', time: 35,
    ingredients: '500 g Hähnchenbrustfilet|55 g Speisestärke|8 TL Helle Sojasauce|0.5 TL Salz|1 TL Pfeffer weiß|1.5 TL Sesamöl|150 g Ungesalzene Cashewkerne|2 Stk Zwiebel|1 Stk Paprika rot|1 Stk Paprika grün|3 Stk Frühlingszwiebel|2 EL Austernsauce|1.5 EL Brauner Zucker|1 EL Reisessig|4 Zehe Knoblauch|1 EL Ingwer|1 Stk Chili rot|120 ml Sonnenblumenöl',
    steps: [
      'Hähnchenbrust in mundgerechte Stücke schneiden. Mit 2 TL Sojasauce, Salz, Pfeffer und 0,5 TL Sesamöl vermengen, dann 50 g Speisestärke unterrühren und 5–10 Minuten ruhen lassen.',
      'Zwiebeln und Paprika in Stücke, Frühlingszwiebeln in Ringe schneiden. Knoblauch, Ingwer und Chili fein hacken.',
      'Für die Soße die restliche Sojasauce (2 EL) mit Austernsauce, Zucker, Reisessig und 1 TL Sesamöl verrühren. Die übrige Speisestärke (1 TL) getrennt in 3 EL kaltem Wasser auflösen.',
      'Sonnenblumenöl in einer großen Pfanne erhitzen und die Cashewkerne darin goldbraun rösten. Herausnehmen.',
      'Hähnchen im selben Öl in zwei Portionen je 4–5 Minuten knusprig braten, bis es innen nicht mehr rosa ist. Herausnehmen.',
      'Öl bis auf 1–2 EL abgießen. Zwiebeln und Paprika 2–3 Minuten kräftig anbraten.',
      'Knoblauch, Ingwer und Chili zugeben und 30 Sekunden mitbraten.',
      'Soße zugeben und kurz aufkochen, bis sie leicht karamellisiert.',
      'Hähnchen zurück in die Pfanne geben, Stärkewasser zugießen und 20–30 Sekunden schwenken, bis die Soße glänzt.',
      'Cashewkerne und Frühlingszwiebeln untermischen und sofort servieren.',
      'Hinweis: Dazu passt Reis.',
    ],
  },
  'my-kj67c4u3': {
    was: '1gj9gjlvh5p4f', time: 40,
    ingredients: '2 EL Helle Sojasauce|2 EL Mirin|1 EL Brauner Zucker|1 TL Dunkle Sojasauce|2 Stk Hähnchenbrustfilet|1 TL Speisestärke|3 EL Sonnenblumenöl|150 g Langkornreis|2 Stk Ei|2 Zehe Knoblauch|1 TL Ingwer|3 Stk Frühlingszwiebel|1 TL Sesamöl',
    steps: [
      'Langkornreis am besten am Vortag kochen und im Kühlschrank auskühlen lassen.',
      'Für die Teriyaki-Soße helle und dunkle Sojasauce, Mirin und Zucker verrühren, bis sich der Zucker löst.',
      'Hähnchenbrust klein würfeln und mit 1 EL der Soße, Speisestärke und 1 TL Öl mischen. Knoblauch und Ingwer fein hacken, Frühlingszwiebeln in Ringe schneiden, Weiß und Grün trennen.',
      'Einen Wok erhitzen, 1 EL Öl zugeben und das Hähnchen darin flach verteilt je Seite 1 Minute anbraten. Herausnehmen.',
      'Wok auswischen, das restliche Öl erhitzen und die verquirlten Eier hineingeben. Sobald sie unten fest werden, an den Rand schieben.',
      'Weiße Teile der Frühlingszwiebeln, Knoblauch und Ingwer zugeben und 30 Sekunden anbraten.',
      'Kalten Reis zugeben, auflockern und 1–2 Minuten anbraten.',
      'Restliche Teriyaki-Soße zugeben und 1–2 Minuten mitbraten.',
      'Hähnchen zurück in den Wok geben und 3–4 Minuten unter Rühren braten, bis es durchgegart ist.',
      'Grüne Teile der Frühlingszwiebeln und Sesamöl zugeben und noch einmal durchschwenken.',
    ],
  },
  'my-pmssxlkc': {
    was: '1ej4cjm1ba6698', meal: 'dessert', servings: 6, time: 150,
    ingredients: '5 Stk Ei|100 g Zucker|1 Prise Salz|500 g Mascarpone|20 g Kaffee gemahlen|1 EL Amaretto|200 g Löffelbiskuits|2 EL Backkakao',
    steps: [
      'Aus dem gemahlenen Kaffee etwa 200 ml starken Kaffee kochen und abkühlen lassen (oder 200 ml Espresso nehmen).',
      'Eier trennen. Eiweiß mit dem Salz steif schlagen.',
      'Eigelb mit dem Zucker aufschlagen, bis die Masse fast weiß ist. Mascarpone unterrühren, bis die Creme dick und luftig ist.',
      'Eischnee vorsichtig unter die Creme heben.',
      'Kaffee in eine flache Schale geben und den Amaretto zugeben. Löffelbiskuits nur auf einer Seite kurz eintauchen.',
      'Biskuits, Creme, Biskuits und Creme in eine Form schichten. Die Creme bis in die Ecken streichen.',
      'Mindestens 2 Stunden im Kühlschrank durchziehen lassen.',
      'Kurz vor dem Servieren mit Backkakao bestäuben.',
      'Hinweis: Enthält rohe Eier. Nur sehr frische Eier nehmen, durchgehend kühlen und innerhalb von 24 Stunden aufessen.',
    ],
  },
  'my-uzn8x5u7': {
    was: '1dpj1rz1uqq9qh', meal: 'dessert', servings: 10,
    ingredients: '400 g Mascarpone|600 ml Sahne|3 EL Puderzucker|1 TL Vanillepaste|1 Pck Bio Orangenschalenabrieb|500 g Spekulatiuskekse|1 Glas Spekulatiuscreme|200 ml Milch',
    steps: [
      'Mascarpone, kalte Sahne, Puderzucker, Vanillepaste und Orangenschalenabrieb in einer Schüssel zusammen steif schlagen.',
      'Boden einer Auflaufform mit einem Viertel der Spekulatiuskekse auslegen (etwa 16 Stück) und mit etwas kalter Milch beträufeln.',
      'Ein Drittel der Mascarponecreme darauf glatt streichen.',
      'Kekse, Milch und Creme noch zweimal genauso schichten, sodass es drei Schichten Creme sind.',
      'Spekulatiuscreme etwa 20 Sekunden in der Mikrowelle erwärmen und auf der letzten Cremeschicht verteilen.',
      'Restliche Kekse jeweils etwa 2 Sekunden in die übrige Milch tauchen und obenauf legen.',
      'Mindestens 8 Stunden, am besten über Nacht, in den Kühlschrank stellen.',
      'Hinweis: Statt Milch geht auch frisch gepresster Orangensaft.',
    ],
  },
  'my-5abgb0po': {
    was: '11a1ese1nh76my', meal: 'dessert',
    ingredients: '250 g Mascarpone|500 g Magerquark|150 g Puderzucker|2 Pck Vanillezucker|3 EL Zitrone|200 ml Sahne|2 Pck Sahnesteif|300 g Erdbeeren|1 Stk Weiße Kuvertüre',
    steps: [
      'Sahne mit dem Sahnesteif steif schlagen und beiseitestellen.',
      'Mascarpone, Magerquark, 130 g Puderzucker, Vanillezucker und 2 EL Zitronensaft verrühren.',
      'Sahne unter die Creme heben.',
      'Erdbeeren mit dem restlichen Puderzucker (2 EL) und 1 EL Zitronensaft fein pürieren.',
      'Creme auf 6 kleine oder 4 große Gläser verteilen und das Erdbeerpüree daraufgeben.',
      'Weiße Kuvertüre darüberreiben und bis zum Servieren kalt stellen.',
      'Hinweis: Außerhalb der Saison gehen auch aufgetaute Erdbeeren aus der Tiefkühltruhe.',
    ],
  },
  'my-5ldauyo8': {
    was: 'r71246cu2haa', meal: 'dessert', servings: 8, time: 210,
    ingredients: '250 g Spekulatiuskekse|500 g Mascarpone|400 ml Sahne|80 g Zucker|1 TL Vanillepaste|150 ml Milch|1 EL Backkakao|100 g Cornflakes|150 g Zartbitterschokolade',
    steps: [
      'Milch mit dem Backkakao zu Kakao verrühren.',
      'Mascarpone, Sahne, Zucker und Vanillepaste zu einer festen Creme aufschlagen.',
      'Die Hälfte der Spekulatiuskekse kurz in den Kakao tauchen und eine Form damit auslegen. Die Hälfte der Creme darauf verstreichen.',
      'Mit den restlichen Keksen und der restlichen Creme eine zweite Schicht legen.',
      'Zartbitterschokolade schmelzen und mit den Cornflakes vermengen.',
      'Cornflakes auf der Creme verteilen.',
      'Mindestens 3 Stunden, am besten über Nacht, in den Kühlschrank stellen, bis die Schokolade fest ist.',
    ],
  },
  'my-p7d61m6n': {
    was: 'p8pbs1ctf3j8', time: 35,
    ingredients: '400 g Rinderhackfleisch|1 Stk Zwiebel|500 g Passierte Tomaten|400 ml Gemüsebrühe|1 Stk Paprika rot|1 Dose Mais|250 g Champignons|200 g Schmelzkäse|100 ml Sahne|2 TL Italienische Kräuter|0.5 Bund Petersilie|1 EL Sonnenblumenöl|Salz|Pfeffer',
    steps: [
      'Zwiebel und Paprika würfeln, Champignons in Scheiben schneiden, Mais abtropfen lassen, Petersilie hacken.',
      'Hackfleisch im Öl etwa 6 Minuten krümelig braun braten.',
      'Zwiebel und Champignons zugeben und 4 Minuten mitbraten.',
      'Paprika, Mais, passierte Tomaten, Gemüsebrühe und italienische Kräuter zugeben, aufkochen und 10 Minuten köcheln lassen.',
      'Schmelzkäse und Sahne einrühren und bei kleiner Hitze rühren, bis der Käse geschmolzen ist.',
      'Mit Salz und Pfeffer abschmecken und mit Petersilie bestreuen. Vorsicht mit dem Salz, Brühe und Schmelzkäse bringen schon viel mit.',
      'Hinweis: Am nächsten Tag schmeckt die Suppe noch besser. Champignons aus der Dose gehen auch, dann erst mit der Brühe zugeben.',
    ],
  },
  'my-fpfg4kgs': {
    was: '142ur1dswlwlp', time: 70,
    ingredients: '1 kg Kartoffeln festkochend|500 g Rinderhackfleisch|1 Stk Zwiebel|1 Zehe Knoblauch|550 ml Milch|150 g Butter|2.5 EL Weizenmehl|250 g Mozzarella|1 TL Oregano getrocknet|1 TL Paprikapulver edelsüß|1 EL Sonnenblumenöl|Muskatnuss|Salz|Pfeffer',
    steps: [
      'Kartoffeln schälen, klein schneiden und in kochendem Salzwasser 20–25 Minuten weich kochen.',
      'Zwiebel und Knoblauch fein würfeln, Mozzarella reiben. Backofen auf 180 °C Ober-/Unterhitze vorheizen.',
      'Hackfleisch im Öl etwa 6 Minuten krümelig braun braten.',
      'Zwiebel und Knoblauch zugeben und 3 Minuten mitbraten. Mit Salz, Pfeffer, Paprikapulver und Oregano würzen.',
      'Kartoffeln abgießen und mit 100 g Butter und 250 ml warmer Milch stampfen. Mit Salz, Pfeffer und Muskat abschmecken.',
      'Für die Béchamel 50 g Butter schmelzen und das Mehl darin 1 Minute anschwitzen. Nach und nach 300 ml Milch einrühren und unter Rühren 5 Minuten köcheln lassen, bis die Soße cremig ist. Mit Salz, Pfeffer und Muskat würzen.',
      'Kartoffelbrei in eine Auflaufform streichen, das Hackfleisch darauf verteilen und die Béchamel darübergießen. Mit Mozzarella bestreuen.',
      'Den Auflauf 20 Minuten backen, bis der Käse goldbraun ist.',
      'Hinweis: Mit mehligkochenden Kartoffeln wird der Brei lockerer. Festkochende nur stampfen und nicht pürieren, sonst wird er klebrig.',
    ],
  },
  'my-bt2g10os': {
    was: '5v6mnp1dwm19h', time: 40, sides: { S: 'Jasminreis' },
    ingredients: '400 g Hähnchenschenkelfilet|2 EL Helle Sojasauce|1 TL Shaoxing-Reiswein|1 EL Speisestärke|7 TL Sonnenblumenöl|2 EL Shacha-Sauce|2 EL Erdnussbutter|1 EL Austernsauce|1 TL Currypulver|2 TL Zucker|120 ml Hühnerbrühe|3 Zehe Knoblauch|15 g Ingwer|1 Stk Zwiebel|1 Stk Paprika rot|2 Stk Frühlingszwiebel|S:225 g Jasminreis',
    steps: [
      'S:Jasminreis nach Packungsangabe kochen.',
      'Hähnchen in mundgerechte Stücke schneiden, mit 1 EL heller Sojasauce, Shaoxing-Reiswein, Speisestärke und 1 TL Öl vermengen und 15 Minuten marinieren.',
      'Zwiebel und Paprika in Stücke, Frühlingszwiebeln in Ringe schneiden, Knoblauch und Ingwer hacken.',
      'Shacha-Sauce, Erdnussbutter, Austernsauce, 1 EL helle Sojasauce, Currypulver, Zucker und Hühnerbrühe zu einer Satay-Soße verrühren.',
      '1 EL Öl im Wok stark erhitzen. Das Hähnchen in einer Schicht 1 Minute scharf anbraten, dann etwa 3 Minuten weiterbraten, bis es goldbraun und fast gar ist. Herausnehmen.',
      'Das restliche Öl (1 EL) erhitzen, Zwiebel und Paprika 1 Minute braten. Knoblauch und Ingwer etwa 30 Sekunden mitbraten.',
      'Hitze auf mittlere Stufe stellen, die Satay-Soße angießen und kurz köcheln lassen, bis sie dick und glänzend ist.',
      'Hähnchen und Frühlingszwiebeln zugeben und bei starker Hitze 1–2 Minuten schwenken, bis das Hähnchen ganz durchgegart ist.',
      'Hinweis: Statt Shacha-Sauce gehen 1 EL rote Currypaste, 1 EL Hoisinsoße und ½ TL Sesamöl.',
    ],
  },
  'my-rkswno94': {
    was: '1rumu7f15geax9', time: 65, sides: { S: 'Kartoffelrösti' },
    ingredients: '650 g Schweineschnitzel|250 g Champignons braun|2 Stk Paprika rot|2 Stk Zwiebel|2 Zehe Knoblauch|100 g Speckwürfel|2 Stk Gewürzgurke|200 g Schmand|100 ml Sahne|200 ml Rinderbrühe|2 EL Tomatenmark|1 TL Senf mittelscharf|2 EL Sonnenblumenöl|1 TL Paprikapulver edelsüß|1 Prise Chiliflocken|0.5 Bund Petersilie|Salz|Pfeffer|S:600 g Kartoffeln festkochend|S:1 Stk Zwiebel|S:1 Stk Ei|S:1 EL Speisestärke|S:4 EL Sonnenblumenöl',
    steps: [
      'Backofen auf 180 °C Ober-/Unterhitze vorheizen. Zwei Zwiebeln und die Paprika in Streifen, Champignons in Scheiben schneiden. Knoblauch hacken, Gewürzgurken fein schneiden.',
      'Schnitzel trocken tupfen, leicht salzen und pfeffern. In 2 EL heißem Öl pro Seite nur 45–60 Sekunden kräftig anbraten und in eine Auflaufform legen.',
      'Speckwürfel in derselben Pfanne auslassen. Zwiebeln, Champignons und Paprika zugeben und 5 Minuten anbraten.',
      'Knoblauch und Gewürzgurken kurz mitbraten. Tomatenmark zugeben und 1 Minute mitrösten.',
      'Mit Rinderbrühe ablöschen. Schmand, Sahne und Senf einrühren, mit Paprikapulver, Pfeffer und Chiliflocken würzen.',
      'Die Soße 3 Minuten sanft köcheln lassen und erst jetzt mit Salz abschmecken.',
      'Die Soße samt Gemüse über das Fleisch geben und 20–25 Minuten backen, bis das Fleisch ganz durchgegart ist.',
      'S:Inzwischen Kartoffeln und eine Zwiebel grob raspeln und gründlich ausdrücken. Mit Ei, Speisestärke, Salz und Pfeffer vermischen.',
      'S:Kleine flache Rösti formen und in 4 EL Öl portionsweise bei mittlerer Hitze je Seite 4–5 Minuten goldbraun braten, bis sie innen gar sind.',
      'Das Fleisch 5 Minuten ruhen lassen und mit Petersilie bestreut servieren.',
      'Hinweis: Das Fleisch nur kurz anbraten. Die Soße und die kurze Backzeit halten es saftig.',
    ],
  },
  'my-sa5hm7lx': {
    was: '1qvizjm1fb4xdg', cuisine: 'gr',
    breakfast: { container: 'Dose', morning: 'Eigelb anstechen, Eier samt Paprikabutter abgedeckt in der Mikrowelle durchgehend heiß erwärmen. Auf den kalten Joghurt geben, mit Petersilie bestreuen und mit Brot essen.' },
    ingredients: '200 g Joghurt natur|1 Zehe Knoblauch|1 Prise Salz|2 Stk Ei|30 g Butter|1 EL Olivenöl|1 TL Paprikapulver edelsüß|1 TL Chiliflocken|0.25 Bund Petersilie|2 Scheibe Vollkornbrot',
    steps: [
      'Knoblauch fein reiben und mit dem Salz unter den Joghurt mischen. Petersilie hacken.',
      'Butter und Olivenöl in einer Pfanne bei kleiner Hitze erwärmen, bis die Butter geschmolzen ist.',
      'Paprikapulver und Chiliflocken einrühren. Die Butter darf nicht braun werden, sonst schmeckt das Paprikapulver bitter.',
      'Eier in die Pfanne schlagen und zugedeckt bei kleiner Hitze etwa 6 Minuten garen, bis Eiweiß und Eigelb fest sind.',
      'Zum Mitnehmen Joghurt und Eier samt Paprikabutter in getrennte Dosen füllen, abkühlen lassen und in den Kühlschrank stellen.',
      'Zum Essen die Eier auf dem Joghurt anrichten, mit der Paprikabutter beträufeln und mit Petersilie bestreuen. Mit Vollkornbrot servieren.',
      'Hinweis: Statt Petersilie passt auch Dill. Wer die Eier sofort isst, kann das Eigelb weich lassen.',
    ],
  },
  'my-tm0kbvf9': {
    was: 'psv0fa9c146y', title: 'Garlic-Butter-Pasta',
    ingredients: '200 g Nudeln|2 Stk Schalotte|40 g Knoblauchbutter|1 EL Olivenöl|1 TL Paprikapulver edelsüß|1 TL Oregano getrocknet|150 ml Sahne|50 g Parmigiano Reggiano|0.25 Bund Petersilie|Salz|Pfeffer',
    steps: [
      'Schalotten fein würfeln, Petersilie hacken, Parmesan reiben.',
      'Nudeln in gut gesalzenem Wasser nach Packungsangabe al dente kochen. Vor dem Abgießen etwa 150 ml Nudelwasser aufheben.',
      'Inzwischen Knoblauchbutter und Olivenöl in einer großen Pfanne schmelzen und die Schalotten darin etwa 4 Minuten glasig dünsten.',
      'Paprikapulver und Oregano zugeben und kurz anrösten, höchstens 30 Sekunden, sonst wird das Paprikapulver bitter.',
      'Sahne und etwa zwei Drittel vom Parmesan einrühren und 3 Minuten sanft köcheln lassen. Mit Salz und Pfeffer abschmecken.',
      'Nudeln zugeben und verrühren. Nach und nach Nudelwasser zugeben, bis die Soße cremig an den Nudeln haftet.',
      'Mit Petersilie und dem restlichen Parmesan bestreuen.',
    ],
  },
  'my-xx9qk9vj': {
    was: 'sp2pjhpwpmsf', meal: 'dessert', servings: 12, time: 390,
    ingredients: '300 g Butterkekse|250 g Speisequark|400 ml Sahne|100 g Puderzucker|400 g Gekochte gezuckerte Kondensmilch|180 g Zartbitterschokolade|30 g Sonnenblumenöl|30 g Haselnusskerne',
    steps: [
      'Speisequark, Sahne und Puderzucker gut aufschlagen, bis die Creme fest ist. Alle Zutaten müssen kalt sein.',
      'Eine Form (etwa 25 × 25 cm) mit einem Drittel der Butterkekse auslegen und die Hälfte der Creme darauf verteilen.',
      'Eine zweite Schicht Butterkekse darauflegen. Die gekochte Kondensmilch glatt rühren und als Karamellschicht darauf verteilen.',
      'Die restlichen Butterkekse darauflegen und mit der restlichen Creme bedecken.',
      'Haselnusskerne hacken. Zartbitterschokolade schmelzen und mit dem Sonnenblumenöl glatt rühren.',
      'Die Nüsse unter die Schokolade rühren, etwas abkühlen lassen und gleichmäßig auf der Torte verteilen.',
      'Mindestens 6 Stunden in den Kühlschrank stellen.',
      'Hinweis: Die Creme nicht zu süß machen, die Karamellschicht ist schon süß genug. Statt Öl gehen auch 70 ml heiße Sahne in die Schokolade.',
    ],
  },
  'my-mgu4tlug': {
    was: '1yi84o710217qj',
    ingredients: '200 ml Milch|100 g Weizenmehl|2 Stk Ei|60 ml Sprudelwasser|2 Prise Zucker|1 Prise Salz|20 g Butter',
    steps: [
      'Weizenmehl, Milch, Eier, Sprudelwasser, Zucker und Salz zu einem glatten Teig verrühren.',
      'Eine Pfanne bei mittlerer Hitze erhitzen und mit etwas Butter einfetten.',
      'Eine gute Kelle Teig in die Pfanne geben und schwenken, bis der Teig ringsherum ausgelaufen ist.',
      'Etwa 2 Minuten backen, bis die Unterseite goldbraun und die Oberseite nicht mehr flüssig ist.',
      'Den Pfannkuchen wenden und die andere Seite 1–2 Minuten goldbraun backen.',
      'Mit dem restlichen Teig genauso weitermachen und die Pfanne jedes Mal neu mit Butter einfetten.',
      'Hinweis: Am besten mit Nuss-Nougat-Creme bestreichen.',
    ],
  },
  'my-8gbxhoe5': {
    was: '17ikv5c1rxvk6k', meal: 'dessert', servings: 6, time: 90,
    ingredients: '1 Pck Raffaello|200 ml Sahne|250 g Mascarpone|125 g Gekochte gezuckerte Kondensmilch|1 Pck Löffelbiskuits|150 ml Milch|1 Pck Weiße Schokoladenraspel|1 Pck Kokosraspeln|1 Pck Weiße Schokostückchen|150 g Himbeeren TK',
    steps: [
      'Himbeeren in einem Sieb auftauen und abtropfen lassen. Einige Raffaello-Kugeln für die Dekoration beiseitelegen, die übrigen fein hacken.',
      'Gehackte Raffaello mit kalter Sahne, Mascarpone und Kondensmilch zu einer festen, luftigen Creme aufschlagen.',
      'Eine dünne Schicht Creme in eine Auflaufform streichen.',
      'Löffelbiskuits kurz in die Milch tauchen, in die Form schichten und großzügig mit Creme bedecken. So weiterschichten, bis alles aufgebraucht ist, und mit Creme abschließen.',
      'Mindestens 1 Stunde kalt stellen.',
      'Vor dem Servieren nach Geschmack mit weißen Schokoladenraspeln oder Kokosraspeln, weißen Schokostückchen, den ganzen Raffaello und Himbeeren dekorieren.',
      'Hinweis: Ohne Ei, Kaffee und Alkohol. Von Raspeln und Schokostückchen bleibt etwas übrig. Frische Himbeeren gehen auch.',
    ],
  },
}

type Fixed = CustomIngredient & {
  /** so hat der Import sie angelegt (Abschnitt|Einheit|Stückgewicht); passt es nicht mehr, wurde sie geändert → bleibt */
  was?: string
}
const ing = (name: string, cat: CustomIngredient['cat'], unit: string, kcal: number, protein: number, was?: string, gramsPerPiece?: number): Fixed => ({
  name, cat, kcal, protein, unit, ...(gramsPerPiece ? { gramsPerPiece } : {}), ...(was ? { was } : {}),
})

/** eigene Zutaten: falscher Abschnitt oder falsches Stückgewicht aus dem Import, dazu die neuen für die Rezepte oben */
export const INGREDIENT_FIXES: Fixed[] = [
  ing('Italienische Kräuter', 'gewuerze', 'g', 280, 9, 'gemuese|g|'),
  ing('Paccheri', 'nudeln', 'g', 355, 12, 'backwaren|g|'),
  ing('Kokosöl', 'saucen', 'g', 890, 0, 'gemuese|g|'),
  ing('Lotus Biscoff Kekse', 'suesses', 'Pck', 480, 5, 'backwaren|Pck|'),
  ing('Lotus Biscoff Creme', 'suesses', 'g', 580, 3, 'konserven|g|'),
  ing('Spekulatiuskekse', 'suesses', 'g', 480, 6, 'suesses|Stk|100'),
  ing('Cornflakes', 'suesses', 'g', 370, 7, 'backwaren|g|'),
  ing('Ungesalzene Cashewkerne', 'konserven', 'g', 580, 18, 'gemuese|g|'),
  ing('Amaretto', 'konserven', 'ml', 280, 0, 'backen|g|'),
  ing('Bio Orangenschalenabrieb', 'backen', 'Pck', 100, 1, 'gemuese|Pck|'),
  ing('Kartoffelstärke', 'backen', 'g', 340, 0, 'gewuerze|g|'),
  ing('Agavendicksaft', 'backen', 'g', 310, 0, 'saucen|g|'),
  ing('Knoblauchbutter', 'molkerei', 'g', 680, 1, 'molkerei|Stk|100'),
  ing('Seidentofu', 'molkerei', 'g', 55, 5, 'saucen|g|'),
  ing('Naan-Brot', 'backwaren', 'Stk', 290, 9, 'gemuese|Stk|100', 90),
  ing('Spitzkohl', 'gemuese', 'Stk', 25, 2, 'gemuese|Stk|100', 900),
  ing('Chinakohl', 'gemuese', 'Stk', 15, 1.2, 'gemuese|Stk|100', 800),
  ing('Pak Choi', 'gemuese', 'Stk', 15, 1.5, 'gemuese|Stk|100', 200),
  ing('Aufbackbrötchen', 'backwaren', 'Stk', 260, 8, 'backwaren|Stk|100', 75),
  ing('Weizentortillas', 'backwaren', 'Stk', 300, 8, 'backwaren|Stk|100', 60),
  ing('TK-Dumplings', 'tk', 'Stk', 190, 7, 'tk|Stk|100', 25),
  ing('Edamame', 'tk', 'g', 120, 11),
  ing('Gyros-Gewürz', 'gewuerze', 'g', 250, 8),
  ing('Baguette', 'backwaren', 'Stk', 260, 8, undefined, 250),
  ing('Petrella Lauch', 'molkerei', 'Pck', 240, 8),
  ing('Gekochte gezuckerte Kondensmilch', 'suesses', 'g', 320, 8, 'saucen|Dose|'),
  ing('Raffaello', 'suesses', 'Pck', 620, 7, 'backen|Pck|'),
]

/** kein Einkauf: Nudelwasser entsteht beim Kochen */
const NOT_INGREDIENTS = new Set(['Nudelwasser', 'Pastawasser'])

/** Prüfsumme des Rezepttextes (Titel, Portionen, Zutaten, Schritte) */
export function recipeTextHash(r: Pick<CustomRecipe, 'title' | 'servings' | 'ingredients' | 'steps'>): string {
  const s = JSON.stringify([r.title, r.servings, r.ingredients.map((i) => [i?.name, i?.amount ?? null, i?.unit ?? '']), r.steps])
  let a = 5381
  let b = 52711
  for (let i = 0; i < s.length; i++) {
    a = (Math.imul(a, 33) ^ s.charCodeAt(i)) >>> 0
    b = (Math.imul(b, 31) + s.charCodeAt(i)) >>> 0
  }
  return a.toString(36) + b.toString(36)
}

const SLOTS: ['S' | 'G', SideSlot][] = [['S', 'saettigung'], ['G', 'gemuese']]
const owner = (line: string): [string, string] => (/^[SG]:/.test(line) ? [line[0], line.slice(2)] : ['', line])

/** korrigiertes Rezept (Foto, Quelle und Datum bleiben) */
export function fixedRecipe(r: CustomRecipe, f: RecipeFix): CustomRecipe {
  const rows = f.ingredients.split('|').map((l) => owner(l)).map(([o, l]) => ({ o, row: parseIngredient(l) }))
  const steps = f.steps.map(owner)
  const sideMarks = SLOTS.flatMap(([key, slot]): SideMark[] => {
    const label = f.sides?.[key]
    if (!label) return []
    return [{
      slot, label,
      parts: rows.filter((x) => x.o === key).map(({ row }) => (row.amount == null ? { name: row.name, unit: '' } : { name: row.name, amount: row.amount, unit: row.unit })),
      steps: steps.flatMap(([o], i) => (o === key ? [i] : [])),
    }]
  })
  const { sideMarks: _old, ...rest } = r
  return {
    ...rest,
    // aus kopiertem Text angelegt, bevor es den Import gab: gehört zu „Importiert“
    source: r.source ?? { kind: 'text' },
    title: f.title ?? r.title,
    cuisine: f.cuisine ?? r.cuisine,
    type: f.type ?? r.type,
    meal: f.meal ?? r.meal,
    time: f.time ?? r.time,
    servings: f.servings ?? r.servings,
    ...(r.breakfast && f.breakfast ? { breakfast: { ...r.breakfast, ...f.breakfast } } : {}),
    ingredients: rows.map((x) => x.row),
    steps: steps.map(([, s]) => s),
    ...(sideMarks.length ? { sideMarks } : {}),
  }
}

/** Geräte-Schritte eines korrigierten Rezepts; `undefined`, sobald seine Schritte geändert wurden */
export function importDeviceSteps(r: Pick<CustomRecipe, 'id' | 'steps'>): DeviceStep[] | undefined {
  const f = Object.prototype.hasOwnProperty.call(RECIPE_FIXES, r.id) ? RECIPE_FIXES[r.id] : undefined
  const steps = f?.steps.map((s) => owner(s)[1])
  return steps && steps.length === r.steps.length && steps.every((s, i) => s === r.steps[i]) ? fixDeviceSteps(r.id, steps) : undefined
}

/** Korrekturen auf einen gespeicherten (noch ungeprüften) Stand anwenden */
export function fixImports<T extends { customRecipes: CustomRecipe[]; customIngredients: CustomIngredient[] }>(s: T): T {
  if (!Array.isArray(s.customRecipes) || !Array.isArray(s.customIngredients)) return s
  const used = new Set<string>()
  // wird gleich umbenannt (RENAMED), das Ziel muss es geben
  if (s.customIngredients.some((c) => c?.name === 'Handvoll Edamame')) used.add('Edamame')
  const customRecipes = s.customRecipes.map((r) => {
    const f = r && typeof r.id === 'string' && Object.prototype.hasOwnProperty.call(RECIPE_FIXES, r.id) ? RECIPE_FIXES[r.id] : undefined
    if (!f || !Array.isArray(r.ingredients) || !Array.isArray(r.steps) || recipeTextHash(r) !== f.was) return r
    const next = fixedRecipe(r, f)
    for (const i of next.ingredients) used.add(i.name)
    return next
  })
  const clean = ({ was: _was, ...c }: Fixed): CustomIngredient => c
  const customIngredients = s.customIngredients
    .filter((c) => !NOT_INGREDIENTS.has(c?.name))
    .map((c) => {
      const f = c && INGREDIENT_FIXES.find((x) => x.name === c.name)
      return f?.was && f.was === `${c.cat}|${c.unit}|${c.gramsPerPiece ?? ''}` ? clean(f) : c
    })
  for (const f of INGREDIENT_FIXES) if (used.has(f.name) && !customIngredients.some((c) => c?.name === f.name)) customIngredients.push(clean(f))
  return { ...s, customRecipes, customIngredients }
}
