import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import { setWorkerUrl } from 'maplibre-gl'
import type { Map, MapMouseEvent, Marker } from 'maplibre-gl'
import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import type { LatLng, RouteGeometry, Waypoint } from '@/domain/types'
import { SLOPE_COLORS_DARK, SLOPE_COLORS_LIGHT, type SlopeOverlay } from '@/lib/slopeOverlay'
import {
  MAP_STYLE_CHOICES,
  MAP_STYLE_EVENT,
  PM_STYLE_HILLSHADE,
  buildMapStyle,
  getMapStyleChoice,
  isDarkMapStyle,
  resolveMapStyleChoice,
  setMapStyleChoice,
  type MapStyleChoice,
  type ResolvedMapStyle,
} from '@/lib/mapStyles'
import {
  MAP_HILLSHADE_LAYER_ID,
  MAP_HILLSHADE_SOURCE_ID,
  MAP_TERRAIN_SOURCE_ID,
  MAP_TERRAIN_TILEJSON,
  readMap3dPreference,
  routeStartBearing,
  writeMap3dPreference,
} from '@/lib/map3d'
import { CYCLE_CELL_DEG, CYCLE_NETWORK_ATTRIBUTION, CYCLE_NETWORK_MIN_ZOOM, cellsForBounds } from '@/lib/mapOverlays'
import { routingAuthHeaders } from '@/lib/routingAuth'
import { POI_CATEGORY_STYLE, drawPoiIcon, poiIconId } from '@/lib/poiStyle'
import { ROUTE_POI_CATEGORIES } from '@/domain/routePoiCatalog'
import { homeCenter } from '@/lib/homeRegion'
import { t } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'
import { dataLabel } from '@/i18n/dataLabels'
import { APP_LOCALE } from '@/lib/locale'

/**
 * Vite bundles MapLibre into a chunk, so its relative worker URL breaks
 * (browser receives index.html instead of the worker). Point at the files
 * copied into dist/assets by vite.config.ts.
 */
setWorkerUrl(`${import.meta.env.BASE_URL}assets/maplibre-gl-worker.mjs`)

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] }

/** Ruta por pendiente + marcas de km (pantalla de ruta). */
function applySlopeOverlay(map: Map, overlay: SlopeOverlay | null | undefined, dark: boolean) {
  if (!canPaintOverlays(map)) return false
  ensureRouteLayers(map)
  if (!map.getSource('route-slope')) map.addSource('route-slope', { type: 'geojson', data: EMPTY_FC })
  if (!map.getSource('route-km')) map.addSource('route-km', { type: 'geojson', data: EMPTY_FC })
  const colors = dark ? SLOPE_COLORS_DARK : SLOPE_COLORS_LIGHT
  const colorExpr = ['match', ['get', 'c'], 0, colors[0], 1, colors[1], 2, colors[2], colors[3]] as unknown as string
  if (!map.getLayer('route-slope-line')) {
    map.addLayer({
      id: 'route-slope-line',
      type: 'line',
      source: 'route-slope',
      layout: { 'line-join': 'round', 'line-cap': 'round', 'line-sort-key': ['get', 'c'] },
      paint: { 'line-color': colorExpr, 'line-width': 5.5 },
    })
  } else map.setPaintProperty('route-slope-line', 'line-color', colorExpr)
  if (!map.getLayer('route-km-circle')) {
    map.addLayer({
      id: 'route-km-circle',
      type: 'circle',
      source: 'route-km',
      paint: { 'circle-radius': 10, 'circle-stroke-width': 1 },
    })
    map.addLayer({
      id: 'route-km-label',
      type: 'symbol',
      source: 'route-km',
      layout: {
        'text-field': ['get', 'label'],
        'text-font': ['Noto Sans Bold', 'Open Sans Bold'],
        'text-size': 9,
        'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
    })
  }
  map.setPaintProperty('route-km-circle', 'circle-color', dark ? '#0e1714' : '#ffffff')
  map.setPaintProperty('route-km-circle', 'circle-stroke-color', dark ? '#3a4b43' : '#c9d4cc')
  map.setPaintProperty('route-km-label', 'text-color', dark ? '#e3ebe6' : '#0b1a13')
  ;(map.getSource('route-slope') as maplibregl.GeoJSONSource).setData(overlay?.segments ?? EMPTY_FC)
  ;(map.getSource('route-km') as maplibregl.GeoJSONSource).setData(overlay?.kms ?? EMPTY_FC)
  if (overlay?.segments.features.length && map.getLayer('route-line')) {
    map.setPaintProperty('route-line', 'line-opacity', 0.15)
    map.setPaintProperty('route-line', 'line-width', 3)
  }
  for (const id of ['route-slope-line', 'route-km-circle', 'route-km-label']) map.moveLayer(id)
  return true
}

/** Asfalto en oscuro: claro para que se lea sobre el mapa grafito. */
function applySurfaceTheme(map: Map, dark: boolean) {
  if (!map.getLayer('route-surface-line')) return
  try {
    map.setPaintProperty('route-surface-line', 'line-color', [
      'match',
      ['get', 'kind'],
      'paved',
      dark ? '#e3ebe6' : '#0d3b2b',
      'unpaved',
      dark ? '#d9a066' : '#8b5a2b',
      /* unknown */ '#94a3b8',
    ])
  } catch {
    /* ignore */
  }
}

/** Los estilos PedalMap traen su propio relieve: no se duplica con el del 3D. */
function syncHillshade(map: Map) {
  if (map.getLayer(PM_STYLE_HILLSHADE) && map.getLayer(MAP_HILLSHADE_LAYER_ID)) {
    try {
      map.setLayoutProperty(MAP_HILLSHADE_LAYER_ID, 'visibility', 'none')
    } catch {
      /* ignore */
    }
  }
}

/** Discrete wind colors — match() on string props is more reliable than float interpolate. */
const WIND_COLOR_EXPR: maplibregl.ExpressionSpecification = [
  'match',
  ['get', 'relative'],
  'cola',
  '#16a34a',
  'cara',
  '#ea580c',
  /* lateral */ '#0284c7',
]

interface MapViewProps {
  waypoints: Waypoint[]
  geometry?: RouteGeometry | null
  /** Completed manual legs, overlaid in orange to distinguish them from routed legs. */
  manualRouteGeometries?: RouteGeometry[] | null
  /** In-progress manual leg, shown separately from router-validated geometry. */
  manualDrawingGeometry?: RouteGeometry | null
  /** Faded alternate route geometries (non-selected opciones). */
  alternateGeometries?: RouteGeometry[] | null
  hoverPoint?: LatLng | null
  /** Wind overlay along the route (segments + arrows) for a selected hour/window. */
  windOverlay?: FeatureCollection | null
  windCaption?: string | null
  /** Surface-colored segments (paved / unpaved / unknown). */
  surfaceOverlay?: FeatureCollection | null
  showUserLocation?: LatLng | null
  /** Keep the camera on the user (navigation / recording). */
  followUser?: boolean
  /** When false, hide wind barbs/chevrons/icons (colored segments stay). */
  showWindArrows?: boolean
  /** Show Plano/3D toggle (default true). */
  showTerrainToggle?: boolean
  /** Force 3D on/off; omit to use saved preference (default on). */
  terrain3d?: boolean
  /** Free OSM signed cycle-network overlay (EuroVelo, Vías Verdes…) — opt-in, off by default. */
  showCycleNetwork?: boolean
  /** Route POI overlay (water, food, bike services, viewpoints, rail stops). */
  showWaterSources?: boolean
  waterOverlay?: FeatureCollection | null
  interactive?: boolean
  onMapClick?: (position: LatLng) => void
  onWaypointDrag?: (id: string, position: LatLng) => void
  className?: string
  fitKey?: string
  /** Ruta coloreada por pendiente y marcas de km (pantalla de ruta). */
  slopeOverlay?: SlopeOverlay | null
  /** Cabeceras decorativas: sin botones de zoom/pantalla completa/ubicación y créditos plegados. */
  hideControls?: boolean
  /** Fuerza un estilo concreto e ignora la elección del usuario (cabeceras con texto claro encima). */
  forceStyle?: ResolvedMapStyle
}

const SURFACE_COLOR_EXPR: maplibregl.ExpressionSpecification = [
  'match',
  ['get', 'kind'],
  'paved',
  '#0d3b2b',
  'unpaved',
  '#8b5a2b',
  /* unknown */ '#94a3b8',
]

function ensureRouteLayers(map: Map) {
  if (!map.getSource('route')) {
    map.addSource('route', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getLayer('route-line-casing')) {
    map.addLayer({
      id: 'route-line-casing',
      type: 'line',
      source: 'route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#04140e',
        'line-width': 12,
        'line-opacity': 0.55,
      },
    })
  }

  if (!map.getLayer('route-line')) {
    map.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#d6ff4b',
        'line-width': 6,
        'line-opacity': 1,
      },
    })
  }

  if (!map.getSource('route-manual-segments')) {
    map.addSource('route-manual-segments', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }
  if (!map.getLayer('route-manual-segments-line')) {
    map.addLayer({
      id: 'route-manual-segments-line',
      type: 'line',
      source: 'route-manual-segments',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#ea580c',
        'line-width': 7,
        'line-opacity': 0.96,
        'line-dasharray': [2.4, 1.3],
      },
    })
  }

  if (!map.getSource('route-manual-drawing')) {
    map.addSource('route-manual-drawing', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }
  if (!map.getLayer('route-manual-drawing-line')) {
    map.addLayer({
      id: 'route-manual-drawing-line',
      type: 'line',
      source: 'route-manual-drawing',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#f97316',
        'line-width': 5,
        'line-opacity': 0.95,
        'line-dasharray': [1.2, 1.2],
      },
    })
  }

  if (!map.getSource('route-alts')) {
    map.addSource('route-alts', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }
  if (!map.getLayer('route-alts-line')) {
    // Under the main route so the active option stays dominant.
    map.addLayer(
      {
        id: 'route-alts-line',
        type: 'line',
        source: 'route-alts',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#64748b',
          'line-width': 4,
          'line-opacity': 0.55,
          'line-dasharray': [1.2, 1.6],
        },
      },
      'route-line-casing',
    )
  }
}

