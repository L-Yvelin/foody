import { describe, expect, it } from 'vitest'
import { FOODS } from '../data/foods.generated'
import { decodeSharedMeal, encodeSharedMeal } from './share-link'

const MEAL = {
  name: 'Curry & riz du soir',
  items: [
    { foodId: 'riz-complet-cuit', grams: 220 },
    { foodId: 'sel-iode', grams: 1.5 },
    { foodId: 'banane', grams: 120, course: 'dessert' as const },
  ],
}

describe('shared meal link', () => {
  it('restores the name, the quantities and the dessert', () => {
    expect(decodeSharedMeal(encodeSharedMeal(MEAL))).toEqual(MEAL)
  })

  it('uses only characters that survive in a pasted link', () => {
    expect(encodeSharedMeal(MEAL)).toMatch(/^[A-Za-z0-9\-._~%=&]+$/)
  })

  it('leaves the name out when there is none and skips empty quantities', () => {
    const encoded = encodeSharedMeal({ name: ' ', items: [...MEAL.items, { foodId: 'tofu-nature', grams: 0 }] })
    expect(encoded).toBe('m=riz-complet-cuit_220~sel-iode_1.5~banane_120d')
  })

  it('drops unknown foods and malformed items', () => {
    expect(decodeSharedMeal('m=inconnu_100~riz-complet-cuit_abc~banane_80')).toEqual({
      name: '',
      items: [{ foodId: 'banane', grams: 80 }],
    })
  })

  it('returns nothing when no known food is left', () => {
    expect(decodeSharedMeal('')).toBeNull()
    expect(decodeSharedMeal('m=inconnu_100')).toBeNull()
  })

  it('can rely on food ids free of its separators', () => {
    expect(FOODS.filter((food) => /[_~]/.test(food.id))).toEqual([])
  })
})
