const NAMESPACE = 'foody'

export type StoreKey = 'settings' | 'draft' | 'meals' | 'setup' | 'theme' | 'usage'

const storageKey = (key: StoreKey): string => `${NAMESPACE}.${key}`

export function readStored(key: StoreKey): unknown {
  try {
    const raw = localStorage.getItem(storageKey(key))
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

export function writeStored(key: StoreKey, value: unknown): void {
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(value))
  } catch {
    return
  }
}
