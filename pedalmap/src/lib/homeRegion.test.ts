import { describe, expect, it } from 'vitest'
import { DEFAULT_HOME, homeCenter } from './homeRegion'

describe('homeCenter', () => {
  it('centers on the device time zone region', () => {
    expect(homeCenter('America/Mexico_City').lat).toBeCloseTo(19.43, 1)
    expect(homeCenter('Europe/Lisbon').lng).toBeCloseTo(-9.14, 1)
    expect(homeCenter('Europe/Andorra').lat).toBeCloseTo(42.51, 1)
  })

  it('falls back to Madrid for unknown or missing zones', () => {
    expect(homeCenter('Asia/Tokyo')).toEqual(DEFAULT_HOME)
    expect(homeCenter(null)).toEqual(DEFAULT_HOME)
  })
})
