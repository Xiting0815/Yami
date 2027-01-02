/**
 * Familien-Abgleich über Home Assistant (zwei oder mehr Handys, z. B. Toni + Kim).
 *
 * TRANSPORT
 *   Eine HA-To-do-Liste (Standard `todo.yami_sync`, „Local To-do“). Jedes „Dokument“ ist ein Eintrag:
 *   Titel `yami:v1:<doc>`, Beschreibung = JSON. Wird ein Dokument größer als ~90 KB, wird es in Teile
 *   `yami:v1:<doc>#0 … #n` zerlegt (Beschreibung `<prüfsumme>|<i>/<n>|<teil>`); ein Leser nimmt nur einen
 *   vollständigen Satz Teile mit gleicher Prüfsumme (halb geschrieben → diesmal überspringen, nichts löschen).
 *   Lesen: WS `todo/item/list`; schreiben: `todo.add_item` / `todo.update_item` (Beschreibung) / `todo.remove_item`;
 *   live: `todo/item/subscribe`. Jeder benutzt seinen eigenen HA-Token.
 *
 * DOKUMENTE
 *   kitchen        Plan (Abendessen), Backplan, Vorrat, Einkauf (gekauft/abgehakt/eigene Artikel), Weggeworfenes
 *                  – bewusst EIN Dokument: Kochen/Einkaufen ändern Plan + Vorrat zusammen, so wird beides
 *                    immer gemeinsam gelesen und geschrieben (kein halber Stand → kein doppeltes Abziehen).
 *   rezept:<Id>    EIN eigenes Rezept samt Beilagen-Einteilung, das Foto nur als Verweis `photo` (Prüfsumme). Die Fotos selbst stehen
 *                  in einer eigenen Liste (src/photoSync.ts), weil HA immer die ganze Liste schickt. Fehlt ein Foto auf einem
 *                  Gerät, bleibt der Verweis gleich, es entsteht also keine Änderung. Eintrag darin: recipe:<Id>.
 *   recipe:<Id>    dasselbe samt Foto, bis 27.12.2026. Wird noch gelesen (Geräte mit älterer Version schreiben es weiter) und
 *                  entfernt, wenn alles umgezogen ist. Neuer Name, weil ältere Versionen den Verweis wegwerfen würden.
 *   zutaten        eigene Zutaten, eigene Beilagen und gelernte Gewichte je Einheit
 *   recipes        bis Dez. 2026: alles aus recipe:<Id> und zutaten in einem Dokument (über 2 MB in 23 Teilen, riss auf dem Handy ab).
 *                  Wird noch gelesen und danach entfernt.
 *   prefs          Preise, geführte Grundzutaten (Form), Gewürze (da/alle), Vorrats-Wünsche, gewählte Beilagen
 *   person:<Name>  Lernsignale EINER Person: Bewertungen, Weggewischtes, Portions-Rückmeldung, Back-Bewertungen,
 *                  Gebackenes. Nur diese Person schreibt es (von all ihren Geräten); die anderen lesen es.
 *   main           Haupt-Gerät: welches Gerät Einkaufsliste (Google Tasks) und Kalender in HA pflegt (+ dessen
 *                  Zuordnungen), damit dort nichts doppelt entsteht.
 *
 * GETEILT (AppState-Felder): plan, bakePlan, pantry, bought, checked, custom, wasted, customRecipes, customIngredients,
 *   customSides (eigene Beilagen, cside:<Id>; der Plan darf auf eine zeigen, die noch nicht angekommen ist, siehe cleanChoice),
 *   learnedPieceGrams (gelernte Gewichte, pw:<Einheit>|<Zutat>),
 *   prices, staples, spices, pantryRequests, pantryAmounts (zuletzt eingetragene Menge, pamt:<Zutat>), storePrefs (gelernte Lagerung Fleisch/Fisch, stor:<Produkt bzw. @Gruppe>), trips (Einkäufe: Freigabe + „Habe ich“-Antworten), shopDay (Einkaufstag), shopOrder (Abschnitts-Reihenfolge),
 *   sideLog (angetippte Beilagen, Salate, Dressings, side:<Tag>|<Platz>|<Rezept-Id>: gekocht wird gemeinsam),
 *   removals (gelöschte Vorratsposten mit Grund → „oft vergessen“ haushaltsweit, rm:<Posten-Id>), shifts (automatische
 *   Verschiebungen, weil etwas fehlt, shift:<Id> – so verschiebt kein anderes Gerät dasselbe Gericht noch einmal).
 * PRO PERSON veröffentlicht (person:<Name>): ratings, rejects, portionFeedback, bakeRatings, baked, bfRatings, bfSatiety,
 *   wishLog (Wochenvorschlag-Wünsche, wish:<Woche>), swaps (getauschte Vorschläge, swap:<Tag>|<Id>),
 *   bfWishLog (Frühstück-vorschlagen-Wünsche, bwish:<Woche>), bfSwaps (getauschte Frühstücks-Vorschläge, bswap:<Tag>|<Id>),
 *   avoid („Esse ich nicht“, avoid:<Zutat> – beim Planen gilt die Vereinigung aller Personen, siehe householdAvoid),
 *   avoidAsked (Lern-Frage „auf ‚Esse ich nicht‘ setzen?“ beantwortet, avoidno:<Zutat>)
 *   (Frühstück: Bewertung/Sättigung nach dem Vorbereiten – zählt nur fürs eigene Profil, nie als Haushalts-Abendessen).
 *   Persönlich bleibt bfPreps (Vorbereitungen; die Portionen selbst liegen als Posten im geteilten Vorrat).
 * PERSÖNLICH (nie geteilt): breakfast, breakfastPicks, prepDays, prepLate,
 *   prepChecked, bfPreps, bfSatietyDismissed, snacks (Gegessenes, fürs Lernen), ratingDismissed, moves, reviewDismissed, tasteSince, filters, defaultServings, onboarding*,
 *   bfOpen, showClassicSteps, appearance (Darstellung hell/dunkel), lastBackup, ha (Token, Person, Gerät), sync (dieser Abgleich-Stand).
 *   Wochenschlüssel (Planungswoche Sa–Fr, Schlüssel = Samstag) stecken nur in persönlichen Feldern; Geteiltes hängt an Tagen
 *   bzw. Einkaufstagen – Geräte mit alter Mo–So-Version stören den Abgleich nicht (store.ts migrateWeekKeys).
 *
 * ZUSAMMENFÜHREN (pro Eintrag, „letzte Änderung gewinnt“)
 *   Jeder Eintrag hat `{ t: ms, by: Person }`. Schlüssel: plan:<Tag>, bplan:<Tag>|<Rezept-Id>, lot:<Posten-Id>, bought:<Woche bzw. trip:Einkaufstag>|<Artikel>,
 *   check:<Woche>|<Artikel>, cust:<Woche>|<Id>, waste:<Prüfsumme>, trip:<Einkaufstag> (Freigabe), ans:<Einkaufstag>|<Artikel>, hamt:<Einkaufstag>|<Artikel> (Menge bei „Habe ich“)
 *   (Habe ich/Brauche ich), shop:day, recipe:<Id>, ing:<Name>, cside:<Id>, pw:<Einheit>|<Zutat>, price:/staple:/spice:/req:/pamt:/stor:<Name>,
 *   rating:<Tag:Id>, reject:<Datum>|<Id>, pf:<Tag:Id> (ältere Stände: nur <Tag>), bake:<Datum:Id>, baked:<Datum>|<Id>, bfr:<Prep-Tag:Id>, bfs:<Prep-Tag:Id>, avoid:<Zutat>, avoidno:<Zutat>.
 *   Lokale Änderungen erkennt der Abgleich selbst: Wert ≠ Prüfsumme im letzten Abgleich-Stand (`sync.base`) → neu
 *   gestempelt; fehlt ein Eintrag, der beim letzten Mal da war → Grabstein (Löschung wandert mit). Grabsteine werden
 *   nach 30 Tagen vergessen. Die Aktionen der App müssen davon nichts wissen.
 *   Gleichstand: größeres t, dann Person, dann Prüfsumme (überall gleich → alle Geräte landen beim selben Ergebnis).
 *   Erster Abgleich eines Geräts mit vorhandenen Haushaltsdaten: eigene Einträge zählen als „uralt“ (t = 0) → der
 *   Haushalt gewinnt, nur Einträge, die es dort nicht gibt, kommen dazu (nichts wird überschrieben).
 *
 * BACKPLAN (bplan:<Tag>|<Rezept-Id>, Wert { amount, status? })
 *   Ein Eintrag je Tag und Rezept → zwei Geräte, die dasselbe Backen einplanen, ergeben einen Eintrag (kein Doppeltes).
 *   Verschieben = alter Schlüssel gelöscht (Grabstein) + neuer. „Gebacken?“ beantworten = status 'baked' im selben Dokument
 *   wie der Vorrat (Ergebnis-Posten + Abzug) → die Frage verschwindet auf beiden Geräten. Wird sie auf beiden Geräten
 *   gleichzeitig offline mit „Ja“ beantwortet, entstehen zwei Ergebnis-Posten (Grenze, wie beim Vorrat unten).
 *   Der Backplan fließt über planWeek in Einkaufsliste/Google Tasks; der Kalender zeigt Backen bisher nicht.
 *
 * GEKOCHT / ABZIEHEN (cookDue)
 *   Mit Familien-Abgleich zieht ein Gerät vergangene Abendessen NUR direkt nach einem erfolgreichen Lesen der
 *   Haushaltsdaten ab (in `syncRound`, nicht im täglichen useUpkeep). Plan-Eintrag (status 'cooked' + consumed)
 *   und Vorratsposten landen im selben Dokument. Wer zuerst abgleicht, zieht ab; das andere Gerät liest
 *   „gekocht“ und zieht nicht noch einmal ab. Gleichen beide im selben Moment ab, rechnen beide vom selben Stand
 *   aus dasselbe Ergebnis (Mengen werden gesetzt, nicht addiert) → auch dann nur einmal abgezogen.
 *   Hat ein Gerät gekocht und das andere vorher ohne Abgleich Beilage oder Portionen geändert, bleibt „gekocht“ (keepCooked).
 *   Frühstück ist persönlich und wird weiter lokal abgezogen; Abgelaufenes (moveExpired) ist auf allen Geräten gleich.
 *
 * REIHENFOLGE
 *   Gelesenes wird übernommen, BEVOR das Gerät selbst schreibt (`FamilyHooks.onMerged`): Wer die App während eines langen Uploads
 *   schließt, behält, was von den anderen kam. Während vieler Schreibschritte ruht das Live-Abo der Liste (`bulk`), denn HA
 *   schickt nach jedem Schritt die ganze Liste an jedes Abo.
 *
 * GRENZEN
 *   - Vorrat: Menge je Posten „letzte Änderung gewinnt“. Nehmen beide gleichzeitig (offline) etwas vom SELBEN Posten,
 *     zählt nur eine Entnahme. Ebenso zählt bei pantryRequests nur der letzte Zähler.
 *   - Ein Gerät, das länger als 30 Tage keinen Abgleich hatte, kann inzwischen gelöschte Einträge zurückbringen.
 *   - Sicherung laden setzt den Abgleich-Stand zurück: der Haushalt gewinnt, die Sicherung ergänzt nur.
 *
 * EINKAUFSLISTE (Google Tasks „Einkaufen“), KALENDER, ERINNERUNGEN – „Schreibstab“ statt festem Haupt-Gerät
 *   Jedes Gerät darf sie pflegen, aber immer nur eins zur Zeit: Dokument `main` = { Gerät, Person, gültig bis (5 Min.),
 *   Zuordnungen items/done/events }. Ablauf eines Laufs (src/haRun.ts): Haushaltsdaten lesen + zusammenführen →
 *   Stab prüfen → frei/abgelaufen: übernehmen (Zuordnungen erben) und im nächsten Lauf nach Bestätigung schreiben;
 *   eigener Stab: Einkaufsliste + Kalender mit dem GERADE ZUSAMMENGEFÜHRTEN Stand abgleichen, Zuordnungen zurück in
 *   `main`. Hält ein anderes Gerät den Stab, übernimmt es das (es gleicht ja gerade selbst ab). Was Kim plant, kommt
 *   so sofort von ihrem Gerät in HA – spätestens, wenn Toni die App öffnet; doppelte Einträge entstehen nicht, weil
 *   beide dieselben Zuordnungen benutzen. In Google Tasks abgehakt → der Stab-Halter markiert gekauft → wandert zu allen.
 *   (Frühere Felder wie profile/weighIns waren nie geteilt – ältere Geräte schicken sie nicht in die Dokumente.)
 *   ERINNERUNGEN: Meal-Prep, Auftauen sind persönlich – jedes Gerät legt sie für SEINE Person an
 *   (Schlüssel `rem:<Person>:…`, Zuordnung nur lokal), unabhängig vom Stab; Yami löscht nie Erinnerungen, fremde schon gar
 *   nicht. „Läuft morgen ab“ und „❄️ Auftauen“ (eingefrorenes aus dem Vorrat) betreffen den geteilten Vorrat → nur der
 *   Stab-Halter (Zuordnung `rem:exp:…` / `rem:ice:…` im Stab).
 */
