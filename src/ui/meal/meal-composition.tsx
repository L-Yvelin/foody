import { foodById } from '../../domain/catalog'
import { portionLabel } from '../../domain/food'
import { COURSES, hasDessert, itemCourse, type Course, type MealItem } from '../../domain/meal'
import { formatNumber } from '../../format'
import {
  draftAssessment,
  draftItems,
  hoveredItemIndex,
  pinnedItemIndex,
  removeItem,
  setItemCourse,
  setItemGrams,
  togglePinnedItem,
} from '../../state/store'
import { NumberField } from '../components/number-field'
import { FoodContribution } from './food-contribution'

const SIDE_BY_SIDE_LAYOUT = '(min-width: 901px)'

function ItemRow({ item, index }: { item: MealItem; index: number }) {
  const food = foodById(item.foodId)
  if (!food) return null
  const isDessert = itemCourse(item) === 'dessert'
  return (
    <div class="list-row">
      <div class="list-row-header">
        <span class="list-row-title">
          <b>{food.name}</b>
          <FoodContribution
            food={food}
            grams={item.grams}
            assessment={draftAssessment.value}
            pressed={pinnedItemIndex.value === index}
            onPress={() => {
              if (matchMedia(SIDE_BY_SIDE_LAYOUT).matches) togglePinnedItem(index)
            }}
            onToggle={(open) => {
              hoveredItemIndex.value = open ? index : null
            }}
          />
        </span>
        <span class="list-row-actions">
          <button
            type="button"
            class="course-toggle"
            aria-pressed={isDessert}
            title={isDessert ? 'Remettre dans le plat' : 'Compter comme dessert'}
            onClick={() => setItemCourse(index, isDessert ? 'main' : 'dessert')}
          >
            dessert
          </button>
          <button
            type="button"
            class="icon-button"
            aria-label={`Retirer ${food.name}`}
            onClick={() => removeItem(index)}
          >
            ✕
          </button>
        </span>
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
}

function courseEnergyKcal(items: readonly MealItem[]): number {
  return items.reduce(
    (sum, item) => sum + ((foodById(item.foodId)?.per100g.energy ?? 0) * item.grams) / 100,
    0,
  )
}

function CourseGroup({ course, items }: { course: Course; items: readonly MealItem[] }) {
  const own = items.filter((item) => itemCourse(item) === course)
  return (
    <>
      <h3 class="course-title">
        {COURSES[course]}
        <small>{own.length === 0 ? 'vide' : `${formatNumber(courseEnergyKcal(own))} kcal`}</small>
      </h3>
      {items.map((item, index) =>
        itemCourse(item) === course ? <ItemRow key={index} item={item} index={index} /> : null,
      )}
    </>
  )
}

export function MealComposition() {
  const items = draftItems.value
  return (
    <section class="card composition">
      <h2>Composition du repas</h2>
      {items.length === 0 && (
        <p class="muted">Aucun aliment. Recherchez et ajoutez-en ci-dessus.</p>
      )}
      {hasDessert(items) ? (
        <>
          <CourseGroup course="main" items={items} />
          <CourseGroup course="dessert" items={items} />
          <p class="hint">Le score porte sur le repas entier, dessert compris.</p>
        </>
      ) : (
        items.map((item, index) => <ItemRow key={index} item={item} index={index} />)
      )}
    </section>
  )
}
