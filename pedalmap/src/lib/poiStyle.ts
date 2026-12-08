import type { RoutePoiCategory } from '@/domain/routePoiCatalog'

/** Color + icono por categoría de punto de interés: el mismo en el mapa, la leyenda y la lista. */
export const POI_CATEGORY_STYLE: Record<RoutePoiCategory, { color: string; emoji: string }> = {
  water: { color: '#2563eb', emoji: '💧' },
  food: { color: '#d97706', emoji: '☕' },
  bike_service: { color: '#059669', emoji: '🔧' },
  viewpoint: { color: '#7c3aed', emoji: '⛰️' },
  rail_station: { color: '#475569', emoji: '🚉' },
}

export function poiIconId(category: string): string {
  return `poi-${category}`
}

/** Pinta el icono (círculo de color + emoji) para registrarlo en el mapa. */
export function drawPoiIcon(
  category: RoutePoiCategory,
  pixelRatio = 2,
): { width: number; height: number; data: Uint8ClampedArray } | null {
  if (typeof document === 'undefined') return null
  const size = 30 * pixelRatio
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const { color, emoji } = POI_CATEGORY_STYLE[category]
  const r = size / 2
  ctx.beginPath()
  ctx.arc(r, r, r - 1.5 * pixelRatio, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 2.5 * pixelRatio
  ctx.strokeStyle = '#ffffff'
  ctx.stroke()
  ctx.font = `${15 * pixelRatio}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(emoji, r, r + 1 * pixelRatio)
  const image = ctx.getImageData(0, 0, size, size)
  return { width: size, height: size, data: image.data }
}
