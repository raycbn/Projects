import { describe, expect, it } from 'vitest'
import { timeZoneForPoint } from './timeZones'

describe('timeZoneForPoint', () => {
  it.each([
    ['Madrid', 40.42, -3.7, 'Europe/Madrid'],
    ['Las Palmas', 28.1, -15.42, 'Atlantic/Canary'],
    ['Lisboa', 38.72, -9.14, 'Europe/Lisbon'],
    ['Vigo', 42.24, -8.72, 'Europe/Madrid'],
    ['Andorra la Vella', 42.51, 1.52, 'Europe/Andorra'],
    ['París', 48.86, 2.35, 'Europe/Paris'],
    ['Lyon', 45.76, 4.84, 'Europe/Paris'],
    ['CDMX', 19.43, -99.13, 'America/Mexico_City'],
    ['Cancún', 21.16, -86.85, 'America/Cancun'],
    ['Tijuana', 32.51, -117.04, 'America/Tijuana'],
    ['Bogotá', 4.71, -74.07, 'America/Bogota'],
    ['Caracas', 10.48, -66.9, 'America/Caracas'],
    ['Lima', -12.05, -77.04, 'America/Lima'],
    ['Quito', -0.18, -78.47, 'America/Guayaquil'],
    ['Santiago', -33.45, -70.67, 'America/Santiago'],
    ['Mendoza', -32.89, -68.84, 'America/Argentina/Buenos_Aires'],
    ['Buenos Aires', -34.6, -58.38, 'America/Argentina/Buenos_Aires'],
    ['Montevideo', -34.9, -56.16, 'America/Montevideo'],
    ['São Paulo', -23.55, -46.63, 'America/Sao_Paulo'],
  ])('%s', (_name, lat, lng, zone) => {
    expect(timeZoneForPoint(lat, lng)).toBe(zone)
  })

  it('falls back to a fixed offset by longitude, with the inverted Etc sign', () => {
    expect(timeZoneForPoint(35.68, 139.69)).toBe('Etc/GMT-9')
    expect(timeZoneForPoint(0, 0)).toBe('Etc/GMT')
  })

  it('only returns zones the runtime understands', () => {
    for (const [lat, lng] of [[40.4, -3.7], [19.4, -99.1], [-33.4, -70.6], [35.7, 139.7], [10, -150]]) {
      expect(() => new Intl.DateTimeFormat('en', { timeZone: timeZoneForPoint(lat, lng) })).not.toThrow()
    }
  })
})
