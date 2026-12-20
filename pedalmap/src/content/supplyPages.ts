/**
 * S14 · Páginas de avituallamiento por provincia (`/avituallamiento/:provincia`).
 *
 * Salen del catálogo POI nacional (OpenStreetMap, ODbL) asignado a provincias con los
 * límites del IGN (CC BY 4.0) por `scripts/build-supply-pages.ts`. Los recuentos van en
 * `supplyIndex.generated.ts` (pequeño, entra en el bundle) y los listados por provincia
 * en `public/data/avituallamiento/<slug>.json` (se cargan al abrir la página).
 *
 * Nunca se afirma que un punto esté abierto ni que el agua sea potable: son datos
 * comunitarios y así se dice en cada página.
 */
import { breadcrumbJsonLd, webPageJsonLd } from '@/lib/jsonLd'
import { PROVINCES, type Province } from '@/content/provinces'

export const SUPPLY_SUBTYPES = {
  water: ['drinking_water', 'fountain', 'spring', 'water_well'],
  food: ['cafe', 'bakery', 'bar', 'restaurant', 'fast_food', 'pub', 'food_court', 'biergarten'],
  bike_service: ['bicycle_shop', 'bicycle_rental'],
} as const

/** Tipos que se listan por nombre (los demás solo cuentan). */
export const SUPPLY_LIST_SUBTYPES = {
  water: ['drinking_water', 'fountain'],
  food: ['cafe', 'bakery', 'bar', 'restaurant'],
  bike_service: ['bicycle_shop', 'bicycle_rental'],
} as const

export const SUPPLY_LIST_MAX = 24

export type SupplyCategory = keyof typeof SUPPLY_SUBTYPES
export type SupplyCounts = Record<SupplyCategory, Record<string, number>>

export type SupplyItem = {
  /** null si el punto no tiene nombre propio en OSM. */
  name: string | null
  subtype: string
  lat: number
  lon: number
  osmUrl: string
  municipality: string | null
}

export type SupplyDetail = {
  slug: string
  name: string
  snapshotAt: string
  counts: SupplyCounts
  lists: Record<SupplyCategory, SupplyItem[]>
}

export const SUPPLY_CATEGORY_TITLE: Record<SupplyCategory, string> = {
  water: 'Agua',
  food: 'Cafeterías, panaderías y bares',
  bike_service: 'Tiendas y alquiler de bicis',
}

/** Etiquetas propias: nunca «agua potable» a secas, solo lo que dice la etiqueta OSM. */
export const SUPPLY_SUBTYPE_LABEL: Record<string, string> = {
  drinking_water: 'Fuente o grifo (etiquetado como potable en OSM)',
  fountain: 'Fuente',
  spring: 'Manantial',
  water_well: 'Pozo',
  cafe: 'Cafetería',
  bakery: 'Panadería',
  bar: 'Bar',
  restaurant: 'Restaurante',
  fast_food: 'Comida rápida',
  pub: 'Pub',
  food_court: 'Zona de restauración',
  biergarten: 'Terraza',
  bicycle_shop: 'Tienda de bicicletas',
  bicycle_rental: 'Alquiler de bicicletas',
}

export const SUPPLY_DISCLAIMER =
  'Son datos comunitarios de OpenStreetMap: PedalMap no comprueba si un sitio sigue abierto, su horario ni si el agua es apta para beber. Una fuente puede estar seca o cortada y un manantial o un pozo no garantizan agua potable. Lleva agua de sobra y confirma sobre el terreno.'

export const SUPPLY_ATTRIBUTION =
  'Puntos: © colaboradores de OpenStreetMap, base de datos bajo licencia ODbL 1.0. Límites provinciales: © Instituto Geográfico Nacional (CC BY 4.0).'

export const ODBL_URL = 'https://opendatacommons.org/licenses/odbl/1-0/'
export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright'

export const SUPPLY_INDEX_PATH = '/avituallamiento'

export function supplyPath(slug: string): string {
  return `${SUPPLY_INDEX_PATH}/${slug}`
}

export function supplyDataUrl(slug: string): string {
  return `/data/avituallamiento/${slug}.json`
}

export function supplyTotals(counts: SupplyCounts): Record<SupplyCategory, number> {
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
  return { water: sum(counts.water), food: sum(counts.food), bike_service: sum(counts.bike_service) }
}

