export type Cuisine = 'de' | 'it' | 'as' | 'gr' | 'us' | 'es'
/** Festtags-Fenster (Daten siehe `festiveWindow` in src/data/season.ts): Martinsgans-Zeit, Weihnachtszeit, Plätzchenzeit, Osterzeit (beweglich) */
export type Festive = 'martini' | 'weihnachten' | 'plaetzchen' | 'ostern'
export type DishType = 'haupt' | 'pasta' | 'eintopf' | 'suppe' | 'auflauf' | 'brotzeit'

/**
 * Zutaten-Kategorie im Katalog (src/data/catalog.ts, Rezepte, Lernen, check-data) = Abschnitt auf der Einkaufsliste.
 * Die Kategorie sagt nur, WO eine Zutat im Laden liegt. Ob sie im Vorrat als Grundzutat mit Menge oder als Gewürz („da“/„alle“)
 * geführt wird, entscheiden `isStaple`/`isQtyStaple`/`isSpice` in src/staples.ts (Mengen STAPLES/SPICES in catalog.ts) –
 * Sojasauce unter „Saucen & International“ oder Pfeffer unter „Gewürze & Backzutaten“ bleiben also Grundzutat bzw. Gewürz.
 */
export type ShopCat =
  | 'gemuese' | 'konserven' | 'saucen' | 'backwaren' | 'nudeln' | 'backen' | 'gewuerze' | 'suesses' | 'molkerei' | 'fleisch' | 'fisch' | 'tk' | 'vorrat'
/** Einkaufslisten-Abschnitt (seit „Nudeln, Reis & Mehl“ eine echte Kategorie ist, dasselbe wie ShopCat) */
export type ShopSection = ShopCat

/**
 * Abschnitte in der Reihenfolge des Rundgangs im Laden (Kaufland): Obst & Gemüse → Konserven → Saucen & International →
 * Backwaren → Nudeln, Reis & Mehl → Gewürze & Backzutaten → Butter & Käse → Wurst & Fleisch → Fisch & Meeresfrüchte →
 * Tiefkühl; „Vorrat prüfen“ bleibt in Gusto zuletzt.
 * Pro Haushalt überschreibbar: `AppState.shopOrder` (geteilt, siehe `shopOrderOf` in src/shopSection.ts).
 */
export const SHOP_ORDER: ShopSection[] = [
  'gemuese', 'konserven', 'saucen', 'backwaren', 'nudeln', 'backen', 'gewuerze', 'suesses', 'molkerei', 'fleisch', 'fisch', 'tk', 'vorrat',
]

export const SHOP_LABEL: Record<ShopSection, string> = {
  gemuese: 'Obst & Gemüse',
  konserven: 'Konserven',
  saucen: 'Saucen & International',
  backwaren: 'Backwaren',
  nudeln: 'Nudeln, Reis & Mehl',
  backen: 'Backzutaten',
  gewuerze: 'Gewürze',
  suesses: 'Süßes & Aufstriche',
  molkerei: 'Butter & Käse',
  fleisch: 'Wurst & Fleisch',
  fisch: 'Fisch & Meeresfrüchte',
  tk: 'Tiefkühl',
  vorrat: 'Vorrat prüfen',
}

export const SHOP_ICON: Record<ShopSection, string> = {
  gemuese: '🥕',
  konserven: '🥫',
  saucen: '🥢',
  backwaren: '🥖',
  nudeln: '🍝',
  backen: '🧁',
  gewuerze: '🌶️',
  suesses: '🍫',
  molkerei: '🧀',
  fleisch: '🥩',
  fisch: '🦐',
  tk: '❄️',
  vorrat: '🧂',
}

/** Kategorien, die eine neue Zutat haben darf */
export const INGREDIENT_CATS: ShopCat[] = [...SHOP_ORDER]

export const CUISINE_LABEL: Record<Cuisine, string> = { de: 'Deutsch', it: 'Italienisch', as: 'Asiatisch', gr: 'Griechisch', us: 'Amerikanisch', es: 'Spanisch' }
/** Symbol je Küche (Filter, Editor) */
export const CUISINE_ICON: Record<Cuisine, string> = { de: '🥨', it: '🇮🇹', as: '🥢', gr: '🇬🇷', us: '🇺🇸', es: '🇪🇸' }
export const TYPE_LABEL: Record<DishType, string> = {
  haupt: 'Hauptgericht',
  pasta: 'Pasta',
  eintopf: 'Eintopf',
  suppe: 'Suppe',
  auflauf: 'Auflauf & Gratin',
  brotzeit: 'Brotzeit',
}

