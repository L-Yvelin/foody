import { NUTRIENTS } from '../../domain/nutrients'
import type { Suggestion } from '../../domain/suggestions'
import { formatNumber } from '../../format'
import { addFood, draftItems, draftSuggestions } from '../../state/store'
import { ScoreBadge } from '../components/score-badge'

function SuggestionRow({ suggestion }: { suggestion: Suggestion }) {
  const { food, portion, gain, energyKcal, improves } = suggestion
  return (
    <div class="list-row split-row">
      <div>
        <b>{food.name}</b>{' '}
        <small>
          · {portion.label ? `${portion.label} (${portion.grams} g, ` : `${portion.grams} g (`}
          {formatNumber(energyKcal)} kcal)
        </small>
        <br />
        <small>
          {improves.length > 0
            ? `Améliore : ${improves.map((nutrient) => NUTRIENTS[nutrient].label).join(', ')}`
            : 'Rapproche de la cible énergétique'}
        </small>
      </div>
      <div class="split-row-aside">
        <ScoreBadge tone="good">{`+${gain.toFixed(1).replace('.', ',')}`}</ScoreBadge>
        <button type="button" class="chip" onClick={() => addFood(food.id, portion.grams)}>
          Ajouter
        </button>
      </div>
    </div>
  )
}

export function MealSuggestions() {
  if (draftItems.value.length === 0) return null
  const suggestions = draftSuggestions.value
  return (
    <section class="card suggestions">
      <h2>Suggestions</h2>
      {suggestions.length === 0 && (
        <p class="muted">Aucun ajout n'améliore sensiblement le score.</p>
      )}
      {suggestions.map((suggestion) => (
        <SuggestionRow key={suggestion.food.id} suggestion={suggestion} />
      ))}
      <small>
        Calcul : portion usuelle de chaque aliment ajoutée au repas actuel ; gain en points sur 100.
        Seul le meilleur aliment de chaque catégorie est proposé.
      </small>
    </section>
  )
}
