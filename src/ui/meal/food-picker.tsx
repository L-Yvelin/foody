import { useState } from 'preact/hooks'
import { CategorySelect } from '../components/category-select'
import { foodById, searchFoods } from '../../domain/catalog'
import type { Food } from '../../domain/food'
import { COURSES, type Course } from '../../domain/meal'
import { foodShortcuts } from '../../domain/shortcuts'
import { addFood, draftItems, foodUsage } from '../../state/store'

const FREQUENT_FOODS = 6
const SEARCH_RESULTS = 12

function shortcutsTitle(chosenCount: number, shownCount: number): string {
  if (chosenCount === 0) return 'Ingrédients courants'
  if (chosenCount === shownCount) return 'Vos aliments les plus choisis'
  return 'Vos aliments les plus choisis, puis des ingrédients courants'
}

export function FoodPicker() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [course, setCourse] = useState<Course>('main')
  const isFiltered = query.trim() !== '' || category !== ''
  const matches = isFiltered ? searchFoods(query, category) : []
  const shortcuts = foodShortcuts(
    foodUsage.value,
    new Set(draftItems.value.map((item) => item.foodId)),
    FREQUENT_FOODS,
  )
  const results: Food[] = isFiltered
    ? matches.slice(0, SEARCH_RESULTS)
    : shortcuts.foodIds.flatMap((foodId) => foodById(foodId) ?? [])
  return (
    <section class="card picker">
      <h2>Ajouter un aliment</h2>
      <div class="toolbar">
        <input
          type="search"
          placeholder="Rechercher…"
          aria-label="Rechercher un aliment"
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
        <CategorySelect value={category} onChange={setCategory} />
      </div>
      <div class="chip-list course-choice" role="group" aria-label="Ajouter au">
        <span class="hint">Ajouter au</span>
        {(Object.entries(COURSES) as [Course, string][]).map(([value, label]) => (
          <button
            key={value}
            type="button"
            class="chip"
            aria-pressed={value === course}
            onClick={() => setCourse(value)}
          >
            {label.toLowerCase()}
          </button>
        ))}
      </div>
      {!isFiltered && results.length > 0 && (
        <p class="hint">{shortcutsTitle(shortcuts.chosenCount, results.length)}</p>
      )}
      <div class="chip-list">
        {isFiltered && results.length === 0 && <span class="muted">Aucun résultat</span>}
        {results.map((food) => (
          <button
            key={food.id}
            type="button"
            class="chip chip-add"
            onClick={() => addFood(food.id, undefined, course)}
          >
            {food.name}
          </button>
        ))}
      </div>
      {isFiltered ? (
        matches.length > results.length && (
          <p class="hint">
            {results.length} aliments affichés sur {matches.length} : précisez la recherche.
          </p>
        )
      ) : (
        <p class="hint">Tapez un nom ou choisissez une catégorie pour chercher parmi tous les aliments.</p>
      )}
      {isFiltered && results.length > 0 && (
        <p class="hint">
          Entre parenthèses, l'état dans lequel peser l'aliment : « sec » ou « cru » avant
          cuisson, « cuit » dans l'assiette. Pour un aliment mangé cuit, préférez « cuit ».
        </p>
      )}
    </section>
  )
}
