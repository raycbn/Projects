import { test, expect, type Page } from './fixtures'

async function pickSuggestion(
  page: Page,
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

test.describe('Planifica mi salida — real routing + PedalScore recommendation', () => {
  test('Madrid → Chamartín returns real route, alternatives and recommendation', async ({
    page,
  }) => {
    test.setTimeout(180_000)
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

    // Routing is configured (Valhalla proxy via Worker).
    await expect(
      page.getByText(/Routing no configurado|proxy Worker/i),
    ).toHaveCount(0)

    // 1. Origen / destino
    await pickSuggestion(page, 'Inicio', 'Madrid', /Madrid/i)
    await pickSuggestion(page, 'Destino', 'Chamartín, Madrid', /Cham/i)

    const createButton = page.getByRole('button', { name: 'Crear ruta', exact: true })
    await expect(createButton).toBeEnabled()
    const routeResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/valhalla/bike-route') &&
        res.request().method() === 'POST',
      { timeout: 45_000 },
    )
    await createButton.click()
    const routeResponse = await routeResponsePromise
    expect(routeResponse.status()).toBe(200)

    const bodyText = await page.evaluate(() => document.body.innerText || '')
    expect(bodyText).not.toContain('No hay conexión con el motor de rutas')

    // 3. RouteOptions reales + métricas.
    await expect(page.getByText(/\d+([.,]\d+)?\s*km/i).first()).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByText('Desnivel +', { exact: true })).toBeVisible()

    // 4. Ranked alternatives: PedalScore scores surface suitability and the picker
    // labels the top-ranked route as active (the UI does not use “RECOMENDADA”).
    await expect(page.getByText('Opciones (3)', { exact: true })).toBeVisible()
    const firstOption = page.getByRole('button', { name: /Opción 1 · activa/ })
    const secondOption = page.getByRole('button', { name: /Opción 2/ })
    await expect(firstOption).toBeVisible()
    await expect(secondOption).toBeVisible()
    await expect(firstOption).toContainText(/aptitud 9\d/)

    // 5. Select the second ranked alternative; it becomes active and updates metrics.
    await secondOption.click()
    await expect(page.getByRole('button', { name: /Opción 2 · activa/ })).toBeVisible()
    await expect(page.getByText('Desnivel +', { exact: true })).toBeVisible()
    await page.screenshot({ path: 'test-results/planner-recommendation.png', fullPage: true })
  })
})
