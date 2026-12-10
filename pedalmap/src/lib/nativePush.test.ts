import { describe, expect, it } from 'vitest'
import { safePushPath } from './nativePush'

describe('safePushPath', () => {
  it('solo acepta rutas internas sencillas', () => {
    expect(safePushPath('/explorar')).toBe('/explorar')
    expect(safePushPath('/my-routes')).toBe('/my-routes')
    expect(safePushPath('https://malo.com')).toBeNull()
    expect(safePushPath('//malo.com')).toBeNull()
    expect(safePushPath('/x?y=1')).toBeNull()
    expect(safePushPath(null)).toBeNull()
  })
})
