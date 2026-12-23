/**
 * S15 · Contrasta las cimas del catálogo de puertos con OpenStreetMap (Overpass).
 *
 * Para cada puerto busca, a menos de 5 km de la cima del catálogo, un nodo OSM con su nombre
 * (puerto de montaña, collado, pico, mirador, lugar o santuario) e informa de la distancia y la
 * cota. Se lanza en el CI cuando cambia `src/content/climbs.ts`; no bloquea (solo informa).
 *
 * Uso: vite-node scripts/verify-climb-catalog.ts
 */
import { CLIMBS } from '../src/content/climbs'
import { bestTopCandidate, overpassTopQuery, type OsmNode } from './climb-profiles-lib'

const gha = Boolean(process.env.GITHUB_ACTIONS)
const MAX_OK_METERS = 600
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  let ok = 0
  for (const climb of CLIMBS) {
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'PedalMap/1.0 (pedalmap.es)' },
        body: `data=${encodeURIComponent(overpassTopQuery(climb))}`,
        signal: AbortSignal.timeout(40_000),
      })
      if (!res.ok) throw new Error(`Overpass respondió ${res.status}`)
      const json = (await res.json()) as { elements?: OsmNode[] }
      const best = bestTopCandidate(climb, json.elements ?? [])
      if (!best) throw new Error('sin nodo OSM con ese nombre a menos de 5 km')
      const tags = best.tags ?? {}
      const line = `${climb.slug}: OSM «${tags.name}» (${tags.mountain_pass ? 'mountain_pass' : tags.natural ?? tags.tourism ?? tags.place ?? tags.amenity}) ${best.lat.toFixed(5)},${best.lon.toFixed(5)} ele=${tags.ele ?? '?'} a ${best.distanceMeters} m del catálogo`
      if (best.distanceMeters > MAX_OK_METERS) throw new Error(line)
      ok += 1
      console.log(`OK ${line}`)
    } catch (err) {
      console.log(`${gha ? '::warning title=S15 OSM::' : 'AVISO '}${climb.slug}: ${err instanceof Error ? err.message : String(err)}`)
    }
    await sleep(1500)
  }
  console.log(`Cimas contrastadas con OSM: ${ok}/${CLIMBS.length}`)
}

void main()