export interface Ingredient {
  name: string
  /** null = nach Bedarf / nach Geschmack */
  amount: number | null
  unit: string
}

export type BreakfastType = 'suess' | 'herzhaft' | 'warm'

export const BREAKFAST_LABEL: Record<BreakfastType, string> = { suess: 'Süß & kalt', herzhaft: 'Herzhaft', warm: 'Warm (Mikrowelle)' }

/** Nährwerte (pro Portion) */
export interface Nutrition {
  kcal: number
  protein: number
  fat: number
  carbs: number
  fiber: number
}

/**
 * Art eines Rezepts außerhalb der Abendessen: Grundrezept (Fond, Anstellgut …), „Backen & Desserts“, BBQ, Tapas oder
 * „Salate & Beilagen“. Alle diese Rezepte haben `basic: true` – sie sind nie im Wischstapel und zählen nicht für
 * Abwechslung, Veggie-Quote oder Abendessen-Geschmack. Eingeplant wird über den Backplan; „Fertig …“ legt `yields` in den Vorrat.
 */
export type BasicKind = 'grundrezept' | 'dessert' | 'kuchen' | 'brot' | 'gebaeck' | 'bbq' | 'tapas' | 'salat' | 'fruehstueck'

export const KIND_LABEL: Record<BasicKind, string> = {
  grundrezept: 'Grundrezepte', dessert: 'Nachspeise', kuchen: 'Kuchen', brot: 'Brot & Brötchen', gebaeck: 'Plätzchen & Cookies', bbq: 'BBQ & Grillen',
  tapas: 'Tapas', salat: 'Salate & Beilagen', fruehstueck: 'Wochenend-Frühstück',
}
export const KIND_ICON: Record<BasicKind, string> = { grundrezept: '🫙', dessert: '🍮', kuchen: '🍰', brot: '🍞', gebaeck: '🍪', bbq: '🔥', tapas: '🫒', salat: '🥗', fruehstueck: '☕' }

/**
 * Alles außer Grundrezepten (Backen & Desserts, BBQ, Tapas, Salate): wird über den Backplan eingeplant, „Fertig …“ zählt
 * fürs Lernen (gebacken/gegrillt/gemacht + „Wie war’s?“). „1 gegessen“ bei Stücken von Gebackenem und Salat-Portionen zählt
 * ebenfalls fürs Lernen (BBQ-Reste nicht, siehe `isBbq`).
 */
export const isBake = (r: { kind?: BasicKind } | undefined): boolean => !!r?.kind && r.kind !== 'grundrezept'
/** BBQ-Sparte (Smoker, Grill, Dutch Oven, Burger, Beilagen): eigener Bereich, nie im Wischstapel, frei einplanbar */
export const isBbq = (r: { kind?: BasicKind } | undefined): boolean => r?.kind === 'bbq'
/** Tapas (kleine Portionen, nur zusammen als „Tapas-Abend“ geplant, siehe src/tapas.ts) */
export const isTapa = (r: { kind?: BasicKind } | undefined): boolean => r?.kind === 'tapas'
/** „Salate & Beilagen“ (Nudel-, Kartoffel-, Reissalat …): Zusatz zum Abendessen, Reste kommen in den Vorrat */
export const isSalat = (r: { kind?: BasicKind } | undefined): boolean => r?.kind === 'salat'
/** Backen & Desserts im engeren Sinn (ohne BBQ, Tapas, Salate) – Backen-Liste, Backvorschläge */
export const isBakery = (r: { kind?: BasicKind } | undefined): boolean =>
  r?.kind === 'dessert' || r?.kind === 'kuchen' || r?.kind === 'brot' || r?.kind === 'gebaeck'
