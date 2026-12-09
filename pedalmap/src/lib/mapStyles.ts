/**
 * Estilos de mapa elegibles por el usuario.
 *
 * - auto: PedalMap claro u oscuro según el tema del sistema.
 * - pm-light / pm-dark: OpenFreeMap (Liberty) recoloreado con la paleta de PedalMap
 *   y relieve sombreado de Mapterhorn siempre visible.
 * - classic: el estilo de siempre (VITE_MAP_STYLE_URL / Liberty), sin cambios.
 * - topo: OpenTopoMap (raster, curvas de nivel y senderos).
 */
import { FALLBACK_GLYPHS, getMapStyleUrl, loadMapStyleSpec } from '@/lib/mapTiles'
import { MAP_TERRAIN_TILEJSON } from '@/lib/map3d'

export type MapStyleChoice = 'auto' | 'pm-light' | 'pm-dark' | 'classic' | 'topo'
export type ResolvedMapStyle = Exclude<MapStyleChoice, 'auto'>

export const MAP_STYLE_CHOICES: MapStyleChoice[] = ['auto', 'pm-light', 'pm-dark', 'classic', 'topo']
export const MAP_STYLE_EVENT = 'pm-map-style-change'
const STORAGE_KEY = 'pm_map_style'
/** Fuente DEM propia de los estilos PedalMap (independiente de la del 3D). */
const PM_STYLE_DEM = 'pm-style-dem'
export const PM_STYLE_HILLSHADE = 'pm-style-hillshade'

export function getMapStyleChoice(): MapStyleChoice {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v && (MAP_STYLE_CHOICES as string[]).includes(v)) return v as MapStyleChoice
  } catch {
    /* almacenamiento no disponible */
  }
  return 'auto'
}

export function setMapStyleChoice(choice: MapStyleChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, choice)
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MAP_STYLE_EVENT, { detail: choice }))
  }
}

export function prefersDarkScheme(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  } catch {
    return false
  }
}

export function resolveMapStyleChoice(choice: MapStyleChoice, dark = prefersDarkScheme()): ResolvedMapStyle {
  if (choice === 'auto') return dark ? 'pm-dark' : 'pm-light'
  return choice
}

export function isDarkMapStyle(resolved: ResolvedMapStyle): boolean {
  return resolved === 'pm-dark'
}

interface Palette {
  base: string
  land: string
  park: string
  water: string
  building: string
  road: string
  roadMain: string
  roadCase: string
  boundary: string
  label: string
  halo: string
  hs: { shadow: string; highlight: string; accent: string; ex: number }
}

const PALETTES: Record<'pm-light' | 'pm-dark', Palette> = {
  'pm-dark': {
    base: '#101c18',
    land: '#122019',
    park: '#15291f',
    water: '#1c3a45',
    building: '#17261f',
    road: '#26372f',
    roadMain: '#31473d',
    roadCase: '#0c1512',
    boundary: '#2c3b34',
    label: '#93a69b',
    halo: '#101c18',
    hs: { shadow: '#030806', highlight: '#2f453a', accent: '#0a1410', ex: 0.55 },
  },
  'pm-light': {
    base: '#eef2ec',
    land: '#e8eee6',
    park: '#d6e8d5',
    water: '#bcdde8',
    building: '#dfe4dd',
    road: '#ffffff',
    roadMain: '#ffffff',
    roadCase: '#d3dbd2',
    boundary: '#c3cdc5',
    label: '#56685f',
    halo: '#f4f7f2',
    hs: { shadow: '#8fa697', highlight: '#ffffff', accent: '#c3d3c8', ex: 0.5 },
  },
}

type StyleSpec = Record<string, unknown> & {
  layers?: Array<Record<string, unknown>>
  sources?: Record<string, unknown>
}

type LayerSpec = {
  id: string
  type: string
  paint?: Record<string, unknown>
  layout?: Record<string, unknown>
}

