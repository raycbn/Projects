/**
 * S15 · Catálogo curado de 30 puertos de España (`/puertos` y `/puertos/:slug`).
 *
 * Cada puerto tiene un punto de salida (pueblo) y la cima, con coordenadas contrastadas con
 * OpenStreetMap por `scripts/verify-climb-catalog.ts` (CI del PR). Longitud, desnivel y cota son
 * cifras de referencia redondeadas: el perfil real lo calcula cada build con BRouter
 * (`scripts/build-climb-profiles.ts`, datos © OSM / ODbL) y solo se publica si cuadra con ellas.
 * En la web se presenta todo como estimación, nunca como medición.
 */
import { breadcrumbJsonLd, webPageJsonLd } from '@/lib/jsonLd'
import { PROVINCES, type Province } from '@/content/provinces'
import type { ElevationPoint } from '@/domain/types'

export type ClimbPlace = { name: string; lat: number; lng: number }

export type Climb = {
  slug: string
  name: string
  /** Patrón (regex, sin acentos obligatorios) para buscar la cima en OSM al verificar. */
  osmName: string
  province: string
  start: ClimbPlace
  top: { lat: number; lng: number }
  /** Puntos intermedios opcionales para forzar la vertiente correcta. */
  via?: Array<{ lat: number; lng: number }>
  /** Cifras de referencia (aprox.). */
  lengthKm: number
  gainM: number
  topM: number
  summary: string
}

const c = (
  slug: string,
  name: string,
  osmName: string,
  province: string,
  start: ClimbPlace,
  top: [number, number],
  lengthKm: number,
  gainM: number,
  topM: number,
  summary: string,
  via?: Array<[number, number]>,
): Climb => ({
  slug,
  name,
  osmName,
  province,
  start,
  top: { lat: top[0], lng: top[1] },
  via: via?.map(([lat, lng]) => ({ lat, lng })),
  lengthKm,
  gainM,
  topM,
  summary,
})

const p = (name: string, lat: number, lng: number): ClimbPlace => ({ name, lat, lng })

