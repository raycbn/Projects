import { describe, expect, it, vi } from 'vitest'

const platform = { native: false }
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => platform.native } }))

import { canPurchaseInApp } from './storePolicy'

describe('canPurchaseInApp', () => {
  it('permite comprar en la web', () => {
    platform.native = false
    expect(canPurchaseInApp()).toBe(true)
  })
  it('oculta las compras en la app nativa (Google Play Billing)', () => {
    platform.native = true
    expect(canPurchaseInApp()).toBe(false)
  })
})
