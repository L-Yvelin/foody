import { describe, expect, it } from 'vitest'
import { assessMeal } from '../../domain/scoring'
import { DEFAULT_SETTINGS } from '../../domain/settings'
import { DEFAULT_SHARED_MEAL_NAME, mealShareText } from './share-text'

const ITEMS = [
  { foodId: 'riz-complet-cuit', grams: 220 },
  { foodId: 'sel-iode', grams: 1.5 },
  { foodId: 'tofu-nature', grams: 0 },
]

function shared(name: string): string[] {
  const assessment = assessMeal(ITEMS, DEFAULT_SETTINGS)
  return mealShareText({ name, items: ITEMS, assessment, siteUrl: 'https://example.test/' }).split('\n')
}

describe('mealShareText', () => {
  it('opens with the meal name and its rounded score', () => {
    const score = Math.round(assessMeal(ITEMS, DEFAULT_SETTINGS).score)
    expect(shared(' Riz du soir ')[0]).toBe(`Riz du soir : ${score}/100 sur Foody`)
  })

  it('falls back to a default name', () => {
    expect(shared('')[0]).toContain(DEFAULT_SHARED_MEAL_NAME)
  })

  it('lists each ingredient with its quantity and skips empty ones', () => {
    const lines = shared('')
    expect(lines).toContain('- Riz complet (cuit) : 220 g')
    expect(lines).toContain('- Sel iodé : 1,5 g')
    expect(lines.some((line) => line.includes('Tofu'))).toBe(false)
  })

  it('lists the dessert under its own heading', () => {
    const items = [...ITEMS, { foodId: 'banane', grams: 120, course: 'dessert' as const }]
    const assessment = assessMeal(items, DEFAULT_SETTINGS)
    const lines = mealShareText({ name: '', items, assessment, siteUrl: '' }).split('\n')
    expect(lines.indexOf('Plat :')).toBeLessThan(lines.indexOf('- Riz complet (cuit) : 220 g'))
    expect(lines.indexOf('Dessert :') + 1).toBe(lines.indexOf('- Banane : 120 g'))
  })

  it('ends with the site address', () => {
    expect(shared('').at(-1)).toBe('https://example.test/')
  })
})
