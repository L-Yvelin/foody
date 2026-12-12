import { describe, expect, it } from 'vitest'
import type { MealItem } from './meal'
import { assessMeal } from './scoring'
import { DEFAULT_SETTINGS } from './settings'
import { roundedGrams, suggestImprovements, type Suggestion } from './suggestions'

const whiteRice: MealItem[] = [{ foodId: 'riz-blanc-sec', grams: 100 }]
const saltyRice: MealItem[] = [
  { foodId: 'riz-complet-cuit', grams: 250 },
  { foodId: 'sel-non-iode', grams: 6 },
]
const WIDE = { groups: 100, perGroup: 100 }

function applied(items: readonly MealItem[], suggestion: Suggestion): MealItem[] {
  return suggestion.itemIndex === null
    ? [...items, { foodId: suggestion.food.id, grams: suggestion.grams }]
    : items.map((item, index) =>
        index === suggestion.itemIndex ? { ...item, grams: suggestion.grams } : item,
      )
}

describe('suggestImprovements', () => {
  it('suggests nothing for an empty meal', () => {
    expect(suggestImprovements([], DEFAULT_SETTINGS)).toEqual([])
  })

  it('returns at most the requested groups and suggestions, best gain first', () => {
    const groups = suggestImprovements(whiteRice, DEFAULT_SETTINGS, { groups: 2, perGroup: 2 })
    expect(groups).toHaveLength(2)
    for (const group of groups) {
      expect(group.suggestions.length).toBeGreaterThan(0)
      expect(group.suggestions.length).toBeLessThanOrEqual(2)
      const gains = group.suggestions.map((suggestion) => suggestion.gain)
      expect(gains).toEqual([...gains].sort((a, b) => b - a))
    }
    const leaders = groups.map((group) => group.suggestions[0]?.gain ?? 0)
    expect(leaders).toEqual([...leaders].sort((a, b) => b - a))
  })

  it('files each suggestion under the reference it improves the most', () => {
    for (const group of suggestImprovements(whiteRice, DEFAULT_SETTINGS, WIDE)) {
      for (const suggestion of group.suggestions) {
        expect(suggestion.improves[0]).toBe(group.nutrient)
      }
    }
  })

  it('reports the gain really obtained by applying each suggestion', () => {
    const current = assessMeal(saltyRice, DEFAULT_SETTINGS).score
    const suggestions = suggestImprovements(saltyRice, DEFAULT_SETTINGS).flatMap(
      (group) => group.suggestions,
    )
    expect(suggestions.length).toBeGreaterThan(0)
    for (const suggestion of suggestions) {
      const improved = assessMeal(applied(saltyRice, suggestion), DEFAULT_SETTINGS).score
      expect(suggestion.gain).toBeCloseTo(improved - current)
      expect(suggestion.gain).toBeGreaterThan(0)
    }
  })

  it('proposes to reduce an ingredient that exceeds a ceiling', () => {
    const salt = suggestImprovements(saltyRice, DEFAULT_SETTINGS, WIDE).find(
      (group) => group.nutrient === 'salt',
    )
    expect(salt?.issue).toBe('high')
    const reduction = salt?.suggestions.find((suggestion) => suggestion.kind === 'adjust')
    expect(reduction?.food.id).toBe('sel-non-iode')
    expect(reduction?.grams).toBeLessThan(6)
    expect(reduction?.energyKcal).toBeLessThanOrEqual(0)
  })

  it('never proposes to add a food already in the meal', () => {
    const added = suggestImprovements(whiteRice, DEFAULT_SETTINGS, WIDE)
      .flatMap((group) => group.suggestions)
      .filter((suggestion) => suggestion.kind === 'add')
    expect(added.map((suggestion) => suggestion.food.id)).not.toContain('riz-blanc-sec')
  })

  it('lists each suggestion once and one added food per category within a group', () => {
    const groups = suggestImprovements(whiteRice, DEFAULT_SETTINGS, WIDE)
    const keys = groups.flatMap((group) =>
      group.suggestions.map((suggestion) => `${suggestion.kind}:${suggestion.food.id}`),
    )
    expect(new Set(keys).size).toBe(keys.length)
    for (const group of groups) {
      const categories = group.suggestions
        .filter((suggestion) => suggestion.kind === 'add')
        .map((suggestion) => suggestion.food.category)
      expect(new Set(categories).size).toBe(categories.length)
    }
  })

  it('picks, for an added food, the portion that gains the most', () => {
    const [group] = suggestImprovements(whiteRice, DEFAULT_SETTINGS)
    const addition = group?.suggestions.find((suggestion) => suggestion.kind === 'add')
    expect(addition).toBeDefined()
    if (!addition) return
    const current = assessMeal(whiteRice, DEFAULT_SETTINGS).score
    const gains = addition.food.portions.map(
      ({ grams }) =>
        assessMeal([...whiteRice, { foodId: addition.food.id, grams }], DEFAULT_SETTINGS).score -
        current,
    )
    expect(addition.gain).toBeCloseTo(Math.max(...gains))
  })
})

describe('roundedGrams', () => {
  it('rounds to a quantity that is easy to weigh', () => {
    expect(roundedGrams(187.5)).toBe(190)
    expect(roundedGrams(37.5)).toBe(40)
    expect(roundedGrams(7.5)).toBe(8)
    expect(roundedGrams(1.25)).toBe(1.5)
  })
})
