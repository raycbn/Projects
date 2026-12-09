import type { LatLng } from '@/domain/types'
import { BRAND_EMAILS } from '@/lib/brandEmails'
import { t as tr } from '@/i18n/i18n'

/**
 * Nombre aproximado (barrio / pueblo + municipio) de una posición, sin calle
 * ni número, para no exponer el punto exacto de salida al compartir una ruta
 * creada con «Estoy aquí».
 */

export const CURRENT_LOCATION_LABEL = 'Estoy aquí'

export function isCurrentLocationLabel(name: string | null | undefined): boolean {
  return /^estoy aqu[ií](?:\s|$)/i.test((name ?? '').trim())
}

type NominatimAddress = Partial<
  Record<
    | 'neighbourhood'
    | 'quarter'
    | 'suburb'
    | 'city_district'
    | 'hamlet'
    | 'village'
    | 'town'
    | 'city'
    | 'municipality'
    | 'county'
    | 'state',
    string
  >
>

/** «Chamberí, Madrid» · «Cercedilla» · «Valdemorillo» — nunca calle ni número. */
export function approximateLabelFromAddress(address: NominatimAddress | undefined): string | null {
  if (!address) return null
  const locality =
    address.city ?? address.town ?? address.village ?? address.municipality ?? address.hamlet
  const area = address.suburb ?? address.city_district ?? address.quarter ?? address.neighbourhood
  const parts: string[] = []
  if (area && area !== locality) parts.push(area)
  if (locality) parts.push(locality)
  if (!parts.length && address.county) parts.push(address.county)
  if (!parts.length && address.state) parts.push(address.state)
  return parts.length ? parts.slice(0, 2).join(', ') : null
}

type PhotonProps = {
  district?: string
  locality?: string
  city?: string
  county?: string
  state?: string
}

export function approximateLabelFromPhoton(props: PhotonProps | undefined): string | null {
  if (!props) return null
  const locality = props.city ?? props.county
  const area = props.district ?? props.locality
  const parts: string[] = []
  if (area && area !== locality) parts.push(area)
  if (locality) parts.push(locality)
  if (!parts.length && props.state) parts.push(props.state)
  return parts.length ? parts.join(', ') : null
}

const cache = new Map<string, string | null>()

async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** Resuelve un nombre aproximado; null si ningún servicio responde a tiempo. */
export async function approximatePlaceName(
  position: LatLng,
  { timeoutMs = 4000 }: { timeoutMs?: number } = {},
): Promise<string | null> {
  // ~1 km de rejilla: misma respuesta para posiciones cercanas y sin precisión de más.
  const key = `${position.lat.toFixed(2)},${position.lng.toFixed(2)}`
  if (cache.has(key)) return cache.get(key) ?? null

  const nominatim = new URLSearchParams({
    lat: position.lat.toFixed(3),
    lon: position.lng.toFixed(3),
    format: 'jsonv2',
    zoom: '14',
    addressdetails: '1',
    'accept-language': 'es',
    email: BRAND_EMAILS.hello,
  })
  const n = (await fetchJson(
    `https://nominatim.openstreetmap.org/reverse?${nominatim.toString()}`,
    timeoutMs,
  )) as { address?: NominatimAddress } | null
  let label = approximateLabelFromAddress(n?.address)

  if (!label) {
    const p = (await fetchJson(
      `https://photon.komoot.io/reverse?lat=${position.lat.toFixed(3)}&lon=${position.lng.toFixed(3)}`,
      timeoutMs,
    )) as { features?: Array<{ properties?: PhotonProps }> } | null
    label = approximateLabelFromPhoton(p?.features?.[0]?.properties)
  }

  cache.set(key, label)
  return label
}

/** Para títulos y textos compartidos: «Cerca de Chamberí, Madrid». */
export function nearPlaceLabel(label: string): string {
  return tr('place.near', { place: label })
}

/**
 * Títulos guardados antes de la zona aproximada: nunca mostrar «Estoy aquí».
 * «Estoy aquí → Daganzo» → «Hasta Daganzo» · «Circular desde Estoy aquí» → «Ruta circular».
 */
export function displayRouteTitle(title: string | null | undefined): string {
  const t = (title ?? '').trim()
  if (!t) return tr('title.route')
  const circular = t.match(/^circular desde estoy aqu[ií](?:\s*(?:·|-|—)\s*(.+))?$/i)
  if (circular) return circular[1] ? `${tr('title.loop')} · ${circular[1]}` : tr('title.loop')
  const from = t.match(/^estoy aqu[ií]\s*(?:→|->|–|—|-)\s*(.+)$/i)
  if (from) return tr('title.to', { place: from[1] })
  const to = t.match(/^(.+?)\s*(?:→|->)\s*estoy aqu[ií]$/i)
  if (to) return tr('title.from', { place: to[1] })
  return t
}
