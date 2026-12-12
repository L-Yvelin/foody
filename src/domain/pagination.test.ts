import { describe, expect, it } from 'vitest'
import { paginate } from './pagination'

const LETTERS = ['a', 'b', 'c', 'd', 'e']

describe('paginate', () => {
  it('slices the requested page and reports its bounds', () => {
    expect(paginate(LETTERS, 1, 2)).toEqual({ items: ['c', 'd'], index: 1, count: 3, first: 3, last: 4 })
  })

  it('keeps a shorter last page', () => {
    expect(paginate(LETTERS, 2, 2)).toEqual({ items: ['e'], index: 2, count: 3, first: 5, last: 5 })
  })

  it('clamps an index outside the range', () => {
    expect(paginate(LETTERS, 9, 2).index).toBe(2)
    expect(paginate(LETTERS, -1, 2).index).toBe(0)
  })

  it('returns one empty page for an empty list', () => {
    expect(paginate([], 0, 2)).toEqual({ items: [], index: 0, count: 1, first: 0, last: 0 })
  })
})
