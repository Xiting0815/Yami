import { Fragment, useState } from 'react'
import type { PlanEntry, Recipe } from '../types'
import { BBQ_GROUP_LABEL, BREAKFAST_LABEL, CUISINE_LABEL, KIND_ICON, KIND_LABEL, SALAT_GROUP_LABEL, SOURCE_LABEL, TAPAS_GROUP_LABEL, TYPE_LABEL, isBake, isBbq, isImported, isSalat, isStockDish, isTapa, isWefr, WEFR_STYLE_LABEL, replacesDinner } from '../types'
import { leftoverText } from '../bbq'
import { shelfText, yieldText } from '../bake'
import { formatTime } from '../filter'
import { formatAmount, scale } from '../shopping'
import { yeastAlt, yeastStepHint } from '../yeast'
import { RecipeImage } from './RecipeImage'
import imageMap from '../data/images.json'
import { type Insight, type PriceOverrides, avoidApplied, avoidChanges, avoidText, canonical, entryRecipe, formatEuro, recipeCost, swapText } from '../kitchen'
import { type SideChoice, choiceKey, composeEntry, sideText } from '../sides'
import { type SideStep, type SideTap, canPickSides } from '../sidePick'
import { cookKey } from '../cookProgress'
import { leadText, portionHint, stepSections } from '../stepBlocks'
import { SideRows } from './SidePicker'
import { avoidMainTerms } from '../avoid'
import { InsightBadges } from './SwipeDeck'
import type { CookFinish } from './CookMode'
import { lazyNamed } from '../app/lazy'

// Kochmodus erst beim Start des Kochens laden
const CookMode = lazyNamed(() => import('./CookMode').then((m) => m.CookMode))
import { DeviceChips } from './DeviceChip'
import { basicFor } from '../data/recipes'
import { BakeDays } from './BakeDays'
import type { DayNote } from './DayPicker'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { IngredientImage } from './IngredientImage'
import type { Have } from '../haveIngredient'

/** kurze Erklärung für Zutaten, die man leicht verwechselt */
const INGREDIENT_HINT: Record<string, string> = {
  Eiklar: 'flüssiges Eiweiß aus der Flasche (Kühlregal) – 100 g ≈ das Weiße von 3 Eiern',
  Eigelb: 'nur das Gelbe vom Ei',
}

type Credit = { author: string; license: string; source: string } | null | undefined
const credits = imageMap as unknown as Record<string, Credit>

interface Props {
  recipe: Recipe
  servings: number
  onClose: () => void
  /** ist die Zutat im Vorrat? (Plakette „da“/„fehlt“) */
  haveOf?: (name: string, amount: number | null, unit: string) => Have | undefined
  /** unten liegt schon die Tagesauswahl – dann steht „Jetzt kochen“ im Blatt */
  picking?: boolean
  /** gewählte Beilagen und Salat (geplant: aus dem Plan-Eintrag) */
  choice?: SideChoice
  /** angenommener Ersatz des Plan-Eintrags („Schmand statt Sahne“) */
  swap?: PlanEntry['swap']
  /** Beilagen-Auswahl öffnen; liegt als eigene Ebene über dem Blatt (App) */
  onSides?: (step: SideStep) => void
  onSideTap?: (tap: SideTap) => void
  /** Hauptaktion, z. B. "Für Montag nehmen" */
  action?: { label: string; onClick: (servings: number) => void }
  insight?: Insight
  prices: PriceOverrides
  /** gelernt aus der Portions-Rückmeldung: „ihr braucht eher etwas mehr (+10 %)“ (nur Abendessen) */
  householdNote?: string
  /** Kochmodus offen – App zählt ihn als Zurück-Ebene */
  cooking: boolean
  /** „Fertig gekocht“ im Kochmodus */
  onFinish?: CookFinish
  onCooking: (on: boolean) => void
  /** nur bei eigenen Rezepten */
  onEdit?: () => void
  onDelete?: () => void
  /** anderes Rezept öffnen (Tipp „Fond selbst kochen“ → Grundrezept) */
  onOpenRecipe?: (r: Recipe) => void
  /** klassische Schritte statt Geräte-Schritte zeigen (gemerkt) */
  showClassic?: boolean
  onShowClassic?: (v: boolean) => void
  /**
   * Backen & Desserts / Grundrezepte / BBQ: „Einplanen für“ – Tag wählen legt das Rezept (mit der gewählten Rezeptmenge) in den Backplan.
   * BBQ: `replace` = das geplante Abendessen des Tages streichen (BBQ ersetzt es); `dinnerOn` nennt es für die Frage.
   */
  bakePlanner?: { today: string; plannedDays: string[]; onPlan: (day: string, amount: number, replace?: boolean) => void; dinnerOn?: (day: string) => string | undefined; dayNote?: (day: string) => DayNote }
}

