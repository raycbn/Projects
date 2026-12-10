import { describe, expect, it } from 'vitest'
import type { Activity } from '@/domain/types'
import { monthKm, rankClub } from './clubRace'

const a = (day: number, km: number, extra: Partial<Activity> = {}) =>
  ({
    id: String(day + km),
    userId: 'x',
    status: 'finished',
    startedAt: new Date(2026, 11, day, 9).toISOString(),
    stats: { distanceMeters: km * 1000 },
    ...extra,
  }) as unknown as Activity

describe('clubRace', () => {
  const now = new Date(2026, 11, 10, 12)
  it('de los demás solo cuenta lo público y nunca Strava', () => {
    const acts = [a(2, 40, { isPublic: true }), a(3, 50, { isPublic: true, source: 'strava' }), a(4, 30), a(1, 20, { isPublic: true, startedAt: new Date(2026, 10, 30).toISOString() })]
    expect(monthKm(acts, now, true)).toBe(40)
    expect(monthKm(acts, now, false)).toBe(120)
  })
  it('ordena y calcula la distancia al primero', () => {
    const r = rankClub([
      { uid: 'm', name: 'Marta', km: 214, me: false },
      { uid: 'yo', name: 'Tú', km: 142, me: true },
      { uid: 'j', name: 'Javi', km: 131, me: false },
    ])
    expect(r.position).toBe(2)
    expect(r.gapKm).toBe(72)
    expect(r.riders[0].name).toBe('Marta')
  })
})
