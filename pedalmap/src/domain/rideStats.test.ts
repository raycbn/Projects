import { describe, expect, it } from 'vitest'
import type { Activity } from '@/domain/types'
import { computeRideStats, weekStart } from './rideStats'

const ride = (iso: string, km: number, gain = 0, status = 'finished'): Activity =>
  ({
    id: iso,
    userId: 'u',
    title: 'x',
    status,
    bikeType: 'road',
    startedAt: iso,
    track: [],
    stats: { distanceMeters: km * 1000, durationSeconds: 3600, elevationGainMeters: gain },
  }) as unknown as Activity

describe('rideStats', () => {
  const now = new Date(2026, 11, 9, 20, 0) // miércoles 9 dic 2026

  it('la semana empieza en lunes', () => {
    expect(weekStart(now).getDate()).toBe(7)
  })

  it('suma la semana, la racha, el nivel y el reto del mes', () => {
    const acts = [
      ride(new Date(2026, 11, 8, 9).toISOString(), 60, 800),
      ride(new Date(2026, 11, 2, 9).toISOString(), 40, 500),
      ride(new Date(2026, 10, 25, 9).toISOString(), 50, 300),
      ride(new Date(2026, 10, 10, 9).toISOString(), 30, 100),
      ride(new Date(2026, 11, 9, 8).toISOString(), 99, 0, 'recording'),
    ]
    const s = computeRideStats(acts, now, { weeklyGoalKm: 200 })
    expect(s.weekKm).toBe(60)
    expect(s.weekPct).toBeCloseTo(0.3)
    expect(s.streakWeeks).toBe(3)
    expect(s.totalKm).toBe(180)
    expect(s.level).toBe(2)
    expect(s.monthGainM).toBe(1300)
    expect(s.daysLeftInMonth).toBe(22)
    expect(s.weeksKm.at(-1)).toBe(60)
  })

  it('la semana actual sin salidas no rompe la racha', () => {
    const acts = [ride(new Date(2026, 11, 3, 9).toISOString(), 20), ride(new Date(2026, 10, 26, 9).toISOString(), 20)]
    expect(computeRideStats(acts, now).streakWeeks).toBe(2)
  })

  it('sin salidas todo queda a cero', () => {
    const s = computeRideStats([], now)
    expect(s.hasRides).toBe(false)
    expect(s.level).toBe(1)
    expect(s.weekGoalKm).toBe(100)
  })
})