import type { HaApi, RemoteTodo } from './haSync'
import { listTodo } from './haSync'
import { HaError } from './homeassistant'
import { hashText, photoKey } from './hash'
import { RECIPE_BY_ID } from './data/recipes'
import type { BakeEntry, CustomRecipe } from './types'
import { cookDue, uid } from './kitchen'
import { unionAvoid } from './avoid'
import { type PortionFeedback, portionFactor } from './learning'
import { type LearnedGrams, sanitizeLearnedGrams } from './data/learned-weights'
import { type AppState, type HaSettings, type TripState, isPhotoData, sanitize, sanitizePantryAmounts, sanitizeStorePrefs, sharingActive, shortDate, weekdayName } from './store'
import { type BaseEntry, type ItemMeta, type PersonSignals, type SyncLocal, type SyncNotice, emptySync, sanitizePerson, sanitizeSideLog, sideLogKey } from './syncLocal'

export const PREFIX = 'yami:v1:'
/** größte Beschreibung je Eintrag (Zeichen) */
export const CHUNK = 90_000
const TOMB_MS = 30 * 86400_000
const NOTICE_MS = 3 * 86400_000

export interface Item extends ItemMeta {
  v?: unknown
  d?: 1
}
export type Items = Record<string, Item>

export interface MainDoc {
  device: string
  person: string
  t: number
  /** Schreibstab gilt bis (ms) */
  until: number
  ha?: Pick<HaSettings, 'items' | 'done' | 'events'>
}

// ───────────── Hilfen ─────────────

/** JSON mit sortierten Schlüsseln (gleicher Wert → gleicher Text, egal in welcher Reihenfolge gebaut) */
export function stable(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null'
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`
  const o = v as Record<string, unknown>
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(',')}}`
}

export { hashText }
export const hashOf = (v: unknown) => hashText(stable(v))

const kindOf = (key: string) => key.slice(0, key.indexOf(':'))
const restOf = (key: string) => key.slice(key.indexOf(':') + 1)
const split2 = (s: string): [string, string] => {
  const i = s.indexOf('|')
  return [s.slice(0, i), s.slice(i + 1)]
}
const PERSON_KINDS = new Set(['rating', 'reject', 'pf', 'bake', 'baked', 'bfr', 'bfs', 'wish', 'swap', 'bwish', 'bswap', 'avoid', 'avoidno'])
const DOC_OF: Record<string, string> = {
  plan: 'kitchen', bplan: 'kitchen', lot: 'kitchen', bought: 'kitchen', check: 'kitchen', cust: 'kitchen', waste: 'kitchen',
  trip: 'kitchen', ans: 'kitchen', hamt: 'kitchen', rm: 'kitchen', shift: 'kitchen',
  ing: 'zutaten', pw: 'zutaten', cside: 'zutaten',
  price: 'prefs', staple: 'prefs', spice: 'prefs', req: 'prefs', pamt: 'prefs', shop: 'prefs', stor: 'prefs', side: 'prefs',
}
/** altes Sammel-Dokument für Rezepte, Zutaten, Beilagen und Gewichte */
const LEGACY = 'recipes'
const isRecipeDoc = (name: string) => name.startsWith('rezept:')
/** Rezept-Dokument samt Foto (bis 27.12.2026), heißt wie der Eintrag darin */
const isOldRecipeDoc = (name: string) => name.startsWith('recipe:')
const recipeDoc = (key: string) => `rezept:${restOf(key)}`
/** alte Rezept-Dokumente bleiben so lange stehen, damit die anderen Geräte in Ruhe aktualisiert werden können */
export const OLD_DOC_MS = 86400_000
export function docOf(key: string, me: string): string | undefined {
  const k = kindOf(key)
  if (k === 'recipe') return recipeDoc(key)
  return PERSON_KINDS.has(k) ? `person:${me}` : DOC_OF[k]
}

// ───────────── AppState ↔ Einträge ─────────────

