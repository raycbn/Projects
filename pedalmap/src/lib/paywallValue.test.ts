import { describe, expect, it } from 'vitest'
import {
  GRUPETA_ANNUAL_SAVINGS,
  SOLO_ANNUAL_SAVINGS,
  annualSavingsPercent,
  paywallPriceLine,
  routeSummary,
  routeValueMessage,
} from './paywallValue'
import { GRUPETA_PRICE_MONTH, GRUPETA_PRICE_YEAR } from '@/domain/types'

describe('annualSavingsPercent', () => {
  it('calcula el ahorro real de los precios publicados (33 %)', () => {
    expect(SOLO_ANNUAL_SAVINGS).toBe(33)
    expect(GRUPETA_ANNUAL_SAVINGS).toBe(33)
  })

  it('redondea hacia abajo y no inventa ahorro', () => {
    expect(annualSavingsPercent(1000, 8050)).toBe(32) // 32,9 %
    expect(annualSavingsPercent(499, 5988)).toBe(0)
    expect(annualSavingsPercent(499, 7000)).toBe(0)
    expect(annualSavingsPercent(0, 3999)).toBe(0)
  })

  it('usa los mismos precios Grupeta que muestra la web', () => {
    expect(GRUPETA_PRICE_MONTH).toBe('14,99')
    expect(GRUPETA_PRICE_YEAR).toBe('119,99')
  })
})

describe('routeSummary', () => {
  it('resume km y desnivel en formato español', () => {
    expect(routeSummary({ distanceMeters: 84_300, elevationGainMeters: 1250 })).toBe(
      '84,3 km y 1.250 m de desnivel',
    )
    expect(routeSummary({ distanceMeters: 42_000, elevationGainMeters: 380 })).toBe(
      '42 km y 380 m de desnivel',
    )
    expect(routeSummary({ distanceMeters: 123_456, elevationGainMeters: 2104 })).toBe(
      '123 km y 2.104 m de desnivel',
    )
  })

  it('omite el desnivel si es despreciable y no inventa ruta', () => {
    expect(routeSummary({ distanceMeters: 20_000, elevationGainMeters: 5 })).toBe('20 km')
    expect(routeSummary({ distanceMeters: 100 })).toBe('')
    expect(routeSummary(null)).toBe('')
    expect(routeSummary({ distanceMeters: Number.NaN })).toBe('')
  })
})

describe('routeValueMessage', () => {
  const route = { distanceMeters: 84_300, elevationGainMeters: 1250 }

  it('habla de la ruta concreta en los muros de Premium', () => {
    expect(routeValueMessage('gpx_export', route)).toContain('84,3 km y 1.250 m de desnivel')
    expect(routeValueMessage('gpx_export', route)).toContain('Garmin')
    expect(routeValueMessage('save_limit', route)).toContain('Guarda esta ruta')
    expect(routeValueMessage('route_option_premium', route)).toContain('3.ª variante')
    expect(routeValueMessage('create_limit', route)).toContain('Tu última ruta')
  })

  it('no añade nada en muros de cuenta o sin ruta', () => {
    expect(routeValueMessage('anonymous_limit_reached', route)).toBe('')
    expect(routeValueMessage('gpx_export', null)).toBe('')
    expect(routeValueMessage(null, route)).toBe('')
  })
})

describe('paywallPriceLine', () => {
  it('muestra anual con ahorro, mensual y Fuel incluido', () => {
    expect(paywallPriceLine()).toBe('39,99 €/año (ahorra 33 %) o 4,99 €/mes · Premium incluye Fuel')
  })
})
