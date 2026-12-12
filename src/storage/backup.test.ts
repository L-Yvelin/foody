import { describe, expect, it } from 'vitest'
import type { SavedMeal } from '../domain/meal'
import { DEFAULT_SETTINGS, type Settings } from '../domain/settings'
import { parseBackup, serializeBackup } from './backup'

const settings: Settings = {
  ...DEFAULT_SETTINGS,
  weightKg: 62,
  profile: 'premenopausalWoman',
  proteinPerKg: 1.4,
  phytateMgPerDay: 600,
  coveredNutrients: ['vitaminB12', 'vitaminD'],
}

const meals: SavedMeal[] = [
  {
    id: 'a',
    name: 'Dahl',
    savedAt: '2026-12-01T12:00:00.000Z',
    items: [{ foodId: 'lentilles-corail-seches', grams: 75 }],
  },
]

describe('parseBackup', () => {
  it('round-trips an export', () => {
    expect(parseBackup(serializeBackup(settings, meals), DEFAULT_SETTINGS)).toEqual({
      settings,
      meals,
    })
  })

  it('rejects anything that is not a backup of this app', () => {
    expect(parseBackup('not json', DEFAULT_SETTINGS)).toBeNull()
    expect(parseBackup('[]', DEFAULT_SETTINGS)).toBeNull()
    expect(parseBackup('{"other":1}', DEFAULT_SETTINGS)).toBeNull()
    expect(parseBackup('{"S":{"kg":62},"M":[]}', DEFAULT_SETTINGS)).toBeNull()
  })

  it('keeps current settings for fields missing from the file', () => {
    const backup = parseBackup('{"format":"foody","settings":{"weightKg":80}}', settings)
    expect(backup?.settings).toEqual({ ...settings, weightKg: 80 })
    expect(backup?.meals).toBeUndefined()
  })

  it('clamps or resets invalid settings', () => {
    const text = JSON.stringify({
      format: 'foody',
      settings: {
        weightKg: 9000,
        mealDivisor: -1,
        profile: 'robot',
        phytateMgPerDay: 450,
        coveredNutrients: ['zinc', 'caffeine', 'vitaminB12'],
      },
    })
    expect(parseBackup(text, DEFAULT_SETTINGS)?.settings).toMatchObject({
      weightKg: 200,
      mealDivisor: 1,
      profile: DEFAULT_SETTINGS.profile,
      phytateMgPerDay: DEFAULT_SETTINGS.phytateMgPerDay,
      coveredNutrients: ['vitaminB12', 'zinc'],
    })
  })

  it('drops malformed meals and unknown foods', () => {
    const text = JSON.stringify({
      format: 'foody',
      meals: [
        { id: 'x' },
        { ...meals[0], items: [...meals[0]!.items, { foodId: 'aliment-disparu', grams: 10 }] },
      ],
    })
    expect(parseBackup(text, DEFAULT_SETTINGS)?.meals).toEqual(meals)
  })
})
