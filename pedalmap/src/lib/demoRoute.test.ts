import { describe, expect, it, vi } from 'vitest'
import { buildDemoRouteFile, demoRouteToDraft, DEMO_END, DEMO_START, loadDemoRoute } from './demoRoute'

/** Subida sintética de ~10 km de 1.190 m a 1.860 m (un punto cada ~50 m). */
function syntheticClimb(): number[][] {
  const coords: number[][] = []
  const n = 200
  for (let i = 0; i <= n; i += 1) {
    const t = i / n
    coords.push([
      DEMO_START.lng + (DEMO_END.lng - DEMO_START.lng) * t,
      DEMO_START.lat + (DEMO_END.lat - DEMO_START.lat) * t,
      1190 + 670 * t,
    ])
  }
  return coords
}

const options = { start: DEMO_START, end: DEMO_END, source: 'test', generatedAt: '2026-12-05' }

describe('ruta de demo (S05)', () => {
  it('compacta la geometría y saca un perfil cada ~100 m', () => {
    const file = buildDemoRouteFile(syntheticClimb(), options)
    expect(file.geometry.coordinates).toHaveLength(201)
    expect(file.geometry.coordinates[0]).toEqual([-4.0578, 40.7408])
    expect(file.elevationProfile.length).toBeGreaterThan(50)
    expect(file.elevationProfile.length).toBeLessThan(120)
    expect(file.elevationProfile[0]).toMatchObject({ distanceMeters: 0, elevationMeters: 1190 })
    expect(file.elevationProfile.at(-1)?.elevationMeters).toBe(1860)
  })

  it('rechaza una geometría sin elevación', () => {
    const flat = syntheticClimb().map(([lng, lat]) => [lng, lat])
    expect(() => buildDemoRouteFile(flat, options)).toThrow(/elevación/)
  })

  it('convierte el fichero en una ruta de solo lectura con estadísticas', () => {
    const draft = demoRouteToDraft(buildDemoRouteFile(syntheticClimb(), options))
    expect(draft).not.toBeNull()
    expect(draft?.title).toBe('Ruta de ejemplo: Cercedilla → Puerto de Navacerrada')
    expect(draft?.waypoints.map((w) => w.kind)).toEqual(['start', 'end'])
    expect(draft?.stats.distanceMeters).toBeGreaterThan(6000)
    expect(draft?.stats.elevationGainMeters).toBeGreaterThan(600)
    expect(draft?.stats.elevationGainMeters).toBeLessThanOrEqual(680)
    expect(draft?.stats.highestPointMeters).toBe(1860)
    expect(draft?.stats.estimatedDurationSeconds).toBeGreaterThan(0)
  })

  it('devuelve null con un JSON incompleto', () => {
    expect(demoRouteToDraft(null)).toBeNull()
    expect(demoRouteToDraft({ start: DEMO_START, end: DEMO_END })).toBeNull()
    expect(
      demoRouteToDraft({ start: DEMO_START, end: DEMO_END, geometry: { coordinates: [[0, 0], [1, 1]] }, elevationProfile: [] }),
    ).toBeNull()
  })

  it('carga el fichero estático sin llamar a ningún proveedor de routing', async () => {
    const file = buildDemoRouteFile(syntheticClimb(), options)
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(file), { status: 200 }))
    const draft = await loadDemoRoute(fetchMock as unknown as typeof fetch)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/data/demo-route.json')
    expect(draft?.geometry.coordinates).toHaveLength(201)
  })

  it('no lanza si el fichero no existe o la red falla', async () => {
    expect(await loadDemoRoute((async () => new Response('', { status: 404 })) as unknown as typeof fetch)).toBeNull()
    expect(await loadDemoRoute((async () => { throw new Error('offline') }) as unknown as typeof fetch)).toBeNull()
  })
})
