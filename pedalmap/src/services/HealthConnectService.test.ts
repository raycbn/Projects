import { describe, expect, it } from 'vitest'
import { sourceAppLabel, toTrack } from './HealthConnectService'

describe('HealthConnectService helpers', () => {
  it('maps known source apps and falls back to Health Connect', () => {
    expect(sourceAppLabel('com.sec.android.app.shealth')).toBe('Samsung Health')
    expect(sourceAppLabel('com.example.unknown')).toBe('Health Connect')
  })

  it('converts route points and drops invalid ones', () => {
    const track = toTrack([
      { lat: 40.4, lng: -3.7, ele: 650, time: '2026-12-01T09:00:00Z' },
      { lat: Number.NaN, lng: -3.7, time: '2026-12-01T09:00:05Z' },
      { lat: 40.401, lng: -3.701, time: '2026-12-01T09:00:10Z' },
    ])
    expect(track).toHaveLength(2)
    expect(track[0]).toEqual({ position: { lat: 40.4, lng: -3.7 }, elevationMeters: 650, recordedAt: '2026-12-01T09:00:00Z' })
    expect(track[1].elevationMeters).toBeUndefined()
  })
})