export const CLIMBS: readonly Climb[] = [
  c('puerto-de-navacerrada', 'Puerto de Navacerrada', 'Navacerrada', 'madrid', p('Cercedilla', 40.7408, -4.0578), [40.7857, -4.0053], 10.0, 700, 1858, 'El clásico de la sierra de Guadarrama por la M-622, con pinares y rampas sostenidas en el tramo final.'),
  c('puerto-de-la-morcuera', 'Puerto de la Morcuera', 'Morcuera', 'madrid', p('Miraflores de la Sierra', 40.8128, -3.7636), [40.82822, -3.83188], 11.0, 650, 1773, 'Subida regular y abierta desde Miraflores, con vistas al embalse de Santillana.'),
  c('puerto-de-canencia', 'Puerto de Canencia', 'Canencia', 'madrid', p('Miraflores de la Sierra', 40.8128, -3.7636), [40.86888, -3.76379], 8.0, 380, 1504, 'Puerto corto y tendido entre robledales, ideal para encadenar con la Morcuera.'),
  c('puerto-de-cotos', 'Puerto de Cotos', 'Cotos', 'madrid', p('Rascafría', 40.9036, -3.8794), [40.82327, -3.96243], 16.0, 690, 1830, 'Larga subida por el valle del Lozoya pasando junto al monasterio de El Paular.'),
  c('alto-del-leon', 'Alto del León', 'Le[oó]n', 'madrid', p('Guadarrama', 40.6727, -4.0889), [40.71012, -4.1402], 8.0, 520, 1511, 'El puerto histórico de la N-VI entre Madrid y Segovia, de pendiente suave y constante.'),
  c('alto-de-l-angliru', "Alto de l'Angliru", 'Angliru', 'asturias', p('La Vega (Riosa)', 43.2271, -5.8873), [43.22569, -5.93803], 12.5, 1266, 1570, 'Uno de los puertos más duros de Europa: los últimos 6 km superan el 13 % de media con rampas por encima del 20 %.'),
  c('lagos-de-covadonga', 'Lagos de Covadonga', 'Ercina|Enol', 'asturias', p('Covadonga', 43.3093, -5.0562), [43.2716, -4.9844], 12.5, 900, 1108, 'Mítica subida a los lagos de los Picos de Europa, irregular y con La Huesera como tramo más exigente.'),
  c('puerto-de-pajares', 'Puerto de Pajares', 'Pajares', 'asturias', p('Puente de los Fierros', 43.0787, -5.771), [42.99267, -5.7595], 14.5, 1050, 1379, 'La vertiente asturiana del paso a León, larga y con los kilómetros finales más duros.'),
  c('mirador-del-fito', 'Mirador del Fito', 'Fito', 'asturias', p('Arriondas', 43.3895, -5.1866), [43.43906, -5.19327], 10.0, 560, 600, 'Subida desde el Sella hasta el mirador sobre la costa y los Picos de Europa.'),
  c('alto-del-naranco', 'Alto del Naranco', 'Naranco', 'asturias', p('Oviedo', 43.3667, -5.85), [43.38, -5.872], 5.6, 360, 590, 'El puerto urbano de Oviedo, corto pero con rampas, hasta el monumento al Sagrado Corazón.'),
  c('puerto-de-alisas', 'Puerto de Alisas', 'Alisas', 'cantabria', p('La Cavada', 43.35192, -3.70526), [43.30031, -3.65122], 10.0, 580, 674, 'Puerto cántabro tendido entre prados, con un mirador sobre la bahía de Santander.'),
  c('alto-de-jaizkibel', 'Alto de Jaizkibel', 'Jaizkibel', 'gipuzkoa', p('Hondarribia', 43.364, -1.793), [43.354, -1.853], 8.0, 430, 450, 'La subida de la Clásica de San Sebastián, con el Cantábrico a un lado y la bahía de Txingudi al otro.'),
  c('alto-de-urkiola', 'Alto de Urkiola', 'Urkiola', 'bizkaia', p('Mañaria', 43.138, -2.66), [43.1, -2.644], 5.7, 500, 713, 'Corto y muy duro, con rampas cercanas al 10 % hasta el santuario.'),
  c('alto-de-arrate', 'Alto de Arrate', 'Arrate', 'gipuzkoa', p('Eibar', 43.184, -2.472), [43.16, -2.456], 6.0, 440, 560, 'El puerto de Eibar y final clásico de la Euskal Herriko Itzulia.'),
  c('valdezcaray', 'Valdezcaray', 'Valdezcaray', 'la-rioja', p('Ezcaray', 42.325, -3.013), [42.256, -3.009], 13.0, 750, 1550, 'Subida riojana hasta la estación de esquí, regular y con buen asfalto.'),
  c('puerto-de-belagua', 'Puerto de Belagua (La Piedra de San Martín)', 'Piedra de San Mart[ií]n|Belagua', 'navarra', p('Isaba', 42.86, -0.92), [42.974, -0.766], 26.0, 1000, 1760, 'Larga ascensión por el valle de Roncal hasta la frontera con Francia, de pendiente moderada.'),
  c('cerler', 'Cerler', 'Cerler', 'huesca', p('Benasque', 42.6047, 0.5233), [42.59274, 0.53842], 6.5, 420, 1540, 'Subida corta desde Benasque al pueblo más alto del Pirineo aragonés.'),
  c('port-de-la-bonaigua', 'Port de la Bonaigua', 'Bonaigua', 'lleida', p("Esterri d'Àneu", 42.629, 1.124), [42.66351, 0.98245], 19.5, 1110, 2072, 'Uno de los grandes del Pirineo catalán, larga y por encima de los 2.000 m en la cima.'),
  c('montserrat', 'Montserrat', 'Montserrat', 'barcelona', p('Monistrol de Montserrat', 41.613, 1.844), [41.593, 1.837], 7.5, 550, 720, 'Subida panorámica entre las agujas de la montaña hasta el monasterio.'),
  c('rocacorba', 'Rocacorba', 'Rocacorba', 'girona', p('Pujarnol', 42.1024, 2.70854), [42.07353, 2.67931], 10.0, 650, 970, 'La subida de entrenamiento de los profesionales que viven en Girona, estrecha y regular.'),
  c('coll-de-rates', 'Coll de Rates', 'Rates', 'alicante', p('Parcent', 38.74526, -0.06534), [38.72374, -0.06128], 6.5, 380, 626, 'El puerto más famoso de la Costa Blanca, tendido y con vistas al valle de Jalón.'),
  c('port-de-la-carrasqueta', 'Port de la Carrasqueta', 'Carrasqueta', 'alicante', p('Xixona', 38.54, -0.507), [38.60426, -0.486], 12.0, 570, 1020, 'Subida regular desde Xixona hacia Alcoi por la antigua carretera nacional.'),
  c('sa-calobra', 'Sa Calobra (Coll dels Reis)', 'Coll dels Reis', 'baleares', p('Sa Calobra', 39.8514, 2.80038), [39.82754, 2.81799], 9.4, 670, 682, 'La carretera serpenteante de la Serra de Tramuntana, con el famoso «nudo de corbata».'),
  c('coll-de-soller', 'Coll de Sóller', 'Coll de S[oó]ller', 'baleares', p('Sóller', 39.7663, 2.71505), [39.73116, 2.68624], 7.4, 450, 497, 'Medio centenar de curvas por la vieja carretera de Sóller a Palma.'),
  c('calar-alto', 'Calar Alto', 'Calar Alto', 'almeria', p('Gérgal', 37.118, -2.542), [37.2234, -2.54625], 22.0, 1400, 2163, 'Larga subida en la sierra de Los Filabres hasta el observatorio, muy expuesta al sol y al viento.'),
  c('puerto-de-las-palomas', 'Puerto de las Palomas', 'Palomas', 'cadiz', p('Grazalema', 36.759, -5.368), [36.78, -5.392], 5.5, 540, 1357, 'Puerto corto y empinado de la sierra de Grazalema entre pinsapos.'),
  c('sierra-nevada-hoya-de-la-mora', 'Sierra Nevada (Hoya de la Mora)', 'Hoya de la Mora', 'granada', p('Cenes de la Vega', 37.16, -3.537), [37.09377, -3.38629], 30.0, 1800, 2500, 'La carretera asfaltada más alta de la península, larga y con aire de alta montaña.'),
  c('la-covatilla', 'La Covatilla', 'Covatilla', 'salamanca', p('Béjar', 40.386, -5.763), [40.36074, -5.69536], 19.0, 1100, 1960, 'Subida hasta la estación de esquí de la sierra de Béjar, con los últimos kilómetros muy duros.'),
  c('puerto-de-honduras', 'Puerto de Honduras', 'Honduras', 'caceres', p('Cabezuela del Valle', 40.19266, -5.80557), [40.22186, -5.8718], 17.0, 950, 1440, 'Subida entre castaños desde el valle del Jerte hacia el valle del Ambroz.'),
  c('alto-de-el-morredero', 'Alto de El Morredero', 'Morredero', 'leon', p('San Esteban de Valdueza', 42.50451, -6.58149), [42.467, -6.571], 14.0, 1100, 1750, 'Dura subida berciana hasta la antigua estación de esquí de los Montes Aquilianos.'),
]

