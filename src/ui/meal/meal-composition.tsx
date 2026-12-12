import { foodById } from '../../domain/catalog'
import { portionLabel } from '../../domain/food'
import { draftAssessment, draftItems, removeItem, setItemGrams } from '../../state/store'
import { NumberField } from '../components/number-field'
import { FoodContribution } from './food-contribution'

export function MealComposition() {
  const items = draftItems.value
  return (
    <section class="card composition">
      <h2>Composition du repas</h2>
      {items.length === 0 && (
        <p class="muted">Aucun aliment. Recherchez et ajoutez-en ci-dessus.</p>
      )}
      {items.map((item, index) => {
        const food = foodById(item.foodId)
        if (!food) return null
        return (
          <div key={index} class="list-row">
            <div class="list-row-header">
              <span class="list-row-title">
                <b>{food.name}</b>
                <FoodContribution food={food} grams={item.grams} assessment={draftAssessment.value} />
              </span>
              <button
                type="button"
                class="icon-button"
                aria-label={`Retirer ${food.name}`}
                onClick={() => removeItem(index)}
              >
                ✕
              </button>
            </div>
            <div class="chip-list">
              {food.portions.map((portion) => (
                <button
                  key={portion.grams}
                  type="button"
                  class="chip"
                  aria-pressed={portion.grams === item.grams}
                  onClick={() => setItemGrams(index, portion.grams)}
                >
                  {portionLabel(portion)}
                </button>
              ))}
              <span class="quantity">
                <NumberField
                  class="grams-field"
                  aria-label={`Quantité de ${food.name} en grammes`}
                  min={0}
                  step={0.5}
                  value={item.grams}
                  normalize={(grams) => Math.max(0, grams || 0)}
                  onChange={(grams) => setItemGrams(index, grams)}
                />
                g
              </span>
            </div>
          </div>
        )
      })}
    </section>
  )
}
