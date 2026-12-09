import { describe, expect, it } from 'vitest'
import { toDateOrNull } from '@/lib/toDate'

describe('toDateOrNull', () => {
  it('reads Firestore and plain formats', () => {
    expect(toDateOrNull('2026-08-10T10:00:00.000Z')?.getUTCMonth()).toBe(7)
    expect(toDateOrNull({ seconds: 1786371600, nanoseconds: 0 })?.getUTCFullYear()).toBe(2026)
    expect(toDateOrNull({ toDate: () => new Date('2026-08-10') })?.getUTCDate()).toBe(10)
    expect(toDateOrNull(1786371600000)?.getUTCFullYear()).toBe(2026)
  })
  it('returns null for missing or invalid values', () => {
    expect(toDateOrNull(undefined)).toBeNull()
    expect(toDateOrNull('nope')).toBeNull()
    expect(toDateOrNull({})).toBeNull()
  })
})
