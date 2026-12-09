import { describe, expect, it } from 'vitest'
import {
  approximateLabelFromAddress,
  approximateLabelFromPhoton,
  isCurrentLocationLabel,
  nearPlaceLabel,
} from '@/lib/approximatePlace'
import { shortPlaceNameForTitle } from '@/lib/shortPlaceName'

describe('approximatePlace', () => {
  it('never includes street or house number', () => {
    const label = approximateLabelFromAddress({ suburb: 'Chamberí', city: 'Madrid', county: 'Madrid' })
    expect(label).toBe('Chamberí, Madrid')
    expect(approximateLabelFromAddress({ village: 'Cercedilla', county: 'Madrid' })).toBe('Cercedilla')
    expect(approximateLabelFromAddress({ state: 'Comunidad de Madrid' })).toBe('Comunidad de Madrid')
    expect(approximateLabelFromAddress(undefined)).toBeNull()
  })

  it('reads Photon fallback', () => {
    expect(approximateLabelFromPhoton({ district: 'Gràcia', city: 'Barcelona' })).toBe('Gràcia, Barcelona')
  })

  it('detects the current-location label and builds a share-friendly title', () => {
    expect(isCurrentLocationLabel('Estoy aquí')).toBe(true)
    expect(isCurrentLocationLabel('Estoy aqui')).toBe(true)
    expect(isCurrentLocationLabel('Madrid')).toBe(false)
    expect(shortPlaceNameForTitle(nearPlaceLabel('Chamberí, Madrid'))).toBe('Chamberí')
  })
})

describe('displayRouteTitle', () => {
  it('hides the old «Estoy aquí» label in saved titles', async () => {
    const { displayRouteTitle } = await import('@/lib/approximatePlace')
    expect(displayRouteTitle('Estoy aquí → Daganzo de Arriba')).toBe('Hasta Daganzo de Arriba')
    expect(displayRouteTitle('Circular desde Estoy aquí')).toBe('Ruta circular')
    expect(displayRouteTitle('Madrid → Estoy aquí')).toBe('Desde Madrid')
    expect(displayRouteTitle('Madrid → Toledo')).toBe('Madrid → Toledo')
    expect(displayRouteTitle('')).toBe('Ruta')
  })
})
