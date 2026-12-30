import { describe, expect, it, vi } from 'vitest'
import { integrityRequestHash, playIntegrityFlagOn, playIntegrityHeaders } from './playIntegrity'

describe('Play Integrity en la app (A06)', () => {
  it('el flag solo se enciende con VITE_PLAY_INTEGRITY=true', () => {
    expect(playIntegrityFlagOn({})).toBe(false)
    expect(playIntegrityFlagOn({ VITE_PLAY_INTEGRITY: 'false' })).toBe(false)
    expect(playIntegrityFlagOn({ VITE_PLAY_INTEGRITY: ' TRUE' })).toBe(true)
  })

  it('el hash coincide con el del Worker (acción + cuenta)', async () => {
    const hash = await integrityRequestHash('play_verify', 'u1')
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toBe(await integrityRequestHash('beta_claim', 'u1'))
  })

  it('apagado o en la web no pide token', async () => {
    const requestToken = vi.fn()
    expect(await playIntegrityHeaders('play_gift', 'u1', { enabled: false, requestToken })).toEqual({})
    expect(await playIntegrityHeaders('play_gift', 'u1')).toEqual({})
    expect(requestToken).not.toHaveBeenCalled()
  })

  it('manda la cabecera con el token pedido para esa acción', async () => {
    const requestToken = vi.fn(async () => ({ token: 'tok' }))
    const headers = await playIntegrityHeaders('beta_claim', 'u9', { enabled: true, requestToken })
    expect(headers).toEqual({ 'X-Play-Integrity': 'tok' })
    expect(requestToken).toHaveBeenCalledWith({ requestHash: await integrityRequestHash('beta_claim', 'u9') })
  })

  it('si falla o tarda, sigue sin cabecera', async () => {
    expect(await playIntegrityHeaders('play_verify', 'u1', { enabled: true, requestToken: async () => { throw new Error('x') } })).toEqual({})
    const slow = () => new Promise<{ token: string }>(() => undefined)
    expect(await playIntegrityHeaders('play_verify', 'u1', { enabled: true, requestToken: slow, timeoutMs: 10 })).toEqual({})
  })
})
