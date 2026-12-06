import { describe, expect, it } from 'vitest'
import {
  approxTimeZone,
  localHourStamp,
  metTimeseriesToHours,
  openMeteoEnabled,
  selectWeatherProvider,
} from './weatherProviders'

describe('selectWeatherProvider', () => {
  it('MET Norway por defecto y Open-Meteo solo con el flag a true', () => {
    expect(selectWeatherProvider({}).id).toBe('met-norway')
    expect(selectWeatherProvider(undefined).id).toBe('met-norway')
    expect(selectWeatherProvider({ WEATHER_OPEN_METEO_ENABLED: 'false' }).id).toBe('met-norway')
    expect(selectWeatherProvider({ WEATHER_OPEN_METEO_ENABLED: '1' }).id).toBe('met-norway')
    expect(openMeteoEnabled({ WEATHER_OPEN_METEO_ENABLED: ' TRUE ' })).toBe(true)
    expect(selectWeatherProvider({ WEATHER_OPEN_METEO_ENABLED: 'true' }).id).toBe('open-meteo')
  })
})

describe('approxTimeZone', () => {
  it('distingue península, Canarias y Portugal', () => {
    expect(approxTimeZone(40.42, -3.7)).toBe('Europe/Madrid')
    expect(approxTimeZone(39.57, 2.65)).toBe('Europe/Madrid')
    expect(approxTimeZone(42.88, -8.54)).toBe('Europe/Madrid') // Santiago
    expect(approxTimeZone(28.1, -15.43)).toBe('Atlantic/Canary')
    expect(approxTimeZone(38.72, -9.14)).toBe('Europe/Lisbon')
  })
})

describe('localHourStamp', () => {
  it('respeta el horario de verano', () => {
    expect(localHourStamp(Date.parse('2026-07-01T06:00:00Z'), 'Europe/Madrid')).toBe('2026-07-01T08:00')
    expect(localHourStamp(Date.parse('2026-12-31T23:00:00Z'), 'Europe/Madrid')).toBe('2027-01-01T00:00')
    expect(localHourStamp(Date.parse('2026-12-01T10:00:00Z'), 'Atlantic/Canary')).toBe('2026-12-01T10:00')
  })
})

describe('metTimeseriesToHours', () => {
  it('interpola la dirección por el camino corto', () => {
    const hours = metTimeseriesToHours(
      [
        { time: '2026-12-07T00:00:00Z', data: { instant: { details: { air_temperature: 0, wind_speed: 1, wind_from_direction: 350 } } } },
        { time: '2026-12-07T02:00:00Z', data: { instant: { details: { air_temperature: 0, wind_speed: 1, wind_from_direction: 10 } } } },
      ],
      'UTC',
      7,
    )
    expect(hours.map((h) => h.windDirectionDeg)).toEqual([350, 0, 10])
  })

  it('corta en el número de días pedido e ignora pasos incompletos', () => {
    const series = Array.from({ length: 72 }, (_, i) => ({
      time: new Date(Date.parse('2026-12-07T00:00:00Z') + i * 3_600_000).toISOString(),
      data: { instant: { details: { air_temperature: 1, wind_speed: 1, wind_from_direction: 0 } } },
    }))
    series.push({ time: 'nope', data: { instant: { details: { air_temperature: 1, wind_speed: 1, wind_from_direction: 0 } } } })
    expect(metTimeseriesToHours(series, 'UTC', 1)).toHaveLength(24)
    expect(metTimeseriesToHours([], 'UTC', 7)).toEqual([])
  })
})