export function fmt(n: number): string {
  // Separador de miles fijo (también en 4 cifras), igual en Node y en cualquier navegador.
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function snapshotLabel(iso: string): string {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return ''
  return new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export type SupplyPageMeta = {
  path: string
  title: string
  description: string
  heading: string
  /** Párrafos de texto (resumen) comunes a la página y al prerender. */
  intro: string[]
  jsonLd: object[]
}

export function supplyProvinceMeta(province: Province, counts: SupplyCounts, snapshotAt: string): SupplyPageMeta {
  const t = supplyTotals(counts)
  const path = supplyPath(province.slug)
  const heading = `Avituallamiento en bici en ${province.name}`
  const title = `Fuentes, cafés y tiendas de bici en ${province.name} | PedalMap`
  const description = `Dónde rellenar el bidón y parar a comer en bici por ${province.name}: ${fmt(t.water)} puntos de agua, ${fmt(t.food)} cafeterías, panaderías y bares y ${fmt(t.bike_service)} tiendas o alquileres de bici según OpenStreetMap.`
  const fountains = counts.water.drinking_water + counts.water.fountain
  const intro = [
    `Para preparar una salida por ${province.name} (${province.community}) conviene saber dónde hay agua y dónde parar. OpenStreetMap recoge en la provincia ${fmt(fountains)} fuentes y grifos, ${fmt(counts.water.spring)} manantiales y ${fmt(counts.water.water_well)} pozos; ${fmt(counts.food.cafe)} cafeterías, ${fmt(counts.food.bakery)} panaderías, ${fmt(counts.food.bar)} bares y ${fmt(counts.food.restaurant)} restaurantes; y ${fmt(counts.bike_service.bicycle_shop)} tiendas y ${fmt(counts.bike_service.bicycle_rental)} puntos de alquiler de bicicletas.`,
    `Abajo tienes una selección repartida por toda la provincia, con enlace a cada punto en OpenStreetMap. En el planificador de PedalMap ves los que quedan cerca de tu ruta antes de salir.`,
    SUPPLY_DISCLAIMER,
    `${SUPPLY_ATTRIBUTION} Extracto del ${snapshotLabel(snapshotAt)}.`,
  ]
  return {
    path,
    title,
    description,
    heading,
    intro,
    jsonLd: [
      webPageJsonLd({ path, name: heading, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Avituallamiento', path: SUPPLY_INDEX_PATH },
        { name: province.name, path },
      ]),
    ],
  }
}

export function supplyIndexMeta(): SupplyPageMeta {
  const heading = 'Avituallamiento en bici por provincias'
  const description =
    'Fuentes, cafeterías, panaderías y tiendas de bici en las 52 provincias de España para preparar tus salidas, con datos de OpenStreetMap.'
  return {
    path: SUPPLY_INDEX_PATH,
    title: 'Avituallamiento en bici por provincias: fuentes y cafés | PedalMap',
    description,
    heading,
    intro: [
      'Elige tu provincia para ver cuántas fuentes, cafeterías, panaderías, bares y tiendas de bici recoge OpenStreetMap y una selección repartida por todo el territorio.',
      SUPPLY_DISCLAIMER,
      SUPPLY_ATTRIBUTION,
    ],
    jsonLd: [
      webPageJsonLd({ path: SUPPLY_INDEX_PATH, name: heading, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Avituallamiento', path: SUPPLY_INDEX_PATH },
      ]),
    ],
  }
}

/** Provincias agrupadas por comunidad (orden alfabético), para el índice. */
export function provincesByCommunity(): Array<{ community: string; provinces: Province[] }> {
  const map = new Map<string, Province[]>()
  for (const p of PROVINCES) {
    const list = map.get(p.community)
    if (list) list.push(p)
    else map.set(p.community, [p])
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'es'))
    .map(([community, provinces]) => ({
      community,
      provinces: [...provinces].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    }))
}

/** Otras provincias de la misma comunidad (enlazado interno). */
export function sameCommunity(province: Province): Province[] {
  return PROVINCES.filter((p) => p.community === province.community && p.slug !== province.slug)
}

export function itemLine(item: SupplyItem): string {
  const label = SUPPLY_SUBTYPE_LABEL[item.subtype] ?? item.subtype
  return [item.name, label, item.municipality].filter(Boolean).join(' · ')
}
