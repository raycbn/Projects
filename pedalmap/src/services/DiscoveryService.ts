import type { BikeType, LatLng, SavedRoute } from '@/domain/types'
import { routingAuthHeaders } from '@/lib/routingAuth'
import { weatherService } from '@/services/WeatherService'
import { routeRepository } from '@/services/RouteRepository'
import { t } from '@/i18n/i18n'

/**
 * «Cerca de ti» al crear: bucles listos para hoy (con el viento), rutas ciclistas
 * señalizadas de OpenStreetMap y rutas públicas de PedalMap que salen cerca.
 */

export type OsmCycleRoute = {
  id: number
  name: string
  ref: string | null
  network: 'icn' | 'ncn' | 'rcn' | 'lcn' | null
  kind: 'bicycle' | 'mtb'
  distanceKm: number | null
  awayKm: number | null
}

export type WindNow = { fromDeg: number; speedKmh: number }

/** Distancias de los bucles por tipo de bici (km). */
export const READY_LOOP_KM: Record<BikeType, [number, number, number]> = {
  road: [40, 70, 100],
  gravel: [30, 50, 80],
  mtb: [20, 35, 50],
  urban: [10, 20, 30],
  ebike: [30, 50, 80],
}

/** Tramo máximo que se prepara de una ruta señalizada larga (EuroVelo…). */
export const MAX_SECTION_KM = 60
/** Puntos de paso que se pasan al motor (límite del motor: 20). */
export const MAX_GUIDE_POINTS = 12

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
export function compassLabel(deg: number): string {
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]
}

export function networkLabel(network: OsmCycleRoute['network'], kind: OsmCycleRoute['kind']): string {
  if (kind === 'mtb') return t('network.mtb')
  switch (network) {
    case 'icn':
      return t('network.icn')
    case 'ncn':
      return t('network.ncn')
    case 'rcn':
      return t('network.rcn')
    case 'lcn':
      return t('network.lcn')
    default:
      return t('network.signed')
  }
}

function apiUrl(): string | null {
  return import.meta.env.VITE_PEDALMAP_API_URL?.replace(/\/+$/, '') || null
}

function haversineKm(a: LatLng, b: LatLng): number {
  const r = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(h))
}

/**
 * Puntos de paso para el motor: si la ruta es larga, el tramo de hasta MAX_SECTION_KM
 * que empieza en el punto más cercano al ciclista; después, puntos repartidos por distancia.
 */
export function guidePoints(line: LatLng[], near: LatLng | null, maxPoints = MAX_GUIDE_POINTS): LatLng[] {
  if (line.length < 2) return line
  const cum = [0]
  for (let i = 1; i < line.length; i += 1) cum.push(cum[i - 1] + haversineKm(line[i - 1], line[i]))
  const total = cum[cum.length - 1]
  let from = 0
  let to = line.length - 1
  if (total > MAX_SECTION_KM) {
    let best = 0
    if (near) {
      let bestD = Infinity
      line.forEach((p, i) => {
        const d = haversineKm(p, near)
        if (d < bestD) {
          bestD = d
          best = i
        }
      })
    }
    // Si desde el punto cercano no quedan MAX_SECTION_KM hacia delante, se toma hacia atrás.
    if (total - cum[best] >= MAX_SECTION_KM) {
      from = best
      to = cum.findIndex((c) => c - cum[best] >= MAX_SECTION_KM)
    } else {
      to = best
      from = Math.max(0, cum.findIndex((c) => cum[best] - c <= MAX_SECTION_KM))
    }
  }
  const startKm = cum[from]
  const span = cum[to] - startKm
  const out: LatLng[] = []
  for (let k = 0; k < maxPoints; k += 1) {
    const target = startKm + (span * k) / (maxPoints - 1)
    let i = from
    while (i < to && cum[i] < target) i += 1
    const p = line[i]
    const last = out[out.length - 1]
    if (!last || haversineKm(last, p) > 0.2) out.push(p)
  }
  return out
}

export class DiscoveryService {
  async currentPosition(timeoutMs = 10_000): Promise<LatLng> {
    if (!('geolocation' in navigator)) throw new Error('Tu dispositivo no permite la ubicación.')
    return new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => reject(new Error('No pudimos obtener tu ubicación. Revisa los permisos de GPS.')),
        { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60_000 },
      ),
    )
  }

  /** Viento de la próxima hora en tu posición (de dónde viene). */
  async windNow(at: LatLng): Promise<WindNow | null> {
    try {
      const forecast = await weatherService.forecastForRoute(
        { type: 'LineString', coordinates: [[at.lng, at.lat], [at.lng + 0.002, at.lat]] },
        { forecastDays: 1 },
      )
      const now = Date.now()
      const hour =
        forecast.hours.find((h) => new Date(h.time).getTime() >= now - 30 * 60_000) ?? forecast.hours[0]
      if (!hour) return null
      return { fromDeg: hour.windDirectionDeg, speedKmh: hour.windSpeedKmh }
    } catch {
      return null
    }
  }

  async osmNearby(at: LatLng, radiusKm = 20): Promise<OsmCycleRoute[]> {
    const base = apiUrl()
    if (!base) return []
    const res = await fetch(`${base}/osm/cycle-routes/nearby?lat=${at.lat.toFixed(4)}&lon=${at.lng.toFixed(4)}&radiusKm=${radiusKm}`, {
      headers: await routingAuthHeaders({ Accept: 'application/json' }),
    })
    if (!res.ok) return []
    const data = (await res.json()) as { routes?: OsmCycleRoute[] }
    return data.routes ?? []
  }

  async osmGeometry(id: number): Promise<{ name: string; kind: 'bicycle' | 'mtb'; line: LatLng[]; distanceKm: number } | null> {
    const base = apiUrl()
    if (!base) return null
    const res = await fetch(`${base}/osm/cycle-routes/${id}/geometry`, {
      headers: await routingAuthHeaders({ Accept: 'application/json' }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      name: string
      kind: 'bicycle' | 'mtb'
      coordinates: Array<[number, number]>
      distanceKm: number
    }
    return {
      name: data.name,
      kind: data.kind,
      distanceKm: data.distanceKm,
      line: data.coordinates.map(([lng, lat]) => ({ lat, lng })),
    }
  }

  /** Rutas públicas de PedalMap que empiezan a menos de `radiusKm`. */
  async pedalmapNearby(at: LatLng, radiusKm = 25, max = 6): Promise<Array<SavedRoute & { awayKm: number }>> {
    if (!routeRepository.isConfigured()) return []
    const all = await routeRepository.listPublic(300)
    return all
      .map((r) => {
        const start = r.waypoints?.find((w) => w.kind === 'start')?.position ?? r.waypoints?.[0]?.position
        return start ? { ...r, awayKm: Math.round(haversineKm(at, start) * 10) / 10 } : null
      })
      .filter((r): r is SavedRoute & { awayKm: number } => Boolean(r) && r!.awayKm <= radiusKm)
      .sort((a, b) => a.awayKm - b.awayKm)
      .slice(0, max)
  }
}

export const discoveryService = new DiscoveryService()
