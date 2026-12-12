import { useState } from 'preact/hooks'
import { FOOD_TABLE } from '../../data/foods.generated'
import { searchFoods } from '../../domain/catalog'
import type { Food } from '../../domain/food'
import { NUTRIENTS, NUTRIENT_KEYS } from '../../domain/nutrients'
import { SOURCES } from '../../domain/sources'
import { formatOptionalNumber } from '../../format'
import { routeHref } from '../../state/router'
import { CategorySelect } from '../components/category-select'
import { FoodSourceNote, SOURCE_KIND_LABELS } from './food-source-note'

function FoodDetails({ food }: { food: Food }) {
  return (
    <details class="food-details">
      <summary>
        {food.name}{' '}
        <small>
          {food.category}
          {food.source.kind !== 'ciqual' && ` · ${SOURCE_KIND_LABELS[food.source.kind]}`}
        </small>
      </summary>
      <p class="hint">
        <FoodSourceNote food={food} />
      </p>
      <table>
        <tbody>
          {NUTRIENT_KEYS.map((key) => {
            const value = food.per100g[key]
            const qualifier = food.qualifiers[key]
            return (
              <tr key={key}>
                <th scope="row">{NUTRIENTS[key].label}</th>
                <td>
                  {qualifier === 'belowLimit' && '< '}
                  {formatOptionalNumber(value)}
                  {value !== null && ` ${NUTRIENTS[key].unit}`}
                  {qualifier === 'traces' && <small> (traces)</small>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </details>
  )
}

export function FoodsView() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const foods = searchFoods(query, category)
  return (
    <section class="card">
      <div class="toolbar">
        <input
          type="search"
          placeholder="Rechercher un aliment…"
          aria-label="Rechercher un aliment"
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
        <CategorySelect value={category} onChange={setCategory} />
      </div>
      <p class="hint">
        Valeurs pour 100 g, extraites, sauf mention contraire sur la fiche de l'aliment, de la{' '}
        <a href={SOURCES.ciqual2025.url} target="_blank" rel="noreferrer">
          table Ciqual {FOOD_TABLE.version.slice(0, 4)}
        </a>{' '}
        de l'Anses. « n.d. » : valeur absente de la source ; « &lt; x » : sous le seuil de quantification. Les règles de conversion sont décrites
        dans <a href={routeHref('methode')}>Méthode et sources</a>.
      </p>
      <p class="muted">
        {foods.length === 0 ? 'Aucun résultat' : `${foods.length} aliment${foods.length > 1 ? 's' : ''}`}
      </p>
      {foods.map((food) => (
        <FoodDetails key={food.id} food={food} />
      ))}
    </section>
  )
}
