import fs from 'node:fs'
import { chromium } from 'playwright'
const V = 'https://valhalla1.openstreetmap.de'
const locs = [[40.7410,-4.0570],[40.7856,-4.0109],[40.8227,-3.9638],[40.7856,-4.0109],[40.7283,-4.0136],[40.7410,-4.0570]]
function decode(str, prec = 6) { let i = 0, lat = 0, lng = 0, out = [], f = 10 ** prec
  while (i < str.length) { for (const k of [0,1]) { let b, s = 0, r = 0; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5 } while (b >= 32)
      const d = r & 1 ? ~(r >> 1) : r >> 1; if (k === 0) lat += d; else lng += d } out.push([lng / f, lat / f]) } return out }
const hav = (a, b) => { const R = 6371000, t = x => x * Math.PI / 180, dl = t(b[1]-a[1]), dn = t(b[0]-a[0])
  const h = Math.sin(dl/2)**2 + Math.cos(t(a[1]))*Math.cos(t(b[1]))*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(h)) }
const post = async (path, body) => { const r = await fetch(V + path, { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify(body) }); if (!r.ok) throw new Error(path + ' ' + r.status + ' ' + await r.text()); return r.json() }
const route = await post('/route', { locations: locs.map(([lat, lon]) => ({ lat, lon, type:'break' })), costing:'bicycle', costing_options:{ bicycle:{ bicycle_type:'Road', use_roads:0.7, use_hills:0.6 } }, directions_type:'none' })
let line = []
for (const leg of route.trip.legs) { const pts = decode(leg.shape); line.push(...(line.length ? pts.slice(1) : pts)) }
// resample ~50 m
const rs = [line[0]]; let acc = 0
for (let i = 1; i < line.length; i++) { acc += hav(line[i-1], line[i]); if (acc >= 50) { rs.push(line[i]); acc = 0 } }
rs.push(line.at(-1))
const hres = await post('/height', { shape: rs.map(([lon, lat]) => ({ lat, lon })), range:true })
const hr = hres.range_height
const dist = hr.map(x => x[0]), elev = hr.map(x => x[1] ?? 0)
const km = dist.at(-1) / 1000
// smooth elevation
const sm = elev.map((_, i) => { let s = 0, n = 0; for (let j = i-3; j <= i+3; j++) if (elev[j] != null) { s += elev[j]; n++ } return s / n })
let gain = 0; for (let i = 1; i < sm.length; i++) if (sm[i] > sm[i-1]) gain += sm[i] - sm[i-1]
const cls = g => g < 3 ? 0 : g < 6 ? 1 : g < 9 ? 2 : 3
// segments every ~250 m
const segments = [], profile = [{ d:0, h:sm[0], c:0 }]
let s0 = 0
for (let i = 1; i < rs.length; i++) {
  if (dist[i] - dist[s0] >= 250 || i === rs.length - 1) {
    const g = (sm[i] - sm[s0]) / Math.max(dist[i] - dist[s0], 1) * 100, c = cls(g)
    segments.push({ c, coords: rs.slice(s0, i + 1) }); profile.push({ d: dist[i] / 1000, h: sm[i], c }); s0 = i } }
const kms = []; for (let k = 10; k < km; k += 10) { const i = dist.findIndex(d => d >= k * 1000); kms.push({ km:k, c: rs[i] }) }
const topI = sm.indexOf(Math.max(...sm))
// main climb: from lowest point before top to top
let lowI = 0; for (let i = 0; i < topI; i++) if (sm[i] < sm[lowI]) lowI = i
const climbKm = (dist[topI] - dist[lowI]) / 1000, climbG = (sm[topI] - sm[lowI]) / (dist[topI] - dist[lowI]) * 100
const lons = rs.map(p => p[0]), lats = rs.map(p => p[1])
const data = { line: rs, segments, kms, profile, km, top: rs[topI], me: rs[dist.findIndex(d => d >= 12000)],
  bounds: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
  climb: { x: ((dist[lowI] + dist[topI]) / 2) / dist.at(-1), label: `${climbG.toFixed(1).replace('.', ',')}% · ${Math.round(climbKm)} km` } }
const fmt = n => Math.round(n).toLocaleString('es-ES')
const hours = km / 24 + gain / 900, hh = Math.floor(hours), mm = Math.round((hours - hh) * 60)
const repl = [['64,2', km.toFixed(1).replace('.', ',')], ['>1.120<', `>${fmt(gain)}<`], ['2h 50', `${hh}h ${String(mm).padStart(2,'0')}`], ['KM 9,6 · 1.204 M', `CIMA ${fmt(sm[topI])} M`]]
fs.mkdirSync('out', { recursive:true })
fs.writeFileSync('data.js', 'window.PM_DATA=' + JSON.stringify(data))
console.log('km', km.toFixed(1), 'gain', Math.round(gain), 'top', Math.round(sm[topI]), 'climb', data.climb.label)
const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] })
for (const theme of ['dark', 'light']) {
  let html = fs.readFileSync(`${theme}.html`, 'utf8').replace('<script src="map.js">', '<script src="data.js"></script><script src="map.js">')
  for (const [a, b] of repl) html = html.split(a).join(b)
  fs.writeFileSync(`page-${theme}.html`, html)
  const page = await browser.newPage({ viewport:{ width:390, height:844 }, deviceScaleFactor:2 })
  page.on('console', m => m.type() === 'error' && console.log(theme, 'console:', m.text().slice(0, 200)))
  await page.goto('file://' + process.cwd() + `/page-${theme}.html`)
  await page.waitForFunction(() => window.__done === true, null, { timeout:90000 }).catch(e => console.log(theme, 'timeout waiting idle'))
  await page.waitForTimeout(2500)
  await page.screenshot({ path:`out/ruta-${theme}.png` })
  await page.close()
}
await browser.close()
