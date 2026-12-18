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

describe('push de viento (A03)', () => {
  it('lleva a Mis rutas con etiqueta por ruta y ventana', async () => {
    const { windPushMessage } = await import('./alerts')
    const msg = windPushMessage({
      routeId: 'r1',
      routeTitle: 'Navacerrada',
      score: 91.6,
      caption: 'sáb 8:00–11:00',
      startHour: '2026-12-19T08:00',
      locale: 'es',
    })
    expect(msg.title).toBe('PedalMap')
    expect(msg.body).toContain('Navacerrada')
    expect(msg.body).toContain('(92/100)')
    expect(msg.body).toContain('sáb 8:00–11:00')
    expect(msg.path).toBe('/my-routes')
    expect(msg.tag).toBe('wind-r1-2026-12-19T08:00')
  })

  it('sin título usa «Tu ruta» y recorta textos largos', async () => {
    const { windPushMessage } = await import('./alerts')
    const msg = windPushMessage({ caption: 'x'.repeat(500) })
    expect(msg.body.startsWith('Hay una ventana excelente para «Tu ruta»')).toBe(true)
    expect(msg.body.length).toBeLessThanOrEqual(240)
  })
})
