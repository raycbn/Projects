import { describe, expect, it } from 'vitest'
import { PM_STYLE_HILLSHADE, recolorLibertyStyle, resolveMapStyleChoice, topoStyle } from './mapStyles'

const base = {
  version: 8,
  sources: { openmaptiles: { type: 'vector' } },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
    { id: 'water', type: 'fill', paint: { 'fill-color': '#00f' } },
    { id: 'road_primary', type: 'line', paint: { 'line-color': '#f00' } },
    { id: 'poi_r1', type: 'symbol', layout: {}, paint: {} },
    { id: 'place_city', type: 'symbol', layout: {}, paint: {} },
  ],
}

describe('mapStyles', () => {
  it('auto sigue el tema del sistema', () => {
    expect(resolveMapStyleChoice('auto', true)).toBe('pm-dark')
    expect(resolveMapStyleChoice('auto', false)).toBe('pm-light')
    expect(resolveMapStyleChoice('classic', true)).toBe('classic')
  })

  it('recolorea sin mutar el original y añade relieve bajo las carreteras', () => {
    const out = recolorLibertyStyle(base, 'pm-dark') as typeof base
    expect(base.layers[0].paint['background-color']).toBe('#fff')
    expect(out.layers[0].paint['background-color']).toBe('#101c18')
    const ids = out.layers.map((l) => l.id)
    expect(ids.indexOf(PM_STYLE_HILLSHADE)).toBeLessThan(ids.indexOf('road_primary'))
    expect(out.layers.find((l) => l.id === 'poi_r1')?.layout).toMatchObject({ visibility: 'none' })
    expect(Object.keys(out.sources)).toContain('pm-style-dem')
  })

  it('topográfico usa OpenTopoMap', () => {
    const s = topoStyle() as { sources: Record<string, { tiles: string[] }> }
    expect(s.sources.opentopomap.tiles[0]).toContain('tile.opentopomap.org')
  })
})
