import { describe, expect, it } from 'vitest'
import { dailyGoals } from './goals'
import { DEFAULT_SETTINGS, type Settings } from './settings'

const targetsFor = (settings: Settings) =>
  Object.fromEntries(
    dailyGoals(settings).map((goal) => {
      const { target } = goal
      return [goal.nutrient, target.kind === 'between' ? [target.min, target.max] : target.amount]
    }),
  )

const referenceFor = (settings: Settings, nutrient: string) =>
  dailyGoals(settings).find((goal) => goal.nutrient === nutrient)?.reference

const man: Settings = {
  ...DEFAULT_SETTINGS,
  profile: 'man',
  weightKg: 70,
  phytateMgPerDay: 300,
  dailyEnergyKcal: 2250,
}

describe('dailyGoals', () => {
  it('uses the EFSA 2017 adult values for men, and WHO ceilings for salt and saturated fat', () => {
    expect(targetsFor(man)).toEqual({
      energy: [2250 * 0.85, 2250 * 1.15],
      protein: 0.83 * 70,
      carbs: [45, 60],
      fiber: 25,
      fat: [20, 35],
      saturatedFat: 10,
      linoleicAcid: 10,
      alphaLinolenicAcid: 1.25,
      epaDha: 250,
      salt: 5,
      calcium: 950,
      iron: 11,
      magnesium: 350,
      potassium: 3500,
      zinc: 9.4,
      iodine: 150,
      selenium: 70,
      vitaminA: 750,
      folate: 330,
      vitaminB12: 4,
      vitaminC: 110,
      vitaminD: 15,
      vitaminK1: 70,
    })
  })

  it('uses the EFSA 2017 adult values for premenopausal women', () => {
    expect(targetsFor({ ...man, profile: 'premenopausalWoman' })).toMatchObject({
      iron: 16,
      magnesium: 300,
      zinc: 7.5,
      vitaminA: 650,
      vitaminC: 95,
    })
  })

  it('gives postmenopausal women the iron reference of men', () => {
    const targets = targetsFor({ ...man, profile: 'postmenopausalWoman' })
    expect(targets).toMatchObject({ iron: 11, magnesium: 300, zinc: 7.5 })
  })

  it('raises the zinc reference with phytate intake', () => {
    const zinc = (profile: Settings['profile']) =>
      ([300, 600, 900, 1200] as const).map(
        (phytateMgPerDay) => targetsFor({ ...man, profile, phytateMgPerDay }).zinc,
      )
    expect(zinc('man')).toEqual([9.4, 11.7, 14, 16.3])
    expect(zinc('premenopausalWoman')).toEqual([7.5, 9.3, 11, 12.7])
  })

  it('cites a published source for every goal except the energy target', () => {
    for (const goal of dailyGoals(man)) {
      if (goal.nutrient === 'energy') {
        expect(goal.reference.kind).toBe('personal')
      } else {
        expect(goal.reference.source).toBeDefined()
      }
    }
  })

  it('attributes the protein target to its source', () => {
    expect(referenceFor(man, 'protein')).toMatchObject({
      kind: 'populationReferenceIntake',
      source: 'efsa2017',
    })
    for (const proteinPerKg of [1.4, 1.7, 2]) {
      expect(referenceFor({ ...man, proteinPerKg }, 'protein')).toMatchObject({
        kind: 'expertPosition',
        source: 'issn2017',
      })
    }
    for (const proteinPerKg of [1, 2.5]) {
      expect(referenceFor({ ...man, proteinPerKg }, 'protein')?.kind).toBe('personal')
    }
    expect(targetsFor({ ...man, proteinPerKg: 1.4 }).protein).toBeCloseTo(98)
  })
})