/**
 * Red ciclista señalizada (EuroVelo, Vías Verdes, redes locales, BTT) desde OSM,
 * en celdas GeoJSON cacheadas por el Worker. Solo visual: nunca alimenta el routing.
 * Se inserta bajo la ruta para que la línea de la ruta quede siempre encima.
 */
const cycleCellCache = new globalThis.Map<string, GeoJSON.Feature[]>()
const cycleCellPending = new Set<string>()

function ensureCycleNetworkLayer(map: Map) {
  if (!map.getSource('cycle-network')) {
    map.addSource('cycle-network', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
      attribution: CYCLE_NETWORK_ATTRIBUTION,
    })
  }
  if (!map.getLayer('cycle-network-layer')) {
    const beforeId = map.getLayer('route-line-casing') ? 'route-line-casing' : undefined
    map.addLayer(
      {
        id: 'cycle-network-layer',
        type: 'line',
        source: 'cycle-network',
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'kind'], 'mtb'],
            '#b45309',
            ['match', ['get', 'network'], 'icn', '#7c3aed', 'ncn', '#9333ea', 'rcn', '#2563eb', '#0891b2'],
          ],
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.5, 14, 3.5],
          'line-opacity': 0.75,
          'line-dasharray': ['case', ['==', ['get', 'kind'], 'mtb'], ['literal', [2, 1.5]], ['literal', [1, 0]]],
        },
      },
      beforeId,
    )
  }
}

function setCycleNetworkVisible(map: Map, visible: boolean) {
  if (!map.getLayer('cycle-network-layer')) return
  map.setLayoutProperty('cycle-network-layer', 'visibility', visible ? 'visible' : 'none')
  if (visible) void refreshCycleNetwork(map)
}

function paintCycleCells(map: Map) {
  const source = map.getSource('cycle-network') as maplibregl.GeoJSONSource | undefined
  if (!source) return
  const features: GeoJSON.Feature[] = []
  for (const list of cycleCellCache.values()) features.push(...list)
  source.setData({ type: 'FeatureCollection', features })
}

