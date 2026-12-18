import { describe, expect, it } from 'vitest'
import { isNativePushAvailable, nativePushFlagOn, pushTargetPath } from './nativePush'

describe('nativePush (A03)', () => {
  it('el flag solo se enciende con VITE_NATIVE_PUSH=true', () => {
    expect(nativePushFlagOn({})).toBe(false)
    expect(nativePushFlagOn({ VITE_NATIVE_PUSH: 'false' })).toBe(false)
    expect(nativePushFlagOn({ VITE_NATIVE_PUSH: 'TRUE ' })).toBe(true)
  })

  it('en la web nunca está disponible', () => {
    expect(isNativePushAvailable()).toBe(false)
  })

  it('al tocar un aviso solo navega a rutas internas', () => {
    expect(pushTargetPath({ path: '/explorar' })).toBe('/explorar')
    expect(pushTargetPath({ path: '/route/abc?x=1' })).toBe('/route/abc?x=1')
    expect(pushTargetPath({ path: 'https://evil.example' })).toBeNull()
    expect(pushTargetPath({ path: '//evil.example' })).toBeNull()
    expect(pushTargetPath({ path: '/\\evil' })).toBeNull()
    expect(pushTargetPath({})).toBeNull()
    expect(pushTargetPath(null)).toBeNull()
  })
})
