/**
 * S15 · Contrasta el catálogo de puertos con OpenStreetMap (Overpass).
 *
 * Para cada puerto busca, cerca de la cima del catálogo, un nodo OSM con su nombre (puerto de
 * montaña, collado, pico, mirador, lugar o santuario) y, cerca de la salida, el pueblo con ese
 * nombre; informa de la distancia y la cota. Se lanza en el CI cuando cambia
 * `src/content/climbs.ts`; no bloquea (solo informa). Reintenta si Overpass limita peticiones.
 *
 * Uso: vite-node scripts/verify-climb-catalog.ts
 */
import { CLIMBS, type Climb } from '../src/content/climbs'
import { haversineMeters } from '../src/lib/stats'
import { bestTopCandidate, overpassStartQuery, overpassTopQuery, type OsmNode } from './climb-profiles-lib'

const gha = Boolean(process.env.GITHUB_ACTIONS)
const MAX_OK_METERS = 600
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function overpass(query: string): Promise<OsmNode[]> {
  let last = ''
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const res = await fetch(ENDPOINTS[attempt % ENDPOINTS.length], {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'PedalMap/1.0 (pedalmap.es)' },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(40_000),
      })
      if (res.ok) return ((await res.json()) as { elements?: OsmNode[] }).elements ?? []
      last = `Overpass respondió ${res.status}`
    } catch (err) {
      last = err instanceof Error ? err.message : String(err)
    }
    await sleep(8000 * (attempt + 1))
  }
  throw new Error(last)
}

function warn(climb: Climb, msg: string) {
  console.log(`${gha ? '::warning title=S15 OSM::' : 'AVISO '}${climb.slug}: ${msg}`)
}

async function main() {
  let ok = 0
  for (const climb of CLIMBS) {
    try {
      const best = bestTopCandidate(climb, await overpass(overpassTopQuery(climb, 8000)))
      if (!best) throw new Error('cima: sin nodo OSM con ese nombre a menos de 8 km')
      const tags = best.tags ?? {}
      const kind = tags.mountain_pass ? 'mountain_pass' : (tags.natural ?? tags.tourism ?? tags.place ?? tags.amenity)
      const line = `cima OSM «${tags.name}» (${kind}) ${best.lat.toFixed(5)},${best.lon.toFixed(5)} ele=${tags.ele ?? '?'} a ${best.distanceMeters} m`
      if (best.distanceMeters > MAX_OK_METERS) warn(climb, line)
      else {
        ok += 1
        console.log(`OK ${climb.slug}: ${line}`)
      }
    } catch (err) {
      warn(climb, err instanceof Error ? err.message : String(err))
    }
    await sleep(2500)
    try {
      const places = await overpass(overpassStartQuery(climb))
      const near = places
        .map((n) => ({ n, d: Math.round(haversineMeters({ lat: n.lat, lng: n.lon }, climb.start)) }))
        .sort((a, b) => a.d - b.d)[0]
      if (!near) warn(climb, `salida: no hay «${climb.start.name}» en OSM a menos de 4 km`)
      else {
        const line = `salida OSM «${near.n.tags?.name}» ${near.n.lat.toFixed(5)},${near.n.lon.toFixed(5)} a ${near.d} m`
        if (near.d > 1500) warn(climb, line)
        else console.log(`OK ${climb.slug}: ${line}`)
      }
    } catch (err) {
      warn(climb, `salida: ${err instanceof Error ? err.message : String(err)}`)
    }
    await sleep(2500)
  }
  console.log(`Cimas contrastadas con OSM: ${ok}/${CLIMBS.length}`)
}

void main()
