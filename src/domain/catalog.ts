import type { Food } from './food'
import { FOODS } from '../data/foods.generated'

const FOODS_BY_ID = new Map(FOODS.map((food) => [food.id, food]))

export function foodById(id: string): Food | undefined {
  return FOODS_BY_ID.get(id)
}

function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function searchFoods(query: string, category = ''): Food[] {
  const key = searchKey(query)
  return FOODS.filter(
    (food) => (!category || food.category === category) && searchKey(food.name).includes(key),
  )
}
