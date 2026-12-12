import { NUTRIENTS } from '../../domain/nutrients'
import type { GapIssue, Suggestion, SuggestionGroup } from '../../domain/suggestions'
import { formatDecimal, formatNumber } from '../../format'
import { addFood, draftItems, draftSuggestions, setItemGrams } from '../../state/store'
import { ScoreBadge } from '../components/score-badge'

const ISSUE_LABELS: Record<GapIssue, string> = {
  low: 'du repère du repas',
  high: 'du plafond du repas',
}

function energyNote(energyKcal: number): string {
  const rounded = Math.round(energyKcal)
  if (rounded === 0) return ''
  return ` (${rounded < 0 ? '−' : '+'}${formatNumber(Math.abs(rounded))} kcal)`
}

function changeText({ kind, grams, previousGrams, portion, energyKcal }: Suggestion): string {
  if (kind === 'adjust') {
    return `${formatDecimal(previousGrams)} g → ${formatDecimal(grams)} g${energyNote(energyKcal)}`
  }
  const quantity = portion?.label ? `${portion.label}, ${formatDecimal(grams)} g` : `${formatDecimal(grams)} g`
  return `ajouter ${quantity}${energyNote(energyKcal)}`
}

function apply(suggestion: Suggestion): void {
  if (suggestion.itemIndex === null) addFood(suggestion.food.id, suggestion.grams)
  else setItemGrams(suggestion.itemIndex, suggestion.grams)
}

function SuggestionRow({ suggestion }: { suggestion: Suggestion }) {
  const { food, kind, gain, improves } = suggestion
  return (
    <div class="list-row split-row">
      <div>
        <b>{food.name}</b> <small>· {changeText(suggestion)}</small>
        <br />
        <small>
          {improves.length > 0
            ? `Améliore : ${improves.map((nutrient) => NUTRIENTS[nutrient].label).join(', ')}`
            : 'Rapproche de la cible énergétique'}
        </small>
      </div>
      <div class="split-row-aside">
        <ScoreBadge tone="good">{`+${gain.toFixed(1).replace('.', ',')}`}</ScoreBadge>
        <button type="button" class="chip" onClick={() => apply(suggestion)}>
          {kind === 'adjust' ? 'Appliquer' : 'Ajouter'}
        </button>
      </div>
    </div>
  )
}

function GroupRows({ group }: { group: SuggestionGroup }) {
  return (
    <>
      <h3 class="course-title">
        {NUTRIENTS[group.nutrient].label}
        <small>
          {Math.round(group.ratio * 100)} % {ISSUE_LABELS[group.issue]}
        </small>
      </h3>
      {group.suggestions.map((suggestion) => (
        <SuggestionRow key={`${suggestion.kind}:${suggestion.food.id}`} suggestion={suggestion} />
      ))}
    </>
  )
}

export function MealSuggestions() {
  if (draftItems.value.length === 0) return null
  const groups = draftSuggestions.value
  return (
    <section class="card suggestions">
      <h2>Suggestions</h2>
      {groups.length === 0 && (
        <p class="muted">Aucun ajout ni ajustement n'améliore sensiblement le score.</p>
      )}
      {groups.map((group) => (
        <GroupRows key={group.nutrient} group={group} />
      ))}
      <p class="hint">
        Calcul : chaque piste est essayée sur le repas actuel, soit l'ajout d'un aliment à la
        meilleure de ses portions, soit une nouvelle quantité d'un aliment déjà présent ; gain en
        points sur 100. Chaque piste est rangée sous le repère qu'elle améliore le plus, avec au
        plus un aliment ajouté par catégorie.
      </p>
    </section>
  )
}
