import { describe, expect, it } from 'vitest'
import { paywallShownPayload, paywallSurface } from './paywallEvent'

describe('paywallShownPayload', () => {
  it('siempre lleva reason y surface', () => {
    expect(paywallShownPayload('create_limit', '/route-planner')).toEqual({ reason: 'create_limit', surface: 'route_planner' })
    expect(paywallShownPayload('', '/ruta/abc')).toEqual({ reason: 'unknown', surface: 'ruta' })
    expect(paywallShownPayload(undefined, '/')).toEqual({ reason: 'unknown', surface: 'inicio' })
    expect(paywallShownPayload('x y <z>', '/')).toMatchObject({ reason: 'unknown' })
  })

  it('surface usa solo el primer tramo de la ruta', () => {
    expect(paywallSurface('/ciclista/uid123')).toBe('ciclista')
    expect(paywallSurface('/planificador-demo')).toBe('planificador_demo')
  })
})
