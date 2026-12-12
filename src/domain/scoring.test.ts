import { describe, expect, it } from 'vitest'
import type { MealItem } from './meal'
import type { NutrientKey } from './nutrients'
import { adequacyRatio, assessMeal, moderationRatio, scoreTone } from './scoring'
import { DEFAULT_SETTINGS, type Settings } from './settings'

const whiteRice: MealItem[] = [{ foodId: 'riz-blanc-sec', grams: 100 }]
const NOTHING_COVERED: Settings = { ...DEFAULT_SETTINGS, coveredNutrients: [] }

const resultFor = (items: MealItem[], settings: Settings, nutrient: NutrientKey) => {
  const result = assessMeal(items, settings).nutrients.find((entry) => entry.nutrient === nutrient)
  if (!result) throw new Error(`no result for ${nutrient}`)
  return result
}

const mean = (values: (number | null)[]) => {
  const present = values.filter((value) => value !== null)
  return present.reduce((sum, value) => sum + value, 0) / present.length
}

describe('adequacyRatio', () => {
  it('grows linearly up to the reference and caps at 1', () => {
    expect(adequacyRatio(5, 20)).toBe(0.25)
    expect(adequacyRatio(40, 20)).toBe(1)
  })
})

describe('moderationRatio', () => {
  it('is full under the ceiling and falls to 0 at twice the ceiling', () => {
    expect(moderationRatio(10, 10)).toBe(1)
    expect(moderationRatio(15, 10)).toBe(0.5)
    expect(moderationRatio(30, 10)).toBe(0)
  })
})