/** Geteilte und persönlich veröffentlichte Werte als flache Liste Schlüssel → Wert */
export function extract(s: AppState): Record<string, unknown> {
  const o: Record<string, unknown> = {}
  for (const [d, e] of Object.entries(s.plan)) if (e) o[`plan:${d}`] = e
  for (const [d, list] of Object.entries(s.bakePlan)) for (const e of list ?? []) o[`bplan:${d}|${e.recipeId}`] = { amount: e.amount, ...(e.status ? { status: e.status } : {}) }
  for (const l of s.pantry) o[`lot:${l.id}`] = l
  for (const [w, m] of Object.entries(s.bought)) for (const [k, b] of Object.entries(m ?? {})) o[`bought:${w}|${k}`] = b
  for (const [w, ks] of Object.entries(s.checked)) for (const k of ks ?? []) o[`check:${w}|${k}`] = 1
  for (const [w, xs] of Object.entries(s.custom)) for (const c of xs ?? []) o[`cust:${w}|${c.id}`] = c
  for (const w of s.wasted) o[`waste:${hashOf(w)}`] = w
  for (const r of s.customRecipes) o[`recipe:${r.id}`] = withoutImage(r)
  for (const i of s.customIngredients) o[`ing:${i.name}`] = i
  for (const x of s.customSides ?? []) o[`cside:${x.id}`] = x
  for (const [n, us] of Object.entries(s.learnedPieceGrams ?? {})) for (const [u, g] of Object.entries(us)) o[`pw:${u}|${n}`] = g
  for (const [k, v] of Object.entries(s.prices)) o[`price:${k}`] = v
  for (const [k, v] of Object.entries(s.staples)) o[`staple:${k}`] = v
  for (const [k, v] of Object.entries(s.spices)) o[`spice:${k}`] = v
  for (const [k, v] of Object.entries(s.pantryRequests)) o[`req:${k}`] = v
  for (const [k, v] of Object.entries(s.pantryAmounts ?? {})) o[`pamt:${k}`] = v
  for (const [k, v] of Object.entries(s.storePrefs ?? {})) o[`stor:${k}`] = v
  for (const [d, t] of Object.entries(s.trips ?? {})) {
    if (t.released) o[`trip:${d}`] = { released: t.released, ...(t.sent ? { sent: t.sent } : {}) }
    for (const [k, v] of Object.entries(t.answers ?? {})) o[`ans:${d}|${k}`] = v
    for (const [k, v] of Object.entries(t.have ?? {})) o[`hamt:${d}|${k}`] = v
  }
  for (const e of s.sideLog ?? []) o[`side:${sideLogKey(e)}`] = { pick: e.pick, ...(e.t != null ? { t: e.t } : {}) }
  for (const r of s.removals ?? []) o[`rm:${r.id}`] = r
  for (const r of s.shifts ?? []) o[`shift:${r.id}`] = r
  if (s.shopDay != null) o['shop:day'] = s.shopDay
  if (s.shopOrder?.length) o['shop:order'] = s.shopOrder
  for (const [d, v] of Object.entries(s.ratings)) o[`rating:${d}`] = v
  for (const r of s.rejects) o[`reject:${r.date}|${r.id}`] = 1
  for (const [d, v] of Object.entries(s.portionFeedback)) o[`pf:${d}`] = v
  for (const [k, v] of Object.entries(s.bakeRatings)) o[`bake:${k}`] = v
  for (const b of s.baked) o[`baked:${b.date}|${b.recipeId}`] = 1
  for (const [k, v] of Object.entries(s.bfRatings ?? {})) o[`bfr:${k}`] = v
  for (const [k, v] of Object.entries(s.bfSatiety ?? {})) o[`bfs:${k}`] = v
  for (const w of s.wishLog ?? []) o[`wish:${w.week}`] = w.off ? { ...w.wish, off: w.off } : w.wish
  for (const x of s.swaps ?? []) o[`swap:${x.day}|${x.id}`] = 1
  for (const w of s.bfWishLog ?? []) o[`bwish:${w.week}`] = { on: w.on, off: w.off }
  for (const x of s.bfSwaps ?? []) o[`bswap:${x.day}|${x.id}`] = 1
  for (const t of s.avoid ?? []) o[`avoid:${t}`] = 1
  for (const t of s.avoidAsked ?? []) o[`avoidno:${t}`] = 1
  return o
}

/** Prüfsumme über alle geteilten Werte (erkennt Änderungen während eines Abgleichs) */
export const sharedHash = (s: AppState) => hashOf(extract(s))

const byOrder = <T,>(old: T[], idOf: (x: T) => string, fresh: Map<string, T>): T[] => {
  const out: T[] = []
  for (const x of old) {
    const id = idOf(x)
    if (fresh.has(id)) {
      out.push(fresh.get(id)!)
      fresh.delete(id)
    }
  }
  return [...out, ...fresh.values()]
}

/** Felder der betroffenen Arten aus den Einträgen neu bauen (Reihenfolge der vorhandenen bleibt) */
export function rebuild(s: AppState, live: Record<string, unknown>, kinds: Set<string>): AppState {
  const next: AppState = { ...s }
  const of = (kind: string) => Object.entries(live).filter(([k]) => kindOf(k) === kind).map(([k, v]) => [restOf(k), v] as [string, unknown])
  const obj = (kind: string) => Object.fromEntries(of(kind))
  if (kinds.has('plan')) next.plan = obj('plan') as AppState['plan']
  if (kinds.has('bplan')) {
    const fresh: Record<string, Map<string, BakeEntry>> = {}
    for (const [r, v] of of('bplan')) {
      const [d, id] = split2(r)
      ;(fresh[d] ??= new Map()).set(id, { recipeId: id, ...(v as Omit<BakeEntry, 'recipeId'>) })
    }
    next.bakePlan = Object.fromEntries(Object.entries(fresh).map(([d, m]) => [d, byOrder(s.bakePlan[d] ?? [], (e) => e.recipeId, m)]))
  }
  if (kinds.has('lot')) next.pantry = byOrder(s.pantry, (l) => l.id, new Map(of('lot').map(([id, v]) => [id, v as AppState['pantry'][number]])))
  if (kinds.has('bought')) {
    const b: AppState['bought'] = {}
    for (const [r, v] of of('bought')) {
      const [w, k] = split2(r)
      ;(b[w] ??= {})[k] = v as AppState['bought'][string][string]
    }
    next.bought = b
  }
  if (kinds.has('check')) {
    const fresh: Record<string, Set<string>> = {}
    for (const [r] of of('check')) {
      const [w, k] = split2(r)
      ;(fresh[w] ??= new Set()).add(k)
    }
    next.checked = Object.fromEntries(
      Object.entries(fresh).map(([w, set]) => [w, [...(s.checked[w] ?? []).filter((k) => set.has(k)), ...[...set].filter((k) => !(s.checked[w] ?? []).includes(k))]]),
    )
  }
  if (kinds.has('cust')) {
    const fresh: Record<string, Map<string, AppState['custom'][string][number]>> = {}
    for (const [r, v] of of('cust')) {
      const [w, id] = split2(r)
      ;(fresh[w] ??= new Map()).set(id, v as AppState['custom'][string][number])
    }
    next.custom = Object.fromEntries(Object.entries(fresh).map(([w, m]) => [w, byOrder(s.custom[w] ?? [], (c) => c.id, m)]))
  }
  if (kinds.has('waste')) {
    const fresh = new Map(of('waste').map(([h, v]) => [h, v as AppState['wasted'][number]]))
    next.wasted = byOrder(s.wasted, (w) => hashOf(w), fresh).sort((a, b) => a.date.localeCompare(b.date))
  }
  if (kinds.has('recipe')) next.customRecipes = byOrder(s.customRecipes, (r) => r.id, new Map(of('recipe') as [string, AppState['customRecipes'][number]][]))
  if (kinds.has('ing')) next.customIngredients = byOrder(s.customIngredients, (i) => i.name, new Map(of('ing') as [string, AppState['customIngredients'][number]][]))
  if (kinds.has('cside')) next.customSides = byOrder(s.customSides ?? [], (x) => x.id, new Map(of('cside') as [string, AppState['customSides'][number]][]))
  if (kinds.has('pw')) {
    const w: LearnedGrams = {}
    for (const [r, v] of of('pw')) {
      const [u, n] = split2(r)
      ;(w[n] ??= {})[u] = v as number
    }
    next.learnedPieceGrams = sanitizeLearnedGrams(w)
  }
  if (kinds.has('price')) next.prices = obj('price') as AppState['prices']
  if (kinds.has('staple')) next.staples = obj('staple') as AppState['staples']
  if (kinds.has('spice')) next.spices = obj('spice') as AppState['spices']
  if (kinds.has('req')) next.pantryRequests = obj('req') as AppState['pantryRequests']
  if (kinds.has('pamt')) next.pantryAmounts = sanitizePantryAmounts(obj('pamt'))
  if (kinds.has('stor')) next.storePrefs = sanitizeStorePrefs(obj('stor'))
  if (kinds.has('side'))
    next.sideLog = sanitizeSideLog(of('side').map(([r, v]) => {
      const [day, rest] = split2(r)
      const [kind, recipeId] = split2(rest)
      return { ...(v as object), day, kind, recipeId }
    }))
  if (kinds.has('trip') || kinds.has('ans') || kinds.has('hamt')) {
    // Freigabe und Antworten zusammen neu bauen (beide Arten stehen vollständig in `live`)
    const t: Record<string, TripState> = {}
    for (const [d, v] of of('trip')) t[d] = { ...(v as TripState) }
    for (const [r, v] of of('ans')) {
      const [d, k] = split2(r)
      const cur = (t[d] ??= {})
      cur.answers = { ...cur.answers, [k]: v as 'have' | 'need' }
    }
    // „Habe ich – andere Menge“ (Vorrat ist gemeinsam → die gelernte Menge auch)
    for (const [r, v] of of('hamt')) {
      const [d, k] = split2(r)
      if (typeof v !== 'number') continue
      const cur = (t[d] ??= {})
      cur.have = { ...cur.have, [k]: v }
    }
    next.trips = t
  }
  // gelöschte Posten mit Grund („oft vergessen“ gilt für den ganzen Haushalt), automatische Verschiebungen
  if (kinds.has('rm')) next.removals = (of('rm').map(([, v]) => v) as AppState['removals']).sort((a, b) => a.date.localeCompare(b.date))
  if (kinds.has('shift')) next.shifts = (of('shift').map(([, v]) => v) as AppState['shifts']).sort((a, b) => a.date.localeCompare(b.date))
  if (kinds.has('shop')) {
    const d = live['shop:day']
    if (typeof d === 'number') next.shopDay = d
    else delete next.shopDay
    const o = live['shop:order']
    if (Array.isArray(o) && o.every((c) => typeof c === 'string')) next.shopOrder = o as string[]
    else delete next.shopOrder
  }
  const p = personFrom(live)
  if (kinds.has('rating')) next.ratings = p.ratings
  if (kinds.has('reject')) next.rejects = p.rejects
  if (kinds.has('pf')) next.portionFeedback = p.portionFeedback
  if (kinds.has('bake')) next.bakeRatings = p.bakeRatings
  if (kinds.has('baked')) next.baked = p.baked
  if (kinds.has('bfr')) next.bfRatings = p.bfRatings
  if (kinds.has('bfs')) next.bfSatiety = p.bfSatiety
  if (kinds.has('wish')) next.wishLog = p.wishLog
  if (kinds.has('swap')) next.swaps = p.swaps
  if (kinds.has('bwish')) next.bfWishLog = p.bfWishLog
  if (kinds.has('bswap')) next.bfSwaps = p.bfSwaps
  if (kinds.has('avoid')) next.avoid = p.avoid
  if (kinds.has('avoidno')) next.avoidAsked = p.avoidAsked
  return next
}

