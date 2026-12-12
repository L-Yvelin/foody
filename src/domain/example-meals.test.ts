import { describe, expect, it } from 'vitest'
import { foodById } from './catalog'
import { EXAMPLE_MEALS, exampleMeals, isExampleMeal } from './example-meals'
import { ENERGY_TOLERANCE } from './goals'
import { assessMeal, mealEnergyTarget, scoreTone } from './scoring'
import { DEFAULT_SETTINGS } from './settings'

describe('example meals', () => {
  it('only use foods of the catalog, once each', () => {
    for (const meal of EXAMPLE_MEALS) {
      const ids = meal.items.map((item) => item.foodId)
      expect(ids.filter((id) => !foodById(id))).toEqual([])
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('score well with the default settings, at the energy of a meal', () => {
    const target = mealEnergyTarget(DEFAULT_SETTINGS)
    for (const meal of EXAMPLE_MEALS) {
      const assessment = assessMeal(meal.items, DEFAULT_SETTINGS)
      expect(scoreTone(assessment.score), meal.name).toBe('good')
      expect(assessment.moderation, meal.name).toBeGreaterThan(0.99)
      expect(Math.abs(assessment.totals.energy / target - 1), meal.name).toBeLessThan(ENERGY_TOLERANCE)
    }
  })

  it('become saved meals that are recognised as examples', () => {
    const saved = exampleMeals(new Date('2026-12-12T12:00:00.000Z'))
    expect(saved).toHaveLength(EXAMPLE_MEALS.length)
    expect(saved.every(isExampleMeal)).toBe(true)
    expect(saved[0]?.savedAt).toBe('2026-12-12T12:00:00.000Z')
    expect(isExampleMeal({ id: crypto.randomUUID() })).toBe(false)
  })
})
