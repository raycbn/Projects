import { describe, expect, it } from 'vitest'
import { longestWaypointGapKm, MAX_WAYPOINT_GAP_KM } from '@/app/PlannerContext'
import type { Waypoint } from '@/domain/types'

const wp = (order: number, lat: number, lng: number): Waypoint =>
  ({ id: `w${order}`, kind: order === 0 ? 'start' : 'end', order, name: '', position: { lat, lng } }) as Waypoint

describe('longestWaypointGapKm', () => {
  it('detecta un inicio en Madrid con destino en São Paulo', () => {
    expect(longestWaypointGapKm([wp(0, 40.4168, -3.7038), wp(1, -23.5505, -46.6333)])).toBeGreaterThan(MAX_WAYPOINT_GAP_KM)
  })
  it('acepta una ruta normal dentro de Brasil', () => {
    expect(longestWaypointGapKm([wp(0, -23.5505, -46.6333), wp(1, -23.1857, -46.8978)])).toBeLessThan(MAX_WAYPOINT_GAP_KM)
  })
})
