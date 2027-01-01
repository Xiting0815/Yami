import { useMemo } from 'react'
import { activeAvoidKey } from '../../avoid'
import { RECIPE_BY_ID } from '../../data/recipes'
import { pendingBakes, suggestBake } from '../../bakePlan'
import { BakeAskCard, BakeHintCard, BbqIdeasCard, TapasAskCard } from '../../components/BakeCards'
import { isTapa } from '../../types'
import { shortTitle as tapaTitle } from '../../tapas'
import { bbqIdeas } from '../../bbq'
import { dishValue, householdPreference, pendingRating } from '../../learning'
import { sharingActive, weekdayName } from '../../store'
import { prepDayText } from '../../breakfast'
import { plannedBy } from '../../sync'
import { canonical, formatEuro } from '../../kitchen'
import { BreakfastCard, shortTitle } from '../../components/BreakfastCard'
import { WeekendBreakfastBar } from '../../components/WeekendBreakfast'
import { upcomingWeekend, weekendDays, wefrOn } from '../../weekendBreakfast'
import { bfOpenSlots, learnedPrepCount } from '../../breakfastSuggest'
import { RatingCard, SatietyCard } from '../../components/RatingCard'
import { pendingSatiety, prepRatingKey } from '../../breakfastPrep'
import { ReviewCard } from '../../components/ReviewCard'
import { StartCard, type StartStep } from '../../components/StartCard'
import { type Notice, WeekView } from '../../components/WeekView'
import { Icon } from '../../components/Icon'
import { DayAlert } from '../../components/DayAlert'
import { activeShifts, standInsOf, warningsOf } from '../../shortage'
import { freeDays } from '../../weekSuggest'
import { dayRangeText } from '../dates'
import type { AppModel } from '../useAppModel'
import { WeekNav } from '../TopBar'
import { HaStatus } from '../../components/HaStatus'

