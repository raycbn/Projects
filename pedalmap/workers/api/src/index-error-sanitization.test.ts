import { afterEach, describe, expect, it, vi } from 'vitest'
import * as instagram from './instagram'
import worker from './index'
import type { Env } from './types'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Worker unexpected-error handling', () => {
  it('does not expose exception messages in logs or infer auth status from message text', async () => {
    const sensitiveDetail = 'provider token=do-not-disclose'
    vi.spyOn(instagram, 'handleInstagramStatus').mockImplementation(() => {
      throw new Error(sensitiveDetail)
    })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await worker.fetch(
      new Request('https://api.test/ops/instagram/status'),
      { ALLOWED_ORIGINS: '*' } as Env,
    )
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body).toEqual({ error: 'Internal error', code: 'internal' })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveDetail)
    expect(consoleError).toHaveBeenCalledWith('[worker] unhandled exception', { errorName: 'Error' })
  })
})
