/**
 * Einkaufs-Abschnitt (Kategorie) für eine NEUE Zutat vorschlagen – beim Anlegen im Rezept-Editor (Import), im Vorrat und für
 * eigene Artikel auf der Einkaufsliste.
 *
 * Reihenfolge:
 * 1. Gelernt: Wie hast du ähnliche eigene Zutaten eingeordnet? („Garnelen“ → Fisch, dann auch „Riesengarnelen“,
 *    „Garnelen geschält“.) Verglichen wird das Hauptwort: bei deutschen Zusammensetzungen steht es hinten
 *    („Riesen|garnelen“), darum zählt ein gemeinsames Wortende, nicht irgendein Teilwort („Garnelenpaste“ ist eine Paste).
 * 2. Stichwörter (Garnele, Pasta, Sojasauce, Pulver …).
 * 3. Ähnlichste Zutat aus dem Katalog.
 * Gelerntes schlägt die Stichwörter: wer „Kokosmilch“ unter Konserven führt, bekommt „Kokosmilch light“ auch dort vorgeschlagen.
 * Gelernt wird ohne eigenen Speicher – Quelle sind die eigenen Zutaten (`AppState.customIngredients`, geteilt und gesichert)
 * und eigene Artikel der Einkaufsliste mit ihrem Abschnitt.
 */
import { CATALOG } from './data/catalog'
import { nameStems, normalize, rank } from './customIngredients'
import { shopSection } from './shopSection'
import type { ShopCat } from './types'

export type CatSource = 'gelernt' | 'stichwort' | 'aehnlich'
export interface CatGuess {
  cat: ShopCat
  source: CatSource
  /** gelernt/ähnlich: die Zutat, nach der vorgeschlagen wird */
  from?: string
}
export interface Learned {
  name: string
  cat: ShopCat
}

/** Beschreibende Wörter, die nichts über den Abschnitt sagen („Tofu geräuchert“ ≠ „Lachs geräuchert“) */
const DESCRIBING = new Set(
  'gerauchert geraucherte geraucherter roh rohe roher gegart natur light mild milde scharf scharfe suss susse rot rote grun grune gelb gelbe weiss weisse schwarz schwarze tk xl xxl gross ganz'
    .split(' '),
)
const MIN_STEM = 4

function heads(name: string): string[] {
  return nameStems(name).filter((t) => t.length >= MIN_STEM && !DESCRIBING.has(t))
}

/** Gelernt: eigene Zutat mit gleichem Hauptwort (längstes gemeinsames Wortende gewinnt; bei Gleichstand die neueste) */
export function learnedCategory(name: string, learned: readonly Learned[]): CatGuess | null {
  const full = normalize(name)
  if (!full) return null
  const q = heads(name)
  let best: CatGuess | null = null
  let bestScore = 0
  for (const l of learned) {
    if (normalize(l.name) === full) {
      best = { cat: shopSection(l.name, l.cat), source: 'gelernt', from: l.name }
      bestScore = Infinity
      continue
    }
    if (bestScore === Infinity) continue
    const lt = heads(l.name)
    let score = 0
    for (const a of q)
      for (const b of lt) {
        if (a === b) score = Math.max(score, a.length * 3)
        else if (a.endsWith(b)) score = Math.max(score, b.length * 2) // „riesengarnel“ endet auf „garnel“
        else if (b.endsWith(a)) score = Math.max(score, a.length * 1.5) // gelernt „Riesengarnelen“, gesucht „Garnelen“
      }
    if (score > 0 && score >= bestScore) {
      best = { cat: shopSection(l.name, l.cat), source: 'gelernt', from: l.name }
      bestScore = score
    }
  }
  return best
}

/**
 * Stichwörter auf dem normalisierten Namen (klein, ä→a, ß→ss, „Soße“→„sauce“). Die Reihenfolge zählt: Ausnahmen zuerst
 * (Zuckerschoten sind Gemüse, Thunfisch in Öl ist Konserve, Garnelenpaste ist Sauce, Lachsschinken ist Wurst).
 */
