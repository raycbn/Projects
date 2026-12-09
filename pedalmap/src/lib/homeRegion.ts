import type { LatLng } from '@/domain/types'

/**
 * Zona de partida cuando aún no sabemos dónde está el usuario: se deduce de la zona horaria
 * del dispositivo (no pide permisos). Centra el mapa y orienta el buscador hacia su país.
 */
const CENTERS: Record<string, LatLng> = {
  'Europe/Madrid': { lat: 40.4168, lng: -3.7038 },
  'Atlantic/Canary': { lat: 28.1235, lng: -15.4363 },
  'Africa/Ceuta': { lat: 35.8894, lng: -5.3213 },
  'Europe/Lisbon': { lat: 38.7223, lng: -9.1393 },
  'Atlantic/Madeira': { lat: 32.6669, lng: -16.9241 },
  'Atlantic/Azores': { lat: 37.7412, lng: -25.6756 },
  'Europe/Andorra': { lat: 42.5063, lng: 1.5218 },
  'Europe/Paris': { lat: 48.8566, lng: 2.3522 },
  'America/Mexico_City': { lat: 19.4326, lng: -99.1332 },
  'America/Monterrey': { lat: 25.6866, lng: -100.3161 },
  'America/Cancun': { lat: 21.1619, lng: -86.8515 },
  'America/Tijuana': { lat: 32.5149, lng: -117.0382 },
  'America/Bogota': { lat: 4.711, lng: -74.0721 },
  'America/Argentina/Buenos_Aires': { lat: -34.6037, lng: -58.3816 },
  'America/Buenos_Aires': { lat: -34.6037, lng: -58.3816 },
  'America/Argentina/Cordoba': { lat: -31.4201, lng: -64.1888 },
  'America/Argentina/Mendoza': { lat: -32.8895, lng: -68.8458 },
  'America/Santiago': { lat: -33.4489, lng: -70.6693 },
  'America/Lima': { lat: -12.0464, lng: -77.0428 },
  'America/Guayaquil': { lat: -0.1807, lng: -78.4678 },
  'America/Caracas': { lat: 10.4806, lng: -66.9036 },
  'America/Montevideo': { lat: -34.9011, lng: -56.1645 },
  'America/Asuncion': { lat: -25.2637, lng: -57.5759 },
  'America/La_Paz': { lat: -16.4897, lng: -68.1193 },
  'America/Costa_Rica': { lat: 9.9281, lng: -84.0907 },
  'America/Panama': { lat: 8.9824, lng: -79.5199 },
  'America/Guatemala': { lat: 14.6349, lng: -90.5069 },
  'America/Santo_Domingo': { lat: 18.4861, lng: -69.9312 },
  'America/Puerto_Rico': { lat: 18.4655, lng: -66.1057 },
  'America/Sao_Paulo': { lat: -23.5505, lng: -46.6333 },
}

export const DEFAULT_HOME: LatLng = CENTERS['Europe/Madrid']

export function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

export function homeCenter(timeZone: string | null = deviceTimeZone()): LatLng {
  return (timeZone && CENTERS[timeZone]) || DEFAULT_HOME
}