/**
 * Puertos cuya cima coincide con un nodo de OpenStreetMap con su nombre (Nominatim, CI del PR del
 * 23/12/2026). El resto se da por contrastado solo si su perfil de BRouter cuadra con el catálogo.
 */
export const OSM_VERIFIED_TOPS: ReadonlySet<string> = new Set([
  'puerto-de-navacerrada', 'puerto-de-la-morcuera', 'puerto-de-canencia', 'puerto-de-cotos', 'alto-del-leon',
  'alto-de-l-angliru', 'lagos-de-covadonga', 'puerto-de-pajares', 'mirador-del-fito', 'puerto-de-alisas', 'cerler',
  'port-de-la-bonaigua', 'coll-de-rates', 'port-de-la-carrasqueta', 'sa-calobra', 'coll-de-soller', 'calar-alto',
  'sierra-nevada-hoya-de-la-mora', 'la-covatilla', 'puerto-de-honduras',
])

export const CLIMB_INDEX_PATH = '/puertos'

export function climbPath(slug: string): string {
  return `${CLIMB_INDEX_PATH}/${slug}`
}

export function climbProfileUrl(slug: string): string {
  return `/data/puertos/${slug}.json`
}

export function climbBySlug(slug: string | undefined): Climb | undefined {
  return slug ? CLIMBS.find((x) => x.slug === slug) : undefined
}

export function climbProvince(climb: Climb): Province | undefined {
  return PROVINCES.find((x) => x.slug === climb.province)
}

export function averageGrade(climb: Pick<Climb, 'lengthKm' | 'gainM'>): number {
  return Math.round((climb.gainM / (climb.lengthKm * 1000)) * 1000) / 10
}

/** Formato del perfil precalculado (public/data/puertos/<slug>.json). */
export type ClimbProfileFile = {
  slug: string
  generatedAt: string
  source: string
  distanceMeters: number
  gainMeters: number
  topElevationMeters: number
  /** [distancia m, cota m] cada ~100 m. */
  profile: Array<[number, number]>
}

