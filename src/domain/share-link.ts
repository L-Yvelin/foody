import { FOODS } from '../data/foods.generated'
import { foodById } from './catalog'
import { itemCourse, type MealItem } from './meal'

const FORMAT_VERSION = 1
const GRAM_PRECISION = 10
const MAXIMUM_ITEMS = 60
const MAXIMUM_NAME_LENGTH = 80
const VARINT_PAYLOAD_BITS = 7
const VARINT_CONTINUATION = 0x80
const VARINT_PAYLOAD_MASK = 0x7f
const MAXIMUM_VARINT_BYTES = 5
const CODE_BYTES = 3
const BYTE_VALUES = 256

export const SHARE_PARAMETER = 'r'

export interface SharedMeal {
  name: string
  items: MealItem[]
}

export interface ReceivedMeal extends SharedMeal {
  unknownCount: number
}

const FOOD_ID_BY_CODE = new Map(FOODS.map((food) => [food.code, food.id]))

function pushVarint(bytes: number[], value: number): void {
  let rest = value
  while (rest > VARINT_PAYLOAD_MASK) {
    bytes.push((rest & VARINT_PAYLOAD_MASK) | VARINT_CONTINUATION)
    rest = Math.floor(rest / 2 ** VARINT_PAYLOAD_BITS)
  }
  bytes.push(rest)
}

function toBase64Url(bytes: readonly number[]): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array | null {
  try {
    const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
    return Uint8Array.from(binary, (character) => character.charCodeAt(0))
  } catch {
    return null
  }
}

export function encodeSharedMeal({ name, items }: SharedMeal): string {
  const title = new TextEncoder().encode(name.trim().slice(0, MAXIMUM_NAME_LENGTH))
  const bytes = [FORMAT_VERSION]
  pushVarint(bytes, title.length)
  bytes.push(...title)
  for (const item of items.slice(0, MAXIMUM_ITEMS)) {
    const food = foodById(item.foodId)
    const tenths = Math.round(item.grams * GRAM_PRECISION)
    if (!food || tenths <= 0) continue
    for (let index = CODE_BYTES - 1; index >= 0; index--) {
      bytes.push(Math.floor(food.code / BYTE_VALUES ** index) % BYTE_VALUES)
    }
    pushVarint(bytes, tenths * 2 + (itemCourse(item) === 'dessert' ? 1 : 0))
  }
  return toBase64Url(bytes)
}

class Reader {
  private position = 0

  constructor(private readonly bytes: Uint8Array) {}

  get isAtEnd(): boolean {
    return this.position >= this.bytes.length
  }

  byte(): number | null {
    return this.bytes[this.position++] ?? null
  }

  code(): number | null {
    let value = 0
    for (let index = 0; index < CODE_BYTES; index++) {
      const byte = this.byte()
      if (byte === null) return null
      value = value * BYTE_VALUES + byte
    }
    return value
  }

  varint(): number | null {
    let value = 0
    for (let index = 0; index < MAXIMUM_VARINT_BYTES; index++) {
      const byte = this.byte()
      if (byte === null) return null
      value += (byte & VARINT_PAYLOAD_MASK) * 2 ** (VARINT_PAYLOAD_BITS * index)
      if ((byte & VARINT_CONTINUATION) === 0) return value
    }
    return null
  }

  text(length: number): string | null {
    const end = this.position + length
    if (end > this.bytes.length) return null
    const text = new TextDecoder().decode(this.bytes.subarray(this.position, end))
    this.position = end
    return text
  }
}

export function decodeSharedMeal(token: string): ReceivedMeal | null {
  const bytes = fromBase64Url(token)
  if (!bytes) return null
  const reader = new Reader(bytes)
  if (reader.byte() !== FORMAT_VERSION) return null
  const nameLength = reader.varint()
  const name = nameLength === null ? null : reader.text(nameLength)
  if (name === null) return null
  const items: MealItem[] = []
  let unknownCount = 0
  while (!reader.isAtEnd && items.length < MAXIMUM_ITEMS) {
    const code = reader.code()
    const quantity = reader.varint()
    if (code === null || quantity === null) break
    const foodId = FOOD_ID_BY_CODE.get(code)
    const grams = Math.floor(quantity / 2) / GRAM_PRECISION
    if (grams <= 0) continue
    if (!foodId) {
      unknownCount += 1
      continue
    }
    items.push(quantity % 2 === 1 ? { foodId, grams, course: 'dessert' } : { foodId, grams })
  }
  if (items.length === 0) return null
  return { name: name.trim().slice(0, MAXIMUM_NAME_LENGTH), items, unknownCount }
}
