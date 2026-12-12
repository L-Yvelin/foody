import { describe, expect, it } from 'vitest'
import { usualPortion } from './food'
import { assessMeal } from './scoring'
import { DEFAULT_SETTINGS } from './settings'
import { suggestAdditions } from './suggestions'

const whiteRice = [{ foodId: 'riz-blanc-sec', grams: 100 }]

describe('suggestAdditions', () => {
  it('suggests nothing for an empty meal', () => {
    expect(suggestAdditions([], DEFAULT_SETTINGS)).toEqual([])
  })

  it('returns at most the requested number, best gain first', () => {
    const suggestions = suggestAdditions(whiteRice, DEFAULT_SETTINGS, 3)
    expect(suggestions).toHaveLength(3)
    const gains = suggestions.map((suggestion) => suggestion.gain)
    expect(gains).toEqual([...gains].sort((a, b) => b - a))
  })

  it('keeps the best food of each category, so that variants do not fill the list', () => {
    const categories = suggestAdditions(whiteRice, DEFAULT_SETTINGS, 100).map(
      (suggestion) => suggestion.food.category,
    )
    expect(categories.length).toBeGreaterThan(3)
    expect(new Set(categories).size).toBe(categories.length)
  })

  it('never suggests a food already in the meal', () => {
    const suggestions = suggestAdditions(whiteRice, DEFAULT_SETTINGS, 100)
    expect(suggestions.map((suggestion) => suggestion.food.id)).not.toContain('riz-blanc-sec')
  })

  it('reports the gain obtained by adding the usual portion', () => {
    const [best] = suggestAdditions(whiteRice, DEFAULT_SETTINGS)
    expect(best).toBeDefined()
    if (!best) return
    expect(best.portion).toBe(usualPortion(best.food))
    const improved = assessMeal(
      [...whiteRice, { foodId: best.food.id, grams: best.portion.grams }],
      DEFAULT_SETTINGS,
    )
    expect(best.gain).toBeCloseTo(improved.score - assessMeal(whiteRice, DEFAULT_SETTINGS).score)
    expect(best.gain).toBeGreaterThan(0)
  })
})