/** Lernsignale einer Person aus ihren Einträgen */
export function personFrom(live: Record<string, unknown>): PersonSignals {
  const raw: Record<string, unknown> = { ratings: {}, portionFeedback: {}, bakeRatings: {}, rejects: [], baked: [], bfRatings: {}, bfSatiety: {}, wishLog: [], swaps: [], bfWishLog: [], bfSwaps: [], avoid: [], avoidAsked: [] }
  const r = raw as {
    ratings: Record<string, unknown>; portionFeedback: Record<string, unknown>; bakeRatings: Record<string, unknown>; rejects: unknown[]; baked: unknown[]
    bfRatings: Record<string, unknown>; bfSatiety: Record<string, unknown>; wishLog: unknown[]; swaps: unknown[]; bfWishLog: unknown[]; bfSwaps: unknown[]; avoid: unknown[]; avoidAsked: unknown[]
  }
  for (const [k, v] of Object.entries(live)) {
    const kind = kindOf(k)
    const rest = restOf(k)
    if (kind === 'rating') r.ratings[rest] = v
    else if (kind === 'pf') r.portionFeedback[rest] = v
    else if (kind === 'bake') r.bakeRatings[rest] = v
    else if (kind === 'bfr') r.bfRatings[rest] = v
    else if (kind === 'bfs') r.bfSatiety[rest] = v
    else if (kind === 'wish') r.wishLog.push({ week: rest, wish: v, off: (v as { off?: unknown } | null)?.off })
    else if (kind === 'avoid') r.avoid.push(rest)
    else if (kind === 'avoidno') r.avoidAsked.push(rest)
    else if (kind === 'swap') {
      const [day, id] = split2(rest)
      r.swaps.push({ day, id })
    }
    else if (kind === 'bwish') r.bfWishLog.push({ week: rest, on: (v as { on?: unknown } | null)?.on, off: (v as { off?: unknown } | null)?.off })
    else if (kind === 'bswap') {
      const [day, id] = split2(rest)
      r.bfSwaps.push({ day, id })
    }
    else if (kind === 'reject') {
      const [date, id] = split2(rest)
      r.rejects.push({ id, date })
    } else if (kind === 'baked') {
      const [date, recipeId] = split2(rest)
      r.baked.push({ date, recipeId })
    }
  }
  const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date)
  r.rejects.sort(byDate as never)
  r.baked.sort(byDate as never)
  return sanitizePerson(raw)
}

// ───────────── Stempeln & Zusammenführen ─────────────

/**
 * Lokale Werte mit dem letzten Abgleich-Stand vergleichen: unverändert → alte Metadaten, geändert/neu → jetzt von mir,
 * verschwunden → Grabstein. `t0` (erster Abgleich) ersetzt `now` für neue Einträge.
 */
export function stampLocal(local: Record<string, unknown>, base: Record<string, BaseEntry>, now: number, me: string, t0?: number): Items {
  const out: Items = {}
  for (const [k, v] of Object.entries(local)) {
    const b = base[k]
    const h = hashOf(v)
    if (b && !b.d && b.h === h) out[k] = { t: b.t, by: b.by, ...(b.o ? { o: b.o } : {}), v }
    else {
      const it: Item = { t: t0 ?? now, by: me, v }
      if (kindOf(k) === 'plan') {
        // „ausgesucht von“: bleibt, solange dasselbe Gericht dort steht (gekocht/Portionen ändern nichts daran)
        const prev = b && !b.d ? b.o : undefined
        const sameDish = b && !b.d && b.r === (v as { recipeId?: string }).recipeId
        it.o = sameDish && prev ? prev : me
      }
      out[k] = it
    }
  }
  for (const [k, b] of Object.entries(base)) {
    if (k in local) continue
    out[k] = b.d ? { t: b.t, by: b.by, d: 1 } : { t: now, by: me, d: 1 }
  }
  return out
}

/** wer gewinnt: späteres t, dann Person, dann Prüfsumme – überall gleich */
export function newer(a: Item, b: Item): Item {
  if (a.t !== b.t) return a.t > b.t ? a : b
  if (a.by !== b.by) return a.by > b.by ? a : b
  const ha = a.d ? '~' : hashOf(a.v)
  const hb = b.d ? '~' : hashOf(b.v)
  return ha >= hb ? a : b
}

export function mergeItems(a: Items, b: Items, now: number): Items {
  const out: Items = {}
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k]
    const y = b[k]
    const w = x && y ? newer(x, y) : (x ?? y)!
    if (w.d && w.t < now - TOMB_MS) continue
    out[k] = w
  }
  return out
}

/**
 * Ein Gerät hat gekocht, das andere davon unabhängig dasselbe Gericht geändert (Beilage, Portionen): Der gekochte Eintrag bleibt
 * ganz stehen, denn `consumed` und Vorrat gehören zu genau dieser Fassung. „Gleichzeitig“ = beide Seiten weichen vom letzten
 * gemeinsamen Stand `base` ab. Wer „gekocht“ schon kannte und zurücknimmt, gewinnt wie bisher, ebenso ausdrücklich „nicht gekocht“.
 */
function keepCooked(merged: Items, mine: Items, theirs: Items, base: Record<string, BaseEntry>): void {
  for (const [k, m] of Object.entries(mine)) {
    const t = theirs[k]
    if (kindOf(k) !== 'plan' || !t || m.d || t.d || m.t === 0) continue
    const [a, b] = [m.v, t.v] as { recipeId?: string; status?: string }[]
    if (a.recipeId !== b.recipeId || (a.status === 'cooked') === (b.status === 'cooked') || a.status === 'skipped' || b.status === 'skipped') continue
    if (hashOf(m.v) === base[k]?.h || hashOf(t.v) === base[k]?.h) continue
    // neuer als beide, damit das andere Gerät ihn übernimmt
    merged[k] = { ...(a.status === 'cooked' ? m : t), t: Math.max(m.t, t.t) + 1 }
  }
}

