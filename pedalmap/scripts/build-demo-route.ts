/**
 * S05 · Precalcula la ruta del planner de demostración al compilar.
 *
 * Pide la ruta UNA vez al servidor público y gratuito de BRouter (datos © OpenStreetMap,
 * ODbL) y la guarda en public/data/demo-route.json, que se sirve como fichero estático.
 * En el navegador no se llama a ningún proveedor de routing (0 € por visita).
 *
 * Uso: vite-node scripts/build-demo-route.ts
 * Sale con código 1 si BRouter falla o la ruta no es plausible; build-production.sh lo
 * trata como aviso (la demo se muestra sin mapa en vez de romper el despliegue).
 */
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDemoRouteFile, demoRouteToDraft, DEMO_END, DEMO_START } from '../src/lib/demoRoute'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'data', 'demo-route.json')
const PROFILE = 'fastbike'

const url =
  `https://brouter.de/brouter?lonlats=${DEMO_START.lng},${DEMO_START.lat}|${DEMO_END.lng},${DEMO_END.lat}` +
  `&profile=${PROFILE}&alternativeidx=0&format=geojson`

async function main() {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`BRouter respondió ${res.status}`)
  const fc = (await res.json()) as { features?: Array<{ geometry?: { coordinates?: number[][] } }> }
  const coords = fc.features?.[0]?.geometry?.coordinates ?? []

  const file = buildDemoRouteFile(coords, {
    start: DEMO_START,
    end: DEMO_END,
    source: `BRouter (${PROFILE}) · datos © OpenStreetMap contributors (ODbL)`,
    generatedAt: new Date().toISOString().slice(0, 10),
  })
  const draft = demoRouteToDraft(file)
  if (!draft) throw new Error('La ruta generada no es válida')

  // Cercedilla (~1.190 m) → Puerto de Navacerrada (~1.860 m): rechaza cualquier cosa rara.
  const { distanceMeters, elevationGainMeters, highestPointMeters } = draft.stats
  if (distanceMeters < 8_000 || distanceMeters > 30_000) throw new Error(`Distancia rara: ${distanceMeters} m`)
  if (elevationGainMeters < 450 || elevationGainMeters > 1_200) throw new Error(`Desnivel raro: ${elevationGainMeters} m`)
  if (!highestPointMeters || highestPointMeters < 1_750 || highestPointMeters > 1_950) {
    throw new Error(`Cota máxima rara: ${highestPointMeters} m`)
  }

  writeFileSync(out, `${JSON.stringify(file)}\n`)
  const summary =
    `Ruta de demo: ${(distanceMeters / 1000).toFixed(1)} km, +${elevationGainMeters} m, ` +
    `cota ${draft.stats.lowestPointMeters}–${highestPointMeters} m, ` +
    `${file.geometry.coordinates.length} puntos`
  console.log(`OK ${summary}`)
  if (process.env.GITHUB_ACTIONS) console.log(`::notice title=S05 demo::${summary}`)
}

main().catch((err) => {
  console.error(`ERROR ruta de demo: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