async function refreshCycleNetwork(map: Map) {
  if (!map.getLayer('cycle-network-layer')) return
  if (map.getLayoutProperty('cycle-network-layer', 'visibility') !== 'visible') return
  if (map.getZoom() < CYCLE_NETWORK_MIN_ZOOM) return
  const api = import.meta.env.VITE_PEDALMAP_API_URL?.replace(/\/+$/, '')
  if (!api) return
  const b = map.getBounds()
  const cells = cellsForBounds(b.getSouth(), b.getWest(), b.getNorth(), b.getEast())
  const todo = cells.filter(([lat, lon]) => {
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`
    return !cycleCellCache.has(key) && !cycleCellPending.has(key)
  })
  if (!todo.length) return
  const headers = await routingAuthHeaders({ Accept: 'application/json' })
  await Promise.all(
    todo.map(async ([lat, lon]) => {
      const key = `${lat.toFixed(2)},${lon.toFixed(2)}`
      cycleCellPending.add(key)
      try {
        const half = CYCLE_CELL_DEG / 2
        const res = await fetch(`${api}/osm/cycle-routes/cell?lat=${lat + half}&lon=${lon + half}`, { headers })
        if (!res.ok) return
        const data = (await res.json()) as { features?: GeoJSON.Feature[] }
        cycleCellCache.set(key, data.features ?? [])
      } catch {
        // celda sin datos: se reintentará al mover el mapa
      } finally {
        cycleCellPending.delete(key)
      }
    }),
  )
  paintCycleCells(map)
}

/** Shared marker layers for the route's static OSM POIs. */

const POI_LAYERS = ['water-sources-icons', 'water-sources-circles']

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
}

function formatKm(meters: unknown): string {
  const m = Number(meters)
  if (!Number.isFinite(m)) return ''
  return m < 1000
    ? `${Math.round(m)} m`
    : `${(m / 1000).toLocaleString(APP_LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`
}

/** Detalle de un punto de interés al tocarlo en el mapa. */
export function poiPopupHtml(props: Record<string, unknown>, lngLat: { lng: number; lat: number }): string {
  const category = String(props.category ?? '') as keyof typeof POI_CATEGORY_STYLE
  const style = POI_CATEGORY_STYLE[category]
  const rawName = String(props.name ?? '')
  const name = escapeHtml(rawName && rawName !== props.label ? rawName : dataLabel(String(props.label ?? '')))
  const label = escapeHtml(dataLabel(String(props.label ?? '')))
  const along = formatKm(props.distanceAlongRouteMeters)
  const from = formatKm(props.distanceFromRouteMeters)
  const osm = typeof props.osmUrl === 'string' && props.osmUrl.startsWith('https://www.openstreetmap.org/') ? props.osmUrl : ''
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lngLat.lat.toFixed(6)},${lngLat.lng.toFixed(6)}&travelmode=bicycling`
  return `<div class="pm-poi-popup" style="min-width:190px;font-family:inherit">
    <div style="display:flex;align-items:center;gap:8px">
      <span style="display:inline-flex;width:26px;height:26px;border-radius:999px;align-items:center;justify-content:center;background:${style?.color ?? '#475569'};font-size:14px">${style?.emoji ?? '📍'}</span>
      <div><div style="font-weight:700;color:#0d3b2b;font-size:14px;line-height:1.2">${name}</div>
      <div style="font-size:11px;color:#5b6b63">${label}</div></div>
    </div>
    <div style="margin-top:6px;font-size:12px;color:#33433b">${escapeHtml(t('mapPoi.where', { along, from }))}</div>
    <div style="margin-top:8px;display:flex;gap:10px;font-size:12px;font-weight:600">
      <a href="${directions}" target="_blank" rel="noopener noreferrer" style="color:#0d6b4b">${escapeHtml(t('common.directions'))}</a>
      ${osm ? `<a href="${escapeHtml(osm)}" target="_blank" rel="noopener noreferrer" style="color:#0d6b4b">${escapeHtml(t('roadbook.osm'))}</a>` : ''}
    </div>
    <div style="margin-top:6px;font-size:10px;color:#7a8a82">${escapeHtml(t('mapPoi.note'))}</div>
  </div>`
}

function ensureWaterLayers(map: Map) {
  if (!map.getSource('water-sources')) {
    map.addSource('water-sources', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getLayer('water-sources-circles')) {
    map.addLayer({
      id: 'water-sources-circles',
      type: 'circle',
      source: 'water-sources',
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          10,
          10,
          14,
          16,
        ],
        'circle-color': [
          'match',
          ['get', 'category'],
          'water', '#2563eb',
          'food', '#d97706',
          'bike_service', '#059669',
          'viewpoint', '#8b5cf6',
          'rail_station', '#475569',
          '#3b82f6',
        ],
        // Las categorías se ven con el icono (water-sources-icons); el círculo
        // queda como zona táctil más amplia para abrir los detalles.
        'circle-stroke-width': 0,
        'circle-opacity': 0,
      },
    })
  }

  for (const category of ROUTE_POI_CATEGORIES) {
    const id = poiIconId(category)
    if (map.hasImage(id)) continue
    const icon = drawPoiIcon(category, 2)
    if (icon) map.addImage(id, icon, { pixelRatio: 2 })
  }
  if (!map.getLayer('water-sources-icons')) {
    map.addLayer({
      id: 'water-sources-icons',
      type: 'symbol',
      source: 'water-sources',
      layout: {
        'icon-image': ['concat', 'poi-', ['get', 'category']],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.7, 13, 0.95, 16, 1.1],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('water-sources-labels')) {
    map.addLayer({
      id: 'water-sources-labels',
      type: 'symbol',
      source: 'water-sources',
      minzoom: 13,
      layout: {
        'text-field': ['get', 'name'],
        'text-size': 10,
        'text-offset': [0, 1.4],
        'text-anchor': 'top',
        'text-allow-overlap': false,
        'text-ignore-placement': false,
        'text-optional': true,
      },
      paint: {
        'text-color': '#0d3b2b',
        'text-halo-color': 'rgba(255,255,255,0.9)',
        'text-halo-width': 1.5,
      },
    })
  }
}

function applyWaterOverlay(map: Map, overlay: FeatureCollection | null | undefined) {
  if (!canPaintOverlays(map)) return false
  ensureWaterLayers(map)
  const source = map.getSource('water-sources') as maplibregl.GeoJSONSource | undefined
  if (!source) return false
  source.setData(overlay ?? { type: 'FeatureCollection', features: [] })
  return true
}

function setWaterLayersVisible(map: Map, visible: boolean) {
  const value = visible ? 'visible' : 'none'
  for (const id of ['water-sources-circles', 'water-sources-icons', 'water-sources-labels']) {
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', value)
    }
  }
}

function ensureSurfaceLayers(map: Map) {
  if (!map.getSource('route-surface')) {
    map.addSource('route-surface', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }
  if (!map.getLayer('route-surface-line')) {
    map.addLayer({
      id: 'route-surface-line',
      type: 'line',
      source: 'route-surface',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': SURFACE_COLOR_EXPR,
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8,
          5,
          12,
          8,
          15,
          12,
        ],
        'line-opacity': 0.95,
      },
    })
  }
}

function applySurfaceOverlay(map: Map, overlay: FeatureCollection | null | undefined) {
  if (!canPaintOverlays(map)) return false
  ensureRouteLayers(map)
  ensureSurfaceLayers(map)
  const source = map.getSource('route-surface') as maplibregl.GeoJSONSource | undefined
  if (!source) return false
  const hasSurface = Boolean(overlay?.features?.length)
  source.setData(overlay ?? { type: 'FeatureCollection', features: [] })
  if (map.getLayer('route-line')) {
    map.setPaintProperty('route-line', 'line-opacity', hasSurface ? 0.15 : 1)
    map.setPaintProperty('route-line', 'line-width', hasSurface ? 3 : 6)
  }
  if (map.getLayer('route-surface-line')) map.moveLayer('route-surface-line')
  return true
}

function createWindArrowImage(
  fill: string,
): { data: Uint8Array; width: number; height: number } {
  const width = 64
  const height = 64
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return { data: new Uint8Array(width * height * 4), width, height }
  }
  ctx.clearRect(0, 0, width, height)
  ctx.translate(width / 2, height / 2)
  // Compact halo so the glyph sits inside the wind route stripe.
  ctx.beginPath()
  ctx.arc(0, 0, 14, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.fill()
  // Arrow tip points UP (north). With icon-rotation-alignment:map, rotate = bearing.
  ctx.beginPath()
  ctx.moveTo(0, -15)
  ctx.lineTo(9, 11)
  ctx.lineTo(0, 5)
  ctx.lineTo(-9, 11)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#04140e'
  ctx.stroke()
  const imageData = ctx.getImageData(0, 0, width, height)
  return { data: new Uint8Array(imageData.data), width, height }
}

const WIND_ARROW_IMAGES: Record<string, string> = {
  'wind-arrow-cola-v3': '#16a34a',
  'wind-arrow-lateral-v3': '#0284c7',
  'wind-arrow-cara-v3': '#ea580c',
}

function ensureWindArrowImages(map: Map) {
  for (const [id, fill] of Object.entries(WIND_ARROW_IMAGES)) {
    if (map.hasImage(id)) continue
    try {
      const img = createWindArrowImage(fill)
      // MapLibre accepts { width, height, data }; avoid pixelRatio quirks that shrink icons to invisible.
      map.addImage(id, img)
    } catch (error) {
      console.warn('[maplibre] wind arrow image', id, error)
    }
  }
}

function removeLayerIfExists(map: Map, id: string) {
  if (map.getLayer(id)) map.removeLayer(id)
}

/**
 * Style JSON may be ready while DEM tiles are still loading.
 * MapLibre's isStyleLoaded() waits for ALL sources (including terrain) — too strict
 * for GeoJSON route/wind overlays and was blanking the map after enabling 3D.
 */
function canPaintOverlays(map: Map): boolean {
  try {
    return Boolean(map.getStyle()?.layers?.length)
  } catch {
    return false
  }
}

/** Keep route + wind above basemap / hillshade after terrain swaps. */
function raiseRouteOverlayLayers(map: Map) {
  for (const id of [
    'route-alts-line',
    'route-line-casing',
    'route-line',
    'route-manual-segments-line',
    'route-manual-drawing-line',
    'route-surface-line',
    'route-slope-line',
    'route-km-circle',
    'route-km-label',
    'route-wind-segments',
    'route-wind-barbs',
    'route-wind-arrowheads',
    'route-wind-arrows',
    'route-wind-labels',
    'water-sources-circles',
    'water-sources-icons',
    'water-sources-labels',
  ]) {
    if (map.getLayer(id)) {
      try {
        map.moveLayer(id)
      } catch {
        /* ignore */
      }
    }
  }
}

/** Attach free Mapterhorn DEM + hillshade. Safe to call after style load / style swap. */
export function ensureTerrainLayers(map: Map) {
  if (!map.getSource(MAP_TERRAIN_SOURCE_ID)) {
    map.addSource(MAP_TERRAIN_SOURCE_ID, {
      type: 'raster-dem',
      url: MAP_TERRAIN_TILEJSON,
      tileSize: 512,
      encoding: 'terrarium',
      attribution: '© Mapterhorn',
    })
  }
  if (!map.getSource(MAP_HILLSHADE_SOURCE_ID)) {
    map.addSource(MAP_HILLSHADE_SOURCE_ID, {
      type: 'raster-dem',
      url: MAP_TERRAIN_TILEJSON,
      tileSize: 512,
      encoding: 'terrarium',
    })
  }
  if (!map.getLayer(MAP_HILLSHADE_LAYER_ID)) {
    // Prefer under the route casing so the track stays readable.
    const beforeId = map.getLayer('route-line-casing')
      ? 'route-line-casing'
      : map.getLayer('route-line')
        ? 'route-line'
        : undefined
    map.addLayer(
      {
        id: MAP_HILLSHADE_LAYER_ID,
        type: 'hillshade',
        source: MAP_HILLSHADE_SOURCE_ID,
        layout: { visibility: 'visible' },
        paint: {
          'hillshade-shadow-color': '#2c2416',
          'hillshade-highlight-color': '#f5f0e6',
          'hillshade-accent-color': '#5c4a32',
          'hillshade-exaggeration': 0.45,
        },
      },
      beforeId,
    )
  }
}

export function setMapTerrainEnabled(map: Map, enabled: boolean) {
  ensureTerrainLayers(map)
  if (enabled) {
    map.setTerrain({ source: MAP_TERRAIN_SOURCE_ID, exaggeration: 1.25 })
    if (map.getLayer(MAP_HILLSHADE_LAYER_ID)) {
      map.setLayoutProperty(MAP_HILLSHADE_LAYER_ID, 'visibility', 'visible')
    }
  } else {
    map.setTerrain(null)
    if (map.getLayer(MAP_HILLSHADE_LAYER_ID)) {
      map.setLayoutProperty(MAP_HILLSHADE_LAYER_ID, 'visibility', 'none')
    }
  }
  syncHillshade(map)
  raiseRouteOverlayLayers(map)
}

/**
 * Wind visuals use dedicated sources so Point + LineString never share a bucket,
 * and segment colors use discrete match() (not float interpolate).
 */
function ensureWindLayers(map: Map) {
  ensureWindArrowImages(map)

  if (!map.getSource('route-wind-lines')) {
    map.addSource('route-wind-lines', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }
  if (!map.getSource('route-wind-points')) {
    map.addSource('route-wind-points', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getLayer('route-wind-segments')) {
    map.addLayer({
      id: 'route-wind-segments',
      type: 'line',
      source: 'route-wind-lines',
      filter: ['==', ['get', 'kind'], 'segment'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8,
          7,
          12,
          11,
          15,
          16,
        ],
        'line-opacity': 1,
        'line-color': WIND_COLOR_EXPR,
      },
    })
  }

  if (!map.getLayer('route-wind-barbs')) {
    map.addLayer({
      id: 'route-wind-barbs',
      type: 'line',
      source: 'route-wind-lines',
      filter: ['==', ['get', 'kind'], 'barb'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8,
          3.5,
          12,
          5,
          15,
          6.5,
        ],
        'line-opacity': 1,
        'line-color': WIND_COLOR_EXPR,
      },
    })
  }

  if (!map.getLayer('route-wind-arrowheads')) {
    map.addLayer({
      id: 'route-wind-arrowheads',
      type: 'line',
      source: 'route-wind-lines',
      filter: ['==', ['get', 'kind'], 'arrowhead'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8,
          4,
          12,
          6.5,
          15,
          8,
        ],
        'line-opacity': 1,
        'line-color': WIND_COLOR_EXPR,
      },
    })
  }

  if (!map.getLayer('route-wind-arrows')) {
    map.addLayer({
      id: 'route-wind-arrows',
      type: 'symbol',
      source: 'route-wind-points',
      filter: ['==', ['get', 'kind'], 'arrow'],
      layout: {
        'icon-image': [
          'match',
          ['get', 'relative'],
          'cola',
          'wind-arrow-cola-v3',
          'cara',
          'wind-arrow-cara-v3',
          'wind-arrow-lateral-v3',
        ],
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8,
          0.55,
          11,
          0.7,
          14,
          0.85,
        ],
        'icon-rotate': ['to-number', ['get', 'windTowardDeg']],
        'icon-rotation-alignment': 'map',
        'icon-pitch-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
        'icon-padding': 0,
        'symbol-placement': 'point',
      },
      paint: {
        'icon-opacity': 0.95,
      },
    })
  }

  if (!map.getLayer('route-wind-labels')) {
    map.addLayer({
      id: 'route-wind-labels',
      type: 'symbol',
      source: 'route-wind-points',
      minzoom: 11,
      filter: [
        'all',
        ['==', ['get', 'kind'], 'arrow'],
        ['!=', ['get', 'legLabel'], ''],
      ],
      layout: {
        'text-field': ['get', 'legLabel'],
        'text-size': 10,
        'text-offset': [0, 1.35],
        'text-anchor': 'top',
        'text-allow-overlap': false,
        'text-ignore-placement': false,
        'text-optional': true,
      },
      paint: {
        'text-color': '#0d3b2b',
        'text-halo-color': 'rgba(255,255,255,0.95)',
        'text-halo-width': 1.8,
      },
    })
  }

  for (const id of [
    'route-wind-segments',
    'route-wind-barbs',
    'route-wind-arrowheads',
    'route-wind-arrows',
    'route-wind-labels',
  ]) {
    if (map.getLayer(id)) map.moveLayer(id)
  }
}

function setBaseRoutePaint(map: Map, windActive: boolean) {
  if (map.getLayer('route-line')) {
    if (windActive) {
      // Hide lime base — wind segments become the visible route color
      map.setPaintProperty('route-line', 'line-opacity', 0)
      map.setPaintProperty('route-line', 'line-width', 2)
    } else {
      map.setPaintProperty('route-line', 'line-color', '#d6ff4b')
      map.setPaintProperty('route-line', 'line-opacity', 1)
      map.setPaintProperty('route-line', 'line-width', 6)
    }
  }
  if (map.getLayer('route-line-casing')) {
    map.setPaintProperty('route-line-casing', 'line-opacity', windActive ? 0.15 : 0.55)
    map.setPaintProperty('route-line-casing', 'line-width', windActive ? 14 : 12)
  }
}

function applyAlternateGeometries(map: Map, alts: RouteGeometry[] | null | undefined) {
  if (!canPaintOverlays(map)) return false
  ensureRouteLayers(map)
  const source = map.getSource('route-alts') as maplibregl.GeoJSONSource | undefined
  if (!source) return false
  const features = (alts ?? [])
    .filter((g) => (g.coordinates?.length ?? 0) >= 2)
    .map((g, i) => ({
      type: 'Feature' as const,
      properties: { i },
      geometry: g,
    }))
  source.setData({ type: 'FeatureCollection', features })
  return true
}

function applyManualRouteGeometries(
  map: Map,
  geometries: RouteGeometry[] | null | undefined,
) {
  if (!canPaintOverlays(map)) return false
  ensureRouteLayers(map)
  const source = map.getSource('route-manual-segments') as
    | maplibregl.GeoJSONSource
    | undefined
  if (!source) return false
  const features = (geometries ?? [])
    .filter((geometry) => geometry.coordinates.length >= 2)
    .map((geometry, index) => ({
      type: 'Feature' as const,
      properties: { segmentIndex: index },
      geometry,
    }))
  source.setData({ type: 'FeatureCollection', features })
  return true
}

function applyManualDrawingGeometry(
  map: Map,
  geometry: RouteGeometry | null | undefined,
) {
  if (!canPaintOverlays(map)) return false
  ensureRouteLayers(map)
  const source = map.getSource('route-manual-drawing') as
    | maplibregl.GeoJSONSource
    | undefined
  if (!source) return false
  if (!geometry || geometry.coordinates.length < 2) {
    source.setData({ type: 'FeatureCollection', features: [] })
    return true
  }
  source.setData({
    type: 'Feature',
    properties: {},
    geometry,
  })
  return true
}

function applyGeometry(
  map: Map,
  geo: RouteGeometry | null | undefined,
  fit: boolean,
  terrain3d = false,
) {
  if (!canPaintOverlays(map)) return false

  ensureRouteLayers(map)
  ensureSurfaceLayers(map)
  ensureWindLayers(map)
  const source = map.getSource('route') as maplibregl.GeoJSONSource | undefined
  if (!source) return false

  if (!geo || geo.coordinates.length < 2) {
    source.setData({ type: 'FeatureCollection', features: [] })
    return true
  }

  source.setData({
    type: 'Feature',
    properties: {},
    geometry: geo,
  })

  if (fit) {
    fitMapToGeometry(map, geo, { terrain3d })
  }

  return true
}

/** Pan/zoom the camera to the route LineString (used after GPX import / new geometry). */
export function fitMapToGeometry(
  map: Map,
  geo: RouteGeometry,
  opts?: {
    padding?: number
    duration?: number
    /** Pitch + bearing along the route (Strava-like reveal). */
    terrain3d?: boolean
  },
) {
  if (geo.coordinates.length < 2) return
  const bounds = geo.coordinates.reduce(
    (b, c) => b.extend(c as [number, number]),
    new maplibregl.LngLatBounds(
      geo.coordinates[0] as [number, number],
      geo.coordinates[0] as [number, number],
    ),
  )
  const padding = opts?.padding ?? 56
  const terrain3d = Boolean(opts?.terrain3d)
  const duration = opts?.duration ?? (terrain3d ? 1100 : 750)
  const bearing = terrain3d
    ? routeStartBearing(geo.coordinates as [number, number][])
    : 0
  const pitch = terrain3d ? 52 : 0
  const run = () => {
    try {
      map.resize()
    } catch {
      /* ignore */
    }
    map.fitBounds(bounds, {
      padding,
      duration,
      maxZoom: terrain3d ? 13.5 : 14,
      pitch,
      bearing,
      essential: true,
    })
  }
  // Guard against zero-size containers (fitBounds then no-ops / jumps oddly).
  const canvas = map.getCanvas()
  if (canvas.clientWidth < 32 || canvas.clientHeight < 32) {
    map.once('idle', () => {
      requestAnimationFrame(run)
    })
    return
  }
  // Double rAF: layout after navigating to /ruta often settles one frame late.
  requestAnimationFrame(() => requestAnimationFrame(run))
}

function splitWindOverlay(overlay: FeatureCollection | null | undefined): {
  lines: FeatureCollection<LineString>
  points: FeatureCollection<Point>
  hasWind: boolean
} {
  const emptyLines: FeatureCollection<LineString> = { type: 'FeatureCollection', features: [] }
  const emptyPoints: FeatureCollection<Point> = { type: 'FeatureCollection', features: [] }
  if (!overlay?.features?.length) {
    return { lines: emptyLines, points: emptyPoints, hasWind: false }
  }

  const lines: FeatureCollection<LineString> = { type: 'FeatureCollection', features: [] }
  const points: FeatureCollection<Point> = { type: 'FeatureCollection', features: [] }

  for (const f of overlay.features) {
    if (!f.geometry) continue
    if (f.geometry.type === 'LineString') {
      lines.features.push(f as Feature<LineString>)
    } else if (f.geometry.type === 'Point') {
      points.features.push(f as Feature<Point>)
    }
  }

  return {
    lines,
    points,
    hasWind: lines.features.length > 0 || points.features.length > 0,
  }
}

function applyWindOverlay(map: Map, overlay: FeatureCollection | null | undefined) {
  if (!canPaintOverlays(map)) return false
  ensureRouteLayers(map)
  // Upgrade path: older sessions may lack arrowhead layer — rebuild wind stack once.
  if (overlay?.features?.length && !map.getLayer('route-wind-arrowheads')) {
    rebuildWindLayers(map)
  } else {
    ensureWindLayers(map)
  }

  const lineSource = map.getSource('route-wind-lines') as maplibregl.GeoJSONSource | undefined
  const pointSource = map.getSource('route-wind-points') as maplibregl.GeoJSONSource | undefined
  if (!lineSource || !pointSource) return false

  const { lines, points, hasWind } = splitWindOverlay(overlay)
  lineSource.setData(lines)
  pointSource.setData(points)
  setBaseRoutePaint(map, hasWind)
  if (map.getLayer('route-surface-line')) {
    map.setLayoutProperty('route-surface-line', 'visibility', hasWind ? 'none' : 'visible')
  }

  // Ensure wind stays on top after style/route updates
  for (const id of [
    'route-wind-segments',
    'route-wind-barbs',
    'route-wind-arrowheads',
    'route-wind-arrows',
    'route-wind-labels',
  ]) {
    if (map.getLayer(id)) map.moveLayer(id)
  }

  map.triggerRepaint()
  return true
}

function setWindArrowLayersVisible(map: Map, visible: boolean) {
  const value = visible ? 'visible' : 'none'
  for (const id of [
    'route-wind-barbs',
    'route-wind-arrowheads',
    'route-wind-arrows',
    'route-wind-labels',
  ]) {
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', value)
    }
  }
}