// ───────────── Dokumente in der To-do-Liste ─────────────

interface RawDoc {
  summary: string
  uid: string
}
export interface RemoteState {
  /** lesbare Dokumente (mehrere Einträge mit gleichem Titel werden zusammengeführt) */
  docs: Map<string, Items>
  /** Personen-Dokumente: Name → Zeitpunkt (ms) des letzten Schreibens */
  personAt: Map<string, number>
  /** Dokument → Zeitpunkt (ms) des letzten Schreibens */
  at: Map<string, number>
  /** unvollständig (gerade halb geschrieben) → diesmal nicht verwenden und nicht überschreiben */
  partial: Set<string>
  /** vorhanden, aber kaputt (falsches JSON) → mit eigenem Stand reparieren */
  broken: Set<string>
  main?: MainDoc
  /** vorhandene Einträge je Dokument (zum Aktualisieren/Entfernen) */
  entries: Map<string, RawDoc[]>
  /** Fotos, die ältere Gusto-Versionen im Rezept mitschicken: Schlüssel → Foto */
  images: Map<string, string>
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

/** Einträge eines Dokuments prüfen: nur { t: Zahl, by: Text, v | d } */
function validItems(x: unknown): Items | null {
  if (!isObj(x) || !isObj(x.items)) return null
  const out: Items = {}
  for (const [k, it] of Object.entries(x.items)) {
    if (!k.includes(':') || !isObj(it) || typeof it.t !== 'number' || !Number.isFinite(it.t) || typeof it.by !== 'string') continue
    if (it.d === 1) out[k] = { t: it.t, by: it.by, d: 1 }
    else if (it.v !== undefined && it.v !== null) out[k] = { t: it.t, by: it.by, v: it.v, ...(typeof it.o === 'string' ? { o: it.o } : {}) }
  }
  return out
}

/** Einträge nach Dokument ordnen und Teile zusammensetzen (nur vollständige Sätze mit passender Prüfsumme) */
export function readTexts(todos: RemoteTodo[]): { entries: RemoteState['entries']; texts: Map<string, string[]>; partial: Set<string> } {
  const entries: RemoteState['entries'] = new Map()
  const partial = new Set<string>()
  const chunks = new Map<string, { i: number; n: number; h: string; d: string }[]>()
  const texts = new Map<string, string[]>()
  for (const t of todos) {
    if (!t.summary.startsWith(PREFIX)) continue
    const rest = t.summary.slice(PREFIX.length)
    const m = /^(.+)#(\d+)$/.exec(rest)
    const name = m ? m[1] : rest
    if (!entries.has(name)) entries.set(name, [])
    entries.get(name)!.push({ summary: t.summary, uid: t.uid })
    const desc = t.description ?? ''
    if (m) {
      const c = /^([a-z0-9]+)\|(\d+)\/(\d+)\|([\s\S]*)$/.exec(desc)
      if (!c) {
        partial.add(name)
        continue
      }
      if (!chunks.has(name)) chunks.set(name, [])
      chunks.get(name)!.push({ h: c[1], i: Number(c[2]), n: Number(c[3]), d: c[4] })
    } else {
      if (!texts.has(name)) texts.set(name, [])
      texts.get(name)!.push(desc)
    }
  }
  for (const [name, cs] of chunks) {
    // vollständigen Satz mit gleicher Prüfsumme suchen
    const byH = new Map<string, Map<number, string>>()
    for (const c of cs) {
      if (!byH.has(c.h)) byH.set(c.h, new Map())
      byH.get(c.h)!.set(c.i, c.d)
    }
    let found = false
    for (const [h, parts] of byH) {
      const n = cs.find((c) => c.h === h)!.n
      if (parts.size !== n) continue
      const text = Array.from({ length: n }, (_, i) => parts.get(i) ?? '').join('')
      if (hashText(text) !== h) continue
      if (!texts.has(name)) texts.set(name, [])
      texts.get(name)!.push(text)
      found = true
      break
    }
    if (!found && !texts.has(name)) partial.add(name)
  }
  return { entries, texts, partial }
}

/** eigenes Rezept, wie es abgeglichen wird: Verweis `photo` statt des Fotos. Mitgeschickte Fotos (ältere Versionen) kommen nach `images` */
function withoutImage(v: unknown, images?: Map<string, string>): unknown {
  if (!isObj(v) || !('image' in v)) return v
  const { image, ...rest } = v
  if (!isPhotoData(image)) return rest
  const key = photoKey(image)
  images?.set(key, image)
  return { ...rest, photo: key }
}

/** Fotos zu ihren Verweisen setzen; ohne Änderung kommt dieselbe Liste zurück */
export function attachPhotos(list: CustomRecipe[], images: Map<string, string>): CustomRecipe[] {
  let changed = false
  const out = list.map((r) => {
    const image = r.photo && !r.image ? images.get(r.photo) : undefined
    if (!image) return r
    changed = true
    const { photo: _photo, ...rest } = r
    return { ...rest, image }
  })
  return changed ? out : list
}
/** Fotos dieses Geräts: Schlüssel → Foto */
export const photosOf = (list: CustomRecipe[]) => new Map(list.flatMap((r) => (r.image ? [[photoKey(r.image), r.image] as const] : [])))

export function parseRemote(todos: RemoteTodo[]): RemoteState {
  const { entries, texts, partial } = readTexts(todos)
  const st: RemoteState = { docs: new Map(), personAt: new Map(), at: new Map(), partial, broken: new Set(), entries, images: new Map() }
  for (const [name, list] of texts) {
    let merged: Items | null = null
    let at = 0
    for (const text of list) {
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        continue
      }
      if (name === 'main') {
        const mm = parsed as Partial<MainDoc> | null
        if (isObj(mm) && typeof mm.device === 'string' && typeof mm.person === 'string' && typeof mm.t === 'number') {
          const cand: MainDoc = { device: mm.device, person: mm.person, t: mm.t, until: typeof mm.until === 'number' ? mm.until : mm.t + LEASE_MS, ...(isObj(mm.ha) ? { ha: sanitizeMainHa(mm.ha) } : {}) }
          if (!st.main || cand.t > st.main.t || (cand.t === st.main.t && cand.device > st.main.device)) st.main = cand
        }
        merged = merged ?? {}
        continue
      }
      const items = validItems(parsed)
      if (!items) continue
      for (const [k, it] of Object.entries(items)) if (kindOf(k) === 'recipe' && !it.d) it.v = withoutImage(it.v, st.images)
      if (isObj(parsed) && typeof parsed.at === 'number') at = Math.max(at, parsed.at)
      merged = merged ? mergeItems(merged, items, Number.MAX_SAFE_INTEGER / 2) : items
    }
    if (merged === null) {
      if (!st.partial.has(name)) st.broken.add(name)
      continue
    }
    st.partial.delete(name)
    if (name !== 'main') st.docs.set(name, merged)
    st.at.set(name, at)
    if (name.startsWith('person:')) st.personAt.set(name.slice(7), at)
  }
  return st
}

function sanitizeMainHa(x: Record<string, unknown>): MainDoc['ha'] {
  const items: Record<string, string> = {}
  if (isObj(x.items)) for (const [k, v] of Object.entries(x.items)) if (typeof v === 'string') items[k] = v
  const events: HaSettings['events'] = {}
  if (isObj(x.events))
    for (const [k, v] of Object.entries(x.events)) if (isObj(v) && typeof v.sig === 'string') events[k] = { sig: v.sig, ...(typeof v.uid === 'string' ? { uid: v.uid } : {}) }
  const done = Array.isArray(x.done) ? x.done.filter((k): k is string => typeof k === 'string') : undefined
  return { items, events, ...(done ? { done } : {}) }
}

/** so lange darf ein fremder Upload in Teilen dauern, danach gilt er als abgerissen */
export const HALF_STALE_MS = 5 * 60_000

/** Kopf eines halb geschriebenen Dokuments: Teil 0 wird zuerst geschrieben, gehört also zum letzten Versuch */
function halfWritten(todos: RemoteTodo[], name: string): { h: string; at: number; by: string } | undefined {
  const d = todos.find((t) => t.summary === `${PREFIX}${name}#0`)?.description ?? ''
  const m = /^([a-z0-9]+)\|0\/\d+\|\{"v":1,"at":(\d+),"by":("(?:[^"\\]|\\.)*")/.exec(d)
  return m ? { h: m[1], at: Number(m[2]), by: JSON.parse(m[3]) as string } : undefined
}

