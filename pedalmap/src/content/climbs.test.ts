import { describe, expect, it } from 'vitest'
import {
  CLIMBS,
  OSM_VERIFIED_TOPS,
  averageGrade,
  climbBySlug,
  climbFuelContext,
  climbMeta,
  climbProvince,
  fmtNumber,
  nearbyClimbs,
  profileToElevationPoints,
} from '@/content/climbs'
import { haversineMeters } from '@/lib/stats'

const inSpain = (lat: number, lng: number) =>
  (lat > 35.9 && lat < 43.9 && lng > -9.5 && lng < 4.4) || (lat > 27.5 && lat < 29.5 && lng > -18.3 && lng < -13.3)

describe('S15 · catálogo de puertos', () => {
  it('tiene 30 puertos con slug único y provincia existente', () => {
    expect(CLIMBS).toHaveLength(30)
    expect(new Set(CLIMBS.map((x) => x.slug)).size).toBe(30)
    for (const climb of CLIMBS) {
      expect(climb.slug).toMatch(/^[a-z0-9-]+$/)
      expect(climbProvince(climb), climb.slug).toBeTruthy()
    }
  })

  it('coordenadas, cifras y pendiente media plausibles', () => {
    for (const climb of CLIMBS) {
      expect(inSpain(climb.start.lat, climb.start.lng), climb.slug).toBe(true)
      expect(inSpain(climb.top.lat, climb.top.lng), climb.slug).toBe(true)
      // La cima no puede estar más lejos en línea recta que la longitud de la subida.
      const straightKm = haversineMeters(climb.start, climb.top) / 1000
      expect(straightKm, climb.slug).toBeGreaterThan(0.5)
      expect(straightKm, climb.slug).toBeLessThan(climb.lengthKm)
      expect(averageGrade(climb), climb.slug).toBeGreaterThan(2)
      expect(averageGrade(climb), climb.slug).toBeLessThan(14)
      expect(climb.topM, climb.slug).toBeGreaterThan(climb.gainM * 0.4)
      expect(climb.osmName.length).toBeGreaterThan(2)
    }
  })

  it('las cimas contrastadas con OSM son puertos del catálogo', () => {
    expect(OSM_VERIFIED_TOPS.size).toBeGreaterThanOrEqual(20)
    for (const slug of OSM_VERIFIED_TOPS) expect(climbBySlug(slug), slug).toBeTruthy()
  })

  it('meta SEO como estimación y con JSON-LD', () => {
    const meta = climbMeta(climbBySlug('alto-de-l-angliru')!)
    expect(meta.path).toBe('/puertos/alto-de-l-angliru')
    expect(meta.title).toContain("Alto de l'Angliru")
    expect(meta.description).toMatch(/unos 12,5 km y 1\.266 m de desnivel al 10,1 %/)
    expect(meta.intro[2]).toMatch(/estimaciones/)
    expect(meta.jsonLd).toHaveLength(2)
  })

  it('contexto de Fuel con duración estimada y puertos vecinos de la comunidad', () => {
    expect(climbFuelContext({ lengthKm: 12.5, gainM: 1266 })).toEqual({
      sport: 'cycling',
      distanceKm: 12.5,
      durationMinutes: 127,
      elevationGainM: 1266,
    })
    expect(climbFuelContext({ lengthKm: 30, gainM: 300 }).durationMinutes).toBe(120)
    const near = nearbyClimbs(climbBySlug('puerto-de-navacerrada')!).map((x) => x.slug)
    expect(near).toContain('puerto-de-la-morcuera')
    expect(near).not.toContain('puerto-de-navacerrada')
    expect(near).not.toContain('alto-de-l-angliru')
  })

  it('formatea números y convierte el perfil', () => {
    expect(fmtNumber(1266)).toBe('1.266')
    expect(fmtNumber(12.5, 1)).toBe('12,5')
    expect(profileToElevationPoints({ profile: [[0, 300], [100, 312]] })).toEqual([
      { distanceMeters: 0, elevationMeters: 300 },
      { distanceMeters: 100, elevationMeters: 312 },
    ])
  })
})
