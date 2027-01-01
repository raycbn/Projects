#!/usr/bin/env node
// S17 · Presupuesto del bundle (Core Web Vitals). Corre tras `vite build` y falla si:
//  - el JS de la ruta crítica (entrada + modulepreload de dist/index.html) pasa de CRITICAL_GZIP_KB,
//  - algún catálogo de idioma distinto del español se precarga en la portada,
//  - el chunk de MapView vuelve a llevar MapLibre dentro (debe ir en `maplibre-*.js`).
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, process.argv[2] ?? 'dist')
const CRITICAL_GZIP_KB = Number(process.env.BUNDLE_CRITICAL_GZIP_KB ?? 470)
const MAPVIEW_MAX_KB = 200

const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
const critical = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]))]
const errors = []
let gzTotal = 0
for (const path of critical) {
  const gz = gzipSync(readFileSync(resolve(dist, `.${path}`))).length
  gzTotal += gz
  if (/\/(ca|pt|fr|en)-[\w-]+\.js$/.test(path)) errors.push(`catálogo de idioma en la ruta crítica: ${path}`)
}
const gzKb = gzTotal / 1024
if (gzKb > CRITICAL_GZIP_KB) errors.push(`JS crítico ${gzKb.toFixed(1)} KB gzip > ${CRITICAL_GZIP_KB} KB`)

const assets = readdirSync(resolve(dist, 'assets'))
const mapView = assets.find((f) => /^MapView-.*\.js$/.test(f))
const maplibre = assets.find((f) => /^maplibre-.*\.js$/.test(f))
if (!maplibre) errors.push('falta el chunk maplibre-*.js')
if (mapView) {
  const kb = readFileSync(resolve(dist, 'assets', mapView)).length / 1024
  if (kb > MAPVIEW_MAX_KB) errors.push(`MapView ${kb.toFixed(0)} KB > ${MAPVIEW_MAX_KB} KB (¿MapLibre ha vuelto a entrar?)`)
}

console.log(`Bundle: ${critical.length} ficheros críticos, ${gzKb.toFixed(1)} KB gzip (máx. ${CRITICAL_GZIP_KB}).`)
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`)
  process.exit(1)
}
console.log('✓ Presupuesto del bundle en verde.')
