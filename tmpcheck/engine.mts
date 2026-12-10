import { handleBikeRoute } from '../pedalmap/workers/api/src/bikeRoute'
const pts = {
  annecy: [{ lat: 45.8992, lng: 6.1294 }, { lat: 45.841, lng: 6.212 }],
  granada: [{ lat: 37.1773, lng: -3.5986 }, { lat: 37.1335, lng: -3.537 }],
  madrid: [{ lat: 40.4169, lng: -3.7465 }, { lat: 40.435, lng: -3.813 }],
}
const pick = (r: any) => {
  const g = r.elevationGainMeters ?? r.elevationGain ?? r.ascent ?? r.summary?.elevationGainMeters
  return `${((r.distanceMeters ?? 0) / 1000).toFixed(1)}km +${Math.round(g ?? -1)}m`
}
for (const [name, wps] of Object.entries(pts)) {
  for (const bikeType of ['road', 'gravel', 'mtb', 'ebike', 'urban']) {
    const req = new Request('https://x/bike-route', { method: 'POST', body: JSON.stringify({ bikeType, waypoints: wps, wantAlternatives: true, routeType: 'a_to_b' }) })
    const t0 = Date.now()
    try {
      const res = await handleBikeRoute(req, {} as any)
      const j: any = await res.json()
      if (name === 'annecy' && bikeType === 'mtb') console.log('KEYS', Object.keys(j).join(','))
      const all = [j, ...(j.alternatives ?? [])]
      console.log('RES', name, bikeType, res.status, `${Date.now() - t0}ms`, all.map(pick).join(' | '), 'max=' + j.maxRouteOptions, j.error ?? '')
    } catch (e) { console.log('RES', name, bikeType, 'THROW', String(e)) }
  }
}
