import { test, expect } from './fixtures'

test.use({ authMode: 'signed-out' })

const protectedFeatures = [
  '/ruta',
  '/my-routes',
  '/gpx-import',
  '/actividades',
  '/actividades/demo-activity',
  '/actividades/conectar',
  '/actividad',
  '/navegacion',
  '/perfil',
  '/sorteo',
  '/fuel/planner',
  '/fuel/calculators',
]

// S04 · puertas abiertas en lectura: se ven sin cuenta (las acciones siguen pidiendo registro).
const publicReadPages = ['/explorar', '/premium', '/ciclista/demo-cyclist', '/route/demo-share', '/fuel']

test.describe('Registered account required for PedalMap features', () => {
  for (const path of publicReadPages) {
    test(`shows ${path} without an account`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('domcontentloaded')
      await expect(page).not.toHaveURL(/\/login\?return=/)
    })
  }

  // S05 · sin cuenta, el planificador abre la demostración con la ruta precalculada.
  test('opens the planner demo for /route-planner without an account', async ({ page }) => {
    await page.goto('/route-planner')
    await expect(page).toHaveURL(/\/planificador-demo$/)
    await expect(page.getByRole('heading', { name: 'Prueba el planificador de PedalMap' })).toBeVisible()
  })

  test('keeps asking for an account when the planner opens a saved route', async ({ page }) => {
    await page.goto('/route-planner?routeId=abc&edit=1')
    await expect(page).toHaveURL(/\/login\?return=/)
  })

  for (const path of protectedFeatures) {
    test(`redirects ${path} to login without an account`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(/\/login\?return=/)
      const returnPath = new URL(page.url()).searchParams.get('return')
      expect(returnPath).toBe(path)
    })
  }

  test('keeps account entry and public information pages accessible', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()

    await page.goto('/register')
    await expect(page.getByRole('heading', { name: 'Crear cuenta' })).toBeVisible()

    await page.goto('/blog')
    await expect(page.getByRole('heading', { name: /blog/i })).toBeVisible()
  })
})
