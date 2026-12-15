import { useState } from 'preact/hooks'
import { FOOD_TABLE } from '../../data/foods.generated'
import { richestFirst, searchFoods } from '../../domain/catalog'
import type { Food } from '../../domain/food'
import { NUTRIENTS, NUTRIENT_KEYS, type NutrientKey } from '../../domain/nutrients'
import { paginate } from '../../domain/pagination'
import { SOURCES } from '../../domain/sources'
import { formatOptionalNumber } from '../../format'
import { routeHref } from '../../state/router'
import { CategorySelect } from '../components/category-select'
import { NutrientSelect } from '../components/nutrient-select'
import { FoodSourceNote, SOURCE_KIND_LABELS } from './food-source-note'

function FoodDetails({ food, rankedBy }: { food: Food; rankedBy: NutrientKey | null }) {
  const rankedValue = rankedBy && food.per100g[rankedBy]
  return (
    <details class="food-details">
      <summary>
        {food.name}{' '}
        <small>
          {food.category}
          {food.source.kind !== 'ciqual' && ` · ${SOURCE_KIND_LABELS[food.source.kind]}`}
        </small>
        {rankedBy && (
          <span class="food-amount">
            {formatOptionalNumber(rankedValue)}
            {rankedValue !== null && ` ${NUTRIENTS[rankedBy].unit}`}
          </span>
        )}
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

const FOODS_PER_PAGE = 24

export function FoodsView() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [pageIndex, setPageIndex] = useState(0)
  const [nutrient, setNutrient] = useState<NutrientKey | null>(null)
  const matches = searchFoods(query, category)
  const foods = nutrient ? richestFirst(matches, nutrient, 'per100g') : matches
  const page = paginate(foods, pageIndex, FOODS_PER_PAGE)
  const showPage = (index: number) => {
    setPageIndex(index)
    scrollTo(0, 0)
  }
  return (
    <section class="card card-wide">
      <h2>Aliments</h2>
      <div class="toolbar toolbar-narrow">
        <input
          type="search"
          placeholder="Rechercher un aliment…"
          aria-label="Rechercher un aliment"
          value={query}
          onInput={(event) => {
            setQuery(event.currentTarget.value)
            setPageIndex(0)
          }}
        />
        <CategorySelect
          value={category}
          onChange={(selected) => {
            setCategory(selected)
            setPageIndex(0)
          }}
        />
        <NutrientSelect
          value={nutrient}
          onChange={(selected) => {
            setNutrient(selected)
            setPageIndex(0)
          }}
        />
      </div>
      <p class="hint hint-narrow">
        Valeurs pour 100 g, extraites, sauf mention contraire sur la fiche de l'aliment, de la{' '}
        <a href={SOURCES.ciqual2025.url} target="_blank" rel="noreferrer">
          table Ciqual {FOOD_TABLE.version.slice(0, 4)}
        </a>{' '}
        de l'Anses. « n.d. » : valeur absente de la source ; « &lt; x » : sous le seuil de quantification. Les règles de conversion sont décrites
        dans <a href={routeHref('methode')}>Méthode et sources</a>. L'état entre parenthèses est celui dans lequel peser
        l'aliment : « sec » ou « cru » avant cuisson, « cuit » dans l'assiette.
      </p>
      <p class="muted">
        {foods.length === 0
          ? 'Aucun résultat'
          : `${foods.length} aliment${foods.length > 1 ? 's' : ''} · ${page.first} à ${page.last}${
              nutrient ? ` · du plus riche au moins riche en ${NUTRIENTS[nutrient].label.toLowerCase()}, pour 100 g` : ''
            }`}
      </p>
      <div class="food-grid">
        {page.items.map((food) => (
          <FoodDetails key={food.id} food={food} rankedBy={nutrient} />
        ))}
      </div>
      {page.count > 1 && (
        <nav class="pager" aria-label="Pages d'aliments">
          <button
            type="button"
            class="button button-ghost"
            disabled={page.index === 0}
            onClick={() => showPage(page.index - 1)}
          >
            Précédent
          </button>
          <span class="pager-status">
            Page {page.index + 1} sur {page.count}
          </span>
          <button
            type="button"
            class="button button-ghost"
            disabled={page.index === page.count - 1}
            onClick={() => showPage(page.index + 1)}
          >
            Suivant
          </button>
        </nav>
      )}
    </section>
  )
}
