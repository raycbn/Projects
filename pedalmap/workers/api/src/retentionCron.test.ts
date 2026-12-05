import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Env } from './types'
import { sendMail } from './mail'
import { runRetentionNudges } from './retentionCron'

vi.mock('./mail', () => ({
  sendMail: vi.fn(),
}))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('retention email safety gate', () => {
  it('does not query user data or send email unless explicitly enabled', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const mail = vi.mocked(sendMail)
    const env = {
      RESEND_API_KEY: 'configured-but-disabled',
      FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
        client_email: 'qa@example.invalid',
        private_key: 'not-used',
      }),
      FIREBASE_PROJECT_ID: 'pedalmap-qa',
    } as Env

    await expect(runRetentionNudges(env)).resolves.toEqual({
      trialSent: 0,
      windNudges: 0,
      skipped: 'retention_emails_disabled',
    })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(mail).not.toHaveBeenCalled()
  })
})
