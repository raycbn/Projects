import { describe, expect, it } from 'vitest'
import { fcmTokensFromUserDoc } from './push'

describe('push', () => {
  it('lee los tokens más recientes primero', () => {
    const doc = {
      fields: {
        fcmTokens: {
          mapValue: {
            fields: {
              ta: { mapValue: { fields: { token: { stringValue: 'viejo' }, updatedAt: { timestampValue: '2026-01-01T00:00:00Z' } } } },
              tb: { mapValue: { fields: { token: { stringValue: 'nuevo' }, updatedAt: { timestampValue: '2026-12-01T00:00:00Z' } } } },
            },
          },
        },
      },
    }
    expect(fcmTokensFromUserDoc(doc)).toEqual(['nuevo', 'viejo'])
    expect(fcmTokensFromUserDoc(null)).toEqual([])
  })
})
