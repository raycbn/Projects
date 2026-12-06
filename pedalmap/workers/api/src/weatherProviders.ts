/**
 * Proveedores de meteorología para `/osm/weather-forecast` (S07).
 *
 * Por defecto se usa MET Norway (Locationforecast 2.0): datos bajo NLOD 2.0 y
 * CC BY 4.0, que permiten uso comercial gratuito con atribución
 * («Datos de MET Norway»). Condiciones del servicio: User-Agent identificable,
 * coordenadas con 4 decimales como mucho, cachear y respetar `Expires`,
 * < 20 peticiones/s y llamadas desde un backend (este Worker), no desde el navegador.
 *
 * Open-Meteo (gratis solo para uso NO comercial) queda detrás del flag
 * `WEATHER_OPEN_METEO_ENABLED=true`, apagado hasta tener permiso por escrito.
 */

export interface ProviderHour {
  /** Hora local de la zona `timezone`, formato `YYYY-MM-DDTHH:00`. */
  time: string
  temperatureC: number
  precipitationMm: number
  windSpeedKmh: number
  windDirectionDeg: number
  windGustsKmh: number
}

export interface ProviderForecast {
  latitude: number
  longitude: number
  timezone: string
  hours: ProviderHour[]
}

export interface WeatherProvider {
  id: 'met-norway' | 'open-meteo'
  attribution: string
  attributionUrl: string
  fetchForecast(lat: number, lng: number, days: number): Promise<ProviderForecast>
}

export class WeatherUpstreamError extends Error {
  constructor(readonly reason: string) {
    super(reason)
  }
}

export interface WeatherProviderEnv {
  WEATHER_OPEN_METEO_ENABLED?: string
}

export const USER_AGENT = 'PedalMap/1.0 (+https://pedalmap.es; weather)'

/** Open-Meteo solo si el flag está encendido explícitamente. */
export function openMeteoEnabled(env: WeatherProviderEnv | undefined): boolean {
  return String(env?.WEATHER_OPEN_METEO_ENABLED ?? '').trim().toLowerCase() === 'true'
}

export function selectWeatherProvider(env: WeatherProviderEnv | undefined): WeatherProvider {
  return openMeteoEnabled(env) ? openMeteoProvider : metNorwayProvider
}

/**
 * Zona horaria aproximada para las coordenadas (MET devuelve UTC).
 * PedalMap es para España: Canarias en hora canaria, Portugal continental y
 * Madeira/Azores en las suyas, y el resto (península, Baleares, Francia…) en
 * Europe/Madrid, que comparte desfase con Europa central occidental.
 */
export function approxTimeZone(lat: number, lng: number): string {
  if (lat >= 27 && lat <= 29.6 && lng >= -18.6 && lng <= -13) return 'Atlantic/Canary'
  if (lat >= 32.3 && lat <= 33.3 && lng >= -17.6 && lng <= -16) return 'Atlantic/Madeira'
  if (lat >= 36.5 && lat <= 40 && lng >= -31.5 && lng <= -24.5) return 'Atlantic/Azores'
  if (lat >= 36.9 && lat <= 41.87 && lng >= -9.6 && lng <= -7.55) return 'Europe/Lisbon'
  return 'Europe/Madrid'
}

