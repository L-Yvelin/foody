import { foodById } from './catalog'
import { itemCourse, type MealItem } from './meal'

const ITEM_SEPARATOR = '~'
const GRAMS_SEPARATOR = '_'
const DESSERT_MARK = 'd'
const ITEM_PATTERN = /^(.+)_(\d+(?:\.\d+)?)(d?)$/
const MAXIMUM_ITEMS = 60
const MAXIMUM_NAME_LENGTH = 80

export interface SharedMeal {
  name: string
  items: MealItem[]
}

export function encodeSharedMeal({ name, items }: SharedMeal): string {
  const meal = items
    .filter((item) => item.grams > 0)
    .map(
      (item) =>
        `${item.foodId}${GRAMS_SEPARATOR}${item.grams}${itemCourse(item) === 'dessert' ? DESSERT_MARK : ''}`,
    )
    .join(ITEM_SEPARATOR)
  const title = name.trim()
  return title ? `n=${encodeURIComponent(title)}&m=${meal}` : `m=${meal}`
}

function decodeItem(text: string): MealItem | null {
  const [, foodId, grams, dessert] = ITEM_PATTERN.exec(text) ?? []
  if (!foodId || !grams || !foodById(foodId)) return null
  const item = { foodId, grams: Number(grams) }
  return dessert ? { ...item, course: 'dessert' } : item
}

export function decodeSharedMeal(query: string): SharedMeal | null {
  const parameters = new URLSearchParams(query)
  const items = (parameters.get('m') ?? '')
    .split(ITEM_SEPARATOR)
    .slice(0, MAXIMUM_ITEMS)
    .map(decodeItem)
    .filter((item) => item !== null)
  if (items.length === 0) return null
  return { name: (parameters.get('n') ?? '').trim().slice(0, MAXIMUM_NAME_LENGTH), items }
}
