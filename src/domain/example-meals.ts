import type { MealItem, SavedMeal } from './meal'

interface ExampleMeal {
  id: string
  name: string
  items: MealItem[]
}

const EXAMPLE_ID_PREFIX = 'exemple-'

export const EXAMPLE_MEALS: readonly ExampleMeal[] = [
  {
    id: `${EXAMPLE_ID_PREFIX}bolognaise-vegetale`,
    name: 'Pâtes complètes à la bolognaise végétale',
    items: [
      { foodId: 'pates-completes-cuites', grams: 230 },
      { foodId: 'proteines-de-soja-texturees-rehydratees', grams: 150 },
      { foodId: 'lentilles-vertes-cuites', grams: 90 },
      { foodId: 'tomates-concassees', grams: 300 },
      { foodId: 'champignons', grams: 150 },
      { foodId: 'carottes', grams: 100 },
      { foodId: 'oignon', grams: 80 },
      { foodId: 'concentre-de-tomate', grams: 30 },
      { foodId: 'huile-de-colza', grams: 10 },
      { foodId: 'huile-d-olive', grams: 5 },
      { foodId: 'levure-de-biere', grams: 15 },
      { foodId: 'basilic-frais', grams: 10 },
      { foodId: 'ail', grams: 5 },
      { foodId: 'herbes-de-provence', grams: 2 },
      { foodId: 'sel-iode', grams: 1.5 },
    ],
  },
  {
    id: `${EXAMPLE_ID_PREFIX}buddha-bowl`,
    name: 'Buddha bowl quinoa, tofu et patate douce',
    items: [
      { foodId: 'quinoa-cuit', grams: 200 },
      { foodId: 'patate-douce-cuite', grams: 250 },
      { foodId: 'pois-chiches-cuits-conserve', grams: 150 },
      { foodId: 'tofu-nature', grams: 130 },
      { foodId: 'epinards-crus', grams: 80 },
      { foodId: 'chou-rouge-cru', grams: 60 },
      { foodId: 'carottes', grams: 30 },
      { foodId: 'avocat', grams: 30 },
      { foodId: 'tahin', grams: 15 },
      { foodId: 'graines-de-courge', grams: 10 },
      { foodId: 'jus-de-citron', grams: 20 },
      { foodId: 'sel-iode', grams: 1 },
    ],
  },
  {
    id: `${EXAMPLE_ID_PREFIX}curry-pois-chiches`,
    name: 'Curry de pois chiches aux épinards, riz complet',
    items: [
      { foodId: 'pois-chiches-cuits-conserve', grams: 210 },
      { foodId: 'riz-complet-cuit', grams: 220 },
      { foodId: 'epinards-cuits', grams: 200 },
      { foodId: 'tomates-concassees', grams: 150 },
      { foodId: 'poivron-rouge', grams: 100 },
      { foodId: 'oignon', grams: 80 },
      { foodId: 'lait-de-coco', grams: 40 },
      { foodId: 'noix-de-cajou', grams: 30 },
      { foodId: 'huile-de-colza', grams: 5 },
      { foodId: 'ail', grams: 5 },
      { foodId: 'gingembre-frais', grams: 5 },
      { foodId: 'curry-poudre', grams: 4 },
      { foodId: 'sel-iode', grams: 1 },
    ],
  },
]

export function isExampleMeal(meal: Pick<SavedMeal, 'id'>): boolean {
  return meal.id.startsWith(EXAMPLE_ID_PREFIX)
}

export function exampleMeals(savedAt: Date): SavedMeal[] {
  return EXAMPLE_MEALS.map((meal) => ({
    id: meal.id,
    name: meal.name,
    savedAt: savedAt.toISOString(),
    items: meal.items.map((item) => ({ ...item })),
  }))
}