/** Dokument als Text bzw. in Teilen */
export function encodeDoc(name: string, text: string): { summary: string; description: string }[] {
  if (text.length <= CHUNK) return [{ summary: PREFIX + name, description: text }]
  const h = hashText(text)
  const n = Math.ceil(text.length / CHUNK)
  return Array.from({ length: n }, (_, i) => ({ summary: `${PREFIX}${name}#${i}`, description: `${h}|${i}/${n}|${text.slice(i * CHUNK, (i + 1) * CHUNK)}` }))
}

export type Op =
  | { op: 'add'; summary: string; description: string }
  | { op: 'update'; uid: string; description: string }
  | { op: 'remove'; uid: string }

/** Schreibschritte für ein Dokument: vorhandene Einträge aktualisieren, fehlende anlegen, überzählige entfernen */
export function planWrite(existing: RawDoc[], todos: RemoteTodo[], parts: { summary: string; description: string }[]): Op[] {
  const ops: Op[] = []
  const used = new Set<string>()
  const descOf = new Map(todos.map((t) => [t.uid, t.description ?? '']))
  for (const p of parts) {
    const e = existing.find((x) => x.summary === p.summary && !used.has(x.uid))
    if (e) {
      used.add(e.uid)
      if (descOf.get(e.uid) !== p.description) ops.push({ op: 'update', uid: e.uid, description: p.description })
    } else ops.push({ op: 'add', summary: p.summary, description: p.description })
  }
  for (const e of existing) if (!used.has(e.uid)) ops.push({ op: 'remove', uid: e.uid })
  return ops
}

// ───────────── Ein Abgleich (rein, testbar) ─────────────

export interface RoundInput {
  state: AppState
  todos: RemoteTodo[]
  now: number
  today: string
  me: string
}

export interface RoundResult {
  /** neuer Stand (nur geteilte Felder + sync + ggf. onboarding sind relevant) */
  next: AppState
  /** Prüfsumme der geteilten Werte beim Start (Änderungen währenddessen → nicht übernehmen, neu abgleichen) */
  startHash: string
  /** geteilte Werte haben sich durch den Abgleich geändert */
  changed: boolean
  ops: Op[]
  notices: SyncNotice[]
  remote: RemoteState
}

/** „Esse ich nicht“ des Haushalts: eigene Liste ∪ Listen der anderen Personen (nur mit Familien-Abgleich) */
export function householdAvoid(s: Pick<AppState, 'avoid' | 'sync' | 'ha'>): string[] {
  if (!sharingActive(s.ha)) return unionAvoid(s.avoid ?? [])
  return unionAvoid(s.avoid ?? [], Object.entries(s.sync?.household ?? {}).filter(([n]) => n !== s.ha?.me).map(([, p]) => p.avoid))
}

/** Lernsignale aller Personen für den gemeinsamen Portionsfaktor */
export function householdFeedback(s: Pick<AppState, 'portionFeedback' | 'sync' | 'ha'>): Record<string, PortionFeedback>[] {
  if (!sharingActive(s.ha)) return [s.portionFeedback]
  return [s.portionFeedback, ...Object.values(s.sync?.household ?? {}).map((p) => p.portionFeedback)]
}

const titleOf = (v: unknown) => RECIPE_BY_ID[(v as { recipeId?: string } | undefined)?.recipeId ?? '']?.title ?? 'Gericht'

/**
 * Umstieg auf Verweise: `base` enthält noch Prüfsummen über Rezepte samt Foto. Unveränderte Rezepte bekommen die neue Prüfsumme,
 * sonst gälten nach dem Aktualisieren alle als eben geändert und überschrieben neuere Fassungen der anderen.
 */
function refBase(base: Record<string, BaseEntry>, recipes: CustomRecipe[], images: Map<string, string>): Record<string, BaseEntry> {
  const out = { ...base }
  for (const r of recipes) {
    const k = `recipe:${r.id}`
    const b = base[k]
    const { photo, image = photo && images.get(photo), ...rest } = r
    if (!b || b.d || (!image && !photo)) continue
    // Foto hier nicht lesbar: nicht vergleichbar, gilt als unverändert
    if (!image || hashOf({ ...rest, image }) === b.h) out[k] = { ...b, h: hashOf(withoutImage(r)) }
  }
  return out
}

