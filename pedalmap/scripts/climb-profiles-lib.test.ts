import { describe, expect, it } from 'vitest'
import { CLIMBS, climbBySlug } from '../src/content/climbs'
import {
  brouterUrl,
  buildClimbProfile,
  catalogHash,
  nearestHit,
  nominatimUrl,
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

  it('Nominatim: búsqueda acotada y resultado más cercano', () => {
    const url = nominatimUrl('Puerto de Navacerrada', climb.top)
    expect(url).toContain('q=Puerto+de+Navacerrada')
    expect(url).toContain('countrycodes=es')
    expect(url).toContain('bounded=1')
    const best = nearestHit(climb.top, [
      { lat: '40.79', lon: '-4.0', name: 'Navacerrada' },
      { lat: '40.7889', lon: '-4.0036', name: 'Puerto de Navacerrada', extratags: { ele: '1858' } },
    ])
    expect(best?.name).toBe('Puerto de Navacerrada')
    expect(best?.distanceMeters).toBeLessThan(50)
    expect(nearestHit(climb.top, [])).toBeNull()
  })

  it('el desnivel ignora dientes de sierra de menos de 10 m', () => {
    const saw = fakeCoords().map((c, i) => [c[0], c[1], c[2] + (i % 2 ? 4 : 0)])
    const file = buildClimbProfile(saw, climb, { source: 't', generatedAt: 'x' })
    expect(file.gainMeters).toBeLessThan(700)
  })
})

