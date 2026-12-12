import { describe, expect, it } from 'vitest'
import { hasDessert, itemCourse, itemShares, mostUsedFoodIds, type SavedMeal } from './meal'

function meal(...foodIds: string[]): SavedMeal {
  return { id: foodIds.join('-'), name: '', savedAt: '2026-01-01T00:00:00.000Z', items: foodIds.map((foodId) => ({ foodId, grams: 100 })) }
}

describe('mostUsedFoodIds', () => {
  it('ranks foods by the number of saved meals that use them', () => {
    expect(mostUsedFoodIds([meal('riz', 'tofu'), meal('tofu', 'sel'), meal('tofu', 'sel')])).toEqual(['tofu', 'sel', 'riz'])
  })

  it('returns nothing without saved meals', () => {
    expect(mostUsedFoodIds([])).toEqual([])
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
