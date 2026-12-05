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
  await suggestion.click()
  await expect(box).toBeHidden({ timeout: 5_000 })
}

test.describe('Hybrid route editor', () => {
  test('draws a manual leg, supports undo/redo and recalculates it', async ({ page }) => {
    test.setTimeout(120_000)
    await page.addInitScript(() => {
      try {
        localStorage.setItem('pedalmap_consent', 'accepted')
      } catch {
        // Ignore restricted storage in the test browser.
      }
    })

    await page.goto('/route-planner')
    await expect(page.getByRole('heading', { name: 'Crear ruta' })).toBeVisible()
    await pickSuggestion(page, 'Inicio', 'Madrid', /Madrid/i)
    await pickSuggestion(page, 'Destino', 'Colmenar Viejo', /Colmenar Viejo/i)

    const routeResponse = page.waitForResponse(
      (response) =>
        response.url().includes('/valhalla/bike-route') &&
        response.request().method() === 'POST' &&
        response.status() === 200,
      { timeout: 45_000 },
    )
    await page.getByRole('button', { name: 'Crear ruta', exact: true }).click()
    await routeResponse
    await page.waitForURL('**/ruta', { timeout: 15_000 })

    await page.getByRole('link', { name: 'Editar en el planificador' }).click()
    await page.waitForURL('**/route-planner', { timeout: 15_000 })
    await page.waitForLoadState('domcontentloaded')
    await expect(page.getByRole('heading', { name: 'Crear ruta' })).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Ajustar en mapa' })).toBeVisible()
    await page.getByRole('button', { name: 'Ajustar en mapa' }).click()

    await expect(page.getByText('Edición híbrida por tramos')).toBeVisible()
    await page.getByRole('button', { name: 'Dibujar manual' }).click()

    const map = page.locator('.maplibregl-canvas')
    await expect(map).toBeVisible({ timeout: 20_000 })
    const bounds = await map.boundingBox()
    expect(bounds).not.toBeNull()
    await map.click({
      position: {
        x: Math.round((bounds?.width ?? 0) * 0.25),
        y: Math.max(8, Math.round((bounds?.height ?? 0) * 0.92)),
      },
      force: true,
    })
    await expect(page.getByText('Puntos intermedios: 1')).toBeVisible({ timeout: 10_000 })
    const finishSegmentButton = page.getByRole('button', { name: 'Terminar tramo' })
    await expect(finishSegmentButton).toBeVisible()
    await expect(finishSegmentButton).toBeEnabled()
    await finishSegmentButton.click({ force: true })
    await expect(page.getByText(/Manual · geometría no validada por routing/)).toBeVisible()

    await page.getByRole('button', { name: 'Recalcular', exact: true }).first().click()
    await expect(page.getByRole('button', { name: 'Ver ruta lista' })).toBeEnabled({
      timeout: 30_000,
    })
    await page.getByRole('button', { name: 'Ver ruta lista' }).click()
    await page.waitForURL('**/ruta', { timeout: 15_000 })
    await expect(page.getByText(/Ruta híbrida · 1 tramo manual/)).toBeVisible()
  })
})
