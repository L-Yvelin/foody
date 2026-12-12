import { describe, expect, it } from 'vitest'
import { FOODS } from '../data/foods.generated'
import { EXAMPLE_MEALS } from './example-meals'
import { decodeSharedMeal, encodeSharedMeal } from './share-link'

const UNUSED_CODE = [0, 0, 1]

const MEAL = {
  name: 'Curry & riz du soir, épicé',
  items: [
    { foodId: 'riz-complet-cuit', grams: 220 },
    { foodId: 'sel-iode', grams: 1.5 },
    { foodId: 'banane', grams: 120, course: 'dessert' as const },
  ],
}

describe('shared meal link', () => {
  it('restores the name, the quantities and the dessert', () => {
    expect(decodeSharedMeal(encodeSharedMeal(MEAL))).toEqual({ ...MEAL, unknownCount: 0 })
  })

  it('restores every example meal', () => {
    for (const { name, items } of EXAMPLE_MEALS) {
      expect(decodeSharedMeal(encodeSharedMeal({ name, items }))).toEqual({ name, items, unknownCount: 0 })
    }
  })

  it('restores every food of the catalog', () => {
    for (const food of FOODS) {
      const items = [{ foodId: food.id, grams: 100 }]
      expect(decodeSharedMeal(encodeSharedMeal({ name: '', items }))?.items).toEqual(items)
    }
  })

  it('is a single unpadded base64url token', () => {
    expect(encodeSharedMeal(MEAL)).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('takes about seven characters for each food', () => {
    const [meal] = EXAMPLE_MEALS
    if (!meal) throw new Error('no example meal')
    expect(encodeSharedMeal({ name: '', items: meal.items }).length).toBeLessThan(meal.items.length * 7.5)
  })

  it('keeps a tenth of a gram and skips empty quantities', () => {
    const items = [
      { foodId: 'sel-iode', grams: 0.26 },
      { foodId: 'tofu-nature', grams: 0 },
    ]
    expect(decodeSharedMeal(encodeSharedMeal({ name: '', items }))?.items).toEqual([
      { foodId: 'sel-iode', grams: 0.3 },
    ])
  })

  it('skips and counts a food that the catalog no longer knows', () => {
    const unknownThenBanana = encodeSharedMeal({ name: '', items: [{ foodId: 'banane', grams: 80 }] })
    const bytes = [...atob(unknownThenBanana.replaceAll('-', '+').replaceAll('_', '/'))].map((character) =>
      character.charCodeAt(0),
    )
    const withUnknown = btoa(String.fromCharCode(...bytes.slice(0, 2), ...UNUSED_CODE, 0x10, ...bytes.slice(2)))
    expect(decodeSharedMeal(withUnknown)).toEqual({
      name: '',
      items: [{ foodId: 'banane', grams: 80 }],
      unknownCount: 1,
    })
  })

  it('rejects what is not a meal', () => {
    expect(decodeSharedMeal('')).toBeNull()
    expect(decodeSharedMeal('pas du base64 !')).toBeNull()
    expect(decodeSharedMeal('AAAA')).toBeNull()
    expect(decodeSharedMeal(encodeSharedMeal({ name: 'vide', items: [] }))).toBeNull()
  })

  it('relies on food codes that are unique and fit in three bytes', () => {
    const codes = FOODS.map((food) => food.code)
    expect(new Set(codes).size).toBe(FOODS.length)
    expect(codes.every((code) => Number.isInteger(code) && code >= 0 && code < 2 ** 24)).toBe(true)
    expect(codes).not.toContain(1)
  })
})
