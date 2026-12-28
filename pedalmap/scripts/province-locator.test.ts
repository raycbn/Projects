import { describe, expect, it } from 'vitest'
import { provinceLocator } from './province-locator'

describe('S16 · provincia de la salida (límites IGN)', () => {
  const locate = provinceLocator()
  it('sitúa salidas reales en su provincia', () => {
    expect(locate(2.7653607, 42.1180477)).toBe('girona') // Banyoles
    expect(locate(-3.7038, 40.4168)).toBe('madrid')
    expect(locate(-8.8226, 42.4296)).toBe('pontevedra') // O Salnés
    expect(locate(2.6502, 39.5696)).toBe('baleares')
  })
  it('fuera de España devuelve null', () => {
    expect(locate(-9.1393, 38.7223)).toBeNull() // Lisboa
    expect(locate(2.3522, 48.8566)).toBeNull() // París
  })
})