/** Convierte un instante UTC a `YYYY-MM-DDTHH:00` en la zona indicada. */
export function localHourStamp(utcMs: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcMs))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:00`
}

const HOUR_MS = 3_600_000

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Interpolación de dirección por vector (evita 350° → 10° pasando por 180°). */
function lerpDirection(a: number, b: number, t: number): number {
  const ra = (a * Math.PI) / 180
  const rb = (b * Math.PI) / 180
  const x = lerp(Math.cos(ra), Math.cos(rb), t)
  const y = lerp(Math.sin(ra), Math.sin(rb), t)
  if (Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9) return a
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

interface MetStep {
  time: string
  data?: {
    instant?: {
      details?: {
        air_temperature?: number
        wind_speed?: number
        wind_from_direction?: number
        wind_speed_of_gust?: number
      }
    }
    next_1_hours?: { details?: { precipitation_amount?: number } }
    next_6_hours?: { details?: { precipitation_amount?: number } }
  }
}

interface MetSample {
  t: number
  temp: number
  wind: number
  dir: number
  gust: number | null
  /** Precipitación por hora del periodo que empieza en este paso. */
  precipPerHour: number
}

/**
 * Pasa la serie de MET (horaria al principio y cada 6 h después) a horas
 * locales: los huecos de 6 h se rellenan interpolando los valores instantáneos
 * y repartiendo la precipitación del periodo a partes iguales.
 */
export function metTimeseriesToHours(
  timeseries: MetStep[],
  timeZone: string,
  days: number,
): ProviderHour[] {
  const samples: MetSample[] = []
  for (const step of timeseries) {
    const t = Date.parse(step.time)
    const d = step.data?.instant?.details
    if (!Number.isFinite(t) || !d) continue
    if (typeof d.air_temperature !== 'number' || typeof d.wind_speed !== 'number') continue
    const p1 = step.data?.next_1_hours?.details?.precipitation_amount
    const p6 = step.data?.next_6_hours?.details?.precipitation_amount
    samples.push({
      t,
      temp: d.air_temperature,
      wind: d.wind_speed * 3.6,
      dir: typeof d.wind_from_direction === 'number' ? d.wind_from_direction : 0,
      gust: typeof d.wind_speed_of_gust === 'number' ? d.wind_speed_of_gust * 3.6 : null,
      precipPerHour: typeof p1 === 'number' ? p1 : typeof p6 === 'number' ? p6 / 6 : 0,
    })
  }
  samples.sort((a, b) => a.t - b.t)
  if (samples.length === 0) return []

  const limit = samples[0].t + days * 24 * HOUR_MS
  const hours: ProviderHour[] = []
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[i]
    if (a.t >= limit) break
    const b = samples[i + 1]
    const span = b ? Math.max(1, Math.round((b.t - a.t) / HOUR_MS)) : 1
    for (let k = 0; k < span; k += 1) {
      const t = a.t + k * HOUR_MS
      if (t >= limit) break
      const f = b ? k / span : 0
      const wind = b ? lerp(a.wind, b.wind, f) : a.wind
      const gustA = a.gust ?? a.wind
      const gustB = b ? (b.gust ?? b.wind) : gustA
      const gust = Math.max(wind, b ? lerp(gustA, gustB, f) : gustA)
      hours.push({
        time: localHourStamp(t, timeZone),
        temperatureC: round1(b ? lerp(a.temp, b.temp, f) : a.temp),
        precipitationMm: round1(a.precipPerHour),
        windSpeedKmh: round1(wind),
        windDirectionDeg: Math.round(b ? lerpDirection(a.dir, b.dir, f) : a.dir) % 360,
        windGustsKmh: round1(gust),
      })
    }
  }
  return hours
}

export const metNorwayProvider: WeatherProvider = {
  id: 'met-norway',
  attribution: 'Datos de MET Norway (CC BY 4.0)',
  attributionUrl: 'https://api.met.no/doc/License',
  async fetchForecast(lat, lng, days) {
    const url = new URL('https://api.met.no/weatherapi/locationforecast/2.0/complete')
    // Las condiciones de MET exigen ≤ 4 decimales; usamos 2 (≈1 km) para cachear mejor.
    url.searchParams.set('lat', lat.toFixed(2))
    url.searchParams.set('lon', lng.toFixed(2))
    const res = await fetch(url.toString(), {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    })
    if (!res.ok) throw new WeatherUpstreamError(`upstream_${res.status}`)
    let data: { properties?: { timeseries?: MetStep[] } }
    try {
      data = await res.json()
    } catch {
      throw new WeatherUpstreamError('upstream_invalid_json')
    }
    const timezone = approxTimeZone(lat, lng)
    return {
      latitude: lat,
      longitude: lng,
      timezone,
      hours: metTimeseriesToHours(data.properties?.timeseries ?? [], timezone, days),
    }
  },
}

export const openMeteoProvider: WeatherProvider = {
  id: 'open-meteo',
  attribution: 'Datos: Open-Meteo (CC BY 4.0)',
  attributionUrl: 'https://open-meteo.com/',
  async fetchForecast(lat, lng, days) {
    const apiUrl = new URL('https://api.open-meteo.com/v1/forecast')
    apiUrl.searchParams.set('latitude', String(lat))
    apiUrl.searchParams.set('longitude', String(lng))
    apiUrl.searchParams.set(
      'hourly',
      ['temperature_2m', 'precipitation', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m'].join(','),
    )
    apiUrl.searchParams.set('forecast_days', String(days))
    apiUrl.searchParams.set('timezone', 'auto')
    apiUrl.searchParams.set('wind_speed_unit', 'kmh')
    const res = await fetch(apiUrl.toString(), { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new WeatherUpstreamError(`upstream_${res.status}`)
    let data: {
      latitude?: number
      longitude?: number
      timezone?: string
      hourly?: {
        time?: string[]
        temperature_2m?: number[]
        precipitation?: number[]
        wind_speed_10m?: number[]
        wind_direction_10m?: number[]
        wind_gusts_10m?: number[]
      }
    }
    try {
      data = await res.json()
    } catch {
      throw new WeatherUpstreamError('upstream_invalid_json')
    }
    const times = data.hourly?.time ?? []
    return {
      latitude: data.latitude ?? lat,
      longitude: data.longitude ?? lng,
      timezone: data.timezone ?? 'UTC',
      hours: times.map((time, i) => ({
        time,
        temperatureC: Number(data.hourly?.temperature_2m?.[i] ?? 0),
        precipitationMm: Number(data.hourly?.precipitation?.[i] ?? 0),
        windSpeedKmh: Number(data.hourly?.wind_speed_10m?.[i] ?? 0),
        windDirectionDeg: Number(data.hourly?.wind_direction_10m?.[i] ?? 0),
        windGustsKmh: Number(data.hourly?.wind_gusts_10m?.[i] ?? 0),
      })),
    }
  },
}
