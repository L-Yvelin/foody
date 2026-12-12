export interface Page<T> {
  items: T[]
  index: number
  count: number
  first: number
  last: number
}

export function paginate<T>(items: readonly T[], requestedIndex: number, size: number): Page<T> {
  const count = Math.max(1, Math.ceil(items.length / size))
  const index = Math.min(Math.max(0, Math.trunc(requestedIndex) || 0), count - 1)
  const start = index * size
  const pageItems = items.slice(start, start + size)
  return {
    items: pageItems,
    index,
    count,
    first: pageItems.length === 0 ? 0 : start + 1,
    last: start + pageItems.length,
  }
}
