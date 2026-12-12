import { describe, expect, it } from 'vitest'
import { foodById } from './catalog'
import { STARTER_FOOD_IDS, foodShortcuts } from './shortcuts'

const NOTHING = new Set<string>()

describe('foodShortcuts', () => {
  it('offers the starter foods to someone who has chosen nothing yet', () => {
    expect(foodShortcuts({}, NOTHING, 6)).toEqual({ foodIds: [...STARTER_FOOD_IDS], chosenCount: 0 })
  })

  it('puts the most chosen foods first and fills up with starters', () => {
    const { foodIds, chosenCount } = foodShortcuts({ banane: 1, 'tofu-nature': 4 }, NOTHING, 4)
    expect(foodIds).toEqual(['tofu-nature', 'banane', 'riz-complet-cuit', 'pates-blanches-cuites'])
    expect(chosenCount).toBe(2)
  })

  it('shows only chosen foods once there are enough of them', () => {
    const usage = { a: 6, b: 5, c: 4 }
    expect(foodShortcuts(usage, NOTHING, 3)).toEqual({ foodIds: ['a', 'b', 'c'], chosenCount: 3 })
  })

  it('leaves out the foods already in the meal', () => {
    const { foodIds } = foodShortcuts({ banane: 2 }, new Set(['banane', 'tofu-nature']), 6)
    expect(foodIds).not.toContain('banane')
    expect(foodIds).not.toContain('tofu-nature')
  })

  it('only names starter foods that exist in the catalog', () => {
    expect(STARTER_FOOD_IDS.filter((foodId) => !foodById(foodId))).toEqual([])
  })
})