/** Full rebuild of wind layers (recovers from style glitches / missing images). */
function rebuildWindLayers(map: Map) {
  for (const id of [
    'route-wind-labels',
    'route-wind-arrows',
    'route-wind-arrowheads',
    'route-wind-barbs',
    'route-wind-segments',
  ]) {
    removeLayerIfExists(map, id)
  }
  // Keep sources; only refresh images + layers
  ensureWindArrowImages(map)
  ensureWindLayers(map)
}

export function MapView({
  waypoints,
  geometry,
  manualRouteGeometries,
  manualDrawingGeometry,
  alternateGeometries = null,
  hoverPoint,
  windOverlay,
  windCaption,
  surfaceOverlay,
  showUserLocation,
  followUser = false,
  showWindArrows = true,
  showTerrainToggle = true,
  terrain3d: terrain3dProp,
  showCycleNetwork = false,
  showWaterSources = false,
  waterOverlay,
  interactive = true,
  onMapClick,
  onWaypointDrag,
  className,
  fitKey,
  hideControls = false,
  forceStyle,
  slopeOverlay,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<Map | null>(null)
  const markersRef = useRef<Marker[]>([])
  const hoverMarkerRef = useRef<Marker | null>(null)
  const userMarkerRef = useRef<Marker | null>(null)
  const followUserRef = useRef(followUser)
  const geometryRef = useRef<RouteGeometry | null | undefined>(geometry)
  const manualRouteGeometriesRef = useRef<RouteGeometry[] | null | undefined>(manualRouteGeometries)
  const manualDrawingRef = useRef<RouteGeometry | null | undefined>(manualDrawingGeometry)
  const altsRef = useRef<RouteGeometry[] | null | undefined>(alternateGeometries)
  const windRef = useRef<FeatureCollection | null | undefined>(windOverlay)
  const surfaceRef = useRef<FeatureCollection | null | undefined>(surfaceOverlay)
  const slopeRef = useRef<SlopeOverlay | null | undefined>(slopeOverlay)
  const waterRef = useRef<FeatureCollection | null | undefined>(waterOverlay)
  const onMapClickRef = useRef(onMapClick)
  const showWindArrowsRef = useRef(showWindArrows)
  const fitKeyRef = useRef(fitKey)
  const lastFittedKeyRef = useRef<string | undefined>(undefined)
  const terrain3dRef = useRef(false)
  const [terrain3d, setTerrain3d] = useState(() =>
    terrain3dProp !== undefined ? terrain3dProp : readMap3dPreference(true),
  )
  const showCycleNetworkRef = useRef(showCycleNetwork)
  const resolvedStyleRef = useRef<ResolvedMapStyle>(forceStyle ?? resolveMapStyleChoice(getMapStyleChoice()))
  const [styleChoice, setStyleChoiceState] = useState<MapStyleChoice>(getMapStyleChoice)
  const [stylePickerOpen, setStylePickerOpen] = useState(false)
  const hasWindOverlay = Boolean(windOverlay?.features?.length)
  followUserRef.current = followUser
  geometryRef.current = geometry
  manualRouteGeometriesRef.current = manualRouteGeometries
  manualDrawingRef.current = manualDrawingGeometry
  altsRef.current = alternateGeometries
  windRef.current = windOverlay
  surfaceRef.current = surfaceOverlay
  slopeRef.current = slopeOverlay
  waterRef.current = waterOverlay
  onMapClickRef.current = onMapClick
  showWindArrowsRef.current = showWindArrows
  fitKeyRef.current = fitKey
  terrain3dRef.current = terrain3d
  showCycleNetworkRef.current = showCycleNetwork

  useEffect(() => {
    if (terrain3dProp === undefined) return
    setTerrain3d(terrain3dProp)
  }, [terrain3dProp])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const container = containerRef.current
    let cancelled = false
    let map: Map | null = null
    let ro: ResizeObserver | null = null

    void buildMapStyle(resolvedStyleRef.current).then((style) => {
      if (cancelled || !container) return
      map = new maplibregl.Map({
        container,
        style: style as string,
        center: [homeCenter().lng, homeCenter().lat],
        zoom: 10,
        pitch: terrain3dRef.current ? 45 : 0,
        maxPitch: 85,
        attributionControl: { compact: true },
      })

      if (!hideControls) {
        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
        map.addControl(new maplibregl.FullscreenControl(), 'top-right')
        map.addControl(
          new maplibregl.GeolocateControl({
            positionOptions: { enableHighAccuracy: true },
            trackUserLocation: false,
          }),
          'top-right',
        )
      } else {
        const fold = () =>
          container.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
        map.once('load', fold)
        map.once('idle', fold)
      }

      const paintFromRef = (fit: boolean) => {
        if (!map) return
        const key = fitKeyRef.current
        const shouldFit = fit && Boolean(key)
        const ok = applyGeometry(map, geometryRef.current, shouldFit, terrain3dRef.current)
        if (shouldFit && ok && key) lastFittedKeyRef.current = key
        applySurfaceOverlay(map, surfaceRef.current)
        applySlopeOverlay(map, slopeRef.current, isDarkMapStyle(resolvedStyleRef.current))
        applySurfaceTheme(map, isDarkMapStyle(resolvedStyleRef.current))
        applyWindOverlay(map, windRef.current)
        setWindArrowLayersVisible(map, showWindArrowsRef.current)
        ensureCycleNetworkLayer(map)
        setCycleNetworkVisible(map, showCycleNetworkRef.current)
      }

      const resize = () => {
        if (!map) return
        map.resize()
        // After layout settles (e.g. navigating to /ruta after GPX), refit once.
        const key = fitKeyRef.current
        const geo = geometryRef.current
        if (key && geo && geo.coordinates.length >= 2 && lastFittedKeyRef.current !== key) {
          requestAnimationFrame(() => {
            if (!mapRef.current) return
            const ok = applyGeometry(
              mapRef.current,
              geometryRef.current,
              true,
              terrain3dRef.current,
            )
            if (ok) lastFittedKeyRef.current = key
          })
        }
      }

      map.on('load', () => {
        // Paint route/wind FIRST — enabling DEM before paint makes isStyleLoaded() false
        // and used to blank the track until a full remount.
        resize()
        requestAnimationFrame(() => {
          resize()
          paintFromRef(true)
          raiseRouteOverlayLayers(map!)
          // Terrain after overlays exist; re-assert paint once DEM settles.
          map!.once('idle', () => {
            try {
              setMapTerrainEnabled(map!, terrain3dRef.current)
            } catch (err) {
              console.warn('[maplibre] terrain', err)
            }
            paintFromRef(false)
            raiseRouteOverlayLayers(map!)
          })
        })
      })
      // Repair missing overlay layers after style swaps / DEM source churn.
      const repairOverlays = () => {
        if (!map || !canPaintOverlays(map)) return
        try {
          if (terrain3dRef.current && !map.getSource(MAP_TERRAIN_SOURCE_ID)) {
            setMapTerrainEnabled(map, true)
          }
        } catch {
          /* ignore */
        }
        const needsRoute =
          Boolean(geometryRef.current?.coordinates?.length) && !map.getLayer('route-line')
        const needsWind =
          Boolean(windRef.current?.features?.length) && !map.getLayer('route-wind-segments')
        const needsSurface =
          Boolean(surfaceRef.current?.features?.length) && !map.getLayer('route-surface-line')
        const needsCycleNetwork =
          showCycleNetworkRef.current && !map.getLayer('cycle-network-layer')
        const needsWater =
          Boolean(waterRef.current?.features?.length) && !map.getLayer('water-sources-circles')
        if (!needsRoute && !needsWind && !needsSurface && !needsCycleNetwork && !needsWater) return
        if (needsWind) rebuildWindLayers(map)
        paintFromRef(false)
        raiseRouteOverlayLayers(map)
      }
      map.on('styledata', repairOverlays)
      map.on('idle', repairOverlays)
      map.on('error', (e) => {
        console.error('[maplibre]', e.error ?? e)
      })

      ro = new ResizeObserver(() => resize())
      ro.observe(container)

      let poiPopup: maplibregl.Popup | null = null
      map.on('moveend', () => {
        if (map) void refreshCycleNetwork(map)
      })

      map.on('click', (e: MapMouseEvent) => {
        // Tocar un punto de interés abre sus detalles y NO añade un punto de ruta.
        const layers = POI_LAYERS.filter((id) => map?.getLayer(id))
        const hit = layers.length
          ? map?.queryRenderedFeatures(e.point, { layers })?.find((f) => f.properties?.kind === 'route_poi')
          : undefined
        if (hit && map) {
          const coords = (hit.geometry as Point).coordinates as [number, number]
          poiPopup?.remove()
          poiPopup = new maplibregl.Popup({ closeButton: true, maxWidth: '280px', offset: 14 })
            .setLngLat(coords)
            .setHTML(poiPopupHtml(hit.properties ?? {}, { lng: coords[0], lat: coords[1] }))
            .addTo(map)
          return
        }
        onMapClickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng })
      })
      for (const id of POI_LAYERS) {
        map.on('mouseenter', id, () => {
          if (map) map.getCanvas().style.cursor = 'pointer'
        })
        map.on('mouseleave', id, () => {
          if (map) map.getCanvas().style.cursor = ''
        })
      }

      mapRef.current = map
    })

    return () => {
      cancelled = true
      ro?.disconnect()
      markersRef.current.forEach((m) => m.remove())
      hoverMarkerRef.current?.remove()
      userMarkerRef.current?.remove()
      map?.remove()
      if (mapRef.current === map) mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !canPaintOverlays(map)) return
    try {
      setMapTerrainEnabled(map, terrain3d)
    } catch (err) {
      console.warn('[maplibre] terrain toggle', err)
    }
    applyGeometry(map, geometryRef.current, false, terrain3d)
    applySurfaceOverlay(map, surfaceRef.current)
    applySlopeOverlay(map, slopeRef.current, isDarkMapStyle(resolvedStyleRef.current))
    applyWindOverlay(map, windRef.current)
    setWindArrowLayersVisible(map, showWindArrowsRef.current)
    raiseRouteOverlayLayers(map)
    if (!terrain3d) {
      map.easeTo({ pitch: 0, bearing: 0, duration: 500, essential: true })
    } else if (geometryRef.current && geometryRef.current.coordinates.length >= 2) {
      fitMapToGeometry(map, geometryRef.current, { terrain3d: true, duration: 900 })
    } else {
      map.easeTo({ pitch: 50, duration: 600, essential: true })
    }
  }, [terrain3d])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    waypoints.forEach((wp) => {
      const el = document.createElement('button')
      el.type = 'button'
      el.setAttribute('aria-label', wp.name || wp.kind)
      el.className =
        'h-4 w-4 rounded-full border-2 border-white shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--color-signal)]'
      el.style.background =
        wp.kind === 'start' ? '#d6ff4b' : wp.kind === 'end' ? '#0d3b2b' : '#2f9b6a'

      const marker = new maplibregl.Marker({
        element: el,
        draggable: Boolean(interactive && onWaypointDrag),
      })
        .setLngLat([wp.position.lng, wp.position.lat])
        .addTo(map)

      if (onWaypointDrag) {
        marker.on('dragend', () => {
          const lngLat = marker.getLngLat()
          onWaypointDrag(wp.id, { lat: lngLat.lat, lng: lngLat.lng })
        })
      }

      markersRef.current.push(marker)
    })
  }, [waypoints, interactive, onWaypointDrag])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const shouldFit = Boolean(fitKey) && lastFittedKeyRef.current !== fitKey
    const ok = applyGeometry(map, geometry, shouldFit, terrain3dRef.current)
    applyAlternateGeometries(map, alternateGeometries)
    applyManualRouteGeometries(map, manualRouteGeometries)
    applyManualDrawingGeometry(map, manualDrawingGeometry)
    if (shouldFit && ok && fitKey) {
      lastFittedKeyRef.current = fitKey
    } else if (!ok) {
      // Style/DEM not ready — retry once idle so the track is never dropped.
      map.once('idle', () => {
        const m = mapRef.current
        if (!m || !canPaintOverlays(m)) return
        const key = fitKeyRef.current
        const painted = applyGeometry(
          m,
          geometryRef.current,
          Boolean(key) && lastFittedKeyRef.current !== key,
          terrain3dRef.current,
        )
        applyAlternateGeometries(m, altsRef.current)
        applyManualRouteGeometries(m, manualRouteGeometriesRef.current)
        applyManualDrawingGeometry(m, manualDrawingRef.current)
        if (painted && key) lastFittedKeyRef.current = key
        applySurfaceOverlay(m, surfaceRef.current)
        applySlopeOverlay(m, slopeRef.current, isDarkMapStyle(resolvedStyleRef.current))
        applyWindOverlay(m, windRef.current)
        setWindArrowLayersVisible(m, showWindArrowsRef.current)
        raiseRouteOverlayLayers(m)
      })
    } else if (!shouldFit) {
      applyGeometry(map, geometry, false, terrain3dRef.current)
      applyAlternateGeometries(map, alternateGeometries)
      applyManualRouteGeometries(map, manualRouteGeometries)
      applyManualDrawingGeometry(map, manualDrawingGeometry)
    }
    applySurfaceOverlay(map, surfaceRef.current)
    applySlopeOverlay(map, slopeRef.current, isDarkMapStyle(resolvedStyleRef.current))
    applyWindOverlay(map, windRef.current)
    setWindArrowLayersVisible(map, showWindArrowsRef.current)
    raiseRouteOverlayLayers(map)
  }, [geometry, manualRouteGeometries, manualDrawingGeometry, alternateGeometries, fitKey])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    applySurfaceOverlay(map, surfaceOverlay)
    applySlopeOverlay(map, slopeRef.current, isDarkMapStyle(resolvedStyleRef.current))
  }, [surfaceOverlay])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    applySurfaceOverlay(map, surfaceRef.current)
    applySlopeOverlay(map, slopeOverlay, isDarkMapStyle(resolvedStyleRef.current))
    raiseRouteOverlayLayers(map)
  }, [slopeOverlay])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const ok = applyWindOverlay(map, windOverlay)
    setWindArrowLayersVisible(map, showWindArrows)
    // If style was not ready, retry once after idle so the overlay is not dropped.
    if (!ok && windOverlay?.features?.length) {
      map.once('idle', () => {
        applyWindOverlay(map, windRef.current)
        setWindArrowLayersVisible(map, showWindArrowsRef.current)
      })
    }
  }, [windOverlay, showWindArrows])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const ok = applyWaterOverlay(map, waterOverlay)
    setWaterLayersVisible(map, showWaterSources)
    if (!ok && waterOverlay?.features?.length) {
      map.once('idle', () => {
        applyWaterOverlay(map, waterRef.current)
        setWaterLayersVisible(map, showWaterSources)
      })
    }
  }, [waterOverlay, showWaterSources])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    ensureCycleNetworkLayer(map)
    setCycleNetworkVisible(map, showCycleNetwork)
  }, [showCycleNetwork])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (!hoverPoint) {
      hoverMarkerRef.current?.remove()
      hoverMarkerRef.current = null
      return
    }

    if (!hoverMarkerRef.current) {
      const el = document.createElement('div')
      el.className = 'h-3 w-3 rounded-full bg-[var(--color-signal)] ring-2 ring-[var(--color-ink)]'
      hoverMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([hoverPoint.lng, hoverPoint.lat])
        .addTo(map)
    } else {
      hoverMarkerRef.current.setLngLat([hoverPoint.lng, hoverPoint.lat])
    }
  }, [hoverPoint])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!showUserLocation) {
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      return
    }
    if (!userMarkerRef.current) {
      const el = document.createElement('div')
      el.className =
        'h-5 w-5 rounded-full bg-[#2563eb] ring-4 ring-[#2563eb]/40 border-2 border-white shadow-md'
      userMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([showUserLocation.lng, showUserLocation.lat])
        .addTo(map)
    } else {
      userMarkerRef.current.setLngLat([showUserLocation.lng, showUserLocation.lat])
    }

    if (followUser) {
      map.resize()
      const zoom = Math.max(map.getZoom(), 15)
      map.easeTo({
        center: [showUserLocation.lng, showUserLocation.lat],
        zoom,
        pitch: terrain3dRef.current ? Math.max(map.getPitch(), 48) : map.getPitch(),
        duration: 650,
        essential: true,
      })
    }
  }, [showUserLocation, followUser])

  // Cambio de estilo de mapa (selector o tema del móvil en «Automático») sin perder capas.
  useEffect(() => {
    const reapplyAll = (m: Map) => {
      try {
        applyGeometry(m, geometryRef.current, false, terrain3dRef.current)
        applyAlternateGeometries(m, altsRef.current)
        applyManualRouteGeometries(m, manualRouteGeometriesRef.current)
        applyManualDrawingGeometry(m, manualDrawingRef.current)
        applySurfaceOverlay(m, surfaceRef.current)
        applySlopeOverlay(m, slopeRef.current, isDarkMapStyle(resolvedStyleRef.current))
        applySurfaceTheme(m, isDarkMapStyle(resolvedStyleRef.current))
        if (windRef.current?.features?.length && !m.getLayer('route-wind-segments')) rebuildWindLayers(m)
        applyWindOverlay(m, windRef.current)
        setWindArrowLayersVisible(m, showWindArrowsRef.current)
        applyWaterOverlay(m, waterRef.current)
        ensureCycleNetworkLayer(m)
        setCycleNetworkVisible(m, showCycleNetworkRef.current)
        void refreshCycleNetwork(m)
        setMapTerrainEnabled(m, terrain3dRef.current)
      } catch (err) {
        console.warn('[maplibre] style swap', err)
      }
      raiseRouteOverlayLayers(m)
    }
    const apply = () => {
      if (forceStyle) return
      const choice = getMapStyleChoice()
      setStyleChoiceState(choice)
      const next = resolveMapStyleChoice(choice)
      if (next === resolvedStyleRef.current) return
      resolvedStyleRef.current = next
      const m = mapRef.current
      if (!m) return
      void buildMapStyle(next).then((style) => {
        if (mapRef.current !== m || resolvedStyleRef.current !== next) return
        m.once('style.load', () => reapplyAll(m))
        m.setStyle(style as maplibregl.StyleSpecification | string, { diff: false })
      })
    }
    window.addEventListener(MAP_STYLE_EVENT, apply)
    let mq: MediaQueryList | null = null
    try {
      mq = window.matchMedia('(prefers-color-scheme: dark)')
      mq.addEventListener('change', apply)
    } catch {
      mq = null
    }
    return () => {
      window.removeEventListener(MAP_STYLE_EVENT, apply)
      mq?.removeEventListener('change', apply)
    }
  }, [])

  function toggleTerrain() {
    setTerrain3d((prev) => {
      const next = !prev
      writeMap3dPreference(next)
      return next
    })
  }

  return (
    <div className={className ?? 'relative h-full min-h-[320px] w-full'}>
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        role="application"
        aria-label={t('mapView.aria')}
      />
      {interactive && !forceStyle ? (
        <div className="absolute bottom-14 right-3 z-10 flex flex-col items-end gap-2">
          {stylePickerOpen ? (
            <div
              role="radiogroup"
              aria-label={t('mapStyle.title')}
              className="w-52 rounded-2xl bg-white/97 p-1.5 shadow-lg ring-1 ring-[var(--color-fog)]"
            >
              <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-stone)]">
                {t('mapStyle.title')}
              </p>
              {MAP_STYLE_CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={styleChoice === c}
                  onClick={() => {
                    setMapStyleChoice(c)
                    setStylePickerOpen(false)
                  }}
                  className={`flex min-h-10 w-full flex-col items-start rounded-xl px-2.5 py-1.5 text-left text-xs ${
                    styleChoice === c
                      ? 'bg-[var(--color-forest)] text-white'
                      : 'text-[var(--color-forest)] hover:bg-[var(--color-mist)]'
                  }`}
                >
                  <span className="font-semibold">{t(`mapStyle.${c}` as MessageKey)}</span>
                  {c === 'auto' ? (
                    <span className={styleChoice === c ? 'text-white/75' : 'text-[var(--color-stone)]'}>
                      {t('mapStyle.autoHint')}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setStylePickerOpen((v) => !v)}
            aria-expanded={stylePickerOpen}
            className="min-h-10 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-[var(--color-forest)] shadow ring-1 ring-[var(--color-fog)]"
            title={t('mapStyle.title')}
          >
            {t('mapStyle.button')}
          </button>
        </div>
      ) : null}
      {showTerrainToggle ? (
        <button
          type="button"
          onClick={toggleTerrain}
          className="absolute bottom-3 right-3 z-10 min-h-10 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-[var(--color-forest)] shadow ring-1 ring-[var(--color-fog)]"
          aria-pressed={terrain3d}
          title={terrain3d ? t('mapView.toFlat') : t('mapView.to3d')}
        >
          {terrain3d ? t('mapView.is3d') : t('mapView.isFlat')}
        </button>
      ) : null}
      {surfaceOverlay?.features?.length && !hasWindOverlay ? (
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex gap-2 rounded-xl bg-white/90 px-2 py-1.5 text-[10px] text-[var(--color-forest)] shadow ring-1 ring-[var(--color-fog)]">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[var(--color-forest)]" /> {t('mapView.legendPaved')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[#8b5a2b]" /> {t('mapView.legendDirt')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[#94a3b8]" /> ?
          </span>
        </div>
      ) : null}
      {windCaption && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 max-w-[min(88%,16rem)] rounded-xl bg-white/90 px-2.5 py-1.5 text-[10px] text-[var(--color-forest)] shadow-md ring-1 ring-[var(--color-fog)] sm:max-w-[min(92%,22rem)] sm:px-3 sm:py-2 sm:text-[11px]">
          <p className="font-semibold">{t('mapView.windTitle')}</p>
          <p className="text-[var(--color-stone)]">{windCaption}</p>
          <p className="mt-1 hidden text-[10px] text-[var(--color-stone)] sm:block">
            {t('mapView.windLegend')}
            {showWindArrows ? ` · ${t('mapView.windArrow')}` : ''}
          </p>
        </div>
      )}
    </div>
  )
}
