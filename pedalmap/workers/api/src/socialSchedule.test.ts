import { afterEach, describe, expect, it, vi } from 'vitest'
import * as instagram from './instagram'
import { handleInstagramScheduleRun } from './socialSchedule'
import type { Env } from './types'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('handleInstagramScheduleRun error sanitization', () => {
  it('does not expose publication provider details in response or logs', async () => {
    const sensitiveDetail = 'Graph API returned token=do-not-disclose'
    vi.spyOn(instagram, 'publishInstagramPhoto').mockRejectedValue(new Error(sensitiveDetail))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const env = {
      INSTAGRAM_OPS_TOKEN: 'ops-test-token',
      INSTAGRAM_ACCESS_TOKEN: 'access-token-fixture',
      INSTAGRAM_IG_USER_ID: 'test-ig-user',
    } as Env
    const request = new Request('https://api.test/ops/instagram/schedule/run', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-PedalMap-Ops-Token': 'ops-test-token',
      },
      body: JSON.stringify({ forceDay: 1 }),
    })

    const response = await handleInstagramScheduleRun(request, env)
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      ok: false,
      error: 'No se pudo ejecutar la publicación programada.',
      code: 'schedule_run_failed',
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
    expect(consoleError).toHaveBeenCalledWith('[social-schedule] run failed', { errorName: 'Error' })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveDetail)
  })
})
