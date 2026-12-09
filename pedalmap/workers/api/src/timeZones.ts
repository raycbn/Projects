/**
 * Zona horaria aproximada por coordenadas, sin dependencias.
 *
 * Cubre con detalle los mercados de PedalMap (España, Portugal, Andorra, Francia y LATAM)
 * mediante cajas ordenadas de lo más concreto a lo más general; fuera de ellas usa una zona
 * fija por longitud (Etc/GMT±N), suficiente para mostrar horas de previsión coherentes.
 */

type Box = readonly [zone: string, latMin: number, latMax: number, lngMin: number, lngMax: number]

const BOXES: readonly Box[] = [
  // — Atlántico ibérico —
  ['Atlantic/Canary', 27, 29.6, -18.6, -13],
  ['Atlantic/Madeira', 32.3, 33.3, -17.6, -16],
  ['Atlantic/Azores', 36.5, 40, -31.5, -24.5],
  ['Europe/Lisbon', 36.9, 41.87, -9.6, -7.55],
  // — Europa occidental —
  ['Europe/Andorra', 42.42, 42.66, 1.4, 1.79],
  ['Europe/Madrid', 35.2, 43.9, -9.4, 4.4],
  ['Europe/Paris', 41.3, 51.2, -5.2, 9.7],
  ['Europe/London', 49.8, 61, -8.7, 1.8],
  ['Europe/Rome', 36.6, 47.1, 6.6, 18.6],
  ['Europe/Berlin', 47.2, 55.1, 5.8, 15.1],
  // — México (de lo concreto a lo general) —
  ['America/Tijuana', 28, 32.8, -117.2, -112.7],
  ['America/Hermosillo', 26.2, 32.5, -115, -108.4],
  ['America/Mazatlan', 20.5, 28, -109.5, -104.3],
  ['America/Cancun', 17.8, 21.7, -89.2, -86.6],
  ['America/Mexico_City', 14.5, 32.8, -118.5, -86.6],
  // — Centroamérica y Caribe —
  ['America/Guatemala', 13.7, 17.9, -92.3, -88.2],
  ['America/El_Salvador', 13.1, 14.5, -90.2, -87.6],
  ['America/Tegucigalpa', 12.9, 16.5, -89.4, -83.1],
  ['America/Managua', 10.7, 15.1, -87.7, -82.7],
  ['America/Costa_Rica', 8, 11.3, -86, -82.5],
  ['America/Panama', 7.1, 9.7, -83.1, -77.1],
  ['America/Havana', 19.8, 23.3, -85, -74.1],
  ['America/Santo_Domingo', 17.5, 20, -72, -68.3],
  ['America/Puerto_Rico', 17.8, 18.6, -67.3, -65.2],
  // — Sudamérica —
  ['Pacific/Galapagos', -1.5, 0.7, -92, -89],
  ['America/Guayaquil', -5.1, 1.5, -81.1, -75.1],
  ['America/Caracas', 0.6, 12.3, -72, -59.8],
  ['America/Bogota', -4.3, 12.6, -79.1, -66.8],
  ['America/Lima', -18.4, -0.03, -81.4, -68.6],
  ['America/La_Paz', -22.9, -9.6, -69.7, -57.4],
  ['America/Asuncion', -27.6, -19.3, -62.7, -54.2],
  ['America/Montevideo', -35, -30, -58.3, -53],
  ['America/Punta_Arenas', -56, -48.5, -76, -68.5],
  ['America/Santiago', -27, -17.5, -76, -67.5],
  ['America/Santiago', -36, -27, -76, -70],
  ['America/Santiago', -48.5, -36, -76, -71.3],
  ['America/Argentina/Buenos_Aires', -55.1, -21.7, -73.6, -53.6],
  ['America/Manaus', -10, 5.3, -73.9, -56],
  ['America/Sao_Paulo', -33.8, 5.3, -56, -34.7],
]

/** Zona fija por longitud. Ojo: en Etc/GMT el signo va al revés (Etc/GMT+5 = UTC−5). */
function zoneFromLongitude(lng: number): string {
  const offset = Math.max(-12, Math.min(14, Math.round(lng / 15)))
  if (offset === 0) return 'Etc/GMT'
  return offset > 0 ? `Etc/GMT-${offset}` : `Etc/GMT+${-offset}`
}

export function timeZoneForPoint(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return 'Europe/Madrid'
  for (const [zone, latMin, latMax, lngMin, lngMax] of BOXES) {
    if (lat >= latMin && lat <= latMax && lng >= lngMin && lng <= lngMax) return zone
  }
  return zoneFromLongitude(lng)
}