/** Ergibt Portionen/Stücke für den Vorrat, von denen man „1 gegessen“ tippt (Backen & Desserts, Salate) */
export const isStockDish = (r: { kind?: BasicKind } | undefined): boolean => isBakery(r) || isSalat(r)
/** Ersetzt das Abendessen des Tages (Grillabend, Tapas-Abend): BBQ ohne die Beilagen und Tapas. Beilagen und Salate sind Zusatz. */
export const replacesDinner = (r: { kind?: BasicKind; bbq?: BbqGroup } | undefined): boolean => (isBbq(r) && r!.bbq !== 'beilage') || isTapa(r)
/**
 * Wochenend-Frühstück (Sa/So zu Hause, frisch zubereitet, siehe src/weekendBreakfast.ts): eigener Bereich, nie in der
 * Mo–Fr-Prep-Auswahl und nie im Wischstapel. Eingeplant über den Backplan (Zusatz, ersetzt kein Abendessen), „Fertig“ zieht nur
 * die Zutaten ab und zählt fürs Lernen (Muster „wefr:suess“ / „wefr:herzhaft“).
 */
export const isWefr = (r: { kind?: BasicKind } | undefined): boolean => r?.kind === 'fruehstueck'
/** „Fertig …“ ist möglich: Ergebnis für den Vorrat oder ein Gericht, das nur Zutaten abzieht (BBQ, Tapas, Wochenend-Frühstück) */
export const finishable = (r: { basic?: true; yields?: unknown; kind?: BasicKind } | undefined): boolean => !!r?.basic && (!!r.yields || isBbq(r) || isTapa(r) || isWefr(r))

/** Untergruppe in der BBQ-Sparte (Chips im Rezepte-Tab, Lernen) – `rub` = Rubs & Saucen (Grundrezepte) */
export type BbqGroup = 'smoker' | 'grill' | 'dutch' | 'burger' | 'beilage' | 'rub'
export const BBQ_GROUP_LABEL: Record<BbqGroup, string> = { smoker: 'Smoker', grill: 'Grill', dutch: 'Dutch Oven', burger: 'Burger', beilage: 'Beilagen', rub: 'Rubs & Saucen' }
export const BBQ_GROUP_ICON: Record<BbqGroup, string> = { smoker: '💨', grill: '🔥', dutch: '🍲', burger: '🍔', beilage: '🥗', rub: '🫙' }

/**
 * Untergruppe der Tapas (Chips, Lernen, „Tapas-Abend-Ideen“: je eine aus Fisch, Fleisch, Gemüse, Ei/Kartoffel, Brot/Dip) –
 * `sauce` = Tapas-Grundsaucen (Alioli, Salsa brava, Romesco, Mojo …), das sind Grundrezepte.
 */
export type TapasGroup = 'fisch' | 'fleisch' | 'gemuese' | 'ei' | 'brot' | 'sauce'
export const TAPAS_GROUP_LABEL: Record<TapasGroup, string> = { fisch: 'Fisch & Meeresfrüchte', fleisch: 'Fleisch & Wurst', gemuese: 'Gemüse', ei: 'Ei & Kartoffel', brot: 'Brot & Dips', sauce: 'Saucen' }
export const TAPAS_GROUP_ICON: Record<TapasGroup, string> = { fisch: '🦐', fleisch: '🥓', gemuese: '🫑', ei: '🥚', brot: '🥖', sauce: '🫙' }
/** Wann eine Tapa auf den Tisch kommt – ordnet den gemeinsamen Ablaufplan im Kochmodus „Tapas-Abend“ */
export type TapasServe = 'kalt' | 'lauwarm' | 'heiss'

/** Wochenend-Frühstück: süß oder herzhaft (Ausgewogenheit Sa/So, Lernen „wefr:…“) */
export type WefrStyle = 'suess' | 'herzhaft'
export const WEFR_STYLE_LABEL: Record<WefrStyle, string> = { suess: 'Süß', herzhaft: 'Herzhaft' }
export const WEFR_STYLE_ICON: Record<WefrStyle, string> = { suess: '🥞', herzhaft: '🍳' }

/** Untergruppe „Salate & Beilagen“ (Chips, Lernen) */
export type SalatGroup = 'nudel' | 'kartoffel' | 'reis' | 'bohnen' | 'gemuese'
export const SALAT_GROUP_LABEL: Record<SalatGroup, string> = { nudel: 'Nudelsalate', kartoffel: 'Kartoffelsalate', reis: 'Reis & Getreide', bohnen: 'Bohnen & Linsen', gemuese: 'Gemüse & Blatt' }
export const SALAT_GROUP_ICON: Record<SalatGroup, string> = { nudel: '🍝', kartoffel: '🥔', reis: '🍚', bohnen: '🫘', gemuese: '🥗' }

