/**
 * S15 · Contrasta el catálogo de puertos con OpenStreetMap (Nominatim).
 *
 * Para cada puerto busca la cima por su nombre (y el nombre alternativo entre paréntesis) y el
 * pueblo de salida, dentro de una caja alrededor del punto del catálogo, e informa del resultado
 * OSM más cercano, su distancia y su cota. Se lanza en el CI cuando cambia
 * `src/content/climbs.ts`; no bloquea (solo informa). 1 petición por segundo (política de uso).
 *
 * Uso: vite-node scripts/verify-climb-catalog.ts
 */
import { CLIMBS, type Climb } from '../src/content/climbs'
import { nearestHit, nominatimUrl, type NominatimHit } from './climb-profiles-lib'

const gha = Boolean(process.env.GITHUB_ACTIONS)
const MAX_TOP_METERS = 600
const MAX_START_METERS = 1500
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function search(query: string, near: { lat: number; lng: number }): Promise<NominatimHit[]> {
  await sleep(1100)
  const res = await fetch(nominatimUrl(query, near), {
    headers: { 'user-agent': 'PedalMap/1.0 (https://pedalmap.es; verificación del catálogo de puertos)' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`Nominatim respondió ${res.status}`)
  return (await res.json()) as NominatimHit[]
}

function report(climb: Climb, what: string, hit: ReturnType<typeof nearestHit>, max: number): boolean {
  if (!hit) {
    console.log(`${gha ? '::warning title=S15 OSM::' : 'AVISO '}${climb.slug}: ${what} sin resultado en OSM`)
    return false
  }
  const ele = hit.extratags?.ele ?? '?'
  const line = `${what} OSM «${hit.name || hit.display_name}» (${hit.category}/${hit.type}) ${hit.latN.toFixed(5)},${hit.lngN.toFixed(5)} ele=${ele} a ${hit.distanceMeters} m`
  const ok = hit.distanceMeters <= max
  console.log(`${ok ? 'OK ' : gha ? '::warning title=S15 OSM::' : 'AVISO '}${climb.slug}: ${line}`)
  return ok
}

async function main() {
  let ok = 0
  for (const climb of CLIMBS) {
    try {
      const names = [climb.name.replace(/\s*\(.*\)\s*/, ''), climb.name.match(/\(([^)]+)\)/)?.[1]].filter(Boolean) as string[]
      let hits: NominatimHit[] = []
      for (const n of names) hits = hits.concat(await search(n, climb.top))
      if (report(climb, 'cima', nearestHit(climb.top, hits), MAX_TOP_METERS)) ok += 1
      const town = climb.start.name.split('(')[0].trim()
      report(climb, 'salida', nearestHit(climb.start, await search(town, climb.start)), MAX_START_METERS)
    } catch (err) {
      console.log(`${gha ? '::warning title=S15 OSM::' : 'AVISO '}${climb.slug}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  console.log(`Cimas contrastadas con OSM: ${ok}/${CLIMBS.length}`)
}

void main()
