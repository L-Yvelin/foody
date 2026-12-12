import { FOODS } from '../data/foods.generated'
import { itemCourse, type MealItem } from './meal'

const ITEM_SEPARATOR = '~'
const DESSERT_MARK = 'd'
const CODE_LENGTH = 4
const CODE_RADIX = 36
const ITEM_PATTERN = /^([0-9a-z]{4})(\d+(?:\.\d+)?)(d?)$/
const MAXIMUM_ITEMS = 60
const MAXIMUM_NAME_LENGTH = 80
const FNV_OFFSET_BASIS = 0x811c9dc5
const FNV_PRIME = 0x01000193

export interface SharedMeal {
  name: string
  items: MealItem[]
}

export function foodCode(foodId: string): string {
  let hash = FNV_OFFSET_BASIS
  for (let index = 0; index < foodId.length; index++) {
    hash = Math.imul(hash ^ foodId.charCodeAt(index), FNV_PRIME) >>> 0
  }
  return (hash % CODE_RADIX ** CODE_LENGTH).toString(CODE_RADIX).padStart(CODE_LENGTH, '0')
}

const FOOD_ID_BY_CODE = new Map(FOODS.map((food) => [foodCode(food.id), food.id]))

export function encodeSharedMeal({ name, items }: SharedMeal): string {
  const meal = items
    .filter((item) => item.grams > 0)
    .map(
      (item) =>
        `${foodCode(item.foodId)}${item.grams}${itemCourse(item) === 'dessert' ? DESSERT_MARK : ''}`,
    )
    .join(ITEM_SEPARATOR)
  const title = name.trim()
  return title ? `n=${encodeURIComponent(title)}&m=${meal}` : `m=${meal}`
}

function decodeItem(text: string): MealItem | null {
  const [, code, grams, dessert] = ITEM_PATTERN.exec(text) ?? []
  const foodId = code && FOOD_ID_BY_CODE.get(code)
  if (!foodId || !grams) return null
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
