import { describe, expect, it } from 'vitest'
import { ownsPaidPremium, reverseTrialDaysLeft } from './reverseTrial'

const NOW = Date.parse('2026-12-11T10:00:00Z')

describe('S12 · prueba inversa (web)', () => {
  it('cuenta los días que quedan hacia arriba', () => {
    expect(reverseTrialDaysLeft('2026-12-25T10:00:00.000Z', NOW)).toBe(14)
    expect(reverseTrialDaysLeft('2026-12-11T11:00:00.000Z', NOW)).toBe(1)
  })

  it('0 sin prueba, caducada o con fecha inválida', () => {
    expect(reverseTrialDaysLeft(null, NOW)).toBe(0)
    expect(reverseTrialDaysLeft('2026-12-01T00:00:00.000Z', NOW)).toBe(0)
    expect(reverseTrialDaysLeft('mañana', NOW)).toBe(0)
  })

  it('durante la prueba se puede contratar; con Premium pagado, no', () => {
    expect(ownsPaidPremium(true, '2026-12-25T10:00:00.000Z', NOW)).toBe(false)
    expect(ownsPaidPremium(true, null, NOW)).toBe(true)
    expect(ownsPaidPremium(false, null, NOW)).toBe(false)
  })
})
