import { test as base, expect } from '@playwright/test'

type AuthMode = 'registered' | 'signed-out'

type TestFixtures = {
  authMode: AuthMode
}

/**
 * Local-only synthetic account fixture.
 * AuthContext consumes pm_dev_auth only in Vite DEV builds; it is never
 * present in production bundles and never contacts Firebase or creates data.
 */
export const test = base.extend<TestFixtures>({
  authMode: ['registered', { option: true }],
  page: async ({ page, authMode }, use) => {
    await page.addInitScript((mode: AuthMode) => {
      try {
        if (mode === 'registered') sessionStorage.setItem('pm_dev_auth', 'free')
        else sessionStorage.removeItem('pm_dev_auth')
      } catch {
        // Browser storage may be unavailable in a restricted test context.
      }
    }, authMode)
    // oxlint-disable-next-line react-hooks/rules-of-hooks -- Playwright fixture continuation, not a React hook.
    await use(page)
  },
})

export { expect }
export type { Page } from '@playwright/test'
