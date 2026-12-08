import { test, expect, type Page, type APIRequestContext } from '@playwright/test'

/**
 * Humo de producción (S03). Sin cuenta: comprueba lo público y que las
 * funciones que exigen registro (planner, roadbook, deshacer/rehacer, editor
 * híbrido) están desplegadas en el bundle y protegidas por el login.
 */

const API_URL = process.env.PEDALMAP_API_URL || 'https://pedalmap-api.broken-dietician.workers.dev'

// Errores de consola que no dependen de PedalMap (extensiones, analítica bloqueada…).
const IGNORED_CONSOLE = [
  /googletagmanager|google-analytics|gtag/i,
  /Failed to load resource: the server responded with a status of 40[13]/i,
  /favicon/i,
]

function watchConsole(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const text = msg.text()
    if (IGNORED_CONSOLE.some((re) => re.test(text))) return
    errors.push(text)
  })
  return errors
}

async function acceptConsent(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('pedalmap_consent', 'accepted')
    } catch {
      // Almacenamiento no disponible: el banner no bloquea las comprobaciones.
    }
  })
}

/** Descarga el JS de producción (entrada + chunks referenciados) para buscar funciones lazy. */
async function loadProductionJs(request: APIRequestContext): Promise<string> {
  const html = await (await request.get('/')).text()
  const queue = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1])
  const seen = new Set<string>()
  let all = ''
  while (queue.length > 0 && seen.size < 400) {
    const path = queue.shift() as string
    if (seen.has(path)) continue
    seen.add(path)
    const res = await request.get(path)
    if (!res.ok()) continue
    const body = await res.text()
    all += `\n${body}`
    for (const m of body.matchAll(/["'`(/]((?:\.\/|\/assets\/|assets\/)?[\w.-]+-[\w-]{6,}\.js)["'`)]/g)) {
      const name = m[1].replace(/^\.\//, '').replace(/^\/?assets\//, '')
      queue.push(`/assets/${name}`)
    }
  }
  return all
}

// S04 · mientras el PR se valida, producción aún no tiene las puertas abiertas:
// esas comprobaciones se activan solas cuando el bundle desplegado incluye el CTA nuevo.
let s04Deployed: Promise<boolean> | null = null
function isS04Deployed(request: APIRequestContext): Promise<boolean> {
  s04Deployed ??= loadProductionJs(request).then((js) => js.includes('Mirar es libre'))
  return s04Deployed
}

test.describe('pedalmap.es · humo de producción', () => {
  test.beforeEach(async ({ page }) => acceptConsent(page))

  test('portada con marca, CTA y sin errores de consola @movil', async ({ page }) => {
    const errors = watchConsole(page)
    const res = await page.goto('/')
    expect(res?.status()).toBe(200)
    await expect(page).toHaveTitle(/PedalMap/i)
    await expect(page.getByText(/PedalMap/i).first()).toBeVisible()
    await expect(page.getByText('Crear una ruta', { exact: true }).first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(errors, errors.join('\n')).toEqual([])
  })

  test('login y registro accesibles @movil', async ({ page }) => {
    const errors = watchConsole(page)
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
    await expect(page.locator('input[type="email"]').first()).toBeVisible()
    await expect(page.locator('input[type="password"]').first()).toBeVisible()
    await page.goto('/register')
    await expect(page.getByRole('heading', { name: 'Crear cuenta' })).toBeVisible()
    expect(errors, errors.join('\n')).toEqual([])
  })

  test('blog: índice y un artículo', async ({ page }) => {
    const errors = watchConsole(page)
    await page.goto('/blog')
    await expect(page.getByRole('heading', { name: 'Blog', level: 1 })).toBeVisible()
    const firstPost = page.locator('a[href^="/blog/"]').first()
    await expect(firstPost).toBeVisible()
    const href = await firstPost.getAttribute('href')
    await page.goto(href as string)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(errors, errors.join('\n')).toEqual([])
  })

  for (const path of ['/ruta', '/my-routes', '/fuel/planner']) {
    test(`${path} pide cuenta y vuelve tras el login`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(/\/login\?return=/, { timeout: 20_000 })
      expect(new URL(page.url()).searchParams.get('return')).toBe(path)
    })
  }

  // S05 · sin cuenta, /route-planner abre la demostración (antes del despliegue, el login).
  test('/route-planner abre la demo o pide cuenta', async ({ page }) => {
    await page.goto('/route-planner')
    await expect(page).toHaveURL(/\/(planificador-demo$|login\?return=)/, { timeout: 20_000 })
    if (page.url().includes('/planificador-demo')) {
      await expect(page.getByRole('heading', { name: 'Prueba el planificador de PedalMap' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Calcular mi ruta', exact: true })).toBeVisible()
    } else {
      expect(new URL(page.url()).searchParams.get('return')).toBe('/route-planner')
    }
  })

  // S04 · puertas abiertas en lectura: se ven sin cuenta y ofrecen registro contextual.
  for (const [path, heading] of [
    ['/explorar', null],
    ['/premium', /PedalMap Premium/],
    ['/fuel', null],
  ] as const) {
    test(`${path} se ve sin cuenta`, async ({ page, request }) => {
      test.skip(!(await isS04Deployed(request)), 'S04 aún no desplegado en pedalmap.es')
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 })
      if (heading) await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText(heading)
      expect(page.url()).not.toMatch(/\/login\?return=/)
    })
  }

  test('catálogo POI publicado con licencia ODbL', async ({ request }) => {
    const res = await request.get('/data/route-pois/manifest.json')
    expect(res.status()).toBe(200)
    const manifest = (await res.json()) as {
      license: string
      attribution: string
      regions: Array<{ id: string; url: string; count: number }>
    }
    expect(manifest.license).toBe('ODbL-1.0')
    expect(manifest.attribution).toMatch(/OpenStreetMap/)
    expect(manifest.regions.length).toBeGreaterThanOrEqual(19)
    const total = manifest.regions.reduce((sum, r) => sum + r.count, 0)
    expect(total).toBeGreaterThan(300_000)
    const madrid = manifest.regions.find((r) => r.id.includes('madrid')) ?? manifest.regions[0]
    const region = await request.get(madrid.url)
    expect(region.status()).toBe(200)
    expect(region.headers()['content-type']).toMatch(/json/)
  })

  test('roadbook, deshacer/rehacer y editor híbrido están en el bundle desplegado', async ({ request }) => {
    const js = await loadProductionJs(request)
    expect(js.length).toBeGreaterThan(100_000)
    const missing = [
      'pedalmap-roadbook-document', // roadbook
      'roadbook-heading',
      'Deshacer', // deshacer/rehacer del planner
      'Rehacer',
      'Dibujar manual', // editor híbrido por tramos
      'Terminar tramo',
      'Ajustar en mapa',
      'route-pois/', // capa POI del planner
    ].filter((needle) => !js.includes(needle))
    expect(missing, `No están en producción: ${missing.join(', ')}`).toEqual([])
  })

  test('Worker de API sano', async ({ request }) => {
    const res = await request.get(`${API_URL}/health`)
    expect(res.status()).toBe(200)
  })

  // Alarma: sin clave real de Stripe o sin secreto del webhook no se puede pagar en la web
  // (alta de Premium, tarjeta regalo, portal de facturas) y los avisos de Stripe fallan.
  test('Facturación con Stripe disponible', async ({ request }) => {
    const res = await request.get(`${API_URL}/health/billing`)
    test.skip(res.status() === 404, 'El Worker aún no tiene /health/billing')
    expect(res.status()).toBe(200)
    const body = (await res.json()) as { ok?: boolean }
    expect(body.ok, 'Facturación NO disponible: revisa STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET en Cloudflare').toBe(true)
  })

  test('SEO básico: robots, sitemap y una landing prerenderizada', async ({ request }) => {
    expect((await request.get('/robots.txt')).status()).toBe(200)
    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    expect(await sitemap.text()).toContain('https://pedalmap.es/blog')
    const landing = await request.get('/crear-ruta-bicicleta')
    expect(landing.status()).toBe(200)
    expect(await landing.text()).toMatch(/<h1[^>]*>/)
  })
})
