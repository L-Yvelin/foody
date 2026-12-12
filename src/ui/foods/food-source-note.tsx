import { foodById } from '../../domain/catalog'
import { sourceUrl, type Food, type RecipeSource } from '../../domain/food'
import { formatNumber } from '../../format'

export const SOURCE_KIND_LABELS: Record<Food['source']['kind'], string> = {
  ciqual: 'table Ciqual',
  recipe: 'recette calculée',
  custom: 'hors Ciqual',
}

function recipeProportions(source: RecipeSource): string {
  const ingredients = source.ingredients
    .map(({ foodId, grams }) => `${formatNumber(grams)} g de ${foodById(foodId)?.name ?? foodId}`)
    .join(', ')
  return `${ingredients} pour ${formatNumber(source.yieldGrams)} g de produit fini`
}

export function FoodSourceNote({ food }: { food: Food }) {
  const { source } = food
  const link = (text: string) => (
    <a href={sourceUrl(source)} target="_blank" rel="noreferrer">
      {text}
    </a>
  )
  switch (source.kind) {
    case 'ciqual':
      return (
        <>
          Source : « {source.name} », code Ciqual {source.code} · {link('fiche officielle')}
        </>
      )
    case 'recipe':
      return (
        <>
          Valeurs calculées, pas mesurées : {recipeProportions(source)}, le reste étant de l'eau.
          Proportions de {link(source.label)}. Les pertes à la cuisson et au trempage ne sont pas
          comptées.
        </>
      )
    case 'custom':
      return <>Source hors Ciqual : {link(source.label)}</>
  }
}
