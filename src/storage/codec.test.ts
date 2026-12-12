import { describe, expect, it } from 'vitest'
import { parseFoodUsage, parseMealItems, parseSetupDone, parseTheme } from './codec'

describe('parseMealItems', () => {
  it('keeps the dessert course and drops any other course value', () => {
    expect(
      parseMealItems([
        { foodId: 'banane', grams: 120, course: 'dessert' },
        { foodId: 'riz-complet-cuit', grams: 200, course: 'entree' },
      ]),
    ).toEqual([
      { foodId: 'banane', grams: 120, course: 'dessert' },
      { foodId: 'riz-complet-cuit', grams: 200 },
    ])
  })
})

describe('parseFoodUsage', () => {
  it('keeps positive counts of known foods only', () => {
    expect(parseFoodUsage({ banane: 3, inconnu: 2, 'tofu-nature': 0, 'sel-iode': 1.5 })).toEqual({ banane: 3 })
    expect(parseFoodUsage('rien')).toEqual({})
  })
})

describe('parseTheme', () => {
  it('accepts a known theme and falls back to the system one', () => {
    expect(parseTheme('dark')).toBe('dark')
    expect(parseTheme('sepia')).toBe('system')
    expect(parseTheme(undefined)).toBe('system')
  })
})

describe('parseSetupDone', () => {
  it('asks a first-time visitor to go through the setup', () => {
    expect(parseSetupDone(undefined, undefined)).toBe(false)
  })

  it('does not ask someone who already had settings before the setup existed', () => {
    expect(parseSetupDone(undefined, { weightKg: 80 })).toBe(true)
  })

  it('keeps the stored answer once there is one', () => {
    expect(parseSetupDone(false, { weightKg: 80 })).toBe(false)
    expect(parseSetupDone(true, undefined)).toBe(true)
    expect(parseSetupDone('yes', undefined)).toBe(false)
  })
})