describe('assessMeal', () => {
  it('scores an empty meal at 0 although nothing is in excess', () => {
    const assessment = assessMeal([], DEFAULT_SETTINGS)
    expect(assessment.adequacy).toBe(0)
    expect(assessment.moderation).toBe(1)
    expect(assessment.score).toBe(0)
  })

  it('sums nutrients by weight', () => {
    const { totals } = assessMeal([{ foodId: 'riz-blanc-sec', grams: 50 }], DEFAULT_SETTINGS)
    expect(totals.energy).toBe(175)
    expect(totals.protein).toBeCloseTo(3.69)
  })

  it('divides daily references by the meal divisor, whatever the meal contains', () => {
    const settings = { ...DEFAULT_SETTINGS, mealDivisor: 4 }
    expect(resultFor(whiteRice, settings, 'fiber').target).toEqual({ kind: 'atLeast', amount: 6.25 })
    expect(resultFor([], settings, 'fiber').target).toEqual({ kind: 'atLeast', amount: 6.25 })
    expect(resultFor(whiteRice, settings, 'salt').target).toEqual({ kind: 'atMost', amount: 1.25 })
    expect(resultFor(whiteRice, settings, 'energy').target).toEqual({
      kind: 'between',
      min: 425,
      max: 575,
    })
  })

  it('rates a reference to reach by intake over reference', () => {
    const fiber = resultFor(whiteRice, DEFAULT_SETTINGS, 'fiber')
    expect(fiber.adequacy).toBeCloseTo(1.53 / 12.5)
    expect(fiber.moderation).toBeNull()
  })

  it('rates a range on both sides', () => {
    const carbs = resultFor(whiteRice, DEFAULT_SETTINGS, 'carbs')
    const share = ((77.5 * 4) / 350) * 100
    expect(carbs.actual).toBeCloseTo(share)
    expect(carbs.adequacy).toBe(1)
    expect(carbs.moderation).toBeCloseTo(1 - (share - 60) / 60)
    const energy = resultFor(whiteRice, DEFAULT_SETTINGS, 'energy')
    expect(energy.adequacy).toBeCloseTo(350 / 850)
    expect(energy.moderation).toBe(1)
  })

  it('penalises an oversized meal through moderation', () => {
    const settings = { ...DEFAULT_SETTINGS, mealDivisor: 10 }
    const energy = resultFor(whiteRice, settings, 'energy')
    expect(energy.adequacy).toBe(1)
    expect(energy.moderation).toBeCloseTo(1 - (350 - 230) / 230)
  })

  it('caps saturated fat at 10 % of the energy of the meal', () => {
    const coconutMilk = [{ foodId: 'lait-de-coco', grams: 100 }]
    const saturatedFat = resultFor(coconutMilk, DEFAULT_SETTINGS, 'saturatedFat')
    expect(saturatedFat.target).toEqual({ kind: 'atMost', amount: 10 })
    expect(saturatedFat.moderation).toBe(0)
    expect(resultFor(whiteRice, DEFAULT_SETTINGS, 'saturatedFat').moderation).toBe(1)
  })

  it('multiplies the mean adequacy by the mean moderation', () => {
    const assessment = assessMeal(whiteRice, NOTHING_COVERED)
    expect(assessment.adequacy).toBeCloseTo(mean(assessment.nutrients.map((n) => n.adequacy)))
    expect(assessment.moderation).toBeCloseTo(mean(assessment.nutrients.map((n) => n.moderation)))
    expect(assessment.score).toBeCloseTo(assessment.adequacy * assessment.moderation * 100)
    expect(assessment.nutrients.filter((n) => n.adequacy !== null)).toHaveLength(21)
    expect(assessment.nutrients.filter((n) => n.moderation !== null)).toHaveLength(5)
  })

  it('treats vitamin B12 as covered by a supplement unless the setting is cleared', () => {
    expect(DEFAULT_SETTINGS.coveredNutrients).toEqual(['vitaminB12'])
    expect(resultFor(whiteRice, DEFAULT_SETTINGS, 'vitaminB12').coveredElsewhere).toBe(true)
    expect(resultFor(whiteRice, DEFAULT_SETTINGS, 'vitaminD').coveredElsewhere).toBe(false)
  })

  it('leaves a nutrient covered elsewhere out of the score', () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, coveredNutrients: ['vitaminB12', 'epaDha'] }
    const uncovered = assessMeal(whiteRice, NOTHING_COVERED)
    const covered = assessMeal(whiteRice, settings)
    expect(resultFor(whiteRice, NOTHING_COVERED, 'vitaminB12').adequacy).toBe(0)
    expect(resultFor(whiteRice, settings, 'vitaminB12')).toMatchObject({
      coveredElsewhere: true,
      adequacy: null,
    })
    expect(covered.nutrients.filter((n) => n.adequacy !== null)).toHaveLength(19)
    expect(covered.adequacy).toBeGreaterThan(uncovered.adequacy)
  })

  it('counts a value below the quantification limit as 0 to reach and as the limit to stay under', () => {
    const carrots = [{ foodId: 'carottes', grams: 100 }]
    expect(resultFor(carrots, DEFAULT_SETTINGS, 'epaDha').actual).toBe(0)
    expect(resultFor(carrots, DEFAULT_SETTINGS, 'iron').actual).toBe(0)
    expect(resultFor(carrots, DEFAULT_SETTINGS, 'saturatedFat').actual).toBeCloseTo(
      ((0.15 * 9) / 30.2) * 100,
    )
  })

  it('counts a missing value as zero and reports which food lacks it', () => {
    const meal = [...whiteRice, { foodId: 'graines-de-chia', grams: 20 }]
    const vitaminK = resultFor(meal, DEFAULT_SETTINGS, 'vitaminK1')
    expect(vitaminK.missingFoodIds).toEqual(['graines-de-chia'])
    expect(vitaminK.actual).toBeCloseTo(0.1)
    expect(resultFor(meal, DEFAULT_SETTINGS, 'magnesium').missingFoodIds).toEqual([])
    expect(assessMeal(meal, DEFAULT_SETTINGS).missing.sugars).toEqual(['graines-de-chia'])
  })

  it('does not report missing values of a food under 2 % of the meal weight', () => {
    const pinchOfSalt = { foodId: 'sel-iode', grams: 1 }
    expect(assessMeal([pinchOfSalt], DEFAULT_SETTINGS).missing.zinc).toEqual(['sel-iode'])
    expect(assessMeal([...whiteRice, pinchOfSalt], DEFAULT_SETTINGS).missing.zinc).toBeUndefined()
  })
})

describe('scoreTone', () => {
  it('maps percentages to tones', () => {
    expect(scoreTone(80)).toBe('good')
    expect(scoreTone(79)).toBe('fair')
    expect(scoreTone(59)).toBe('poor')
  })
})
