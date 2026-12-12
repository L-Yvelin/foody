import { useState } from 'preact/hooks'
import { CategorySelect } from '../components/category-select'
import { searchFoods } from '../../domain/catalog'
import { addFood } from '../../state/store'

const UNFILTERED_RESULTS = 10
const FILTERED_RESULTS = 40

export function FoodPicker() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const matches = searchFoods(query, category)
  const isFiltered = query.trim() !== '' || category !== ''
  const results = matches.slice(0, isFiltered ? FILTERED_RESULTS : UNFILTERED_RESULTS)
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
      <div class="chip-list">
        {results.length === 0 && <span class="muted">Aucun résultat</span>}
        {results.map((food) => (
          <button key={food.id} type="button" class="chip chip-add" onClick={() => addFood(food.id)}>
            {food.name}
          </button>
        ))}
      </div>
      {matches.length > results.length && (
        <p class="hint">
          {results.length} aliments affichés sur {matches.length} :{' '}
          {isFiltered ? 'précisez la recherche.' : 'tapez un nom ou choisissez une catégorie.'}
        </p>
      )}
    </section>
  )
}
