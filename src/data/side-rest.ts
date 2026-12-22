/**
 * Klassische Fassung mit nur einem Ofen: Was tun, während die Beilage im Ofen ist? Nur Gerichte, bei denen das Warten nicht schadet
 * (Fisch, Kurzgebratenes, Geflügelkeulen und kleine Filets fehlen, sie werden kalt oder verlieren die Kruste).
 * `max`: so viele Minuten darf die Beilage höchstens im Ofen brauchen.
 */
export interface RestAdvice { text: string; max?: number }

const TOPF: RestAdvice = { text: 'Den geschlossenen Topf so lange auf dem Herd bei kleiner Hitze weiterschmoren.' }
const ABGEDECKT: RestAdvice = { text: 'Das Fleisch so lange abgedeckt ruhen lassen.', max: 25 }
const OFFEN: RestAdvice = { text: 'Das Fleisch so lange offen ruhen lassen, abgedeckt wird die Kruste weich.', max: 25 }

export const REST_ADVICE: Record<string, RestAdvice> = {
  'rinderschmorbraten-rotwein': TOPF,
  'rinderbraten-biersosse': TOPF,
  'lammhaxen-polenta': TOPF,
  'hirschgulasch-semmelknoedel': TOPF,
  'kalbsbraten-rahmsauce': ABGEDECKT,
  'lammkeule-rosmarinjus': ABGEDECKT,
  'hackbraten': ABGEDECKT,
  'meatloaf-mashed-potatoes': ABGEDECKT,
  'schweinebraten': OFFEN,
  'krustenbraten-dunkelbier': OFFEN,
  'schaeufele-kloesse': OFFEN,
  'schweinshaxe': OFFEN,
  'weihnachtsgans': OFFEN,
  'roastbeef-remoulade': { text: 'Das Roastbeef zuerst garen, es schmeckt auch lauwarm oder kalt.' },
}