// ───────────── Beilagen und Dressings (Zusammenbau: src/sides.ts) ─────────────

/** Platz für eine Beilage am Hauptgericht */
export type SideSlot = 'saettigung' | 'gemuese'
export const SIDE_SLOTS: SideSlot[] = ['saettigung', 'gemuese']
export const SIDE_SLOT_LABEL: Record<SideSlot, string> = { saettigung: 'Sättigungsbeilage', gemuese: 'Gemüsebeilage' }

/** Markierung im Hauptrezept: welche Zutaten und Schritte zur Beilage gehören (src/data/side-marks.ts) */
export interface SideMark {
  slot: SideSlot
  /** Beilage der Bibliothek, die im Kern dieselbe ist (ihre Wahl = Original); fehlt, wenn es nur Ähnliches gibt */
  is?: string
  /** Name im Original, falls er vom Titel der Bibliotheks-Beilage abweicht („Kartoffelklöße“); ohne `is` Pflicht */
  label?: string
  /**
   * Zutaten der Beilage; `amount` fehlt = ganze Zeile, sonst Teilmenge in der Einheit der Rezeptzeile.
   * `unit` nur bei eigenen Rezepten, wenn dieselbe Zutat auch zum Hauptgericht gehört: meint genau eine Zeile mit dieser Menge und
   * Einheit (`unit: ''` ohne `amount` = eine Zeile „nach Bedarf“).
   */
  parts: { name: string; amount?: number; unit?: string }[]
  /** 0-basierte Schritte; gelten für `steps`, `deviceSteps` und `classicSteps` (bei markierten Rezepten gleich lang) */
  steps: number[]
}

/** Beilage der Bibliothek (src/data/beilagen.ts) */
export interface SideRecipe {
  id: string
  title: string
  /** für „mit …“: Serviettenknödeln, Kartoffelpüree */
  dativ: string
  slot: SideSlot
  icon: string
  /** Portionen der Mengenangaben (Bibliothek: 2) */
  servings: number
  /** so viele Minuten vor dem Essen beginnen */
  lead: number
  ingredients: Ingredient[]
  steps: DeviceStep[]
  /** andere Fassungen, falls das Gerät schon belegt ist (src/sideOven.ts): Schrittnummer → Ersatz, `lead` nur bei Abweichung */
  alt?: { lead?: number; steps: Record<number, DeviceStep> }[]
  /** Monate (1–12), in denen es sie gibt; fehlt = immer */
  season?: number[]
}

/** selbstgemachtes Dressing (src/data/dressings.ts) */
export interface Dressing {
  id: string
  title: string
  servings: number
  ingredients: Ingredient[]
  steps: DeviceStep[]
}

/** Abschnitt in den Schritten eines zusammengesetzten Rezepts: `steps.slice(from, to)` */
export interface StepBlock {
  /** „Beilage: Serviettenknödel“, „Dazu: Kopfsalat mit Zwiebeln“ */
  title: string
  /** so viele Minuten vor dem Essen beginnen */
  lead?: number
  /** Portionen, für die Mengen in den Schritt-Texten gelten (die Zutatenliste ist umgerechnet) */
  portions?: number
  /** Gerät belegt und keine andere Fassung frei: Hinweis je Fassung der Schritte (src/sideOven.ts) */
  hint?: { device?: string; classic?: string }
  /** Zutaten nur dieses Abschnitts, auf `servings` des Gerichts gerechnet (in `ingredients` mit denen des Gerichts zusammengefasst) */
  ingredients?: Ingredient[]
  from: number
  /** ausschließlich (wie bei slice) */
  to: number
}