const RULES: [RegExp, ShopCat][] = [
  [/zuckerschote|zuckererbse|zuckermais|pfefferoni|peperoni|minze|pilz|chili (rot|grun)|frische krauter/, 'gemuese'],
  [/\b(tk|tiefkuhl\w*|tiefgekuhlt\w*|gefroren\w*)\b/, 'tk'],
  [/gnocchi|tortellini|ravioli|spatzle|maultasche|schupfnudel|frischhefe|hefe frisch|frische hefe|(nudel|pasta|lasagne)\w* frisch|frische (nudel|pasta)/, 'molkerei'],
  [/\b(in (ol|olivenol|sonnenblumenol|lake|salzlake|tomatensauce|eigenem saft|wasser)|dose|dosen|konserve|eingelegt\w*)\b|fond\b|bruhe\b|gewurzgurk|essiggurk/, 'konserven'],
  [/schokosauce|schokoladensauce|karamellsauce/, 'suesses'],
  [/backpulver|puddingpulver|cremepulver|kakaopulver|backkakao|natron|zucker\b|starke\b|gelatine|agar|vanille(schote|extrakt|aroma|paste|mark)|aroma\b|streusel|lebensmittelfarbe|sahnesteif|tortenguss|kuverture|dicksaft|trockenhefe|kokosraspel|(mandeln|haselnusse?|nusse) gemahlen|gemahlene (mandeln|haselnusse|nusse)|mandelblatt|rosinen|orangeat|zitronat|marzipan|schokotropfen|backschokolade|puddingcreme/, 'backen'],
  [/schoko|keks|cookie|biskuit|lotus|biscoff|spekulatius|oreo|nutella|nougat|praline|bonbon|gummibar|marmelade|konfiture|gelee\b|pflaumenmus|erdnuss(mus|butter|creme)|haselnusscreme|karamell|waffelrolle|baiser|marshmallow|printen|lebkuchen|zuckerrubensirup/, 'suesses'],
  [/gewurz|senfsaat|senfkorn|senfpulver|pulver\b/, 'gewuerze'],
  [/sauce|sojasauce|\bsoja\b|miso|paste\b|hoisin|sriracha|sambal|kokosmilch|kokosnussmilch|kokoscreme|pesto|senf|ketchup|mayo|chiliol|tahin|harissa|gochujang|dressing|teriyaki|worcester|ponzu|tabasco|chutney|relish|aioli|mirin|kecap|essig\b|balsamico/, 'saucen'],
  [/schinken|salami|wurst|speck|bacon|pancetta|guanciale|chorizo|mortadella/, 'fleisch'],
  [/garnele|shrimp|scampi|gamba|krabbe|krebs|hummer|langust|muschel|auster|tintenfisch|calamar|kalmar|oktopus|pulpo|sepia|lachs|forelle|kabeljau|dorsch|thunfisch|zander|dorade|wolfsbarsch|scholle|hering|matjes|makrele|sardine|sardelle|anchovi|seeteufel|heilbutt|rotbarsch|surimi|kaviar|hecht|karpfen|pangasius|tilapia|steinbutt|seezunge|rollmops|meeresfrucht|\bfisch|fisch\b/, 'fisch'],
  [/nudel|pasta|spaghetti|penne|fusilli|rigatoni|linguine|tagliatelle|fettuccine|farfalle|makkaroni|maccheroni|orzo|kritharaki|lasagne|cannelloni|tortiglioni|paccheri|orecchiette|bucatini|ditalini|ramen|udon|\bsoba\b|reis\b|risotto|basmati|couscous|bulgur|griess|polenta|mehl\b|quinoa|graupen|hirse|semmelbrosel|panko|haferflocke|buchweizen|tapioka|reispapier|yufka|filoteig/, 'nudeln'],
  [/fleisch\b|\bhack|steak|kotelett|schnitzel|gulasch|braten\b|filet|hahnchen|huhn|\bpute|\bente\b|enten|gans|\brind|schwein|\bkalb|\blamm|leber\b|haxe|keule|rippchen|spareribs/, 'fleisch'],
  [/vanille|hefe\b|zucker|kakao/, 'backen'],
  [/pfeffer|kurkuma|kummel|kardamom|zimt|muskat|nelke|piment|anis\b|fenchelsamen|bockshornklee|garam masala|ras el hanout|zatar|za atar|sumach|sumak|safran|lorbeer|wacholder|chiliflocken|paprikaflocken|\brub\b|salz\b|getrocknet\w* (oregano|thymian|majoran|basilikum|rosmarin)|(oregano|thymian|majoran|basilikum|rosmarin|petersilie|dill) getrocknet/, 'gewuerze'],
]

/** Stichwort-Raten (ohne Gelerntes) */
export function keywordCategory(name: string): ShopCat | null {
  // „Soße“ wird beim Normalisieren zu „sauce“, „Sojasoße“ zu „sojasauce“
  const n = normalize(name)
  if (!n) return null
  for (const [re, cat] of RULES) if (re.test(n)) return cat
  return null
}

/** Ähnlichste Katalog-Zutat (ohne „Vorrat prüfen“ – das ist kein Ort im Laden) */
function catalogCategory(name: string): CatGuess | null {
  const best = rank(name)[0]
  if (!best || best.score < 0.7) return null
  const cat = CATALOG[best.name]
  return cat && cat !== 'vorrat' ? { cat, source: 'aehnlich', from: best.name } : null
}

/** Vorschlag für eine neue Zutat: gelernt → Stichwort → ähnliche Katalog-Zutat; null = nichts erkannt */
export function guessCategory(name: string, learned: readonly Learned[] = []): CatGuess | null {
  const l = learnedCategory(name, learned)
  if (l) return l
  const k = keywordCategory(name)
  if (k) return { cat: k, source: 'stichwort' }
  return catalogCategory(name)
}

/** kurzer Hinweis unter der Auswahl */
export function guessHint(g: CatGuess | null): string {
  if (!g) return ''
  if (g.source === 'gelernt') return `Vorschlag: wie deine Zutat „${g.from}“`
  if (g.source === 'aehnlich') return `Vorschlag: wie „${g.from}“`
  return 'Vorschlag nach dem Namen – bei Bedarf ändern'
}
