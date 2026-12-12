import { foodAmounts, type Food } from '../../domain/food'
import { NUTRIENTS, NUTRIENT_KEYS, type NutrientKey } from '../../domain/nutrients'
import type { MealAssessment } from '../../domain/scoring'
import { formatDecimal, formatNumber } from '../../format'
import { InfoTip } from '../components/info-tip'

function mealReference(nutrient: NutrientKey, assessment: MealAssessment): number | null {
  if (nutrient === 'energy') return assessment.energyTargetKcal
  const result = assessment.nutrients.find((candidate) => candidate.nutrient === nutrient)
  if (!result || result.measure !== 'dailyAmount' || result.coveredElsewhere) return null
  return result.target.kind === 'atLeast' ? result.target.amount : null
}

interface FoodContributionProps {
  food: Food
  grams: number
  assessment: MealAssessment
  onToggle?: (open: boolean) => void
  onPress?: () => void
  pressed?: boolean
}

export function FoodContribution({
  food,
  grams,
  assessment,
  onToggle,
  onPress,
  pressed,
}: FoodContributionProps) {
  const amounts = foodAmounts(food, grams)
  const rows = NUTRIENT_KEYS.flatMap((nutrient) => {
    const amount = amounts[nutrient]
    if (amount === null || Number(amount.toPrecision(3)) === 0) return []
    const reference = mealReference(nutrient, assessment)
    return [{ nutrient, amount, share: reference ? (amount / reference) * 100 : null }]
  })
  return (
    <InfoTip
      label={`Apports de ${food.name} pour ${formatDecimal(grams)} g`}
      title="Survoler pour voir sa part sur l'étiquette, cliquer pour la garder affichée"
      onToggle={onToggle}
      onPress={onPress}
      pressed={pressed}
    >
      <b>Apports de {formatDecimal(grams)} g</b>
      <p class="hint">Le pourcentage est la part du repère du repas.</p>
      {rows.length === 0 ? (
        <p class="hint">Aucun apport pour cette quantité.</p>
      ) : (
        <ul class="contribution-list">
          {rows.map(({ nutrient, amount, share }) => (
            <li key={nutrient}>
              <span>{NUTRIENTS[nutrient].label}</span>
              <span>
                {formatNumber(amount)} {NUTRIENTS[nutrient].unit}
              </span>
              <span class="contribution-share">{share !== null && `${Math.round(share)} %`}</span>
            </li>
          ))}
        </ul>
      )}
    </InfoTip>
  )
}
