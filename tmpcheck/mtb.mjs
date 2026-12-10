const A = { lat: 45.8992, lon: 6.1294 } // Annecy
const B = { lat: 45.8410, lon: 6.2120 } // Talloires
const variants = {
  actual: { bicycle_type: 'Mountain', avoid_bad_surfaces: 0.05, use_roads: 0.18, use_hills: 0.62, cycling_speed: 16 },
  hills03: { bicycle_type: 'Mountain', avoid_bad_surfaces: 0.05, use_roads: 0.18, use_hills: 0.3, cycling_speed: 16 },
  roads03_hills03: { bicycle_type: 'Mountain', avoid_bad_surfaces: 0.05, use_roads: 0.3, use_hills: 0.3, cycling_speed: 16 },
  roads03_hills04: { bicycle_type: 'Mountain', avoid_bad_surfaces: 0.1, use_roads: 0.3, use_hills: 0.4, cycling_speed: 16 },
  gravel: { bicycle_type: 'Cross', avoid_bad_surfaces: 0.28, use_roads: 0.32, use_hills: 0.42, cycling_speed: 20 },
  road: { bicycle_type: 'Road', avoid_bad_surfaces: 1, use_roads: 0.55, use_hills: 0.12, cycling_speed: 25 },
}
const pairs = [
  ['Annecy-Talloires', A, B],
  ['Madrid Casa de Campo-Pozuelo', { lat: 40.4169, lon: -3.7465 }, { lat: 40.4350, lon: -3.8130 }],
  ['Granada-Monachil', { lat: 37.1773, lon: -3.5986 }, { lat: 37.1335, lon: -3.5370 }],
]
function climb(el) { let g = 0; for (let i = 1; i < el.length; i++) { const d = el[i] - el[i - 1]; if (d > 0) g += d } return Math.round(g) }
for (const [name, a, b] of pairs) {
  for (const [k, c] of Object.entries(variants)) {
    const body = { locations: [{ ...a, type: 'break' }, { ...b, type: 'break' }], costing: 'bicycle', costing_options: { bicycle: c }, elevation_interval: 30, alternates: 2 }
    try {
      const r = await fetch('https://valhalla1.openstreetmap.de/route', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'PedalMap-check' }, body: JSON.stringify(body) })
      const j = await r.json()
      const trips = [j.trip, ...(j.alternates ?? []).map((x) => x.trip)].filter(Boolean)
      console.log(name, k, r.status, trips.map((t) => `${t.summary.length.toFixed(1)}km +${climb(t.legs.flatMap((l) => l.elevation ?? []))}m`).join(' | '), j.error ?? '')
    } catch (e) { console.log(name, k, 'ERR', String(e)) }
    await new Promise((r) => setTimeout(r, 1200))
  }
}
