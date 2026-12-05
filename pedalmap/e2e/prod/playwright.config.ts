import { defineConfig, devices } from '@playwright/test'

/**
 * Humo de PRODUCCIÓN: se ejecuta contra pedalmap.es (o PEDALMAP_PROD_URL) sin
 * servidor local y sin cuenta. Solo lee: no registra usuarios ni crea datos.
 * Lo lanza .github/workflows/pedalmap-prod-smoke.yml tras cada despliegue.
 */
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  retries: 1,
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.PEDALMAP_PROD_URL || 'https://pedalmap.es',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-ES',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] }, grep: /@movil/ },
  ],
})