/** Was ein Ansatz/Blech ergibt – kommt beim „Fertig gekocht/gebacken“ als Posten in den Vorrat */
export interface BasicYield {
  /** Zutat im Vorrat, z. B. „Rinderfond selbstgemacht“, „Bienenstich (selbstgebacken)“ (Katalog/Produkt/Nährwerte werden bei Backen automatisch ergänzt) */
  name: string
  /** Menge je Ansatz in `unit` */
  amount: number
  /** Fonds: Einheit des Produkts (ml); Backen: 'Stk' | 'Portion' | 'g' (Brotlaib → im Vorrat in Scheiben) | 'ml' */
  unit: string
  /** Tage haltbar (Fond: eingefroren; Backen: wie angegeben gelagert, siehe `store`) */
  shelf: number
  /** Nährwerte je Stück/Portion/Scheibe (wird aus dem Rezept berechnet, wenn nicht angegeben) */
  perPiece?: { kcal: number; protein: number }
  /** Lagerung, z. B. „im Kühlschrank“, „in Papier/Brotkasten“ */
  store?: string
  /** Tage haltbar eingefroren (nur Hinweis), z. B. 90 */
  frozen?: number
  /** Abschnitt im Katalog/Einkauf (Standard: Backwaren; BBQ-Reste vakuumiert eingefroren: 'tk', Rubs 'vorrat', Saucen 'konserven') */
  cat?: ShopCat
  /** Beutel-/Portionsgröße in `unit` (BBQ-Reste: „6 × 250 g vakuumiert“) */
  portion?: number
  /** Anteil der ganzen Ladung, der als Ergebnis in den Vorrat geht (BBQ: Rest nach dem Grillabend), Standard 1 */
  share?: number
  /** Brot (Ergebnis in g): Gramm je Vorrats-Scheibe, Standard 50 (Toast 25 wie gekaufte Toastscheiben) */
  slice?: number
}

export interface Recipe {
  id: string
  title: string
  meal: 'dinner' | 'breakfast'
  /** nur Frühstück */
  breakfast?: {
    type: BreakfastType
    /** Tage haltbar im Kühlschrank nach dem Vorbereiten */
    fridgeDays: number
    /** lässt sich portionsweise einfrieren */
    freezer: boolean
    /** Behälter pro Portion, z. B. "Glas" */
    container: string
    /** was morgens bzw. auf der Arbeit zu tun ist */
    morning: string
    /** morgens in 5–10 Minuten fertig (Wraps, Bagels): Chip „morgens in 5 Min.“ */
    quick?: boolean
  }
  /** pro Portion, berechnet aus den Zutaten */
  nutrition: Nutrition
  cuisine: Cuisine
  type: DishType
  /** Gesamtzeit in Minuten */
  time: number
  /** Basis-Portionen der Mengenangaben */
  servings: number
  ingredients: Ingredient[]
  /** Schritttexte (bei angepassten Rezepten: die Texte aus `deviceSteps`) */
  steps: string[]
  /** Schritte mit Geräte-Einstellungen (CombiSteamer, Combair, BORA, Airfryer); gleiche Länge wie `steps` */
  deviceSteps?: DeviceStep[]
  /** ursprüngliche Schritte (ohne Geräte), nur wenn `deviceSteps` gesetzt ist */
  classicSteps?: string[]
  vegetarian: boolean
  image?: string
  /** Festtagsgericht: kommt in diesen Zeitfenstern nach vorn, sonst weiter hinten */
  festive?: Festive[]
  /** selbst angelegtes Rezept (Id beginnt mit "my-") */
  custom?: boolean
  /** importiertes eigenes Rezept: woher es stammt („Original ansehen“) */
  source?: RecipeSource
  /**
   * Grundrezept (z. B. Brauner Rinderfond): nicht im Wischstapel, nicht planbar, zählt nicht für Abwechslung,
   * Veggie-Quote oder Geschmack. „Fertig gekocht“ zieht die Zutaten ab und legt `yields` in den Vorrat.
   */
  basic?: true
  yields?: BasicYield
  /** Grundrezept, Dessert, Kuchen oder Brot (nur bei `basic`) */
  kind?: BasicKind
  /** BBQ-Sparte: Untergruppe (auch bei Rubs & Saucen, die Grundrezepte sind) */
  bbq?: BbqGroup
  /** BBQ: Portionen der ganzen Ladung (`nutrition` gilt dann je Portion, `servings` = 1 Ladung); Tapas: 2 (Teller für 2); Salate: Portionen */
  portions?: number
  /** Tapas: Untergruppe (auch bei den Tapas-Grundsaucen `sauce`) */
  tapas?: TapasGroup
  /** Tapas: kalt, lauwarm oder heiß servieren (Ablaufplan Tapas-Abend) */
  serve?: TapasServe
  /** Tapas: was sich vorher erledigen lässt (Ablaufplan „Vorher“), z. B. „Marinade am Vortag ansetzen“ */
  ahead?: string
  /** Salate & Beilagen: Untergruppe */
  salat?: SalatGroup
  /** Wochenend-Frühstück: süß oder herzhaft */
  wefr?: WefrStyle
  /** tauschbare Beilagen (nur am Originalrezept; das zusammengesetzte Rezept hat keine) */
  sideMarks?: SideMark[]
  /** Salat, zu dem ein Dressing gewählt wird, mit Vorgabe (siehe `blattsalat()` in src/data/define.ts) */
  dressingChoice?: { default: string }
  /** nur zusammengesetzt (`composeEntry`): Abschnitte für getauschte Beilagen und den Salat */
  blocks?: StepBlock[]
  /**
   * nur zusammengesetzt: Namen, die mit der alten Beilage weggefallen sind (Zutaten, Beilage), und Zutaten, die nur durch
   * Beilage/Salat dazukamen – „Esse ich nicht“ wertet damit den unveränderten Titel und die Hauptzutat richtig aus.
   */
  composed?: { gone: string[]; added: string[] }
}

