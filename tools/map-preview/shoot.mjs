import fs from 'node:fs'
import { chromium } from 'playwright'
const URL = 'https://pedalmap-79b3a--pre-r3m4eejs.web.app/'
fs.mkdirSync('out', { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const shots = [
  ['movil-claro', { width: 390, height: 844 }, 'light', 2],
  ['movil-oscuro', { width: 390, height: 844 }, 'dark', 2],
  ['web-oscuro', { width: 1440, height: 900 }, 'dark', 1],
  ['web-claro', { width: 1440, height: 900 }, 'light', 1],
]
for (const [name, viewport, scheme, dpr] of shots) {
  const ctx = await browser.newContext({ viewport, colorScheme: scheme, deviceScaleFactor: dpr, locale: 'es-ES' })
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && console.log(name, 'console:', m.text().slice(0, 180)))
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 }).catch((e) => console.log(name, 'goto', e.message))
  await page.waitForTimeout(6000)
  await page.screenshot({ path: `out/${name}.png`, fullPage: name.startsWith('web') })
  await ctx.close()
}
await browser.close()