/** ein Abgleich ohne Netz: Gelesenes und eigener Stand hinein, neuer Stand und Schreibschritte heraus */
export function syncRound(inp: RoundInput): RoundResult {
  const { state, now, today, me } = inp
  const sync: SyncLocal = state.sync ?? emptySync()
  const remote = parseRemote(inp.todos)
  const startHash = sharedHash(state)
  const localVals = extract(state)
  const remoteHasData = [...remote.docs.entries()].some(([n, it]) => n === 'kitchen' && Object.keys(it).length > 0)
  const first = !sync.joined
  // zusammenführen (Dokumente, die gerade halb geschrieben sind, bleiben lokal)
  let theirs: Items = {}
  for (const [name, r] of remote.docs) {
    // nur Schlüssel, die in dieses Dokument gehören (fremde/kaputte Einträge ignorieren)
    const own = Object.fromEntries(
      Object.entries(r).filter(([k]) => {
        const doc = docOf(k, me)
        return doc === name || (name === LEGACY && !!doc && (doc === 'zutaten' || isRecipeDoc(doc))) || (isOldRecipeDoc(name) && k === name)
      }),
    )
    theirs = mergeItems(theirs, own, now)
  }
  const base0 = sync.photoRefs ? sync.base : refBase(sync.base, state.customRecipes, remote.images)
  const local = stampLocal(localVals, base0, now, me, first ? (remoteHasData ? 0 : 1) : undefined)
  const merged: Items = mergeItems(local, theirs, now)
  if (!first) keepCooked(merged, local, theirs, base0)
  for (const k of Object.keys(merged)) if (merged[k].d && merged[k].t < now - TOMB_MS) delete merged[k]

  // was kommt von außen? → Felder neu bauen
  const kinds = new Set<string>()
  const changes: { k: string; l?: Item; m: Item }[] = []
  for (const [k, m] of Object.entries(merged)) {
    const l = local[k]
    const lv = l && !l.d ? hashOf(l.v) : '-'
    const mv = m.d ? '-' : hashOf(m.v)
    if (lv === mv) continue
    kinds.add(kindOf(k))
    changes.push({ k, l, m })
  }
  const live = (items: Items) => Object.fromEntries(Object.entries(items).filter(([, it]) => !it.d).map(([k, it]) => [k, it.v]))
  const images = new Map([...remote.images, ...photosOf(state.customRecipes)])
  const withPhotos = (s: AppState): AppState => {
    const list = attachPhotos(s.customRecipes, images)
    return list === s.customRecipes ? s : { ...s, customRecipes: list }
  }
  const build = (from: AppState, ks: Set<string>) => withPhotos(sanitize(JSON.parse(JSON.stringify(rebuild(from, live(merged), ks)))))
  let next: AppState = state
  if (kinds.size) next = build(state, kinds)
  // Werte von außen, die die Prüfung verwirft (kaputt, unbekanntes Rezept …): ignorieren, eigenen Wert behalten
  const dropped = new Set<string>()
  // … ein geplantes eigenes Rezept, das hier noch nicht angekommen ist, und Rezepte aus einer neueren Gusto-Version bleiben für
  // die anderen stehen; alles andere Unbrauchbare wird entfernt
  const mayArrive = (k: string, v: unknown) =>
    kindOf(k) === 'recipe' || (kindOf(k) === 'plan' && String((v as { recipeId?: unknown }).recipeId).startsWith('my-')) || (kindOf(k) === 'bplan' && k.includes('|my-'))
  const kept: Items = {}
  if (changes.length) {
    const vals = extract(next)
    const restore = new Set<string>()
    for (const c of changes) {
      if (c.m.d || c.k in vals) continue
      dropped.add(c.k)
      if (c.l && !c.l.d) {
        merged[c.k] = c.l
        restore.add(kindOf(c.k))
      } else {
        delete merged[c.k]
        if (mayArrive(c.k, c.m.v)) kept[c.k] = c.m
      }
    }
    // nichts davon übernommen → Stand unverändert lassen (neue Objekte würden sofort den nächsten Abgleich auslösen)
    if (changes.every((c) => dropped.has(c.k))) {
      next = state
      restore.clear()
    }
    if (restore.size) next = build(next, restore)
  }

  // Foto fehlte hier und steckt noch in einem Dokument einer älteren Version
  next = withPhotos(next)

  // Hinweise für Änderungen anderer Personen
  const notices: SyncNotice[] = []
  const checkedBy = new Map<string, number>()
  for (const { k, l, m } of changes) {
    if (first || m.by === me || dropped.has(k)) continue
    if (kindOf(k) === 'plan') {
      const day = restOf(k)
      const oldV = l && !l.d ? l.v : undefined
      const newV = m.d ? undefined : m.v
      const oldId = (oldV as { recipeId?: string } | undefined)?.recipeId
      const newId = (newV as { recipeId?: string } | undefined)?.recipeId
      if (oldId === newId) continue
      const wd = weekdayName(day)
      const text = oldV && newV ? `${m.by} hat ${wd} geändert: ${titleOf(oldV)} → ${titleOf(newV)}` : newV ? `${m.by} hat ${wd} geplant: ${titleOf(newV)}` : `${m.by} hat ${wd} geleert (${titleOf(oldV)})`
      notices.push({ id: uid(), at: now, by: m.by, text, undo: { day, ...(oldV ? { value: oldV } : {}) } })
    } else if (kindOf(k) === 'check' && !m.d) checkedBy.set(m.by, (checkedBy.get(m.by) ?? 0) + 1)
    else if (kindOf(k) === 'trip' && !m.d && !(l && !l.d)) {
      const day = restOf(k)
      notices.push({ id: uid(), at: now, by: m.by, text: `${m.by} hat den Einkauf ${weekdayName(day, true)} ${shortDate(day)} freigegeben` })
    }
  }
  for (const [by, n] of checkedBy) notices.push({ id: uid(), at: now, by, text: `${by} hat ${n} Artikel auf der Einkaufsliste abgehakt` })

  // dem Haushalt beitreten: keine Start-Checkliste
  if (first && remoteHasData && !next.onboarding) next = { ...next, onboarding: 'done' }

  // andere Personen
  const household: SyncLocal['household'] = {}
  const peers: SyncLocal['peers'] = { ...sync.peers }
  for (const [name, items] of remote.docs) {
    if (!name.startsWith('person:')) continue
    const person = name.slice(7)
    peers[person] = remote.personAt.get(person) ?? peers[person] ?? 0
    if (person === me) continue
    household[person] = personFrom(live(items))
  }
  for (const [p, sig] of Object.entries(sync.household)) if (!(p in household) && remote.partial.has(`person:${p}`)) household[p] = sig

  // vergangene Abendessen abziehen – nur mit frisch gelesenem Küchen-Dokument (siehe Kopf); fehlen gerade die Rezepte, kennt
  // dieses Gerät eine gewählte eigene Beilage womöglich noch nicht und zöge das Original ab → nächstes Mal
  if (![...remote.partial].some((n) => n === 'kitchen' || n === 'zutaten' || n === LEGACY || isRecipeDoc(n) || (isOldRecipeDoc(n) && !remote.docs.has(recipeDoc(n))))) {
    const fb = [next.portionFeedback, ...Object.values(household).map((p) => p.portionFeedback)]
    const r = cookDue(next.plan, next.pantry, today, portionFactor(fb, today))
    if (r.changed) {
      const tmpBase = baseFrom(merged)
      next = { ...next, plan: r.plan, pantry: r.pantry }
      const vals = extract(next)
      const restamped = stampLocal(vals, tmpBase, now, me)
      for (const [k, it] of Object.entries(restamped)) merged[k] = it
    }
  }

  // neuer Abgleich-Stand: Metadaten aus dem Ergebnis, Prüfsumme aus dem tatsächlich übernommenen Wert
  const base = baseFrom(merged)
  const keep = sync.notices.filter((n) => n.at > now - NOTICE_MS)
  const newSync: SyncLocal = {
    ...sync,
    base,
    household,
    peers,
    notices: [...keep, ...notices].slice(-20),
    pulledAt: now,
    photoRefs: true,
    joined: sync.joined || !remote.partial.has('kitchen'),
    ...(remote.main ? { main: { device: remote.main.device, person: remote.main.person, t: remote.main.t } } : {}),
  }
  next = { ...next, sync: newSync }

  // schreiben: eigene Dokumente, deren Inhalt sich vom gelesenen unterscheidet
  const ops: Op[] = []
  const byDoc = new Map<string, Items>()
  for (const [k, it] of Object.entries({ ...merged, ...kept })) {
    const doc = docOf(k, me)
    if (!doc) continue
    if (!byDoc.has(doc)) byDoc.set(doc, {})
    byDoc.get(doc)![k] = it
  }
  // Rezepte aus dem Plan vor dem Plan (wer dazwischen liest, soll sie schon kennen), die übrigen zuletzt
  const planned = new Set([...Object.values(next.plan), ...Object.values(next.bakePlan).flat()].map((e) => `rezept:${e?.recipeId}`))
  const recipeDocs = [...new Set([...byDoc.keys(), ...remote.entries.keys()])].filter(isRecipeDoc)
  const myDocs = ['zutaten', ...recipeDocs.filter((n) => planned.has(n)), 'kitchen', 'prefs', `person:${me}`, ...recipeDocs.filter((n) => !planned.has(n))]
  /** steht der Eintrag samt Foto sicher in der neuen Form? Nur dann darf das alte Dokument weg */
  const moved = (k: string) => {
    const it = merged[k] ?? kept[k]
    const there = remote.docs.get(recipeDoc(k))?.[k]
    if (!it || !there || there.t < it.t) return false
    if (it.d || there.d) return !!it.d && !!there.d
    const { photo } = it.v as CustomRecipe
    return hashOf(it.v) === hashOf(there.v) && (!photo || !!sync.photosUp?.includes(photo))
  }
  const oldParts = (remote.entries.get(LEGACY) ?? []).map((e): Op => ({ op: 'remove', uid: e.uid }))
  const oldHalf = remote.partial.has(LEGACY)
  const oldAt = oldHalf ? halfWritten(inp.todos, LEGACY)?.at : remote.at.get(LEGACY)
  // altes Sammel-Dokument: schreibt es gerade ein Gerät mit älterer Gusto-Version, abwarten
  const dropOld = !first && oldParts.length > 0 && now - (oldAt ?? 0) >= HALF_STALE_MS && (oldHalf || Object.keys(remote.docs.get(LEGACY) ?? {}).every((k) => kindOf(k) !== 'recipe' || !merged[k] || moved(k)))
  // unvollständig = für niemanden lesbar → gleich weg, das macht die Liste klein und das Schreiben schnell
  if (dropOld && oldHalf) ops.push(...oldParts)
  for (const name of myDocs) {
    const half = remote.partial.has(name) ? halfWritten(inp.todos, name) : undefined
    // halb geschrieben: schreibt gerade ein anderes Gerät, abwarten – dauert es zu lange, ist der Upload abgerissen und bliebe
    // sonst für immer liegen. Dann den eigenen Stand schreiben (Einträge der anderen kommen bei deren nächstem Abgleich dazu).
    if (remote.partial.has(name) && first) continue
    const running = !!half && now - half.at < HALF_STALE_MS
    const items = byDoc.get(name) ?? {}
    const r = remote.docs.get(name)
    if (r && hashOf(r) === hashOf(items) && !remote.broken.has(name)) continue
    // leere Dokumente nicht anlegen – außer dem eigenen Personen-Dokument (zeigt den anderen: „mit Kim“)
    if (!r && !Object.keys(items).length && !remote.entries.has(name) && name !== `person:${me}`) continue
    // gelöschtes Rezept, dessen Grabstein abgelaufen ist → Eintrag entfernen
    if (isRecipeDoc(name) && !Object.keys(items).length) {
      if (running) continue
      ops.push(...remote.entries.get(name)!.map((e): Op => ({ op: 'remove', uid: e.uid })))
      continue
    }
    const encode = (at: number) => encodeDoc(name, JSON.stringify({ v: 1, at, by: me, items }))
    let parts = encode(now)
    if (half) {
      // eigener abgerissener Upload mit gleichem Inhalt: nur die fehlenden Teile nachliefern
      const again = half.by === me ? encode(half.at) : []
      if (again[0]?.description.split('|', 1)[0] === half.h) parts = again
      else if (running) continue
    }
    ops.push(...planWrite(remote.entries.get(name) ?? [], inp.todos, parts))
  }
  // lesbar: erst entfernen, wenn alles daraus in den neuen Dokumenten steht (bricht das Schreiben ab, kommt es nicht so weit)
  if (dropOld && !oldHalf) ops.push(...oldParts)
  // einzelne Rezept-Dokumente der älteren Version, samt Foto: erst einen Tag nach dem Umzug, und solange kein Gerät mehr hineinschreibt
  for (const [name, es] of remote.entries) {
    if (!isOldRecipeDoc(name) || first) continue
    const at = Math.max(remote.at.get(name) ?? halfWritten(inp.todos, name)?.at ?? 0, remote.at.get(recipeDoc(name)) ?? 0)
    // Rezept nirgends mehr da (Grabstein abgelaufen): sofort, sonst käme es aus dem alten Dokument zurück
    const gone = !merged[name] && !kept[name] && !remote.partial.has(name)
    if (gone || (moved(name) && now - at >= OLD_DOC_MS)) ops.push(...es.map((e): Op => ({ op: 'remove', uid: e.uid })))
  }
  return { next, startHash, changed: changes.some((c) => !dropped.has(c.k)) || next.plan !== state.plan, ops, notices, remote }
}

