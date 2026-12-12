const FNV_OFFSET_BASIS = 0x811c9dc5
const FNV_PRIME = 0x01000193
const CODE_BITS = 24
const CODE_MASK = 2 ** CODE_BITS - 1

export function shareCode(foodId) {
  let hash = FNV_OFFSET_BASIS
  for (let index = 0; index < foodId.length; index++) {
    hash = Math.imul(hash ^ foodId.charCodeAt(index), FNV_PRIME) >>> 0
  }
  return ((hash >>> CODE_BITS) ^ (hash & CODE_MASK)) >>> 0
}