/** Küchengeräte im Haushalt */
export type Device = 'steamer' | 'combair' | 'bora' | 'airfryer' | 'kneter' | 'pizzaofen' | 'smoker' | 'gasgrill' | 'dutch' | 'vakuum' | 'paella' | 'plancha'

/** Eine Geräte-Einstellung zu einem Rezeptschritt */
export interface DeviceSetting {
  device: Device
  /** Betriebsart bzw. Kochzone, deutsch wie im Gerät (z. B. „Dämpfen“, „Heißluft“, „Pfanne“) */
  mode: string
  /** °C */
  temp?: number
  /**
   * BORA: „1“–„9“, „Power“, „Schmelzen“, „Warmhalten“, „Simmern“; Famag (Kneter): Geschwindigkeitsstufe „1“–„10“;
   * Gasgrill und Dutch Oven (Gas): Flamme „niedrig“ | „mittel“ | „hoch“
   */
  level?: string
  minutes?: number
  /** Sekunden (nur Pizzaofen: Backzeit 30–600 s) */
  seconds?: number
  /** Ausweichweg (z. B. Combair statt Pizzaofen bei Regen/Winter) – wird als „oder …“ gedämpft angezeigt */
  alt?: boolean
  /** Feuchte in % (nur wo das Gerät sie einstellen lässt) */
  humidity?: number
  /** Kerntemperatur °C (Fühler/Thermometer) */
  core?: number
  /** Gasgrill (auch Paellapfanne 46 cm und Plancha auf dem Gasgrill): welche der 4 Brenner an sind, z. B. „alle“, „1+4“ (Brenner 1 = links) */
  burners?: string
  /** nur Paellapfanne: Größe „32“ (BORA mit Brücke, 2–3 Portionen) oder „46“ (Gasgrill, 6+ Portionen), siehe docs/geraete/paella-plancha.md */
  pan?: '32' | '46'
  /** Paellapfanne/Plancha: Hitzequelle (BORA-Kochfeld oder Gasgrill) */
  on?: 'bora' | 'gasgrill'
  note?: string
}

/** Rezeptschritt mit Text und optionalen Geräte-Einstellungen */
export interface DeviceStep {
  text: string
  settings?: DeviceSetting[]
}

/** Selbst angelegtes Rezept – wird gespeichert und zur Laufzeit zu einem `Recipe` gebaut */
export interface CustomRecipe {
  id: string
  title: string
  /** dessert = Nachspeise: kein Abendessen, steht bei den eingebauten Nachspeisen und wird über den Backplan eingeplant */
  meal: 'dinner' | 'breakfast' | 'dessert'
  cuisine: Cuisine
  type: DishType
  time: number
  /** Basis-Portionen der Mengenangaben */
  servings: number
  ingredients: Ingredient[]
  steps: string[]
  /** kleines Foto als Data-URL */
  image?: string
  /** Verweis auf das Foto im Fotospeicher (src/photoStore.ts); in der laufenden App nur gesetzt, wenn es dort fehlt */
  photo?: string
  /** nur Frühstück */
  breakfast?: NonNullable<Recipe['breakfast']>
  /** Anlegedatum (ISO) – zählt einmal als „genommen“ fürs Lernen */
  created: string
  /** aus einem Link oder Text importiert (Rezept-Import); fehlt bei selbst getippten Rezepten */
  source?: RecipeSource
  /** eingeteilte Beilagen (nur Abendessen), immer mit `label`; `is` = daraus angelegte eigene Beilage (`AppState.customSides`) */
  sideMarks?: SideMark[]
}

