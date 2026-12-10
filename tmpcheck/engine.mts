import { handleBikeRoute } from '../pedalmap/workers/api/src/bikeRoute'
const pts = {
  annecy: [{ lat: 45.8992, lng: 6.1294 }, { lat: 45.841, lng: 6.212 }],
  granada: [{ lat: 37.1773, lng: -3.5986 }, { lat: 37.1335, lng: -3.537 }],
  madrid: [{ lat: 40.4169, lng: -3.7465 }, { lat: 40.435, lng: -3.813 }],
}
const pick = (r: any) => {
  const prof: any[] = r.elevationProfile ?? []
  const el = prof.map((p) => (typeof p === 'number' ? p : p.elevation ?? p.ele ?? p.elevationMeters ?? p[1])).filter((v) => typeof v === 'number')
  let g = 0
  for (let i = 1; i < el.length; i++) if (el[i] > el[i - 1]) g += el[i] - el[i - 1]
  if (!el.length) g = -1
  return `${((r.distanceMeters ?? 0) / 1000).toFixed(1)}km +${Math.round(g ?? -1)}m`
}
for (const [name, wps] of Object.entries(pts)) {
  for (const bikeType of ['road', 'mtb']) {
    const req = new Request('https://x/bike-route', { method: 'POST', body: JSON.stringify({ bikeType, waypoints: wps, wantAlternatives: true, routeType: 'a_to_b' }) })
    const t0 = Date.now()
    try {
      const res = await handleBikeRoute(req, {} as any)
      const j: any = await res.json()
      if (name === 'annecy' && bikeType === 'mtb') console.log('KEYS', JSON.stringify((j.elevationProfile ?? []).slice(0, 2)), (j.elevationProfile ?? []).length)
      const all = [j, ...(j.alternatives ?? [])]
      console.log('RES', name, bikeType, res.status, `${Date.now() - t0}ms`, all.map(pick).join(' | '), 'max=' + j.maxRouteOptions, j.error ?? '')
    } catch (e) { console.log('RES', name, bikeType, 'THROW', String(e)) }
  }
}
