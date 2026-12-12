import { describe, expect, it } from 'vitest'
import { scaleTarget } from './target'

describe('scaleTarget', () => {
  it('scales every bound', () => {
    expect(scaleTarget({ kind: 'atLeast', amount: 10 }, 0.5)).toEqual({ kind: 'atLeast', amount: 5 })
    expect(scaleTarget({ kind: 'atMost', amount: 5 }, 0.5)).toEqual({ kind: 'atMost', amount: 2.5 })
    expect(scaleTarget({ kind: 'between', min: 10, max: 20 }, 2)).toEqual({
      kind: 'between',
      min: 20,
      max: 40,
    })
  })
})
