import { describe, expect, it } from 'vitest'
import { CLIMBS, climbBySlug } from '../src/content/climbs'
import {
  bestTopCandidate,
  brouterUrl,
  buildClimbProfile,
  catalogHash,
  overpassTopQuery,
  verifyClimbProfile,
} from './climb-profiles-lib'

const climb = climbBySlug('puerto-de-navacerrada')!

/** Línea recta de la salida a la cima subiendo de forma regular. */
function fakeCoords(n = 120, fromEle = 1190, toEle = 1858): number[][] {
  return Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1)
    return [
      climb.start.lng + (climb.top.lng - climb.start.lng) * f,
      climb.start.lat + (climb.top.lat - climb.start.lat) * f,
      fromEle + (toEle - fromEle) * f,
    ]
  })
}

describe('S15 · perfiles de puertos', () => {
  it('construye el perfil cada ~100 m con desnivel y cota', () => {
    const file = buildClimbProfile(fakeCoords(), climb, { source: 'test', generatedAt: '2026-12-23' })
    expect(file.slug).toBe('puerto-de-navacerrada')
    expect(file.profile[0]).toEqual([0, 1190])
    expect(file.profile.at(-1)?.[1]).toBe(1858)
    expect(file.gainMeters).toBeGreaterThan(660)
    expect(file.gainMeters).toBeLessThan(670)
    expect(file.topElevationMeters).toBe(1858)
    for (let i = 1; i < file.profile.length - 1; i += 1) {
      expect(file.profile[i][0] - file.profile[i - 1][0]).toBeGreaterThanOrEqual(100)
    }
  })

  it('rechaza trazados vacíos', () => {
    expect(() => buildClimbProfile([[1, 2]], climb, { source: 't', generatedAt: 'x' })).toThrow()
  })

  it('valida contra las cifras de referencia', () => {
    const good = { distanceMeters: 11_800, gainMeters: 690, topElevationMeters: 1850, end: climb.top }
    expect(verifyClimbProfile(good, climb)).toEqual([])
    const bad = { distanceMeters: 30_000, gainMeters: 200, topElevationMeters: 1500, end: { lat: 40.9, lng: -4.0 } }
    const errors = verifyClimbProfile(bad, climb)
    expect(errors).toHaveLength(4)
    expect(errors.join(' ')).toMatch(/longitud.*desnivel.*cota.*cima/)
  })

  it('URL de BRouter con salida, puntos intermedios y cima', () => {
    expect(brouterUrl(climb)).toContain('lonlats=-4.0578,40.7408|-4.00358,40.78891&profile=fastbike')
    const withVia = { ...climb, via: [{ lat: 40.76, lng: -4.03 }] }
    expect(brouterUrl(withVia)).toContain('|-4.03,40.76|')
  })

  it('la huella del catálogo cambia si se mueve una cima', () => {
    const h = catalogHash(CLIMBS)
    expect(h).toMatch(/^[0-9a-f]{16}$/)
    const moved = CLIMBS.map((x, i) => (i === 0 ? { ...x, top: { lat: x.top.lat + 0.01, lng: x.top.lng } } : x))
    expect(catalogHash(moved)).not.toBe(h)
  })

  it('Overpass: consulta con el nombre y elige el puerto más cercano', () => {
    expect(overpassTopQuery(climb)).toContain('["mountain_pass"="yes"]["name"~"Navacerrada",i]')
    const best = bestTopCandidate(climb, [
      { lat: 40.79, lon: -4.0, tags: { name: 'Navacerrada', place: 'village' } },
      { lat: 40.7889, lon: -4.0036, tags: { name: 'Puerto de Navacerrada', mountain_pass: 'yes', ele: '1858' } },
    ])
    expect(best?.tags?.mountain_pass).toBe('yes')
    expect(best?.distanceMeters).toBeLessThan(50)
    expect(bestTopCandidate(climb, [])).toBeNull()
  })
})

describe('S15 · verificación de la salida en OSM', () => {
  it('busca el pueblo por su nombre exacto, sin el paréntesis', async () => {
    const { overpassStartQuery } = await import('./climb-profiles-lib')
    const q = overpassStartQuery(climbBySlug('alto-de-l-angliru')!)
    expect(q).toContain('["place"]["name"~"^La Vega$",i]')
    expect(q).toContain('around:4000,43.2271,-5.8873')
  })
})
