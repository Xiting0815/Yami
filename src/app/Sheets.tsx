import { RECIPE_BY_ID } from '../data/recipes'
import { forgottenItems } from '../forgot'
import { learnedPrepWeekday } from '../breakfast'
import { findPrep, preppedKeep, preppedText } from '../breakfastPrep'
import { bfWishAffinity, buildModel, cuisineRotation, dishValue, pantryWishes, wishAffinity, portionNote, satietyNote, summarize } from '../learning'
import { moveTargets } from './actions/plan'
import { defaultWish } from '../weekSuggest'
import { entryMods, entryRecipe, lastSeenMap } from '../kitchen'
import { preferredChoice } from '../sideLearning'
import { type SideTap, addTap, canPickSides } from '../sidePick'
import { choiceKey, sideChoiceOf, sideText } from '../sides'
import { makeWeekScore } from './weekScore'
import { cookTarget } from '../cookDone'
import { bakesOn } from '../bakePlan'
import { dinnerToReplace, doneWord } from '../bbq'
import { type Recipe, isBbq, isTapa, isWefr } from '../types'
import { shortTitle } from '../tapas'
import { TapasEveningSheet, TapasPlanSheet } from '../components/TapasSheets'
import { WeekendBreakfastSheet } from '../components/WeekendBreakfast'
import { weekendDays, weekendOf, wefrOn, wefrPicks } from '../weekendBreakfast'
import { bfBlockedIds, defaultBfWish, learnedPrepCount } from '../breakfastSuggest'
import { isAvoided } from '../avoid'
import { dayRangeText } from './dates'
import { householdPreference } from '../learning'
import { haveIngredient } from '../haveIngredient'
import { defaultReviewWeek } from '../review'
import { addDays, isoDate, parseIso, sharingActive, weekdayName } from '../store'
import { syncStatusText } from '../sync'
import { DayActionsSheet } from '../components/DayActionsSheet'
import { BakeSheet } from '../components/BakeSheet'
import { DayPicker, dayNote } from '../components/DayPicker'
import { FilterSheet } from '../components/FilterBar'
import { RateSheet } from '../components/RateSheet'
import { RecipeSheet } from '../components/RecipeSheet'
import { SidePicker } from '../components/SidePicker'
import type { AppModel } from './useAppModel'
import { lazyNamed } from './lazy'

// selten gebraucht → erst beim Öffnen laden (schnellerer Start)
const TapasCook = lazyNamed(() => import('../components/TapasCook').then((m) => m.TapasCook))
const PantryDaySheet = lazyNamed(() => import('../components/PantryDaySheet').then((m) => m.PantryDaySheet))
const WeekWishSheet = lazyNamed(() => import('../components/WeekWishSheet').then((m) => m.WeekWishSheet))
const BreakfastWishSheet = lazyNamed(() => import('../components/BreakfastWishSheet').then((m) => m.BreakfastWishSheet))
const PrepSheet = lazyNamed(() => import('../components/PrepSheet').then((m) => m.PrepSheet))
const SettingsSheet = lazyNamed(() => import('../components/SettingsSheet').then((m) => m.SettingsSheet))
const RecipeEditor = lazyNamed(() => import('../components/RecipeEditor').then((m) => m.RecipeEditor))
const ImportSheet = lazyNamed(() => import('../components/ImportSheet').then((m) => m.ImportSheet))
const ReviewSheet = lazyNamed(() => import('../components/ReviewSheet').then((m) => m.ReviewSheet))

/**
 * Alle Sheets/Overlays über den Tabs. Welche offen sind, steht in `useUi` –
 * dort hängen sie auch an der Zurück-Taste (useBackStack). Reihenfolge = Stapelreihenfolge im DOM.
 */