/** Recolorea un estilo Liberty con la paleta indicada (copia profunda, no muta el original). */
export function recolorLibertyStyle(base: StyleSpec, kind: 'pm-light' | 'pm-dark'): StyleSpec {
  const C = PALETTES[kind]
  const style = JSON.parse(JSON.stringify(base)) as StyleSpec
  const layers = (style.layers ?? []) as LayerSpec[]
  for (const l of layers) {
    const id = l.id
    const p = (l.paint = l.paint ?? {})
    delete p['fill-pattern']
    if (l.type === 'background') p['background-color'] = C.base
    else if (l.type === 'fill-extrusion') l.layout = { ...(l.layout ?? {}), visibility: 'none' }
    else if (/water/.test(id) && l.type === 'fill') {
      p['fill-color'] = C.water
      p['fill-opacity'] = 1
    } else if (/water/.test(id) && l.type === 'line') p['line-color'] = C.water
    else if (l.type === 'fill' && /building/.test(id)) {
      p['fill-color'] = C.building
      delete p['fill-outline-color']
      p['fill-opacity'] = 1
    } else if (l.type === 'fill' && /wood|forest|park|grass|scrub|meadow|nature|landcover/.test(id)) {
      p['fill-color'] = C.park
      p['fill-opacity'] = 1
      delete p['fill-outline-color']
    } else if (l.type === 'fill') {
      p['fill-color'] = C.land
      delete p['fill-outline-color']
    } else if (l.type === 'line' && /boundary/.test(id)) {
      p['line-color'] = C.boundary
      p['line-opacity'] = 0.35
    } else if (l.type === 'line' && /casing/.test(id)) p['line-color'] = C.roadCase
    else if (l.type === 'line' && /motorway|trunk|primary/.test(id)) p['line-color'] = C.roadMain
    else if (l.type === 'line') p['line-color'] = C.road
    else if (l.type === 'symbol') {
      if (/poi|transit|aeroway|housenumber|shield/.test(id)) {
        l.layout = { ...(l.layout ?? {}), visibility: 'none' }
        continue
      }
      p['text-color'] = C.label
      p['text-halo-color'] = C.halo
      p['text-halo-width'] = 1.2
    }
  }
  // Relieve sombreado siempre visible en los estilos PedalMap (bajo las carreteras).
  style.sources = {
    ...(style.sources ?? {}),
    [PM_STYLE_DEM]: {
      type: 'raster-dem',
      url: MAP_TERRAIN_TILEJSON,
      tileSize: 512,
      encoding: 'terrarium',
      attribution: '© Mapterhorn',
    },
  }
  const firstRoad = layers.findIndex(
    (l) => l.type === 'line' && /road|highway|tunnel|bridge|street/.test(l.id),
  )
  const hillshade: LayerSpec = {
    id: PM_STYLE_HILLSHADE,
    type: 'hillshade',
    source: PM_STYLE_DEM,
    paint: {
      'hillshade-shadow-color': C.hs.shadow,
      'hillshade-highlight-color': C.hs.highlight,
      'hillshade-accent-color': C.hs.accent,
      'hillshade-exaggeration': C.hs.ex,
    },
  } as LayerSpec
  layers.splice(firstRoad >= 0 ? firstRoad : layers.length, 0, hillshade)
  style.layers = layers as Array<Record<string, unknown>>
  return style
}

export function topoStyle(): StyleSpec {
  return {
    version: 8,
    glyphs: FALLBACK_GLYPHS,
    sources: {
      opentopomap: {
        type: 'raster',
        tiles: ['a', 'b', 'c'].map((s) => `https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`),
        tileSize: 256,
        maxzoom: 17,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
      },
    },
    layers: [{ id: 'opentopomap', type: 'raster', source: 'opentopomap' }],
  }
}

let basePromise: Promise<string | Record<string, unknown>> | null = null
function loadBase() {
  if (!basePromise) basePromise = loadMapStyleSpec().catch(() => getMapStyleUrl())
  return basePromise
}
const builtCache = new Map<ResolvedMapStyle, string | Record<string, unknown>>()

/** Estilo MapLibre listo para usar. Si algo falla, devuelve el clásico. */
export async function buildMapStyle(resolved: ResolvedMapStyle): Promise<string | Record<string, unknown>> {
  const cached = builtCache.get(resolved)
  if (cached) return cached
  let out: string | Record<string, unknown>
  if (resolved === 'topo') out = topoStyle()
  else {
    const base = await loadBase()
    if (resolved === 'classic' || typeof base === 'string') out = base
    else out = recolorLibertyStyle(base as StyleSpec, resolved)
  }
  builtCache.set(resolved, out)
  return out
}
