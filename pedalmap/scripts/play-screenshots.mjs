// Capturas para la ficha de Google Play (1080x1920, 9:16) desde la web pública.
// Uso: node scripts/play-screenshots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const base = (process.argv[2] || 'https://pedalmap.es').replace(/\/+$/, '')
const out = process.argv[3] || 'store/play/screenshots'
mkdirSync(out, { recursive: true })

const pages = [
  ['01-inicio', '/'],
  ['02-planificador', '/planificador-demo'],
  ['03-explorar', '/explorar'],
  ['04-fuel', '/fuel'],
  ['05-blog', '/blog'],
]

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: 'es-ES',
  userAgent:
    'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
})
await context.addInitScript(() => localStorage.setItem('pedalmap_consent', 'rejected'))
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
