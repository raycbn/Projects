import { test, expect } from './fixtures'

async function pickSuggestion(
  page: import('@playwright/test').Page,
  label: string,
  query: string,
  match: RegExp,
) {
  const input = page.getByLabel(label)
  await input.click()
  await input.fill('')
  await input.fill(query)
  const box = page
    .locator('div.relative')
    .filter({ has: page.getByLabel(label) })
    .getByRole('listbox')
  await expect(box).toBeVisible({ timeout: 20_000 })
  const suggestion = box.getByRole('button').filter({ hasText: match }).first()
  const selectedLabel = (await suggestion.innerText()).trim()
  await suggestion.click()
  await expect(box).toBeHidden({ timeout: 5_000 })
  await expect(input).toHaveValue(selectedLabel)
}

test.describe('Real Valhalla routing', () => {
  test('Madrid → Colmenar Viejo returns real route stats', async ({ page }) => {
    test.setTimeout(120_000)
    page.on('request', (request) => {
      if (request.isNavigationRequest()) {
        console.log(`[E2E] document navigation ${request.method()} ${new URL(request.url()).pathname}`)
      }
      if (request.url().includes('/valhalla/bike-route')) {
        console.log(`[E2E] route request ${request.method()} ${new URL(request.url()).pathname}`)
      }
    })
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) {
        console.log(`[E2E] main frame navigated ${new URL(frame.url()).pathname}`)
      }
    })
    page.on('console', (message) => {
      if (message.type() === 'error') console.log(`[E2E] browser console error: ${message.text().slice(0, 200)}`)
    })
    page.on('response', (response) => {
      if (response.url().includes('/valhalla/bike-route')) {
        console.log(`[E2E] route response HTTP ${response.status()}`)
      }
    })
    page.on('requestfailed', (request) => {
      if (request.url().includes('/valhalla/bike-route')) {
        console.log(`[E2E] route request failed: ${request.failure()?.errorText || 'unknown network error'}`)
      }
    })
    page.on('pageerror', (error) => console.log(`[E2E] page error: ${error.message}`))

    await page.addInitScript(() => {
      try {
        localStorage.setItem('pedalmap_consent', 'accepted')
      } catch {
        /* ignore */
      }
    })

    await page.goto('/route-planner')
    await expect(page.getByRole('heading', { name: 'Crear ruta' })).toBeVisible()

    await expect(page.getByText(/falta VITE_ORS_API_KEY/i)).toHaveCount(0)

    await pickSuggestion(page, 'Inicio', 'Madrid', /Madrid/i)
    await pickSuggestion(page, 'Destino', 'Colmenar Viejo', /Colmenar Viejo/i)

    const createButton = page.getByRole('button', { name: 'Crear ruta', exact: true })
    await expect(createButton).toBeEnabled()
    const routeResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/valhalla/bike-route') && res.request().method() === 'POST',
      { timeout: 45_000 },
    )
    await createButton.click()
    const routeResponse = await routeResponsePromise
    await page.waitForURL('**/ruta', { timeout: 15_000 })
    console.log('[E2E] route-ready URL after navigation:', new URL(page.url()).pathname)
    await page.screenshot({ path: 'test-results/ready-route-before-poi.png', fullPage: true })

    const bodyText = await page.evaluate(() => document.body.innerText || '')
    expect(bodyText).not.toContain('No hay conexión con el motor de rutas')
    expect(routeResponse.status()).toBe(200)

    const routePayload = await routeResponse.json() as {
      maneuvers?: Array<{
        instruction?: unknown
        position?: { lat?: unknown; lng?: unknown }
        distanceMeters?: unknown
      }>
    }
    expect(Array.isArray(routePayload.maneuvers)).toBe(true)
    expect(routePayload.maneuvers?.length).toBeGreaterThan(0)
    expect(routePayload.maneuvers?.[0]).toEqual(expect.objectContaining({
      instruction: expect.any(String),
      position: expect.objectContaining({
        lat: expect.any(Number),
        lng: expect.any(Number),
      }),
      distanceMeters: expect.any(Number),
    }))
    await expect(page.getByText(/\d+([.,]\d+)?\s*km/i).first()).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: 'Puntos de interés en ruta' })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText(/Comunidad de Madrid/).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Comer y beber/ })).toBeVisible()
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 20_000 })
    await page.screenshot({ path: 'test-results/madrid-colmenar-route.png', fullPage: true })
  })
})