export function profileToElevationPoints(file: Pick<ClimbProfileFile, 'profile'>): ElevationPoint[] {
  return file.profile.map(([distanceMeters, elevationMeters]) => ({ distanceMeters, elevationMeters }))
}

/**
 * Contexto para Fuel: la subida con un ritmo de ascenso de aficionado (VAM ~600 m/h) más un
 * mínimo por la distancia. Es una estimación para planificar la comida, no un tiempo real.
 */
export function climbFuelContext(climb: Pick<Climb, 'lengthKm' | 'gainM'>) {
  const durationMinutes = Math.max(Math.round((climb.gainM / 600) * 60), Math.round((climb.lengthKm / 15) * 60))
  return { sport: 'cycling', distanceKm: climb.lengthKm, durationMinutes, elevationGainM: climb.gainM }
}

export function fmtNumber(n: number, decimals = 0): string {
  const [int, dec] = n.toFixed(decimals).split('.')
  const withDots = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return dec ? `${withDots},${dec}` : withDots
}

export const CLIMB_DISCLAIMER =
  'Longitud, desnivel y pendiente son estimaciones de referencia y del perfil calculado con datos abiertos; pueden variar según el punto de inicio y el modelo de elevación. Circula con precaución: son carreteras abiertas al tráfico y en invierno pueden estar cerradas por nieve.'

export const CLIMB_ATTRIBUTION =
  'Coordenadas y trazado: © colaboradores de OpenStreetMap (ODbL 1.0). Perfil calculado con BRouter.'

export type ClimbPageMeta = {
  path: string
  title: string
  description: string
  heading: string
  intro: string[]
  jsonLd: object[]
}

export function climbMeta(climb: Climb): ClimbPageMeta {
  const province = climbProvince(climb)
  const path = climbPath(climb.slug)
  const where = province ? `${province.name}` : 'España'
  const grade = fmtNumber(averageGrade(climb), 1)
  const heading = `${climb.name} en bici desde ${climb.start.name}`
  const title = `${climb.name} en bici: perfil, desnivel y pendiente | PedalMap`
  const description = `${climb.name} (${where}) desde ${climb.start.name}: unos ${fmtNumber(climb.lengthKm, 1)} km y ${fmtNumber(climb.gainM)} m de desnivel al ${grade} % de media hasta ${fmtNumber(climb.topM)} m. Perfil por kilómetros y plan de comida con Fuel.`
  return {
    path,
    title,
    description,
    heading,
    intro: [
      climb.summary,
      `Por la vertiente de ${climb.start.name} son unos ${fmtNumber(climb.lengthKm, 1)} km con ${fmtNumber(climb.gainM)} m de desnivel positivo, un ${grade} % de pendiente media y la cima a unos ${fmtNumber(climb.topM)} m.`,
      CLIMB_DISCLAIMER,
    ],
    jsonLd: [
      webPageJsonLd({ path, name: heading, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Puertos', path: CLIMB_INDEX_PATH },
        { name: climb.name, path },
      ]),
    ],
  }
}

export function climbIndexMeta(): ClimbPageMeta {
  const heading = 'Puertos de montaña de España en bici'
  const description =
    '30 puertos míticos de España para subir en bici: Angliru, Lagos de Covadonga, Navacerrada, Sa Calobra, Bonaigua… con perfil por kilómetros, desnivel y pendiente.'
  return {
    path: CLIMB_INDEX_PATH,
    title: 'Puertos de montaña en bici: 30 subidas míticas de España | PedalMap',
    description,
    heading,
    intro: [
      'Una selección de 30 subidas conocidas de toda España, con su vertiente más habitual, la cima con coordenadas de OpenStreetMap, el perfil por kilómetros y un plan de comida y bebida en Fuel.',
      CLIMB_DISCLAIMER,
    ],
    jsonLd: [
      webPageJsonLd({ path: CLIMB_INDEX_PATH, name: heading, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Puertos', path: CLIMB_INDEX_PATH },
      ]),
    ],
  }
}

/** Puertos ordenados por desnivel (de más a menos) para el índice. */
export function climbsByGain(): Climb[] {
  return [...CLIMBS].sort((a, b) => b.gainM - a.gainM)
}

/** Otros puertos de la misma comunidad autónoma (enlazado interno). */
export function nearbyClimbs(climb: Climb): Climb[] {
  const community = climbProvince(climb)?.community
  return CLIMBS.filter((x) => x.slug !== climb.slug && climbProvince(x)?.community === community)
}
