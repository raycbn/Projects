import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleInstagramPublish } from './instagram'
import type { Env } from './types'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

describe('handleInstagramPublish error sanitization', () => {
  it('does not expose Graph API provider errors in response or logs', async () => {
    const sensitiveDetail = 'Invalid OAuth access token: do-not-disclose'
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: sensitiveDetail } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as typeof globalThis.fetch
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const env = {
      INSTAGRAM_OPS_TOKEN: 'ops-test-token',
      INSTAGRAM_IG_USER_ID: 'test-user-id',
      INSTAGRAM_ACCESS_TOKEN: 'graph-test-token',
    } as Env
    const request = new Request('https://api.test/ops/instagram/publish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-PedalMap-Ops-Token': 'ops-test-token',
      },
      body: JSON.stringify({
        imageUrl: 'https://images.example.test/pedalmap-fixture.jpg',
        caption: 'Test fixture',
      }),
    })

    const response = await handleInstagramPublish(request, env)
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      error: 'No se pudo publicar en Instagram en este momento.',
      code: 'instagram_publish_failed',
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
    expect(consoleError).toHaveBeenCalledWith('[instagram] publish failed', { errorName: 'Error' })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveDetail)
  })
})
