/**
 * S14 · Genera los datos de las páginas de avituallamiento por provincia.
 *
 * Lee los extractos españoles del catálogo POI (`public/data/route-pois/*.json`, ODbL),
 * asigna cada punto de agua, comida o tienda/alquiler de bici a su provincia con los
 * límites del IGN (paquete `es-atlas`, CC BY 4.0) y escribe:
 *   - `src/content/supplyIndex.generated.ts`: recuentos por provincia (entra en el bundle).
 *   - `public/data/avituallamiento/<slug>.json`: recuentos + selección de puntos con nombre.
 *
 * Se ejecuta a mano cuando se regenera el catalogo POI (no en cada build):
 *   npx vite-node scripts/build-supply-pages.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { Feature, MultiPolygon, Polygon as GeoPolygon } from 'geojson'
import { PROVINCES } from '../src/content/provinces'
import {
  SUPPLY_LIST_MAX,
  type SupplyCategory,
  type SupplyCounts,
  type SupplyDetail,
  type SupplyItem,
} from '../src/content/supplyPages'
import {
  bboxOf,
  emptyCounts,
  isListable,
  isSupplyItem,
  locate,
  pickSpread,
  toSupplyItem,
  type Area,
  type CatalogItem,
  type Polygon,
} from './supply-lib'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const require = createRequire(import.meta.url)
const poiDir = join(root, 'public', 'data', 'route-pois')
const outDir = join(root, 'public', 'data', 'avituallamiento')
const indexOut = join(root, 'src', 'content', 'supplyIndex.generated.ts')

function areasFrom(topo: Topology, object: string, keep: (id: string) => boolean): Area[] {
  const fc = feature(topo, topo.objects[object] as GeometryCollection) as unknown as {
    features: Array<Feature<GeoPolygon | MultiPolygon, { name?: string }>>
  }
  const out: Area[] = []
  for (const f of fc.features) {
    const id = String(f.id ?? '')
    if (!keep(id) || !f.geometry) continue
    const polygons: Polygon[] =
      f.geometry.type === 'Polygon'
        ? [f.geometry.coordinates as Polygon]
        : (f.geometry.coordinates as Polygon[])
    out.push({ id, name: f.properties?.name, polygons, bbox: bboxOf(polygons) })
  }
  return out
}

const atlasDir = dirname(require.resolve('es-atlas/package.json'))
const provTopo = JSON.parse(readFileSync(join(atlasDir, 'es', 'provinces.json'), 'utf8')) as Topology
const muniTopo = JSON.parse(readFileSync(join(atlasDir, 'es', 'municipalities.json'), 'utf8')) as Topology

const byIne = new Map(PROVINCES.map((p) => [p.ine, p]))
const provinceAreas = areasFrom(provTopo, 'provinces', (id) => byIne.has(id))
if (provinceAreas.length !== PROVINCES.length) {
  throw new Error(`es-atlas: ${provinceAreas.length} provincias, se esperaban ${PROVINCES.length}`)
}
const municipalityAreas = areasFrom(muniTopo, 'municipalities', (id) => /^\d{5}$/.test(id))

const counts = new Map<string, SupplyCounts>(PROVINCES.map((p) => [p.ine, emptyCounts()]))
const candidates = new Map<string, Record<SupplyCategory, CatalogItem[]>>(
  PROVINCES.map((p) => [p.ine, { water: [], food: [], bike_service: [] }]),
)
const seen = new Set<string>()
let snapshotAt = ''
let unassigned = 0

for (const region of [...new Set(PROVINCES.map((p) => p.region))].sort()) {
  const file = JSON.parse(readFileSync(join(poiDir, `${region}.json`), 'utf8')) as {
    snapshotAt?: string
    items: CatalogItem[]
  }
  if (file.snapshotAt && file.snapshotAt > snapshotAt) snapshotAt = file.snapshotAt
  const fallback = provinceAreas.filter((a) => byIne.get(a.id)?.region === region)
  for (const item of file.items) {
    if (seen.has(item.id) || !isSupplyItem(item)) continue
    seen.add(item.id)
    const area = locate(item.lon, item.lat, provinceAreas, fallback)
    if (!area) {
      unassigned++
      continue
    }
    const c = counts.get(area.id)!
    c[item.category][item.subtype] = (c[item.category][item.subtype] ?? 0) + 1
    if (isListable(item)) candidates.get(area.id)![item.category].push(item)
  }
  console.log('avituallamiento ·', region)
}

mkdirSync(outDir, { recursive: true })
const indexCounts: Record<string, SupplyCounts> = {}
for (const p of PROVINCES) {
  const area = provinceAreas.find((a) => a.id === p.ine)!
  const munis = municipalityAreas.filter((m) => m.id.startsWith(p.ine))
  const lists = {} as Record<SupplyCategory, SupplyItem[]>
  for (const cat of ['water', 'food', 'bike_service'] as const) {
    lists[cat] = pickSpread(candidates.get(p.ine)![cat], SUPPLY_LIST_MAX, area.bbox).map((it) => {
      const muni = locate(it.lon, it.lat, munis, munis)
      return toSupplyItem(it, muni?.name ?? null)
    })
  }
  const detail: SupplyDetail = {
    slug: p.slug,
    name: p.name,
    snapshotAt,
    counts: counts.get(p.ine)!,
    lists,
  }
  indexCounts[p.slug] = detail.counts
  writeFileSync(join(outDir, `${p.slug}.json`), `${JSON.stringify(detail)}\n`)
}

writeFileSync(
  indexOut,
  `// Generado por scripts/build-supply-pages.ts — no editar a mano.\n` +
    `// Datos: © colaboradores de OpenStreetMap (ODbL 1.0); límites: © IGN (CC BY 4.0).\n` +
    `import type { SupplyCounts } from '@/content/supplyPages'\n\n` +
    `export const SUPPLY_SNAPSHOT_AT = ${JSON.stringify(snapshotAt)}\n\n` +
    `export const SUPPLY_COUNTS: Record<string, SupplyCounts> = ${JSON.stringify(indexCounts, null, 2)}\n`,
)
console.log(`avituallamiento → ${PROVINCES.length} provincias; ${seen.size} puntos; ${unassigned} fuera de España`)
