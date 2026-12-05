import { test, expect } from './fixtures'

test.use({ authMode: 'signed-out' })

const protectedFeatures = [
  '/route-planner',
  '/ruta',
  '/my-routes',
  '/gpx-import',
  '/actividades',
  '/actividades/demo-activity',
  '/actividades/conectar',
  '/actividad',
  '/navegacion',
  '/explorar',
  '/premium',
  '/perfil',
  '/ciclista/demo-cyclist',
  '/sorteo',
  '/route/demo-share',
  '/fuel/',
]

test.describe('Registered account required for PedalMap features', () => {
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