/**
 * Abgleich-Stand aus zusammengeführten Einträgen. Prüfsumme vom zusammengeführten Wert: weicht der lokal übernommene
 * Wert davon ab (z. B. beim Prüfen verworfen/normalisiert), gilt das beim nächsten Abgleich als eigene Änderung.
 */
function baseFrom(merged: Items): Record<string, BaseEntry> {
  const base: Record<string, BaseEntry> = {}
  for (const [k, it] of Object.entries(merged)) {
    if (it.d) base[k] = { t: it.t, by: it.by, h: '', d: 1 }
    else {
      const v = it.v
      const e: BaseEntry = { t: it.t, by: it.by, h: hashOf(v) }
      if (it.o) e.o = it.o
      if (kindOf(k) === 'plan') e.r = (v as { recipeId?: string }).recipeId
      base[k] = e
    }
  }
  return base
}

/** Ergebnis auf den aktuellen Stand anwenden. Hat sich währenddessen lokal etwas Geteiltes geändert → nur Haushalt/Hinweise. */
export function applyRound(cur: AppState, res: RoundResult): { state: AppState; stale: boolean } {
  const stale = sharedHash(cur) !== res.startHash
  // was die Fotoliste angeht, weiß der aktuelle Stand mehr (photoSync.ts läuft außerhalb der Runde)
  const { photosUp, photosAt, photosMiss, photosTries } = cur.sync ?? {}
  const sync: SyncLocal = { ...res.next.sync!, photosUp, photosAt, photosMiss, photosTries }
  if (stale) {
    const s = cur.sync ?? emptySync()
    return { state: { ...cur, sync: { ...s, household: sync.household, peers: sync.peers, notices: sync.notices, main: sync.main, pulledAt: sync.pulledAt } }, stale }
  }
  const n = res.next
  return {
    state: {
      ...cur,
      plan: n.plan, bakePlan: n.bakePlan, pantry: n.pantry, bought: n.bought, checked: n.checked, custom: n.custom, wasted: n.wasted,
      customRecipes: attachPhotos(n.customRecipes, photosOf(cur.customRecipes)), customIngredients: n.customIngredients, customSides: n.customSides, learnedPieceGrams: n.learnedPieceGrams, prices: n.prices, staples: n.staples, spices: n.spices,
      pantryRequests: n.pantryRequests, pantryAmounts: n.pantryAmounts, storePrefs: n.storePrefs, sideLog: n.sideLog, ratings: n.ratings, rejects: n.rejects, portionFeedback: n.portionFeedback, bakeRatings: n.bakeRatings, baked: n.baked,
      bfRatings: n.bfRatings, bfSatiety: n.bfSatiety, wishLog: n.wishLog, swaps: n.swaps, bfWishLog: n.bfWishLog, bfSwaps: n.bfSwaps, avoid: n.avoid, avoidAsked: n.avoidAsked,
      trips: n.trips, shopDay: n.shopDay, shopOrder: n.shopOrder, removals: n.removals, shifts: n.shifts,
      onboarding: cur.onboarding ?? n.onboarding,
      sync,
    },
    stale,
  }
}

// ───────────── mit Home Assistant (asynchron) ─────────────

export async function runOps(api: HaApi, entity: string, ops: Op[]): Promise<void> {
  const target = { entity_id: entity }
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i]
    if (o.op === 'add') await api.callService('todo', 'add_item', { item: o.summary, description: o.description }, target)
    else if (o.op === 'update') await api.callService('todo', 'update_item', { item: o.uid, description: o.description }, target)
    else {
      // aufeinanderfolgende Löschungen in einem Aufruf
      const uids = [o.uid]
      for (let n = ops[i + 1]; n?.op === 'remove'; n = ops[++i + 1]) uids.push(n.uid)
      await api.callService('todo', 'remove_item', { item: uids.length > 1 ? uids : uids[0] }, target)
    }
  }
}

export interface FamilyResult {
  res: RoundResult
  /** Fehler beim Schreiben (Lesen hat geklappt, Daten sind übernommen) */
  error?: string
}

export interface FamilyHooks {
  /** Gelesenes übernehmen – läuft vor dem Schreiben, das auf dem Handy Minuten dauern und abreißen kann */
  onMerged?: (res: RoundResult) => void
  /** es folgen viele Schreibschritte: Live-Abo der Liste ruhen lassen */
  bulk?: () => void
}
const BULK_OPS = 4

/** Lesen → zusammenführen → übernehmen → schreiben. Wirft nur bei Netzwerkfehlern beim Lesen. */
export async function familySync(api: HaApi, entity: string, state: AppState, me: string, now: Date, today: string, hooks: FamilyHooks = {}): Promise<FamilyResult> {
  const todos = await listTodo(api, entity)
  const res = syncRound({ state, todos, now: now.getTime(), today, me })
  hooks.onMerged?.(res)
  if (res.ops.length >= BULK_OPS) hooks.bulk?.()
  let error: string | undefined
  try {
    await runOps(api, entity, res.ops)
  } catch (e) {
    error = e instanceof HaError ? e.message : e instanceof Error ? e.message : String(e)
  }
  return { res, error }
}

/** so lange gehört der „Schreibstab“ für Einkaufsliste/Kalender in HA einem Gerät, wenn es sich nicht meldet */
export const LEASE_MS = 5 * 60_000

export interface LeaseDecision {
  /** dieses Gerät hält den Schreibstab und darf jetzt Einkaufsliste/Kalender abgleichen */
  holder: boolean
  /** Schreibstab ist frei/abgelaufen → übernehmen (diesmal noch nicht schreiben, erst nach Bestätigung im nächsten Lauf) */
  claim: boolean
  /** Ablauf bald → verlängern */
  renew: boolean
  /** Zuordnungen (uids) des vorigen Halters – beim Übernehmen erben */
  inherit?: MainDoc['ha']
}

/**
 * Schreibstab (Dokument `main`): Wer gerade abgleicht und den Stab hält (oder ihn frei vorfindet), pflegt Google Tasks
 * und Kalender – mit den gemeinsamen Zuordnungen aus dem Dokument. So landet, was Kim plant, sofort (oder spätestens,
 * wenn Toni die App öffnet) in HA, und nie schreiben zwei Geräte gleichzeitig. Gleichzeitiges Übernehmen: alle lesen
 * danach dasselbe Dokument (größtes t, dann Gerät) → genau einer gewinnt; geschrieben wird erst nach dieser Bestätigung.
 */
export function leaseDecision(remote: RemoteState, device: string, now: number): LeaseDecision {
  const cur = remote.main
  if (cur && cur.device === device && cur.until >= now) return { holder: true, claim: false, renew: cur.until - now < LEASE_MS / 2 }
  if (cur && cur.until >= now) return { holder: false, claim: false, renew: false }
  return { holder: false, claim: true, renew: false, inherit: cur && cur.device !== device ? cur.ha : undefined }
}

export async function writeMain(api: HaApi, entity: string, doc: MainDoc, todos?: RemoteTodo[] | null): Promise<void> {
  const list = todos ?? (await listTodo(api, entity))
  const existing = list.filter((t) => t.summary === PREFIX + 'main').map((t) => ({ summary: t.summary, uid: t.uid }))
  await runOps(api, entity, planWrite(existing, list, [{ summary: PREFIX + 'main', description: JSON.stringify(doc) }]))
}

/** „Synchronisiert vor 1 Min. · mit Kim“ */
export function syncStatusText(s: SyncLocal | undefined, me: string | undefined, now: number): string {
  if (!s?.pulledAt) return 'Noch nicht abgeglichen'
  const min = Math.floor((now - s.pulledAt) / 60_000)
  const ago = min < 1 ? 'gerade eben' : min < 60 ? `vor ${min} Min.` : min < 1440 ? `vor ${Math.floor(min / 60)} Std.` : `vor ${Math.floor(min / 1440)} Tagen`
  const others = Object.keys(s.peers).filter((p) => p !== me)
  return `Synchronisiert ${ago}${others.length ? ` · mit ${others.join(', ')}` : ' · noch niemand sonst'}`
}

/** wer hat das Gericht dieses Tages ausgesucht (nur andere Personen) */
export function plannedBy(s: AppState, day: string): string | undefined {
  if (!sharingActive(s.ha)) return undefined
  const b = s.sync?.base[`plan:${day}`]
  return b && !b.d && b.o && b.o !== s.ha.me ? b.o : undefined
}