/** Herkunft eines importierten Rezepts */
export type SourceKind = 'web' | 'instagram' | 'tiktok' | 'youtube' | 'text'
export const SOURCE_LABEL: Record<SourceKind, string> = { web: 'Webseite', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', text: 'geteilter Text' }
export interface RecipeSource {
  kind: SourceKind
  /** Link zum Original; fehlt bei reinem Text */
  url?: string
}
/** Rezept wurde importiert (Link oder geteilter Text) – gleiche Bedingung für Badge „📥 Importiert“ und Reiter */
export const isImported = (r: { source?: RecipeSource }): boolean => !!r.source

/** Selbst angelegte Zutat (nicht im Katalog) */
export interface CustomIngredient {
  name: string
  cat: ShopCat
  /** pro 100 g bzw. 100 ml */
  kcal: number
  protein: number
  /** Basiseinheit der Packung: g, ml, Stk, Bund … */
  unit: string
  /** Gewicht eines Stücks in g (nur bei Stk) */
  gramsPerPiece?: number
}

export interface PlanEntry {
  recipeId: string
  servings: number
  /** cooked = automatisch abgezogen (Tag ist vorbei), skipped = nicht gekocht */
  status?: 'cooked' | 'skipped'
  /** beim Kochen aus dem Vorrat entnommene Mengen (für "nicht gekocht") */
  consumed?: { id: string; name: string; amount: number; unit: string; expires: string }[]
  /**
   * nur Frühstück: Posten-Id der vorbereiteten Portionen im Vorrat („Fertig vorbereitet“, siehe src/breakfastPrep.ts).
   * Dann sind die Zutaten schon beim Vorbereiten abgezogen – am Tag wird nur 1 Glas/Dose aus diesem Posten verbraucht.
   */
  prep?: string
  /**
   * nur Abendessen: angenommene Notlösung für dieses Gericht, Zutat → Ersatz (z. B. { Sahne: 'Schmand' }, siehe
   * src/kitchen/swap.ts). Bedarf, Einkauf, Abziehen und Kalender rechnen dann mit dem Ersatz.
   */
  swap?: Record<string, string>
  /** nur Abendessen: gewählte Beilage je Platz (Id aus src/data/beilagen.ts, 'ohne' = weggelassen); fehlt = Original */
  sides?: Partial<Record<SideSlot, string>>
  /** nur Abendessen: Salat dazu (Rezept-Id), auf die Portionen des Abendessens gerechnet */
  salad?: string
  /** Dressing zum Salat (Id aus src/data/dressings.ts oder 'ohne'); fehlt = Vorgabe des Salats */
  dressing?: string
}

/**
 * „Gegessen“: Stück Selbstgebackenes, Salat-Portion, Grill- oder Tapas-Abend – nur fürs Lernen (gegessen = mochte man).
 * Ältere Stände hatten hier noch kcal/Eiweiß; die werden beim Laden verworfen.
 */
export interface Snack {
  date: string
  name: string
  /** Rezept (fürs Lernen) */
  recipeId?: string
}

/** Eingeplantes Backen an einem Tag: Rezept (Backen & Desserts, Grundrezept) × Rezeptmenge */
export interface BakeEntry {
  recipeId: string
  /** Rezeptmenge (1 = ein Blech/Laib/Ansatz) */
  amount: number
  /** baked = gebacken (Vorrat ist schon gebucht), skipped = nicht gebacken; fehlt = noch offen */
  status?: 'baked' | 'skipped'
}

/** Backplan: Tag (ISO) → eingeplante Backwaren (mehrere pro Tag möglich, ein Rezept höchstens einmal je Tag) */
export type BakePlan = Record<string, BakeEntry[] | undefined>

/** Schlüssel = ISO-Datum (YYYY-MM-DD) */
export type WeekPlan = Record<string, PlanEntry | undefined>
