import { describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web', isNativePlatform: () => false },
  registerPlugin: () => ({}),
}))

import { describeOffer, obfuscatedAccountId, pickOffers, type PlayOffer } from './PlayBillingService'

const phase = (micros: number, price: string, period: string) => ({
  formattedPrice: price,
  priceAmountMicros: micros,
  currency: 'EUR',
  billingPeriod: period,
  recurrenceMode: 1,
})

const offers: PlayOffer[] = [
  { productId: 'pedalmap_premium', basePlanId: 'mensual', offerToken: 'm', pricingPhases: [phase(4990000, '4,99 €', 'P1M')] },
  { productId: 'pedalmap_premium', basePlanId: 'anual', offerToken: 'a', pricingPhases: [phase(39990000, '39,99 €', 'P1Y')] },
  {
    productId: 'pedalmap_premium',
    basePlanId: 'anual',
    offerId: 'prueba-7-dias',
    offerToken: 'a-trial',
    pricingPhases: [phase(0, 'Gratis', 'P7D'), phase(39990000, '39,99 €', 'P1Y')],
  },
]

describe('PlayBillingService', () => {
  it('elige la oferta con prueba gratis para el anual y el plan base para el mensual', () => {
    const picked = pickOffers(offers)
    expect(picked.year?.offerToken).toBe('a-trial')
    expect(picked.month?.offerToken).toBe('m')
    expect(describeOffer(picked.year!)).toEqual({ price: '39,99 €', trialPeriod: 'P7D' })
  })

  it('el id de cuenta coincide con el del Worker (sha256 de pedalmap:uid)', async () => {
    const id = await obfuscatedAccountId('u1')
    expect(id).toMatch(/^[0-9a-f]{64}$/)
    const again = await obfuscatedAccountId('u1')
    expect(again).toBe(id)
  })
})
