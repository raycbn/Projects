/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFileSync, createReadStream, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { fileURLToPath, URL } from 'node:url'

const rootDir = dirname(fileURLToPath(import.meta.url))
const MAPLIBRE_WORKER_FILES = ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs'] as const

function copyMapLibreWorkers(targetDir: string) {
  mkdirSync(targetDir, { recursive: true })
  for (const file of MAPLIBRE_WORKER_FILES) {
    const from = resolve(rootDir, 'node_modules/maplibre-gl/dist', file)
    if (!existsSync(from)) {
      throw new Error(`Missing MapLibre worker asset: ${from}`)
    }
    copyFileSync(from, resolve(targetDir, file))
  }
}

function serveMapLibreWorker(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const path = req.url?.split('?')[0] ?? ''
  const file = MAPLIBRE_WORKER_FILES.find((name) => path.endsWith(`/assets/${name}`))
  if (!file) {
    next()
    return
  }

  const built = resolve(rootDir, 'dist/assets', file)
  const source = existsSync(built)
    ? built
    : resolve(rootDir, 'node_modules/maplibre-gl/dist', file)

  res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  createReadStream(source).pipe(res)
}

/**
 * MapLibre 6 loads `maplibre-gl-worker.mjs` next to the app chunk. Vite does not
 * emit those files, so preview falls back to index.html and the map stays blank.
 */
function maplibreWorkersPlugin(): Plugin {
  const assetsDir = resolve(rootDir, 'dist/assets')

  return {
    name: 'maplibre-workers',
    configureServer(server) {
      server.middlewares.use(serveMapLibreWorker)
    },
    configurePreviewServer(server) {
      copyMapLibreWorkers(assetsDir)
      server.middlewares.use(serveMapLibreWorker)
    },
    closeBundle() {
      copyMapLibreWorkers(assetsDir)
    },
  }
}

/**
 * Rewrites Fuel's internal `@/` alias (tsconfig -> src) to the host `@fuel`
 * source path, but ONLY for files under the pinned `fuel/src` submodule.
 *
 * Fuel is consumed as source via the `@fuel` Vite alias. PedalMap keeps its own
 * `@/` alias pointing at PedalMap src, so without this rewrite Fuel's `@/`
 * imports would resolve into the wrong tree. The pre-transform rewrites them to
 * `@fuel/...` so they resolve inside Fuel src, leaving PedalMap untouched.
 * Reversible: remove the plugin + the `@fuel` alias to fully disable embedding.
 */
function fuelSrcAliasPlugin(): Plugin {
  return {
    name: 'fuel-src-alias',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replace(/\\/g, '/').includes('/fuel/src/')) return null
      return code.replace(
        /from\s+["']@\/([^"']*)["']/g,
        (_match: string, p1: string) => `from "@fuel/${p1}"`,
      )
    },
  }
}

export default defineConfig(({ mode }) => ({
  root: rootDir,
  plugins: [react(), tailwindcss(), maplibreWorkersPlugin(), fuelSrcAliasPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Embed Fuel as source (no duplication/copy).
      '@fuel': fileURLToPath(new URL('./fuel/src', import.meta.url)),
    },
    // Fuel is source-imported and would otherwise resolve its OWN copies from
    // fuel/node_modules (react + react-router v6), which breaks hooks
    // (duplicate React) and router subpath exports (v6 vs v7). Force the host
    // (PedalMap) versions for the whole React ecosystem. `dedupe` keeps Vite's
    // normal `exports` resolution (alias to a dir would break react-router/dom).
    dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // S17: MapLibre (~800 KB) en su propio chunk. Solo se baja al abrir un mapa y,
            // como casi nunca cambia de versión, la caché lo conserva entre despliegues
            // aunque cambie el código de MapView.
            { name: 'maplibre', test: /node_modules[\\/]maplibre-gl[\\/]/ },
          ],
        },
      },
    },
  },
  // Allow Cloudflare quick tunnels / localtunnel hosts for public previews.
  preview: {
    host: true,
    allowedHosts: true,
  },
  server: {
    host: true,
    allowedHosts: true,
    // Prevent dependency-discovery HMR reloads from aborting real routing requests in Playwright.
    hmr: mode === 'e2e' ? false : undefined,
  },
  // Force-blank ORS client keys so they never ship in the browser bundle.
  // Routing goes through Cloudflare Worker (VITE_PEDALMAP_API_URL).
  define: {
    'import.meta.env.VITE_ORS_API_KEY': JSON.stringify(''),
    'import.meta.env.VITE_ROUTING_API_KEY': JSON.stringify(''),
  },
  test: {
    environment: 'jsdom',
    setupFiles: [resolve(rootDir, 'src/test/setup.ts')],
    globals: true,
    // The Worker API and Firestore Rules Emulator have dedicated Node-based suites.
    // Do not rediscover them in the browser/jsdom root suite.
    exclude: [
      '**/node_modules/**',
      '**/e2e/**',
      '**/dist/**',
      '**/workers/api/**',
      '**/tests/firestore-rules/**',
      '**/tests/storage-rules/**',
      '**/fuel/**',
      '.kilo/**',
    ],
  },
}))
