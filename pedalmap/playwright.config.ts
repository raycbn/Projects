import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  // e2e/prod es el humo contra pedalmap.es (config propia en e2e/prod/playwright.config.ts).
  testIgnore: '**/prod/**',
  fullyParallel: true,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:5174',
    // Los specs comprueban textos en español; con la autodetección de idioma activa.
    locale: 'es-ES',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev -- --mode e2e --host 127.0.0.1 --port 5174',
    port: 5174,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
