import { describe, expect, it } from 'vitest'
import { authHref, fuelPathAccess } from '@/lib/publicAccess'

describe('authHref', () => {
  it('añade la ruta de vuelta saneada', () => {
    expect(authHref('register', '/route/abc')).toBe('/register?return=%2Froute%2Fabc')
    expect(authHref('login', '/ciclista/u1?x=1')).toBe('/login?return=%2Fciclista%2Fu1%3Fx%3D1')
  })

  it('descarta destinos externos o bucles de auth', () => {
    expect(authHref('register', '//evil.example')).toBe('/register')
    expect(authHref('register', 'https://evil.example')).toBe('/register')
    expect(authHref('login', '/login')).toBe('/login')
    expect(authHref('login')).toBe('/login')
  })
})

describe('fuelPathAccess', () => {
  it('solo la portada de Fuel es pública', () => {
    expect(fuelPathAccess('/fuel')).toBe('public')
    expect(fuelPathAccess('/fuel/')).toBe('public')
    expect(fuelPathAccess('/fuel/planner')).toBe('auth')
    expect(fuelPathAccess('/fuel/calculators')).toBe('auth')
    expect(fuelPathAccess('/fuel/premium')).toBe('auth')
  })

  it('lleva el login y registro de Fuel a las cuentas de PedalMap', () => {
    expect(fuelPathAccess('/fuel/login')).toBe('login')
    expect(fuelPathAccess('/fuel/register')).toBe('register')
  })
})

describe('isPermissionDenied', () => {
  it('reconoce el error de reglas de Firestore', async () => {
    const { isPermissionDenied } = await import('@/lib/publicAccess')
    expect(isPermissionDenied({ code: 'permission-denied' })).toBe(true)
    expect(isPermissionDenied(new Error('Missing or insufficient permissions.'))).toBe(true)
    expect(isPermissionDenied(new Error('network'))).toBe(false)
    expect(isPermissionDenied(null)).toBe(false)
  })
})
