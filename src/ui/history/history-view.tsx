import { foodById } from '../../domain/catalog'
import { isExampleMeal } from '../../domain/example-meals'
import { hasDessert, itemCourse, type MealItem, type SavedMeal } from '../../domain/meal'
import { assessMeal, scoreTone } from '../../domain/scoring'
import { formatDateTime, formatNumber } from '../../format'
import { navigate } from '../../state/router'
import { addExampleMeals, deleteMeal, loadMeal, savedMeals, settings } from '../../state/store'
import { ScoreBadge } from '../components/score-badge'

function itemsText(items: readonly MealItem[]): string {
  return items
    .map((item) => `${foodById(item.foodId)?.name ?? item.foodId} ${item.grams} g`)
    .join(' · ')
}

function itemsSummary(meal: SavedMeal): string {
  if (!hasDessert(meal.items)) return itemsText(meal.items)
  const main = meal.items.filter((item) => itemCourse(item) === 'main')
  const dessert = meal.items.filter((item) => itemCourse(item) === 'dessert')
  return [itemsText(main), `Dessert : ${itemsText(dessert)}`].filter(Boolean).join(' · ')
}

function SavedMealCard({ meal, score, energyKcal }: { meal: SavedMeal; score: number; energyKcal: number }) {
  const reload = () => {
    loadMeal(meal.id)
    navigate('repas')
  }
  return (
    <article class="card">
      <div class="split-row">
        <div>
          <b>{meal.name}</b>
          {isExampleMeal(meal) && (
            <span class="reference-tag" title="Repas d'exemple fourni avec l'application">
              exemple
            </span>
          )}
          <br />
          <small>
            {formatDateTime(meal.savedAt)} · {formatNumber(energyKcal)} kcal
          </small>
        </div>
        <ScoreBadge tone={scoreTone(score)} large>
          {score}
        </ScoreBadge>
      </div>
      <p class="hint">{itemsSummary(meal)}</p>
      <div class="toolbar">
        <button type="button" class="button button-ghost" onClick={reload}>
          Recharger
        </button>
        <button type="button" class="button button-ghost" onClick={() => deleteMeal(meal.id)}>
          Supprimer
        </button>
      </div>
    </article>
  )
}

export function HistoryView() {
  const assessed = savedMeals.value.map((meal) => {
    const assessment = assessMeal(meal.items, settings.value)
    return { meal, score: Math.round(assessment.score), energyKcal: assessment.totals.energy }
  })
  const average =
    assessed.length > 0
      ? Math.round(assessed.reduce((sum, { score }) => sum + score, 0) / assessed.length)
      : null
  return (
    <>
      <section class="card card-wide">
        <h2>
          Repas enregistrés ({assessed.length}){average !== null && ` · moyenne ${average}/100`}
        </h2>
        {assessed.length === 0 && (
          <>
            <p class="muted">Aucun repas enregistré.</p>
            <button type="button" class="button button-ghost" onClick={addExampleMeals}>
              Ajouter trois repas d'exemple
            </button>
          </>
        )}
        {assessed.length > 0 && (
          <p class="hint">Scores recalculés avec les réglages et la méthode actuels.</p>
        )}
      </section>
      <div class="card-grid">
        {assessed.map(({ meal, score, energyKcal }) => (
          <SavedMealCard key={meal.id} meal={meal} score={score} energyKcal={energyKcal} />
        ))}
      </div>
    </>
  )
}
