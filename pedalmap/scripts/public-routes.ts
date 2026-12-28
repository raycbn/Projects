/**
 * S13 · Lee las rutas públicas de Firestore para el sitemap y el prerender.
 *
 * - Sin credenciales: REST `runQuery` con `isPublic == true` (lo único que las reglas
 *   dejan listar sin cuenta) y solo los campos necesarios (sin geometría).
 * - Una sola lectura por build: se guarda en node_modules/.cache y la reutiliza el
 *   prerender. Si Firestore no responde, el build sigue sin rutas (nunca falla por esto).
 * - S16: el punto de salida (waypoints) solo se usa aquí para asignar la provincia; no se guarda.
 * - `PRERENDER_PUBLIC_ROUTES=0` lo apaga.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  publicRoutesFromRunQuery,
  publicRoutesRunQueryBody,
  type PublicRouteSeo,
} from '../src/lib/publicRouteSeo'
import { provinceLocator } from './province-locator'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const cacheFile = join(root, 'node_modules', '.cache', 'pedalmap', 'public-routes.v2.json')
const CACHE_MAX_AGE_MS = 30 * 60 * 1000
const DEFAULT_PROJECT_ID = 'pedalmap-79b3a'

export async function loadPublicRoutes(): Promise<PublicRouteSeo[]> {
  if (process.env.PRERENDER_PUBLIC_ROUTES === '0') {
    console.log('public routes: desactivado (PRERENDER_PUBLIC_ROUTES=0)')
    return []
  }
  try {
    if (existsSync(cacheFile)) {
      const cached = JSON.parse(readFileSync(cacheFile, 'utf8')) as { at: number; routes: PublicRouteSeo[] }
      if (Date.now() - cached.at < CACHE_MAX_AGE_MS && Array.isArray(cached.routes)) return cached.routes
    }
  } catch {
    /* caché corrupta: se vuelve a leer */
  }

  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID
  const key = process.env.VITE_FIREBASE_API_KEY
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents:runQuery${key ? `?key=${encodeURIComponent(key)}` : ''}`
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(publicRoutesRunQueryBody()),
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const routes = publicRoutesFromRunQuery(await res.json(), provinceLocator())
    mkdirSync(dirname(cacheFile), { recursive: true })
    writeFileSync(cacheFile, JSON.stringify({ at: Date.now(), routes }))
    console.log(`public routes: ${routes.length} rutas públicas indexables`)
    return routes
  } catch (err) {
    console.warn(`::warning::Rutas públicas no leídas (${(err as Error).message}); se publican sin /route/:slug prerenderizado.`)
    return []
  }
}
