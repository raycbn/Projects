// Capturas para la ficha de Google Play (1080x1920, 9:16) desde la web pública.
// Uso: [PM_LOCALE=es|ca|pt|fr|en] node scripts/play-screenshots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const base = (process.argv[2] || 'https://pedalmap.es').replace(/\/+$/, '')
const out = process.argv[3] || 'store/play/screenshots'
mkdirSync(out, { recursive: true })

// NATIVE=1 simula la app de Android (Capacitor detecta window.androidBridge).
const NATIVE = process.env.NATIVE === '1'
// Idioma de la interfaz para la ficha de cada idioma.
const PM_LOCALE = process.env.PM_LOCALE || 'es'
const LOCALE_TAG = { es: 'es-ES', ca: 'ca-ES', pt: 'pt-PT', fr: 'fr-FR', en: 'en-GB' }[PM_LOCALE] || 'es-ES'
const pages = [
  ['01-inicio', '/'],
  ['02-planificador', '/planificador-demo'],
  ['03-explorar', '/explorar'],
  ['04-premium', '/premium'],
  ['05-fuel', '/fuel'],
]

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: LOCALE_TAG,
  userAgent:
    'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
})
await context.addInitScript((loc) => {
  localStorage.setItem('pedalmap_consent', 'rejected')
  localStorage.setItem('pm_locale', loc)
}, PM_LOCALE)
if (NATIVE) {
  await context.addInitScript(() => {
    window.androidBridge = { postMessage: () => {} }
    document.documentElement.style.setProperty('--safe-area-inset-top', '24px')
  })
}
const page = await context.newPage()
for (const [name, path] of pages) {
  try {
    await page.goto(base + path, { waitUntil: 'networkidle', timeout: 45000 })
  } catch {
    // los mapas mantienen conexiones abiertas; capturamos igualmente
  }
  await page.waitForTimeout(5000)
  await page.screenshot({ path: `${out}/${name}.png` })
  console.log('ok', name)
}
await browser.close()
