import { describe, expect, it } from 'vitest'
import { parseSetupDone } from './codec'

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
