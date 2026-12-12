import { describe, expect, it } from 'vitest'
import { FOODS } from '../data/foods.generated'
import { EXAMPLE_MEALS } from './example-meals'
import { decodeSharedMeal, encodeSharedMeal, foodCode } from './share-link'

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

  it('restores every example meal', () => {
    for (const { name, items } of EXAMPLE_MEALS) {
      expect(decodeSharedMeal(encodeSharedMeal({ name, items }))).toEqual({ name, items })
    }
  })

  it('uses only characters that survive in a pasted link', () => {
    expect(encodeSharedMeal(MEAL)).toMatch(/^[A-Za-z0-9\-._~%=&]+$/)
  })

  it('writes each food as a four-character code followed by its grams', () => {
    const encoded = encodeSharedMeal({ name: ' ', items: [...MEAL.items, { foodId: 'tofu-nature', grams: 0 }] })
    expect(encoded).toBe(
      `m=${foodCode('riz-complet-cuit')}220~${foodCode('sel-iode')}1.5~${foodCode('banane')}120d`,
    )
    expect(encoded.length).toBeLessThan(30)
  })

  it('drops unknown codes and malformed items', () => {
    expect(decodeSharedMeal(`m=zzzz100~${foodCode('riz-complet-cuit')}abc~${foodCode('banane')}80`)).toEqual({
      name: '',
      items: [{ foodId: 'banane', grams: 80 }],
    })
  })

  it('returns nothing when no known food is left', () => {
    expect(decodeSharedMeal('')).toBeNull()
    expect(decodeSharedMeal('m=zzzz100')).toBeNull()
  })

  it('gives every food of the catalog its own code', () => {
    const idsByCode = new Map<string, string[]>()
    for (const { id } of FOODS) idsByCode.set(foodCode(id), [...(idsByCode.get(foodCode(id)) ?? []), id])
    const clashes = [...idsByCode.values()].filter((ids) => ids.length > 1)
    expect(clashes).toEqual([])
  })
})
