/**
 * Capas de mapa con datos públicos. La «Red ciclista» (EuroVelo, Vías Verdes,
 * redes locales, BTT) se dibuja con nuestras propias celdas GeoJSON servidas por
 * el Worker desde OpenStreetMap (ODbL, uso comercial con atribución). Antes usábamos
 * las teselas de Waymarked Trails, que desde 2026 solo permiten uso no comercial.
 * No usamos la heatmap de Strava: su licencia no lo permite en otro producto.
 */

export const CYCLE_NETWORK_ATTRIBUTION = 'Redes ciclistas: © OpenStreetMap contributors'
/** Debe coincidir con CELL_DEG del Worker (osmCycleRoutes.ts). */
export const CYCLE_CELL_DEG = 0.25
/** Por debajo de este zoom no se piden celdas (demasiadas rutas largas). */
export const CYCLE_NETWORK_MIN_ZOOM = 9
const MAX_CELLS = 12

/** Esquinas SO de las celdas que cubren el encuadre (o [] si son demasiadas). */
export function cellsForBounds(south: number, west: number, north: number, east: number): Array<[number, number]> {
  const s0 = Math.floor(south / CYCLE_CELL_DEG)
  const s1 = Math.floor(north / CYCLE_CELL_DEG)
  const w0 = Math.floor(west / CYCLE_CELL_DEG)
  const w1 = Math.floor(east / CYCLE_CELL_DEG)
  if ((s1 - s0 + 1) * (w1 - w0 + 1) > MAX_CELLS) return []
  const out: Array<[number, number]> = []
  for (let a = s0; a <= s1; a += 1) for (let b = w0; b <= w1; b += 1) out.push([a * CYCLE_CELL_DEG, b * CYCLE_CELL_DEG])
  return out
}

const STORAGE_KEY = 'pedalmap_show_cycle_network_overlay'

/** Off by default — this is an opt-in visual layer, never a routing input. */
export function readCycleNetworkOverlayPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function writeCycleNetworkOverlayPreference(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0')
  } catch {
    /* ignore (private mode / storage disabled) */
  }
}

const WATER_SOURCES_STORAGE_KEY = 'pedalmap_show_water_sources_overlay'

export function readWaterSourcesOverlayPreference(): boolean {
  try {
    return localStorage.getItem(WATER_SOURCES_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function writeWaterSourcesOverlayPreference(on: boolean): void {
  try {
    localStorage.setItem(WATER_SOURCES_STORAGE_KEY, on ? '1' : '0')
  } catch {
    /* ignore (private mode / storage disabled) */
  }
}
