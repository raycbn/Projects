import { describe, expect, it } from 'vitest'
import { chainWays, distanceToBboxKm, summarizeRelations } from './osmCycleRoutes'

describe('osmCycleRoutes', () => {
  it('chains ways in any orientation into one line', () => {
    const line = chainWays([
      [[0, 0], [1, 0]],
      [[2, 0], [1, 0]],
      [[-1, 0], [0, 0]],
    ])
    expect(line).toEqual([[-1, 0], [0, 0], [1, 0], [2, 0]])
  })

  it('measures distance to a bbox (0 inside)', () => {
    expect(distanceToBboxKm(40.45, -3.7, [40.4, -3.8, 40.5, -3.6])).toBe(0)
    expect(distanceToBboxKm(40.6, -3.7, [40.4, -3.8, 40.5, -3.6])).toBeGreaterThan(10)
  })

  it('summarizes named relations, nearest and most important first', () => {
    const rows = summarizeRelations(
      [
        { type: 'relation', id: 1, tags: { name: 'Anillo local', network: 'lcn', route: 'bicycle' }, bounds: { minlat: 40.4, minlon: -3.8, maxlat: 40.5, maxlon: -3.6 } },
        { type: 'relation', id: 2, tags: { name: 'EuroVelo 1', network: 'icn', route: 'bicycle', distance: '120' }, bounds: { minlat: 40.4, minlon: -3.8, maxlat: 40.5, maxlon: -3.6 } },
        { type: 'relation', id: 3, tags: { route: 'bicycle' } },
        { type: 'relation', id: 4, tags: { name: 'BTT lejana', route: 'mtb' }, bounds: { minlat: 41, minlon: -3.8, maxlat: 41.1, maxlon: -3.6 } },
      ],
      40.45,
      -3.7,
    )
    expect(rows.map((r) => r.id)).toEqual([2, 1, 4])
    expect(rows[0]).toMatchObject({ network: 'icn', distanceKm: 120, awayKm: 0, kind: 'bicycle' })
    expect(rows[2].kind).toBe('mtb')
  })
})