/** Tab „Woche“: Plan Sa–Fr mit Hinweis, Start-Checkliste, Rückblick, Bewertung und Frühstückskarte */
export function WeekTab({ m }: { m: AppModel }) {
  const { state, setState, cal, ui, plan, bf, status, act, flash, ha } = m
  const { today, days } = cal
  const { picks, prep, covered } = bf
  const { onboarding, plannedCount, openDay, dinnersDone, somethingPlanned, listDone, urgentNames } = status

  const shared = sharingActive(state.ha)
  const allSteps: StartStep[] = [
    {
      title: `Frühstück für ${dayRangeText(covered)} wählen`,
      sub: picks.length ? picks.map((id) => shortTitle(RECIPE_BY_ID[id]?.title ?? '')).join(' + ') : `1–2 Rezepte, einmal vorbereiten (${prepDayText(prep, today)})`,
      verb: 'Wählen',
      done: picks.length > 0,
      editable: true,
      onClick: () => {
        ui.setMeal('breakfast')
        ui.setTab('wischen')
      },
    },
    {
      title: 'Abendessen wischen',
      sub: dinnersDone
        ? `${plannedCount} von 7 Tagen geplant`
        : plannedCount > 0 && openDay
          ? `${plannedCount} von 7 Tagen geplant – weiter ab ${weekdayName(openDay)}`
          : 'Für jeden Tag ein Gericht – nach Vorrat und Preis sortiert',
      verb: plannedCount > 0 ? 'Weiter' : 'Los geht’s',
      done: dinnersDone,
      editable: true,
      onClick: () => act.startSwipe(openDay ?? days.find((d) => d >= today) ?? days[0]),
    },
    {
      title: 'Einkaufsliste ansehen',
      sub: listDone
        ? `≈ ${formatEuro(plan.week.total)} · ${plan.week.buy.length} Artikel`
        : somethingPlanned
          ? 'Nach Regal sortiert, mit Packungsgrößen und Preisen'
          : 'Sobald etwas geplant ist',
      verb: 'Zur Liste',
      done: listDone,
      locked: !somethingPlanned,
      onClick: () => ui.setTab('liste'),
    },
  ]

  // Familie teilen: Frühstück ist persönlich – nicht in die Checkliste drängen
  const startSteps = shared ? allSteps.slice(1) : allSteps
  // dezenter Abgleich-Status, solange Home Assistant verbunden ist (Fehler zeigt die Einkaufsliste/Einstellungen)
  const haLine = !!state.ha?.enabled && !!state.ha.token && ha.live !== 'error'
  const notices = shared ? (state.sync?.notices ?? []).slice(-3).reverse() : []
  const askWho = !!state.ha?.share && !state.ha.me
  // auf einem anderen Gerät ist „Familie teilen“ an, hier nicht → dieses Gerät schreibt Einkaufsliste/Kalender nicht
  const otherShare = state.ha?.enabled && !state.ha.share ? state.ha.otherShare : undefined

  // höchstens ein Hinweis über dem Plan: Vorrat läuft ab > Sicherung
  const notice: Notice | undefined = status.justFinished
    ? { text: 'Alles eingerichtet.', tone: 'ok', icon: 'check' }
    : urgentNames.size > 0
      ? { text: `${urgentNames.size} ${urgentNames.size === 1 ? 'Zutat läuft' : 'Zutaten laufen'} bald ab`, tone: 'warn', icon: 'alert', onClick: () => ui.setTab('vorrat') }
      : status.backupDue
        ? { text: 'Lange nicht gesichert – jetzt Sicherung speichern', icon: 'save', onClick: () => ui.setShowProfile(true) }
        : undefined

  // Backen: Nachfrage zum ersten unbeantworteten Backtag; sonst höchstens ein sanfter Vorschlag (nur ohne anderen Hinweis)
  const avoidKey = activeAvoidKey()
  const pendingBake = pendingBakes(state.bakePlan, today)[0]
  const bakeSuggestion = useMemo(
    () => (onboarding ? undefined : suggestBake({ today, pantry: state.pantry, baked: state.baked, bakeRatings: state.bakeRatings, bakePlan: state.bakePlan, hints: state.bakeHints })),
    [onboarding, today, state.pantry, state.baked, state.bakeRatings, state.bakePlan, state.bakeHints, avoidKey],
  )
  const askRecipe = pendingBake ? RECIPE_BY_ID[pendingBake.entry.recipeId] : undefined
  // BBQ-Wetter (März–September): dezente Ideen-Karte, lernend (Geplantes/Gegrilltes/Bewertetes + Geschmack)
  const bbq = useMemo(
    () =>
      onboarding
        ? undefined
        : bbqIdeas({ today, baked: state.baked, bakeRatings: state.bakeRatings, bakePlan: state.bakePlan, hints: state.bakeHints, pref: (r) => householdPreference(m.plan.taste, m.plan.others, r).score }),
    [onboarding, today, state.baked, state.bakeRatings, state.bakePlan, state.bakeHints, m.plan.taste, m.plan.others, avoidKey],
  )

  // Fehlt etwas? (Vorrat minus Verbrauch der Tage davor, plus kommende Einkäufe) – Warnung, Ersatz, Verschiebungen
  const warnings = useMemo(
    () => warningsOf(state, today, plan.trips),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.trips, state.plan, state.pantry, state.breakfast, state.bakePlan, state.prepDays, state.trips, today],
  )
  const standIns = useMemo(
    () => new Map(warnings.filter((w) => w.kind === 'dinner' && w.missing.length).map((w) => [w.day, standInsOf(state, today, w.day, plan.trips)])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [warnings],
  )
  const shifts = activeShifts(state, today)
  // Wochenvorschlag: nur sichtbar, wenn die gezeigte Woche freie Abende hat; samstags bei leerer neuer Woche als Karte
  const free = freeDays(state.plan, state.bakePlan, days, today).length
  const newWeek = !onboarding && today === days[0] && free >= 4
  const suggestSlot =
    free === 0 ? undefined : newWeek ? (
      <button className="notice week-suggest-card" onClick={() => ui.setWeekWishOpen(true)}>
        <span className="notice-icon"><Icon name="spark" size={18} /></span>
        <span className="notice-text"><b>Neue Woche</b> – vorschlagen lassen?</span>
        <Icon name="chevron" size={18} />
      </button>
    ) : (
      <button className="btn ghost week-suggest" onClick={() => ui.setWeekWishOpen(true)}><Icon name="spark" size={18} /> Woche vorschlagen</button>
    )

  return (
    <WeekView
      dayAlert={(day) =>
        day < today ? null : (
          <DayAlert
            day={day}
            today={today}
            warnings={warnings.filter((w) => w.day === day)}
            shift={shifts.find((x) => x.to === day)}
            // in die nächste Woche verschoben (z. B. Fr → Sa): Hinweis am alten Tag, sonst sähe man ihn erst eine Woche weiter
            shiftOut={shifts.find((x) => x.from === day && !days.includes(x.to))}
            swap={state.plan[day] && !state.plan[day]!.status ? state.plan[day]!.swap : undefined}
            standIns={standIns.get(day) ?? []}
            onBuy={act.buyMissing}
            onShift={act.shiftDay}
            onStandIn={act.takeStandIn}
            onDropStandIn={act.dropStandIn}
            onUndoShift={act.undoShiftRec}
            onBuyBack={act.undoShiftAndBuy}
          />
        )
      }
      suggestSlot={suggestSlot}
      bakes={state.bakePlan}
      onBake={(day, recipeId) => ui.setBakeSheet({ day, recipeId })}
      onTapas={(day) => ui.setTapasSheet({ day })}
      bakeSlot={
        pendingBake && askRecipe && isTapa(askRecipe) ? (
          <TapasAskCard
            day={pendingBake.day}
            titles={(state.bakePlan[pendingBake.day] ?? []).filter((e) => !e.status && isTapa(RECIPE_BY_ID[e.recipeId])).map((e) => tapaTitle(RECIPE_BY_ID[e.recipeId].title))}
            onYes={() => act.confirmTapasEvening(pendingBake.day)}
            onMove={() => ui.setTapasSheet({ day: pendingBake.day, move: true })}
            onNo={() => act.skipTapas(pendingBake.day)}
          />
        ) : pendingBake && askRecipe ? (
          <BakeAskCard
            recipe={askRecipe}
            day={pendingBake.day}
            onYes={() => act.confirmBaked(pendingBake.day, pendingBake.entry.recipeId)}
            onMove={() => ui.setBakeSheet({ day: pendingBake.day, recipeId: pendingBake.entry.recipeId, move: true })}
            onNo={() => act.skipBakeEntry(pendingBake.day, pendingBake.entry.recipeId)}
          />
        ) : bakeSuggestion && !notice ? (
          <BakeHintCard s={bakeSuggestion} onAccept={() => act.acceptBakeSuggestion(bakeSuggestion)} onDismiss={() => act.dismissBakeSuggestion(bakeSuggestion)} />
        ) : bbq && !notice ? (
          <BbqIdeasCard ideas={bbq} onOpen={(r) => ui.setSheet({ recipe: r, mode: 'view', day: bbq.day })} onDismiss={act.dismissBbqIdeas} />
        ) : undefined
      }
      ratingSlot={(() => {
        const day = pendingRating(state.plan, state.ratings, today, state.ratingDismissed)
        const r = day ? RECIPE_BY_ID[state.plan[day]!.recipeId] : undefined
        // Frühstück: Sättigung am ersten Frühstückstag nach dem Vorbereiten (ab mittags) bzw. danach
        const sp = pendingSatiety(state.bfPreps, state.bfSatiety, state.bfSatietyDismissed, today, new Date().getHours())
        const sr = sp ? RECIPE_BY_ID[sp.recipeId] : undefined
        if ((!day || !r) && !sr) return null
        return (
          <>
            {day && r && <RatingCard title={r.title} day={day} portion={dishValue(state.portionFeedback, day, state.plan[day]!.recipeId)} onPortion={(v) => act.setPortionFeedback(day, v)} onRate={(v) => act.rate(day, v)} onDismiss={() => act.dismissRating(day)} />}
            {sp && sr && <SatietyCard title={sr.title} day={sp.days[0]} onAnswer={(v) => act.setBfSatiety(prepRatingKey(sp), v)} onDismiss={() => act.dismissSatiety(prepRatingKey(sp))} />}
          </>
        )
      })()}
      days={days}
      plan={state.plan}
      planBy={(d) => plannedBy(state, d)}
      syncSlot={
        notices.length || askWho || otherShare ? (
          <div className="sync-notices">
            {otherShare && (
              <div className="notice warn share-warn" role="alert">
                <span className="notice-text">
                  Auf einem anderen Gerät{otherShare.person ? ` (${otherShare.person})` : ''} ist „Familie teilen“ aktiv. Schalte es hier auch ein, sonst überschreibt dieses Gerät den Kalender mit altem Stand.
                </span>
                <button
                  className="btn primary"
                  onClick={() => {
                    setState((s) => (s.ha ? { ...s, ha: { ...s.ha, share: true, error: undefined } } : s))
                    ui.setShowProfile(true, 'ha')
                  }}
                >
                  Einschalten
                </button>
              </div>
            )}
            {askWho && (
              <button className="notice" onClick={() => ui.setShowProfile(true, 'ha')}>
                <span className="notice-text">Familie teilen: Wer bist du? Bitte einmal auswählen.</span>
              </button>
            )}
            {notices.map((n) => (
              <div key={n.id} className="notice sync-notice" role="status">
                <span className="notice-text">{n.text}</span>
                {n.undo && <button className="link small" onClick={() => act.undoSyncNotice(n.id)}>Rückgängig</button>}
                <button className="sync-x" aria-label="Hinweis schließen" onClick={() => act.dismissSyncNotice(n.id)}>✕</button>
              </div>
            ))}
          </div>
        ) : undefined
      }
      today={today}
      total={plan.week.total}
      prices={state.prices}
      notice={notice}
      reviewSlot={
        status.showReviewCard && status.cardReview ? (
          <ReviewCard
            review={status.cardReview}
            onOpen={() => ui.setReviewWeek(status.cardWeek)}
            onDismiss={() => {
              setState((s) => ({ ...s, reviewDismissed: [...s.reviewDismissed, status.cardWeek].slice(-60) }))
              flash('Rückblick ausgeblendet – du findest ihn oben rechts unter „Einstellungen“')
            }}
          />
        ) : undefined
      }
      startSlot={
        onboarding ? (
          <StartCard
            steps={startSteps}
            onShare={!state.ha?.share ? () => ui.setShowProfile(true, 'ha') : undefined}
            onDismiss={() => {
              setState((s) => ({ ...s, onboarding: 'dismissed' }))
              flash('Einstellungen und Wochenrückblick findest du oben rechts.')
            }}
          />
        ) : undefined
      }
      hideDays={onboarding && plannedCount === 0 && !picks.length}
      nav={<WeekNav m={m} />}
      footSlot={haLine ? <HaStatus lastSync={state.ha?.lastSync} syncing={ha.syncing} /> : undefined}
      usual={state.defaultServings}
      usesUp={(r) => [...urgentNames].filter((n) => r.ingredients.some((i) => canonical(i.name) === canonical(n)))}
      onCook={(r, day) => {
        ui.setSheet({ recipe: r, day, mode: 'view' })
        ui.setCooking(true)
      }}
      onSwipeDay={act.startSwipe}
      onOpen={(r, day) => ui.setSheet({ recipe: r, day, mode: 'view' })}
      onMore={ui.setActionsDay}
      onShop={() => ui.setTab('liste')}
      breakfastSlot={
        <>
        {onboarding && !picks.length ? undefined : (
          <BreakfastCard
            picks={picks}
            assignment={bf.assignment}
            prep={prep}
            today={today}
            prepChoices={bf.prepChoices}
            covered={covered}
            onPrepDay={act.changePrepDay}
            prepProgress={{ done: bf.prepDone, total: bf.prepTotal }}
            open={!!state.bfOpen}
            onToggle={() => setState((s) => ({ ...s, bfOpen: !s.bfOpen }))}
            onPlan={() => {
              ui.setMeal('breakfast')
              ui.setTab('wischen')
            }}
            onPrep={() => ui.setShowPrep(true)}
            onOpen={(r) => ui.setSheet({ recipe: r, mode: 'view' })}
            onReset={act.resetBreakfast}
          />
        )}
        {/* Wochenend-Frühstück Sa/So (frisch zu Hause): solange ein Wochenendtag der Woche kommt oder etwas geplant ist */}
        {(() => {
          const we = upcomingWeekend(days, today)
          const planned = (d: string) => wefrOn(state.bakePlan, d)
          if (onboarding && !we.some(planned)) return null
          if (!we.some((d) => d >= today || planned(d))) return null
          return <WeekendBreakfastBar days={we} dated={!days.includes(we[0])} planned={planned} onOpen={(d) => ui.setWefrSheet({ day: d >= today || planned(d) ? d : we.find((x) => x >= today) ?? d })} />
        })()}
        {/* Frühstück vorschlagen: nur, wenn in der gezeigten Woche noch etwas fehlt (Arbeitsfrühstück oder Sa/So) */}
        {!onboarding && (() => {
          const open = bfOpenSlots({
            days,
            today,
            prepDay: prep,
            currentPicks: picks,
            weekendPlanned: Object.fromEntries(weekendDays(days).map((d) => [d, wefrOn(state.bakePlan, d)?.recipe.id])),
            prepCount: learnedPrepCount(state.breakfastPicks, today),
          })
          if (!open.work && !open.weekend.length) return null
          return <button className="btn ghost bf-suggest" onClick={() => ui.setBfWishOpen(true)}><Icon name="spark" size={18} /> Frühstück vorschlagen</button>
        })()}
        </>
      }
    />
  )
}