export function Sheets({ m }: { m: AppModel }) {
  const { state, cal, ui, plan, bf, status, act, ha } = m
  const { today, days, weekKey } = cal
  const { sheet, editor, actionsDay } = ui
  const actionsEntry = actionsDay ? state.plan[actionsDay] : undefined
  const actionsRecipe = actionsEntry ? RECIPE_BY_ID[actionsEntry.recipeId] : undefined
  // Beilagen & Salat: ein geplantes Gericht wird direkt am Plan geändert, sonst hält das Rezeptblatt die Wahl bis zum Einplanen
  const sheetEntry = sheet?.day && state.plan[sheet.day]?.recipeId === sheet.recipe.id ? state.plan[sheet.day] : undefined
  const sidesRecipe = actionsRecipe ?? (canPickSides(sheet?.recipe) ? sheet!.recipe : undefined)
  const sidesDay = actionsRecipe ? actionsDay! : sheetEntry ? sheet!.day : undefined
  const picked: SideTap | undefined = sheet && sidesRecipe && !sidesDay
    ? ui.picked?.recipeId === sheet.recipe.id ? ui.picked : { choice: preferredChoice(sheet.recipe, state.sideLog, sheet.day ?? today), tapped: [] }
    : undefined
  const sidesChoice = picked?.choice ?? sideChoiceOf(sidesDay ? state.plan[sidesDay] : undefined)
  const tapSides = (tap: SideTap) => {
    if (sidesDay) act.setSides(sidesDay, tap.choice, tap.tapped)
    else if (picked && sheet) ui.setPicked({ recipeId: sheet.recipe.id, ...addTap(picked, tap) })
  }
  // Abzeichen im Blatt (Vorrat, Zukauf) rechnen mit der Vorauswahl: weicht die gezeigte Wahl ab, neu rechnen
  const sheetInsight = !sheet ? undefined
    : sidesRecipe && choiceKey(sheet.recipe, sidesChoice) !== choiceKey(sheet.recipe, preferredChoice(sheet.recipe, state.sideLog, ui.swipeDay))
      ? plan.insightFor(sheet.recipe, sidesChoice)
      : plan.insights.get(sheet.recipe.id)
  // „Einplanen für“: was an jedem Tag schon geplant ist, und welches offene Abendessen ersetzt würde
  const noteOn = (day: string) => dayNote(state.plan, state.bakePlan, day)
  const dinnerOn = (day: string) => {
    const e = dinnerToReplace(state.plan, day)
    return e ? RECIPE_BY_ID[e.recipeId]?.title : undefined
  }

  return (
    <>
      {sheet && (
        <RecipeSheet
          key={sheet.recipe.id}
          recipe={sheet.recipe}
          prices={state.prices}
          insight={sheetInsight}
          haveOf={sheetEntry?.status ? undefined : (name, amount, unit) => haveIngredient(name, amount, unit, state.pantry, state.spices)}
          picking={sheet.mode === 'pick' && !sheet.recipe.breakfast && !sheet.recipe.basic}
          choice={sidesChoice}
          swap={sheetEntry?.swap}
          onSides={(step) => ui.setSideSteps([step])}
          onSideTap={tapSides}
          householdNote={portionNote(plan.portion)}
          servings={
            sheet.recipe.breakfast
              ? act.prepPortions(sheet.recipe.id)
              : sheet.recipe.basic
                ? (sheet.day ? bakesOn(state.bakePlan, sheet.day).find((e) => e.recipeId === sheet.recipe.id && !e.status)?.amount ?? 1 : 1) * sheet.recipe.servings
                : ((sheet.day && state.plan[sheet.day]?.recipeId === sheet.recipe.id ? state.plan[sheet.day]?.servings : undefined) ??
                state.defaultServings)
          }
          onClose={() => ui.setSheet(null)}
          cooking={ui.cooking}
          onCooking={ui.setCooking}
          onFinish={
            sheet.recipe.breakfast
              ? {
                  label: 'Fertig vorbereitet ✓',
                  stock: (n: number) => `${preppedText(sheet.recipe, n)} (${preppedKeep(sheet.recipe)})`,
                  run: (servings: number) => act.finishPrep(sheet.recipe, servings),
                }
              : sheet.recipe.basic
                ? { ...(isBbq(sheet.recipe) ? { label: `Fertig ${doneWord(sheet.recipe)} ✓` } : {}), run: (servings: number) => act.finishBasic(sheet.recipe, servings, sheet.day) }
                : (() => {
                  const t = cookTarget(state.plan, sheet.recipe.id, today, sheet.day)
                  return {
                    conflict: t.kind === 'conflict' ? t.title : undefined,
                    run: (servings: number, replace: boolean) => act.finishCooking(sheet.recipe, servings, sheet.day, replace, picked),
                  }
                })()
          }
          onOpenRecipe={(r) => ui.setSheet({ recipe: r, mode: 'view' })}
          bakePlanner={
            sheet.recipe.basic && (sheet.recipe.yields || isBbq(sheet.recipe) || isWefr(sheet.recipe))
              ? {
                  today,
                  plannedDays: Object.keys(state.bakePlan).filter((d) => bakesOn(state.bakePlan, d).some((e) => e.recipeId === sheet.recipe.id && !e.status)),
                  onPlan: (day, amount, replace) => {
                    // Wochenend-Frühstück: eins je Tag (ersetzt ein offenes), sonst wie Backen
                    if (isWefr(sheet.recipe)) act.planWeekendBreakfast(sheet.recipe, day, amount)
                    else act.planBake(sheet.recipe, day, amount, replace)
                    ui.setSheet(null)
                  },
                  dinnerOn,
                  dayNote: noteOn,
                }
              : undefined
          }
          showClassic={state.showClassicSteps}
          onShowClassic={(v) => m.setState((s) => ({ ...s, showClassicSteps: v }))}
          onEdit={() => {
            const c = state.customRecipes.find((x) => x.id === sheet.recipe.id)
            ui.setSheet(null)
            if (c) ui.setEditor({ recipe: c })
          }}
          onDelete={() => act.deleteCustom(sheet.recipe.id)}
          action={
            isTapa(sheet.recipe)
              ? {
                  label: ui.tapasPick.includes(sheet.recipe.id) ? '✓ In der Tapas-Auswahl – abwählen' : `Zur Tapas-Auswahl (${ui.tapasPick.length} gewählt)`,
                  onClick: () => {
                    const id = sheet.recipe.id
                    ui.setTapasPick(ui.tapasPick.includes(id) ? ui.tapasPick.filter((x) => x !== id) : [...ui.tapasPick, id])
                    ui.setSheet(null)
                  },
                }
              : sheet.recipe.breakfast
              ? sheet.mode === 'take' || sheet.mode === 'pick'
                ? {
                    label: bf.picks.includes(sheet.recipe.id) ? '✓ Schon gewählt' : 'Fürs Frühstück Mo–Fr wählen',
                    onClick: () => {
                      if (!bf.picks.includes(sheet.recipe.id)) act.pickBreakfast(sheet.recipe)
                      ui.setSheet(null)
                    },
                  }
                : undefined
              : sheet.mode === 'take' && sheet.day
              ? {
                  label: `Für ${weekdayName(sheet.day)} nehmen`,
                  onClick: (servings) => {
                    act.take(sheet.recipe, sheet.day!, servings, picked ?? { choice: sidesChoice, tapped: [] })
                    ui.setSheet(null)
                  },
                }
              : sheet.mode === 'view' && sheet.day && !sheet.recipe.basic && !state.plan[sheet.day]?.status
                ? {
                    label: 'Portionen übernehmen',
                    onClick: (servings) => {
                      // steht dasselbe Gericht schon dort, bleiben Ersatz, Beilagen und Salat
                      const cur = state.plan[sheet.day!]
                      act.setEntry(sheet.day!, { recipeId: sheet.recipe.id, servings, ...(cur?.recipeId === sheet.recipe.id ? entryMods(cur) : {}) })
                      ui.setSheet(null)
                    },
                  }
                : undefined
          }
        />
      )}

      {editor && (
        <RecipeEditor
          key={editor.recipe?.id ?? editor.importId ?? 'new'}
          initial={editor.recipe}
          prefill={editor.prefill}
          defaultMeal={editor.meal ?? ui.meal}
          onSave={(r, sides, samePhoto) => {
            const id = act.saveCustom(r, sides, samePhoto)
            // importiertes Rezept gespeichert → Auftrag ausblenden; endgültig weg erst nach dem Rückgängig-Fenster
            // (Abbrechen lässt ihn stehen, „Ansehen“ geht dann weiter)
            if (editor.importId) m.imp.markSaved(editor.importId, id)
          }}
          onCreateIngredient={act.createIngredient}
          onLearnWeight={act.learnWeight}
          learnedCats={state.customIngredients}
          ownSides={state.customSides}
          onClose={() => ui.setEditor(null)}
        />
      )}

      {ui.importOpen && (
        <ImportSheet
          initial={ui.importOpen.value}
          haReady={m.imp.haReady}
          onStart={m.imp.start}
          onOpenSettings={() => {
            ui.setImportOpen(null)
            ui.setShowProfile(true, 'ha')
          }}
          onClose={() => ui.setImportOpen(null)}
        />
      )}

      {sheet?.mode === 'pick' && !ui.sideSteps.length && !sheet.recipe.breakfast && !sheet.recipe.basic && (
        <DayPicker
          // eigener Schlüssel: gleicher Schlüssel wie das RecipeSheet daneben ließ React das Rezept-Sheet beim Schließen
          // im Bild stehen (unschließbar, App wirkte „hängen geblieben“)
          key={`pick-${sheet.recipe.id}`}
          days={days}
          plan={state.plan}
          bakePlan={state.bakePlan}
          today={today}
          onPick={(day) => {
            act.planOn(sheet.recipe, day, picked)
            ui.setSheet(null)
          }}
        />
      )}

      {ui.weekWishOpen && (() => {
        // Ranking wie beim Wischen, aber je Zieltag (Frische, Saison, Geschmack) und mit den schon vorgeschlagenen Gerichten
        const score = makeWeekScore({
          days,
          today,
          plan: state.plan,
          leftovers: plan.week.leftovers,
          servings: state.defaultServings,
          prices: state.prices,
          lastSeen: lastSeenMap(state.plan, days[0]),
          jitter: plan.jitter,
          taste: plan.taste,
          others: plan.others,
          rotation: cuisineRotation(state.plan, today),
          sideLog: state.sideLog,
        })
        // Vorbelegung ohne bloßes Einplanen (sonst bestätigte sich die Vorbelegung über übernommene Vorschläge selbst)
        const aff = wishAffinity(buildModel({ ...plan.tasteInput, noTakes: true }), state.wishLog)
        return (
          <WeekWishSheet
            days={days}
            plan={state.plan}
            bakePlan={state.bakePlan}
            today={today}
            pantry={state.pantry}
            servings={state.defaultServings}
            sideLog={state.sideLog}
            score={score}
            initial={defaultWish({ plan: state.plan, today, cuisineAffinity: aff.cuisine, kindAffinity: aff.kind })}
            onClose={() => ui.setWeekWishOpen(false)}
            onApply={(sug, wish, initial) => {
              ui.setWeekWishOpen(false)
              act.applyWeekSuggestion(sug, wish, initial)
            }}
            onSwap={act.logSwap}
          />
        )
      })()}

      {ui.bfWishOpen && (() => {
        // Ranking Mo–Fr wie beim Wischen (Vorrat, übrige Gläser, Preis, Saison, Vorliebe), Sa/So wie in der Auswahl der Kacheln
        const weCache = new Map<string, Map<string, number>>()
        const scoreWeekend = (r: Recipe, day: string) => {
          let sc = weCache.get(day)
          if (!sc) {
            sc = new Map(
              wefrPicks({ day, today, bakePlan: state.bakePlan, leftovers: plan.week.leftovers, prices: state.prices, baked: state.baked, pref: (x) => householdPreference(plan.taste, plan.others, x) }).map((p) => [p.recipe.id, p.score]),
            )
            weCache.set(day, sc)
          }
          return sc.get(r.id) ?? 0
        }
        const base = {
          days,
          today,
          prepDay: bf.prep,
          currentPicks: bf.picks,
          weekendPlanned: Object.fromEntries(weekendDays(days).map((d) => [d, wefrOn(state.bakePlan, d)?.recipe.id])),
          prepCount: learnedPrepCount(state.breakfastPicks, today),
          scoreWork: (r: Recipe) => bf.bInsights.get(r.id)?.score ?? 0,
          scoreWeekend,
          blocked: bfBlockedIds({ weekKey, picks: state.breakfastPicks, bakePlan: state.bakePlan, baked: state.baked }),
          avoid: isAvoided,
        }
        return (
          <BreakfastWishSheet
            base={base}
            coveredText={dayRangeText(bf.covered)}
            initial={defaultBfWish({ affinity: bfWishAffinity(buildModel({ ...plan.tasteInput, noTakes: true }), state.bfWishLog) })}
            onClose={() => ui.setBfWishOpen(false)}
            onApply={(sug, wish, initial) => {
              ui.setBfWishOpen(false)
              act.applyBreakfastSuggestion(sug, wish, initial)
            }}
            onSwap={act.logBfSwap}
          />
        )
      })()}

      {ui.bakeSheet && (() => {
        const { day, recipeId, move } = ui.bakeSheet
        const entry = bakesOn(state.bakePlan, day).find((e) => e.recipeId === recipeId)
        const recipe = RECIPE_BY_ID[recipeId]
        if (!entry || !recipe) return null
        return (
          <BakeSheet
            key={`${day}|${recipeId}`}
            day={day}
            entry={entry}
            recipe={recipe}
            today={today}
            plannedDays={Object.keys(state.bakePlan).filter((d) => bakesOn(state.bakePlan, d).some((e) => e.recipeId === recipeId && !e.status))}
            startMove={move}
            dinnerOn={dinnerOn}
            dayNote={noteOn}
            onClose={() => ui.setBakeSheet(null)}
            onAmount={(n) => act.changeBakeAmount(day, recipeId, n)}
            onView={() => {
              ui.setBakeSheet(null)
              ui.setSheet({ recipe, day, mode: 'view' })
            }}
            onBaked={() => act.confirmBaked(day, recipeId)}
            onMove={(to) => {
              ui.setBakeSheet(null)
              act.moveBakeTo(day, recipeId, to)
            }}
            onRemove={() => {
              ui.setBakeSheet(null)
              act.removeBakeEntry(day, recipeId)
            }}
          />
        )
      })()}

      {ui.wefrSheet && (() => {
        const day = ui.wefrSheet.day
        return (
          <WeekendBreakfastSheet
            days={weekendOf(day)}
            day={day}
            today={today}
            planned={(d) => wefrOn(state.bakePlan, d)}
            picks={wefrPicks({
              day,
              today,
              bakePlan: state.bakePlan,
              leftovers: plan.week.leftovers,
              prices: state.prices,
              baked: state.baked,
              pref: (r) => householdPreference(plan.taste, plan.others, r),
            })}
            onDay={(d) => ui.setWefrSheet({ day: d })}
            onPlan={(r, d) => {
              act.planWeekendBreakfast(r, d)
              ui.setWefrSheet(null)
            }}
            onView={(r, d) => {
              ui.setWefrSheet(null)
              ui.setSheet({ recipe: r, mode: 'view', ...(d ? { day: d } : {}) })
            }}
            onRemove={(d, id) => act.removeBakeEntry(d, id)}
            onClose={() => ui.setWefrSheet(null)}
          />
        )
      })()}

      {ui.tapasPlanOpen && (
        <TapasPlanSheet
          picks={ui.tapasPick.map((id) => RECIPE_BY_ID[id]).filter(Boolean)}
          today={today}
          plannedDays={Object.keys(state.bakePlan).filter((d) => bakesOn(state.bakePlan, d).some((e) => !e.status && isTapa(RECIPE_BY_ID[e.recipeId])))}
          dinnerOn={dinnerOn}
          dayNote={noteOn}
          onRemove={(id) => ui.setTapasPick(ui.tapasPick.filter((x) => x !== id))}
          onPlan={(day, replace) => {
            act.planTapas(day, ui.tapasPick, replace)
            ui.setTapasPlanOpen(false)
          }}
          onClose={() => ui.setTapasPlanOpen(false)}
        />
      )}

      {ui.tapasSheet && (() => {
        const { day, move } = ui.tapasSheet
        const entries = bakesOn(state.bakePlan, day).filter((e) => e.status !== 'skipped' && isTapa(RECIPE_BY_ID[e.recipeId])).map((entry) => ({ entry, recipe: RECIPE_BY_ID[entry.recipeId] }))
        if (!entries.length) return null
        return (
          <TapasEveningSheet
            key={day}
            day={day}
            today={today}
            entries={entries}
            startMove={move}
            plannedDays={Object.keys(state.bakePlan).filter((d) => bakesOn(state.bakePlan, d).some((e) => !e.status && isTapa(RECIPE_BY_ID[e.recipeId])))}
            dinnerOn={dinnerOn}
            dayNote={noteOn}
            onCook={() => {
              ui.setTapasSheet(null)
              ui.setTapasDay(day)
            }}
            onView={(r) => {
              ui.setTapasSheet(null)
              ui.setSheet({ recipe: r, day, mode: 'view' })
            }}
            onDone={() => {
              ui.setTapasSheet(null)
              act.confirmTapasEvening(day)
            }}
            onMove={(to) => {
              ui.setTapasSheet(null)
              act.moveTapas(day, to)
            }}
            onRemove={() => {
              ui.setTapasSheet(null)
              act.removeTapas(day)
            }}
            onClose={() => ui.setTapasSheet(null)}
          />
        )
      })()}

      {ui.tapasDay && (() => {
        const day = ui.tapasDay
        const entries = bakesOn(state.bakePlan, day).filter((e) => e.status !== 'skipped' && isTapa(RECIPE_BY_ID[e.recipeId])).map((entry) => ({ entry, recipe: RECIPE_BY_ID[entry.recipeId] }))
        if (!entries.length) return null
        return (
          <TapasCook
            day={day}
            today={today}
            entries={entries}
            pantry={state.pantry}
            ratings={state.bakeRatings}
            onFinish={(id) => act.finishTapa(day, id)}
            onRate={(id, v) => {
              act.setBakeRating(day, id, v)
              if (v) m.flash(`${shortTitle(RECIPE_BY_ID[id]?.title ?? '')}: gemerkt ✓`)
            }}
            onOpenRecipe={(r) => {
              ui.setTapasDay(null)
              ui.setSheet({ recipe: r, mode: 'view' })
            }}
            onClose={() => ui.setTapasDay(null)}
          />
        )
      })()}

      {ui.pantryChooser && (
        <PantryDaySheet today={today} plan={state.plan} onClose={() => ui.setPantryChooser(false)} onPick={act.startPantrySwipe} />
      )}

      {actionsDay && actionsEntry && actionsRecipe && (
        <DayActionsSheet
          day={actionsDay}
          entry={actionsEntry}
          recipe={entryRecipe(actionsEntry)}
          sides={sideText(actionsRecipe, actionsEntry)}
          sidesAction={
            canPickSides(actionsRecipe) && actionsEntry.status !== 'skipped'
              ? {
                  label: actionsRecipe.sideMarks?.length ? 'Beilage & Salat' : 'Salat dazu',
                  // ohne tauschbare Beilage und ohne Salat gibt es nichts zu überblicken: gleich zur Salat-Auswahl
                  onClick: () => ui.setSideSteps([actionsRecipe.sideMarks?.length || actionsEntry.salad ? { kind: 'menu' } : { kind: 'salad' }]),
                }
              : undefined
          }
          today={today}
          prices={state.prices}
          onClose={() => ui.setActionsDay(null)}
          onServings={(n) => act.setEntry(actionsDay, { ...actionsEntry, servings: n })}
          onView={() => {
            ui.setActionsDay(null)
            ui.setSheet({ recipe: actionsRecipe, day: actionsDay, mode: 'view' })
          }}
          onSwap={() => {
            ui.setActionsDay(null)
            act.startSwipe(actionsDay)
          }}
          onUncook={() => {
            ui.setActionsDay(null)
            act.uncookDay(actionsDay)
          }}
          onRecook={() => {
            ui.setActionsDay(null)
            act.recookDay(actionsDay)
          }}
          onRemove={() => {
            ui.setActionsDay(null)
            act.removeEntry(actionsDay)
          }}
          moveTargets={actionsEntry.status ? [] : moveTargets(state.plan, state.bakePlan, actionsDay, today)}
          onMove={(to) => {
            ui.setActionsDay(null)
            act.moveDinner(actionsDay, to)
          }}
        />
      )}

      {sidesRecipe && ui.sideSteps.length > 0 && (
        <SidePicker recipe={sidesRecipe} choice={sidesChoice} log={state.sideLog} day={sidesDay ?? sheet?.day ?? today} steps={ui.sideSteps} onSteps={ui.setSideSteps} onTap={tapSides} onDelete={act.deleteSide} />
      )}

      {ui.rateDay && state.plan[ui.rateDay] && RECIPE_BY_ID[state.plan[ui.rateDay]!.recipeId] && (
        <RateSheet
          title={RECIPE_BY_ID[state.plan[ui.rateDay]!.recipeId].title}
          day={ui.rateDay}
          today={today}
          rating={dishValue(state.ratings, ui.rateDay, state.plan[ui.rateDay]!.recipeId)}
          portion={dishValue(state.portionFeedback, ui.rateDay, state.plan[ui.rateDay]!.recipeId)}
          onRate={(v) => act.setRating(ui.rateDay!, v)}
          onPortion={(v) => act.setPortionFeedback(ui.rateDay!, v)}
          onClose={() => {
            const id = state.plan[ui.rateDay!]?.recipeId
            if (dishValue(state.ratings, ui.rateDay!, id) !== undefined || dishValue(state.portionFeedback, ui.rateDay!, id) !== undefined) m.flash('Danke – gemerkt ✓')
            ui.setRateDay(null)
          }}
        />
      )}

      {ui.rateBake && RECIPE_BY_ID[ui.rateBake.recipeId] && (
        <RateSheet
          title={RECIPE_BY_ID[ui.rateBake.recipeId].title}
          day={ui.rateBake.date}
          today={today}
          rating={state.bakeRatings[`${ui.rateBake.date}:${ui.rateBake.recipeId}`]}
          onRate={(v) => act.setBakeRating(ui.rateBake!.date, ui.rateBake!.recipeId, v)}
          onClose={() => {
            if (state.bakeRatings[`${ui.rateBake!.date}:${ui.rateBake!.recipeId}`] !== undefined) m.flash('Danke – gemerkt ✓')
            ui.setRateBake(null)
          }}
        />
      )}

      {ui.rateBf && RECIPE_BY_ID[ui.rateBf.recipeId] && (() => {
        const key = `${ui.rateBf.date}:${ui.rateBf.recipeId}`
        return (
          <RateSheet
            title={RECIPE_BY_ID[ui.rateBf.recipeId].title}
            day={ui.rateBf.date}
            today={today}
            hint="Probiert? Ob es bis mittags satt macht, frage ich nach dem ersten Frühstück."
            rating={state.bfRatings[key]}
            onRate={(v) => act.setBfRating(ui.rateBf!.date, ui.rateBf!.recipeId, v)}
            onClose={() => {
              if (state.bfRatings[key] !== undefined) m.flash('Danke – gemerkt ✓')
              ui.setRateBf(null)
            }}
          />
        )
      })()}

      {ui.showPrep && (
        <PrepSheet
          items={bf.prepItems}
          notes={bf.assignment.notes}
          prep={bf.prep}
          today={today}
          prepChoices={bf.prepChoices}
          onPrepDay={act.changePrepDay}
          checked={state.prepChecked[weekKey] ?? []}
          onToggle={act.togglePrepCheck}
          prepped={(id) => {
            const p = findPrep(state.bfPreps, weekKey, id)
            return p ? { date: p.date, text: preppedText(RECIPE_BY_ID[id], p.portions) } : undefined
          }}
          onFinish={(r) => {
            ui.setShowPrep(false)
            act.finishPrep(r, act.prepPortions(r.id))
          }}
          onUndo={(id) => act.undoPrep(id, weekKey)}
          onClose={() => ui.setShowPrep(false)}
        />
      )}

      {ui.showProfile && (
        <SettingsSheet
          learned={summarize(plan.taste)}
          learnedOthers={plan.others.map((o) => ({ name: o.name, learned: summarize(o.model) }))}
          avoid={{
            mine: state.avoid,
            others: sharingActive(state.ha) ? Object.entries(state.sync?.household ?? {}).filter(([n]) => n !== state.ha?.me).map(([name, p]) => ({ name, avoid: p.avoid ?? [] })) : [],
            onAdd: act.addAvoided,
            onRemove: act.removeAvoided,
          }}
          focusHa={ui.profileFocus === 'ha'}
          familyStatus={sharingActive(state.ha) ? syncStatusText(state.sync, state.ha.me, Date.now()) : undefined}
          haPeople={Object.keys(state.sync?.peers ?? {})}
          haMain={state.sync?.main ? { person: state.sync.main.person, mine: state.sync.main.device === state.ha?.device } : undefined}
          portionNote={portionNote(plan.portion)}
          satietyNote={satietyNote(bf.satiety)}
          forgotten={forgottenItems(state.removals, today)}
          wishes={pantryWishes(state.pantryRequests)}
          prepWeekday={learnedPrepWeekday(state.prepDays, today, state.prepLate)}
          onResetLearning={act.resetLearning}
          lastBackup={state.lastBackup}
          appearance={state.appearance ?? 'system'}
          onAppearance={(v) => m.setState((s) => { const { appearance: _a, ...rest } = s; return v === 'system' ? rest : { ...rest, appearance: v } })}
          ha={state.ha}
          onHaChange={act.setHa}
          onHaSyncNow={() => void ha.syncNow()}
          haSyncing={ha.syncing}
          onExport={act.exportData}
          onImport={act.importData}
          onReview={() => ui.setReviewWeek(defaultReviewWeek(today, cal.hour))}
          onClose={() => ui.setShowProfile(false)}
        />
      )}

      {ui.showFilters && (
        <FilterSheet
          filters={state.filters}
          onChange={act.setFilters}
          count={plan.filteredCount}
          onClose={() => ui.setShowFilters(false)}
        />
      )}

      {status.sheetReview && ui.reviewWeek && (
        <ReviewSheet
          review={status.sheetReview}
          canNext={ui.reviewWeek < defaultReviewWeek(today, cal.hour)}
          onWeek={(delta) => ui.setReviewWeek((w) => (w ? isoDate(addDays(parseIso(w), delta * 7)) : w))}
          onClose={() => ui.setReviewWeek(null)}
        />
      )}
    </>
  )
}
