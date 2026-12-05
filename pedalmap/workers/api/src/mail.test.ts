import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendMail } from './mail'
import type { Env } from './types'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

describe('sendMail provider error sanitization', () => {
  it('does not log or return provider error bodies or recipient details', async () => {
    const sensitiveDetail = 'Resend internal diagnostic token=do-not-disclose'
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      message: sensitiveDetail,
      name: 'validation_error',
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof globalThis.fetch
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const env = { RESEND_API_KEY: 'resend-test-key' } as Env

    const result = await sendMail(env, {
      to: 'private-recipient@example.test',
      subject: 'Private fixture subject',
      text: 'Private fixture body',
    })

    expect(result).toEqual({ sent: false, reason: 'http_400' })
    expect(consoleWarn).toHaveBeenCalledWith('[mail] resend failed', { status: 400 })
    expect(JSON.stringify(consoleWarn.mock.calls)).not.toContain(sensitiveDetail)
    expect(JSON.stringify(consoleWarn.mock.calls)).not.toContain('private-recipient@example.test')
  })

  it('does not log a recipient when mail sending is not configured', async () => {
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {})
    const result = await sendMail({} as Env, {
      to: 'private-recipient@example.test',
      subject: 'Private fixture subject',
      text: 'Private fixture body',
    })

    expect(result).toEqual({ sent: false, reason: 'resend_not_configured' })
    expect(JSON.stringify(consoleInfo.mock.calls)).not.toContain('private-recipient@example.test')
    expect(JSON.stringify(consoleInfo.mock.calls)).not.toContain('Private fixture subject')
  })
})
