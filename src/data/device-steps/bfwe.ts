import type { DeviceStep } from '../../types'
import { bora, famag, vzug } from '../device-helpers'

const airfryer = (temp: number, minutes: number, note?: string) => ({ device: 'airfryer' as const, mode: 'Heissluft', temp, minutes, ...(note ? { note } : {}) })

/** Geräte-Schritte Wochenend-Frühstück (Rezept-ID → Schritte), Gruppe: bfwe. Stil siehe docs/geraete/regeln.md */
export const DEVICE_STEPS: Record<string, DeviceStep[]> = {
  // ───────────── Herzhaft ─────────────
  'wefr-shakshuka': [
    { text: 'Zwiebel und Paprika in feine Streifen schneiden, Knoblauch fein hacken.' },
    {
      text: 'Olivenöl in einer großen Pfanne erhitzen, Zwiebel und Paprika darin 8 Minuten weich braten. Knoblauch, Kreuzkümmel, Paprikapulver und Chiliflocken eine Minute mitrösten.',
      settings: [bora('5', { minutes: 8 })],
    },
    {
      text: 'Geschälte Tomaten dazugeben, mit dem Kochlöffel zerdrücken, salzen, pfeffern und 10 Minuten offen köcheln lassen, bis die Sauce eindickt.',
      settings: [bora('3', { minutes: 10 })],
    },
    {
      text: 'Mit einem Löffel vier Mulden in die Sauce drücken und je ein Ei hineinschlagen. Deckel drauf und 6–8 Minuten bei kleiner Hitze stocken lassen, bis das Eiweiß fest und das Eigelb noch weich ist.',
      settings: [bora('3', { minutes: 7, note: 'Deckel drauf' })],
    },
    { text: 'Inzwischen das Pitabrot im Airfryer bei 180 °C 3 Minuten aufbacken.', settings: [airfryer(180, 3)] },
    { text: 'Feta darüberbröseln, mit gehackter Petersilie bestreuen und in der Pfanne mit dem Brot servieren.' },
  ],

  'wefr-eggs-benedict': [
    { text: 'Butter in einem kleinen Topf schmelzen und beiseitestellen.', settings: [bora('Schmelzen', { note: 'Butter' })] },
    {
      text: 'Für die Hollandaise Eigelb mit 2 EL Wasser und dem Saft der halben Zitrone in einer Metallschüssel über einem Topf mit siedendem Wasser 4 Minuten dick-cremig aufschlagen. Die Schüssel darf das Wasser nicht berühren.',
      settings: [bora('Simmern', { minutes: 4, note: 'Wasserbad' })],
    },
    { text: 'Die Schüssel vom Wasserbad nehmen und die warme Butter erst tropfenweise, dann in dünnem Strahl unterschlagen. Mit Salz und Cayennepfeffer abschmecken, abdecken und neben dem Topf warm stellen.' },
    {
      text: 'In einem breiten Topf Wasser mit dem Weißweinessig aufkochen, dann die Hitze zurückdrehen, bis es nur noch leicht siedet.',
      settings: [bora('Power', { note: 'aufkochen' }), bora('3', { note: 'leicht sieden' })],
    },
    { text: 'Jedes Ei einzeln in eine Tasse schlagen, ins Wasser gleiten lassen und 3–4 Minuten pochieren. Mit der Schaumkelle herausheben und auf Küchenpapier abtropfen lassen.' },
    { text: 'Die English Muffins halbieren und mit dem Kochschinken im Airfryer bei 180 °C 3 Minuten rösten.', settings: [airfryer(180, 3)] },
    { text: 'Jede Muffinhälfte mit Schinken und einem pochierten Ei belegen, mit Hollandaise überziehen, mit Pfeffer und geschnittenem Schnittlauch bestreuen und sofort servieren.' },
  ],

  'wefr-huevos-rancheros': [
    { text: 'Für die Salsa ranchera die Tomaten, eine halbe Zwiebel und den Jalapeño grob würfeln (für weniger Schärfe die Kerne entfernen), den Knoblauch schälen und alles grob pürieren.' },
    {
      text: '1 EL Sonnenblumenöl in einem Topf erhitzen, die Salsa hineingießen, salzen und 10 Minuten köcheln lassen, bis sie leicht eindickt.',
      settings: [bora('4', { minutes: 10 })],
    },
    {
      text: 'Die übrige Zwiebel fein würfeln und in 1 EL Öl in einer kleinen Pfanne glasig braten. Schwarze Bohnen mit ihrer Flüssigkeit und den Kreuzkümmel dazugeben, 5 Minuten köcheln lassen und mit einer Gabel grob zerdrücken.',
      settings: [bora('4', { minutes: 5 })],
    },
    { text: 'Die Maistortillas in einer trockenen Pfanne von jeder Seite kurz erwärmen und in ein Tuch wickeln.', settings: [bora('6')] },
    { text: 'Die Eier im restlichen Öl in einer großen Pfanne als Spiegeleier braten, bis das Eiweiß fest und das Eigelb noch flüssig ist.', settings: [bora('5', { note: 'Spiegeleier' })] },
    { text: 'Je zwei Tortillas mit Bohnenmus bestreichen, zwei Spiegeleier daraufsetzen und mit Salsa übergießen. Feta (statt Queso fresco) darüberbröseln, mit gehacktem Koriander bestreuen und mit Limette in Spalten servieren.' },
  ],

  'wefr-strapatsada': [
    { text: 'Die Tomaten halbieren und an der groben Reibe bis auf die Haut reiben, die Haut wegwerfen.' },
    {
      text: 'Olivenöl in einer Pfanne erhitzen, die geriebenen Tomaten salzen und 10 Minuten einkochen, bis kaum noch Flüssigkeit übrig ist.',
      settings: [bora('5', { minutes: 10 })],
    },
    { text: 'Die Eier verquirlen, in die Pfanne gießen und bei kleiner Hitze unter langsamem Rühren cremig stocken lassen.', settings: [bora('3')] },
    { text: 'Feta darüberbröseln, Oregano darüberstreuen, kurz unterheben und mit Pfeffer würzen. Das Rührei soll saftig bleiben.' },
    { text: 'Das Weißbrot im Airfryer bei 190 °C 4 Minuten rösten und zum Auftunken dazu servieren.', settings: [airfryer(190, 4)] },
  ],

  'wefr-migas': [
    { text: 'Am Vorabend das Weißbrot in kleine Würfel schneiden, mit etwa 100 ml Salzwasser beträufeln, in ein Tuch einschlagen und über Nacht ruhen lassen.' },
    { text: 'Paprika in Streifen und Chorizo in Scheiben schneiden, Knoblauch mit der Schale andrücken.' },
    {
      text: 'Olivenöl in einer großen, schweren Pfanne erhitzen. Knoblauch und Paprika anbraten, dann Speckwürfel und Chorizo mitbraten, bis das Fett austritt. Alles mit der Schaumkelle herausnehmen.',
      settings: [bora('5', { minutes: 8 })],
    },
    {
      text: 'Das Brot ins Fett geben und bei mittlerer Hitze 15–20 Minuten unter ständigem Wenden braten, bis die Migas locker, goldbraun und knusprig sind.',
      settings: [bora('5', { minutes: 18 })],
    },
    {
      text: 'Paprikapulver unterrühren, Speck, Chorizo, Paprika und Knoblauch zurück in die Pfanne geben und 2 Minuten durchschwenken.',
      settings: [bora('4', { minutes: 2 })],
    },
    { text: 'Zum Schluss die Eier als Spiegeleier braten und auf die Migas setzen.', settings: [bora('5', { note: 'Spiegeleier' })] },
  ],

  'wefr-hash-browns': [
    { text: 'Kartoffeln schälen und grob raspeln. In einem sauberen Küchentuch kräftig auswringen, bis kaum noch Flüssigkeit austritt, und mit Salz und Pfeffer würzen.' },
    { text: 'Den Bacon nebeneinander in den Korb des Airfryers legen und bei 180 °C 8–10 Minuten knusprig braten.', settings: [airfryer(180, 9)] },
    {
      text: 'Butterschmalz in einer großen Pfanne erhitzen, die Kartoffelmasse flach hineindrücken und 8 Minuten braten, ohne zu rühren, bis die Unterseite goldbraun ist.',
      settings: [bora('6', { minutes: 8 })],
    },
    { text: 'Die Hash Browns vierteln, wenden und weitere 6–8 Minuten knusprig braten.', settings: [bora('6', { minutes: 7 })] },
    { text: 'Inzwischen die Eier in einer zweiten Pfanne mit etwas Fett vom Bacon als Spiegeleier braten.', settings: [bora('5', { note: 'Spiegeleier' })] },
    { text: 'Hash Browns mit Bacon und Spiegeleiern anrichten, mit geschnittenem Schnittlauch bestreuen und Tomatenketchup dazu reichen.' },
  ],

  'wefr-cong-you-bing': [
    { text: 'Weizenmehl mit einer halben Teelöffel Salz mischen, 100 ml kochendes und 50 ml kaltes Wasser einrühren und von Hand zu einem glatten, weichen Teig kneten. Abgedeckt 30 Minuten ruhen lassen.' },
    { text: 'Frühlingszwiebeln in feine Ringe schneiden. 2 EL Sonnenblumenöl mit 1 EL Mehl und dem Fünf-Gewürze-Pulver zu einer Paste verrühren.' },
    { text: 'Den Teig in 4 Stücke teilen. Jedes dünn ausrollen, mit Paste bestreichen und mit Frühlingszwiebeln bestreuen. Wie eine Zigarre aufrollen, zur Schnecke drehen und wieder zu einem Fladen von etwa 18 cm ausrollen.' },
    {
      text: 'Restliches Öl in einer Pfanne erhitzen und die Fladen bei mittlerer Hitze je Seite 3 Minuten goldbraun braten.',
      settings: [bora('5', { minutes: 3, note: 'je Seite' })],
    },
    {
      text: 'Die Eier verquirlen. Nach dem Wenden jeden Fladen kurz anheben, ein Viertel der Eier darunter gießen, den Fladen daraufdrücken und eine Minute stocken lassen.',
      settings: [bora('5', { minutes: 1 })],
    },
    { text: 'Sojasauce, Chinkiang-Essig und Chiliöl zu einem Dip verrühren. Die Fladen in Stücke schneiden und warm mit dem Dip servieren.' },
  ],

  // ───────────── Süß ─────────────
  'wefr-pancakes': [
    { text: 'Weizenmehl, Zucker, Backpulver, Backnatron und Salz in einer Schüssel mischen.' },
    {
      text: 'Butter schmelzen. Buttermilch, Ei und die flüssige Butter verquirlen, zu den trockenen Zutaten gießen und nur kurz verrühren, kleine Klümpchen dürfen bleiben. 10 Minuten ruhen lassen.',
      settings: [bora('Schmelzen', { note: 'Butter' })],
    },
    {
      text: 'Eine beschichtete Pfanne erhitzen, leicht fetten und je Pancake etwa 3 EL Teig hineingeben. Einige Heidelbeeren daraufstreuen, backen, bis sich Bläschen bilden, wenden und kurz fertig backen.',
      settings: [bora('5')],
    },
    { text: 'Fertige Pancakes im Combair warm halten, bis der ganze Teig verbraucht ist.', settings: [vzug('combair', 'Warmhalten', undefined, { minutes: 20 })] },
    { text: 'Gestapelt mit Ahornsirup servieren.' },
  ],

  'wefr-arme-ritter': [
    {
      text: 'Für das Kompott die Sauerkirschen abtropfen lassen und den Saft auffangen. 4 EL Saft mit der Speisestärke glatt rühren, den übrigen Saft mit 1 EL Zucker aufkochen.',
      settings: [bora('Power', { note: 'aufkochen' })],
    },
    { text: 'Die angerührte Stärke einrühren, eine Minute köcheln lassen, die Kirschen unterheben und lauwarm abkühlen lassen.', settings: [bora('3', { minutes: 1 })] },
    { text: 'Die Brötchen halbieren. Milch, Eier und Vanillezucker in einem tiefen Teller verquirlen und die Brötchenhälften darin von beiden Seiten einweichen, bis sie vollgesogen sind, aber nicht zerfallen.' },
    {
      text: 'Butter in einer großen Pfanne aufschäumen lassen und die Brötchenhälften bei mittlerer Hitze je Seite 3 Minuten goldbraun braten.',
      settings: [bora('5', { minutes: 3, note: 'je Seite' })],
    },
    { text: 'Restlichen Zucker mit dem Zimt mischen, die heißen Arme Ritter darin wälzen und mit dem Kirschkompott servieren.' },
  ],

  'wefr-palatschinken': [
    { text: 'Weizenmehl, Milch, Eier, Zucker und Salz zu einem glatten, dünnflüssigen Teig verrühren und 20 Minuten quellen lassen.' },
    { text: 'Butter schmelzen und 1 EL davon unter den Teig rühren.', settings: [bora('Schmelzen', { note: 'Butter' })] },
    {
      text: 'Eine beschichtete Pfanne erhitzen, mit etwas Butter auspinseln, eine kleine Kelle Teig hineingeben und durch Schwenken dünn verteilen. Backen, bis der Rand goldbraun ist, wenden und kurz fertig backen.',
      settings: [bora('6')],
    },
    { text: 'Fertige Palatschinken im Combair warm halten, bis der Teig aufgebraucht ist (ergibt etwa 8 Stück).', settings: [vzug('combair', 'Warmhalten', undefined, { minutes: 20 })] },
    { text: 'Jede Palatschinke mit Aprikosenmarmelade bestreichen, einrollen oder zum Dreieck falten und mit Puderzucker bestäuben.' },
  ],

  'wefr-dutch-baby': [
    {
      text: 'Eine Eisenpfanne (24–26 cm) auf den Rost in Ebene 2 stellen und den Combair mit der Pfanne auf 220 °C Heißluft vorheizen. Die Himbeeren auftauen lassen.',
      settings: [vzug('combair', 'Heißluft', 220, { note: 'mit Pfanne vorheizen, Ebene 2' })],
    },
    { text: 'Eier, Milch, Weizenmehl, Zucker, Vanillezucker und Salz mit dem Schneebesen oder im Mixer zu einem glatten, schaumigen Teig verarbeiten.' },
    { text: 'Butter in die heiße Pfanne geben und schäumen lassen, dann den Teig auf einmal hineingießen.' },
    {
      text: 'Im Combair 18–20 Minuten backen, bis der Rand hoch aufgegangen und goldbraun ist. Die Tür währenddessen geschlossen lassen.',
      settings: [vzug('combair', 'Heißluft', 220, { minutes: 19, note: 'Ebene 2' })],
    },
    { text: 'Sofort mit Himbeeren belegen, mit Zitronensaft beträufeln und mit Puderzucker bestäuben. Der Pfannkuchen fällt nach ein paar Minuten zusammen, das gehört so.' },
  ],

  'wefr-quarkkeulchen': [
    {
      text: 'Den Wasserbehälter des CombiSteamers füllen und die Kartoffeln mit Schale bei 100 °C 35 Minuten dämpfen (am besten schon am Vortag). Pellen, noch warm durch die Kartoffelpresse drücken und ganz abkühlen lassen.',
      settings: [vzug('steamer', 'Dämpfen', 100, { minutes: 35 })],
    },
    { text: 'Rosinen in warmem Wasser einweichen. Von der Zitrone die Schale fein abreiben.' },
    { text: 'Kartoffeln mit Magerquark, Ei, Weizenmehl, Zucker, Vanillezucker, Zitronenschale und Salz zu einem glatten Teig verkneten, die abgetropften Rosinen unterarbeiten. Mit bemehlten Händen 8–10 flache Taler formen.' },
    {
      text: 'Butterschmalz in einer großen Pfanne erhitzen und die Quarkkeulchen bei mittlerer Hitze je Seite 4 Minuten goldbraun braten.',
      settings: [bora('5', { minutes: 4, note: 'je Seite' })],
    },
    { text: 'Mit Zimt bestreuen und warm mit Apfelmus servieren.' },
  ],

  'wefr-bougatsa': [
    {
      text: 'Milch mit Zucker und Vanillezucker aufkochen. Den Hartweizengrieß unter ständigem Rühren einrieseln lassen und 5 Minuten bei kleiner Hitze zu einer dicken Creme kochen.',
      settings: [bora('Power', { note: 'aufkochen' }), bora('3', { minutes: 5 })],
    },
    { text: 'Vom Kochfeld nehmen, 20 g Butter einrühren, etwas abkühlen lassen und die verquirlten Eier zügig unterrühren.' },
    {
      text: 'Den Combair auf 180 °C Heißluft vorheizen. Die restliche Butter schmelzen.',
      settings: [vzug('combair', 'Heißluft', 180, { note: 'vorheizen' }), bora('Schmelzen', { note: 'Butter' })],
    },
    { text: 'Eine Form (ca. 20 × 20 cm) auspinseln. Die Hälfte der Filoteig-Blätter einzeln hineinlegen, jedes mit Butter bestreichen und die Ränder überhängen lassen.' },
    { text: 'Die Grießcreme einfüllen, die Ränder einschlagen und mit den übrigen Blättern abdecken, jedes ebenfalls bestreichen. Die Oberfläche mit einem Messer in Portionen einritzen.' },
    { text: 'Im Combair auf Ebene 2 35–40 Minuten goldbraun backen.', settings: [vzug('combair', 'Heißluft', 180, { minutes: 38, note: 'Ebene 2' })] },
    { text: 'Kurz abkühlen lassen, in Stücke schneiden und warm mit Puderzucker und Zimt bestreut servieren.' },
  ],

  'wefr-maritozzi': [
    { text: 'Am Vorabend die Hefe in der lauwarmen Milch auflösen. Von der Orange die Schale fein abreiben.' },
    {
      text: 'Weizenmehl, Zucker, Ei, Orangenschale, Salz und die Hefemilch im Famag 5 Minuten mischen, dann die weiche Butter stückweise zugeben und weitere 7 Minuten zu einem glatten, glänzenden Teig kneten.',
      settings: [famag(5, { mode: 'Mischen' }), famag(7)],
    },
    { text: 'Den Teig abgedeckt über Nacht (10–12 Stunden) im Kühlschrank gehen lassen.' },
    { text: 'Morgens in 6 Stücke teilen, zu glatten, leicht länglichen Kugeln formen, auf ein Blech mit Backpapier setzen und abgedeckt 60–90 Minuten gehen lassen, bis sie sich fast verdoppelt haben.' },
    { text: 'Den Combair auf 170 °C Heißluft vorheizen.', settings: [vzug('combair', 'Heißluft', 170, { note: 'vorheizen' })] },
    { text: 'Die Brötchen mit etwas Milch bestreichen und im Combair auf Ebene 2 15 Minuten goldbraun backen.', settings: [vzug('combair', 'Heißluft', 170, { minutes: 15, note: 'Ebene 2' })] },
    { text: 'Honig mit 1 EL heißem Wasser verrühren und die heißen Brötchen damit bestreichen. Vollständig abkühlen lassen.' },
    { text: 'Sahne mit Vanillezucker steif schlagen. Die Maritozzi oben schräg tief einschneiden, großzügig mit Sahne füllen, glatt streichen und mit Puderzucker bestäuben.' },
  ],
}