export function RecipeSheet({ recipe: original, servings: initial, onClose, haveOf, picking, choice = {}, swap, onSides, onSideTap, action, insight, prices, householdNote, cooking, onFinish, onCooking, onEdit, onDelete, onOpenRecipe, showClassic, onShowClassic, bakePlanner }: Props) {
  const [servings, setServings] = useState(initial)
  // „Esse ich nicht“: Hauptsache gemieden → Hinweis (bleibt auffindbar); Nebenzutat → mit Ersatz zeigen und rechnen
  // Gerechnet wird mit dem zusammengesetzten Rezept: eine weggetauschte Beilage löst keinen Hinweis mehr aus
  const composed = composeEntry(original, choice)
  const avoidMain = avoidMainTerms(composed)
  const avoidCh = avoidChanges(composed)
  const avoided = avoidApplied(composed)
  const swaps = Object.entries(swap ?? {}).filter(([from]) => avoided.ingredients.some((i) => canonical(i.name) === from))
  const recipe = swaps.length ? entryRecipe({ recipeId: original.id, ...choice, swap }) : avoided
  const replaced = [...avoidCh, ...swaps.map(([from, to]) => ({ from, to }))]
  const sides = sideText(original, choice)
  const credit = credits[recipe.id]
  const hasDevice = !!recipe.deviceSteps && !!recipe.classicSteps
  const classic = hasDevice && !!showClassic
  const isBasic = !!recipe.basic && !!recipe.yields
  const bbq = isBbq(recipe)
  const bake = isStockDish(recipe) && !!recipe.yields
  const tapa = isTapa(recipe)
  const salat = isSalat(recipe)
  const wefr = isWefr(recipe)
  // ersetzt das Abendessen (Grillabend) – BBQ-Beilagen und Salate sind Zusatz
  const replaces = replacesDinner(recipe)
  // BBQ ersetzt meist das Abendessen des Tages – vorgewählt, abwählbar
  const [replaceDinner, setReplaceDinner] = useState(true)
  // Grundrezepte/Gebackenes, die eine Zutat dieses Rezepts selbst herstellen (Rinderfond → Brauner Rinderfond,
  // Anstellgut → Sauerteig ansetzen, Vollkornbrot → selbstgebackenes Brot)
  const basicTips = [...new Map(recipe.ingredients.map((i) => basicFor(i.name)).filter((b): b is Recipe => !!b && b.id !== recipe.id).map((b) => [b.id, b])).values()]
  const y = recipe.yields
  // frische Hefe ↔ Trockenhefe: Hinweis einmal, beim ersten Schritt mit Hefe
  const stepYeast = yeastStepHint(recipe, recipe.steps)
  const shownSteps = classic ? recipe.classicSteps! : recipe.steps
  const classicYeast = recipe.classicSteps ? yeastStepHint(recipe, recipe.classicSteps) : undefined

  // Häkchen gehören zu genau diesen Schritten: andere Beilage, eigener Fortschritt
  const progress = cookKey(original.id, choiceKey(original, choice))

  // Escape schließt zuerst den Kochmodus (liegt im Fenster-Stapel oben, siehe Sheet.tsx), dann das Sheet

  const cookBtn = (
    <button className="btn cta cook-start" onClick={() => onCooking(true)}><Icon name="pot" size={20} /> Jetzt kochen</button>
  )

  return (
    <>
      <Sheet label={recipe.title} className="recipe" onClose={onClose}>
        <button className="sheet-close" onClick={onClose} aria-label="Schließen"><Icon name="close" /></button>
        <div className="sheet-hero">
          <RecipeImage recipe={recipe} className="sheet-img" />
        </div>
        <div className="sheet-body">
          <div className="card-tags dark">
            {bbq ? (
              <span>BBQ{recipe.bbq ? ` · ${BBQ_GROUP_LABEL[recipe.bbq]}` : ''}</span>
            ) : tapa ? (
              <>
                <span>Tapas{recipe.tapas ? ` · ${TAPAS_GROUP_LABEL[recipe.tapas]}` : ''}</span>
                {recipe.vegetarian && <span>Vegetarisch</span>}
              </>
            ) : salat ? (
              <>
                <span>{recipe.salat ? SALAT_GROUP_LABEL[recipe.salat] : KIND_LABEL.salat}</span>
                <span>{CUISINE_LABEL[recipe.cuisine]}</span>
              </>
            ) : wefr ? (
              <>
                <span>{KIND_LABEL.fruehstueck}</span>
                {recipe.wefr && <span>{WEFR_STYLE_LABEL[recipe.wefr]}</span>}
              </>
            ) : isBasic ? (
              <span>{recipe.kind && recipe.kind !== 'grundrezept' ? KIND_LABEL[recipe.kind] : 'Grundrezept'}</span>
            ) : recipe.breakfast ? (
              <>
                <span>Frühstück</span>
                <span>{BREAKFAST_LABEL[recipe.breakfast.type]}</span>
                {recipe.breakfast.quick && <span>morgens in 5 Min.</span>}
              </>
            ) : (
              <>
                <span>{CUISINE_LABEL[recipe.cuisine]}</span>
                <span>{TYPE_LABEL[recipe.type]}</span>
                {recipe.vegetarian && <span>Vegetarisch</span>}
              </>
            )}
            <span className="time"><Icon name="clock" size={14} /> {formatTime(recipe.time)}</span>
            {recipe.custom && <span>{isImported(recipe) ? 'Importiert' : 'Eigenes'}</span>}
          </div>
          <h2>{recipe.title}</h2>
          {sides && <p className="sheet-sides">{sides}</p>}
          {avoidMain.length > 0 && (
            <p className="avoid-note">Enthält {avoidMain.join(', ')} – steht auf „Esse ich nicht“. Gusto schlägt das Gericht deshalb nicht vor.</p>
          )}
          {avoidCh.length > 0 && (
            <p className="avoid-note">{avoidText(avoidCh)} (Esse ich nicht). Einkaufsliste und Vorrat rechnen mit dem Ersatz.</p>
          )}
          {swaps.length > 0 && (
            <p className="avoid-note">{swapText(Object.fromEntries(swaps))}, so für diesen Tag geplant.</p>
          )}
          {insight && <div className="sheet-badges"><InsightBadges ins={insight} /></div>}

          <div className="servings">
            <span>{tapa ? 'Teller (für 2)' : wefr ? 'Rezeptmenge (1 = 2 Portionen)' : bake || bbq ? 'Rezeptmenge' : isBasic ? 'Ansätze' : 'Portionen'}</span>
            <div className="stepper">
              <button onClick={() => setServings((s) => Math.max(1, s - 1))} aria-label="weniger">−</button>
              <b>{servings}</b>
              <button onClick={() => setServings((s) => Math.min(12, s + 1))} aria-label="mehr">+</button>
            </div>
          </div>

          {canPickSides(original) && onSides && onSideTap && <SideRows recipe={original} choice={choice} onOpen={onSides} onTap={onSideTap} />}

          {(isBasic || bbq || wefr) && bakePlanner && (
            <div className="bake-plan">
              <div className="bake-plan-head">
                <b>Einplanen für</b>
                <span className="muted small">Zutaten kommen auf die Einkaufsliste{replaces ? ', der Tag in den Kalender' : wefr ? ' – Frühstück zu Hause' : salat || bbq ? ' – als Zusatz zum Abendessen' : ''}</span>
              </div>
              {replaces && (
                <label className="small bbq-replace">
                  <input type="checkbox" checked={replaceDinner} onChange={(e) => setReplaceDinner(e.target.checked)} /> Ersetzt das Abendessen an dem Tag (geplantes Gericht wird gestrichen)
                </label>
              )}
              <BakeDays
                today={bakePlanner.today}
                marked={(d) => bakePlanner.plannedDays.includes(d)}
                onPick={(d) => bakePlanner.onPlan(d, servings, replaces && replaceDinner && !!bakePlanner.dinnerOn?.(d))}
                note={bakePlanner.dayNote}
                replaces={replaces && replaceDinner ? bakePlanner.dinnerOn : undefined}
              />
            </div>
          )}

          {recipe.breakfast && (
            <p className="muted small bf-portion-hint">
              1 Portion = 1 Frühstück ({recipe.breakfast.container}). Vorbelegt mit deinen Frühstückstagen dieser Woche – „Fertig vorbereitet“ am Ende des Kochmodus legt sie in den Vorrat.
            </p>
          )}

          {wefr ? (
            <div className="prep-facts bake-facts">
              <div>{KIND_ICON.fruehstueck} Für <b>{(recipe.portions ?? 2) * servings} Portionen</b> · frisch am Wochenende</div>
              <div className="muted small">Einplanen in der Woche unter „Wochenend-Frühstück“ oder hier. „Fertig“ im Kochmodus zieht die Zutaten ab.</div>
            </div>
          ) : tapa ? (
            <div className="prep-facts bake-facts">
              <div>{KIND_ICON.tapas} Ein Teller für 2 – als eine von ca. 5 Tapas</div>
              <div>Kommt {recipe.serve === 'kalt' ? 'kalt' : recipe.serve === 'lauwarm' ? 'lauwarm' : 'heiß, ganz zum Schluss'} auf den Tisch{recipe.ahead ? ` · Vorher: ${recipe.ahead}` : ''}</div>
              <div className="muted small">Tapas planst du zusammen: im Rezepte-Tab „🫒 Tapas“ 4–6 auswählen → „Planen“. Die Mengen passt Gusto an die Zahl der Tapas an.</div>
            </div>
          ) : bbq ? (
            <div className="prep-facts bake-facts">
              <div>{KIND_ICON.bbq} Ladung für ca. <b>{(recipe.portions ?? 2) * servings} Portionen</b></div>
              {y && <div>Rest: <b>{leftoverText(recipe, servings)}</b> · hält ca. {shelfText(y.shelf)} – Gusto schlägt dann Resteessen vor</div>}
              <div className="muted small">„Fertig gegrillt“ im Kochmodus zieht die Zutaten ab{y ? ' und legt den Rest in den Vorrat' : ''}.</div>
            </div>
          ) : bake ? (
            <div className="prep-facts bake-facts">
              <div>{KIND_ICON[recipe.kind!]} Ergibt <b>{yieldText(recipe, servings)}</b> · hält <b>{shelfText(y!.shelf)}</b>{y!.store ? ` ${y!.store}` : ''}</div>
              {y!.frozen ? <div>Eingefroren ca. {shelfText(y!.frozen)} haltbar</div> : null}
              <div className="muted small">
                {salat
                  ? '„Fertig“ im Kochmodus legt alle Portionen in den Vorrat (Kühlschrank). Dort „1 Portion gegessen“ tippen – so weiß Gusto, was noch da ist.'
                  : `✓ „${recipe.kind === 'dessert' ? 'Fertig' : 'Fertig gebacken'}“ im Kochmodus legt alles in den Vorrat. Dort „1 gegessen“ tippen – so weiß Gusto, was noch da ist.`}
              </div>
            </div>
          ) : isBasic ? (
            <div className="prep-facts">
              <div>Ergibt <b>{yieldText(recipe, servings)} {y!.name}</b></div>
              <div>
                {y!.shelf >= 60 ? `Portionsweise eingefroren ca. ${shelfText(y!.shelf)} haltbar` : `Hält ${shelfText(y!.shelf)}${y!.store ? ` ${y!.store}` : ''}`}
              </div>
              <div>„Fertig gekocht“ im Kochmodus legt es in den Vorrat – Rezepte damit nehmen dann zuerst das Selbstgemachte.</div>
            </div>
          ) : null}

          {householdNote && !recipe.breakfast && !recipe.basic && (
            <p className="muted small portion-note">Erfahrungsgemäß: {householdNote}. Fürs Einkaufen rechne ich damit.</p>
          )}

          {recipe.breakfast && (
            <div className="prep-facts">
              <div>Hält <b>{recipe.breakfast.fridgeDays} Tage</b> im Kühlschrank</div>
              <div>{recipe.breakfast.freezer ? 'Lässt sich portionsweise einfrieren' : 'Nicht zum Einfrieren geeignet'}</div>
              <div>Pro Portion: 1 {recipe.breakfast.container}</div>
            </div>
          )}

          <p className="muted small cost-line">
            {tapa
              ? `Warenwert ≈ ${formatEuro(recipeCost(recipe, servings, prices))} für ${servings === 1 ? 'den Teller' : `${servings} Teller`} (2 Personen, ohne Gewürze)`
              : bbq
              ? `Warenwert ≈ ${formatEuro(recipeCost(recipe, servings, prices))} für die Ladung · ${formatEuro(recipeCost(recipe, servings, prices) / ((recipe.portions ?? 2) * servings))} pro Portion (ohne Gewürze)`
              : isBasic
              ? `Warenwert ≈ ${formatEuro(recipeCost(recipe, servings, prices))} für ${yieldText(recipe, servings)} (ohne Gewürze und Grundzutaten)`
              : `Warenwert ≈ ${formatEuro(recipeCost(recipe, servings, prices))} · ${formatEuro(recipeCost(recipe, servings, prices) / (wefr ? (recipe.portions ?? 2) * servings : servings))} pro Portion (ohne Gewürze)`}
          </p>

          {picking && cookBtn}

          <h3>Zutaten</h3>
          <ul className="ingredients">
            {recipe.ingredients.map((ing, i) => {
              const amount = scale(ing, recipe.servings, servings)
              const alt = yeastAlt(ing.name, amount, ing.unit)
              const have = haveOf?.(ing.name, amount, ing.unit)
              return (
                <li key={i}>
                  <IngredientImage name={ing.name} size={36} />
                  <span className="ing-name">
                    {ing.name}
                    {replaced.find((c) => c.to === ing.name) && <small className="ing-hint">statt {replaced.find((c) => c.to === ing.name)!.from}</small>}
                    {INGREDIENT_HINT[ing.name] && <small className="ing-hint">{INGREDIENT_HINT[ing.name]}</small>}
                    {alt && <small className="ing-hint yeast-alt">{alt}</small>}
                  </span>
                  <span className="amt">{formatAmount(scale(ing, recipe.servings, servings), ing.unit, !!recipe.kind && recipe.kind !== 'grundrezept') || 'n. B.'}</span>
                  {have && <span className={`have ${have}`}>{have}</span>}
                </li>
              )
            })}
          </ul>

          {basicTips.map((b) => (
            <button key={b.id} className="basic-tip small" onClick={() => onOpenRecipe?.(b)}>
              {b.kind === 'brot'
                ? <>Tipp: Brot selbst backen – <u>{b.title}</u></>
                : isBbq(b)
                  ? <>Tipp: Reste vom BBQ (vakuumiert im Vorrat) – <u>{b.title}</u></>
                : b.bbq === 'rub' || b.tapas === 'sauce'
                  ? <>Tipp: selbst gemacht schmeckt’s besser – <u>{b.title}</u></>
                : isBake(b)
                  ? <>Tipp: selbst gemacht – <u>{b.title}</u></>
                  : b.yields && /fond/i.test(b.yields.name)
                    ? <>Tipp: mit selbstgemachtem Fond (Grundrezept) noch besser – <u>{b.title}</u></>
                    : <>Grundrezept dazu – <u>{b.title}</u></>}
            </button>
          ))}

          <h3>{recipe.breakfast ? 'Vorbereitung (am Prep-Tag)' : 'Zubereitung'}</h3>
          {hasDevice && (
            <p className="dev-toggle muted small">
              <span>{classic ? 'Klassische Schritte' : 'Für deine Geräte angepasst'}</span>
              <button onClick={() => onShowClassic?.(!classic)}>{classic ? 'Für meine Geräte anzeigen' : 'Klassisch anzeigen'}</button>
            </p>
          )}
          {stepSections(recipe, shownSteps.length).map(({ from, to, block }) => {
            const texts = shownSteps.slice(from, to)
            const list = (
              <ol className="steps" start={from + 1}>
                {texts.map((s, k) => {
                  const i = from + k
                  const yeast = classic ? classicYeast : stepYeast
                  return (
                    <li key={i}>
                      {s}
                      {!classic && <DeviceChips settings={recipe.deviceSteps?.[i]?.settings} />}
                      {yeast?.step === i && <small className="yeast-hint">{yeast.text}</small>}
                    </li>
                  )
                })}
              </ol>
            )
            if (!block) return <Fragment key={from}>{list}</Fragment>
            const note = portionHint(block, texts, servings)
            const hint = classic ? block.hint?.classic : block.hint?.device
            return (
              <section key={from} className="step-block">
                <h4>{block.title}</h4>
                {leadText(block) && <p>{leadText(block)}</p>}
                {note && <p>{note}</p>}
                {hint && <p className="step-hint">{hint}</p>}
                {list}
              </section>
            )
          })}

          {recipe.breakfast && (
            <>
              <h3>Morgens / auf der Arbeit</h3>
              <p className="morning">{recipe.breakfast.morning}</p>
            </>
          )}

          {recipe.source?.url && (
            <p className="source-link">
              <a href={recipe.source.url} target="_blank" rel="noreferrer noopener">
                Original ansehen ({SOURCE_LABEL[recipe.source.kind]})
              </a>
            </p>
          )}

          {recipe.custom && (
            <div className="own-actions">
              <button className="btn ghost" onClick={onEdit}>Bearbeiten</button>
              <button className="btn ghost danger" onClick={onDelete}>Löschen</button>
            </div>
          )}

          {credit && credit.license === 'KI' && <p className="credit">Bild: KI-generiert ({credit.author})</p>}
          {credit && credit.license !== 'KI' && (
            <p className="credit">
              Foto: {credit.author} ·{' '}
              <a href={credit.source} target="_blank" rel="noreferrer">
                {credit.license}, Wikimedia Commons
              </a>
            </p>
          )}
        </div>
        {!picking && (
          <div className="sheet-footer recipe-foot">
            {action && <button className="btn soft" onClick={() => action.onClick(servings)}>{action.label}</button>}
            {cookBtn}
          </div>
        )}
      </Sheet>
      {cooking && <CookMode key={progress} progressKey={progress} sides={sides} recipe={recipe} servings={servings} finish={onFinish} onClose={() => onCooking(false)} />}
    </>
  )
}
