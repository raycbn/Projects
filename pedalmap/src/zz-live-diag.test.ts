// @vitest-environment node
import { it } from 'vitest'
import { handleBikeRoute } from '../workers/api/src/bikeRoute'
import { surfaceStatsFromValhallaEdges } from '@/lib/valhallaSurfaces'
import { hasSurfaceData } from '@/lib/bikeSurfaceProfile'
import { analyseRouteClimbs } from '@/domain/climbAnalysis'
import { normalizeCyclingElevationProfile } from '@/lib/stats'

const cases: Array<[string, string, Record<string, unknown>]> = [
  ['ES A-B', 'road', { routeType: 'a_to_b', waypoints: [{ lat: 40.60, lng: -3.70 }, { lat: 40.78, lng: -3.95 }], wantAlternatives: true }],
  ['ES circ', 'gravel', { routeType: 'circular', waypoints: [{ lat: 40.65, lng: -4.00 }], circularDistanceMeters: 50000 }],
  ['FR A-B', 'road', { routeType: 'a_to_b', waypoints: [{ lat: 45.90, lng: 6.13 }, { lat: 45.80, lng: 6.23 }], wantAlternatives: true }],
  ['FR circ', 'road', { routeType: 'circular', waypoints: [{ lat: 45.90, lng: 6.13 }], circularDistanceMeters: 60000 }],
  ['PT A-B', 'mtb', { routeType: 'a_to_b', waypoints: [{ lat: 38.72, lng: -9.14 }, { lat: 38.79, lng: -9.39 }] }],
  ['AD circ', 'road', { routeType: 'circular', waypoints: [{ lat: 42.51, lng: 1.52 }], circularDistanceMeters: 40000 }],
  ['BR A-B', 'urban', { routeType: 'a_to_b', waypoints: [{ lat: -23.55, lng: -46.63 }, { lat: -23.60, lng: -46.70 }] }],
  ['MX circ', 'road', { routeType: 'circular', waypoints: [{ lat: 19.43, lng: -99.13 }], circularDistanceMeters: 40000 }],
]

it('live diag', async () => {
  for (const [name, bikeType, extra] of cases) {
    const t0 = Date.now()
    try {
      const res = await handleBikeRoute(new Request('https://x/valhalla/bike-route', { method: 'POST', body: JSON.stringify({ bikeType, language: 'es', ...extra }) }), {} as never)
      const j = (await res.json()) as any
      const show = (label: string, d: any) => {
        const ss = surfaceStatsFromValhallaEdges(bikeType as never, d.edges ?? [])
        const prof = normalizeCyclingElevationProfile(d.elevationProfile ?? [])
        const cl = analyseRouteClimbs(prof)
        const spacing = prof.length > 1 ? Math.round((prof.at(-1)!.distanceMeters - prof[0].distanceMeters) / (prof.length - 1)) : -1
        process.stdout.write("\n"+`DIAG ${name}${label} status=${res.status} km=${((d.distanceMeters ?? 0) / 1000).toFixed(1)} edges=${(d.edges ?? []).length} unknown%=${ss.unknownPercent} hasData=${hasSurfaceData(ss)} suit=${ss.suitability?.score} prof=${prof.length} spacing=${spacing}m climbs=${cl.climbs.length} res=${cl.profileResolution} ${Date.now() - t0}ms ${j.error ?? ''}`)
      }
      show('', j)
      ;(j.alternatives ?? []).forEach((a: any, i: number) => show(` alt${i}`, a))
    } catch (e) { process.stdout.write("\n"+`DIAG ${name} EXC ${(e as Error).message}`) }
  }
}, 600000)
