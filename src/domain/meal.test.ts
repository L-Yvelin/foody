import { describe, expect, it } from 'vitest'
import {
  hasDessert,
  itemCourse,
  itemShares,
  mostUsedFoodIds,
  usageOfItems,
  withFoodUse,
} from './meal'

describe('food usage', () => {
  it('counts one use per selection', () => {
    expect(withFoodUse(withFoodUse({ riz: 2 }, 'riz'), 'tofu')).toEqual({ riz: 3, tofu: 1 })
  })

  it('counts the foods of a list of items', () => {
    const items = ['riz', 'tofu', 'riz'].map((foodId) => ({ foodId, grams: 100 }))
    expect(usageOfItems(items)).toEqual({ riz: 2, tofu: 1 })
  })

  it('ranks the most selected foods first', () => {
    expect(mostUsedFoodIds({ riz: 1, tofu: 5, sel: 3 })).toEqual(['tofu', 'sel', 'riz'])
    expect(mostUsedFoodIds({})).toEqual([])
  })
})

describe('itemShares', () => {
  const items = [
    { foodId: 'riz-complet-cuit', grams: 300 },
    { foodId: 'riz-complet-cuit', grams: 100 },
    { foodId: 'sel-iode', grams: 1 },
  ]

  it('gives the part of each nutrient total that one item brings', () => {
    expect(itemShares(items, 0).energy).toBeCloseTo(0.75)
    expect(itemShares(items, 1).energy).toBeCloseTo(0.25)
    expect(itemShares(items, 2).energy).toBe(0)
  })

  it('is zero for a nutrient absent from the meal and for an unknown item', () => {
    expect(itemShares([{ foodId: 'sel-iode', grams: 1 }], 0).energy).toBe(0)
    expect(itemShares(items, 9).energy).toBe(0)
  })
})

describe('courses', () => {
  it('treats an item without a course as part of the main dish', () => {
    expect(itemCourse({ foodId: 'riz', grams: 100 })).toBe('main')
    expect(hasDessert([{ foodId: 'riz', grams: 100 }])).toBe(false)
  })

  it('detects a dessert', () => {
    expect(hasDessert([{ foodId: 'banane', grams: 100, course: 'dessert' }])).toBe(true)
  })
})
