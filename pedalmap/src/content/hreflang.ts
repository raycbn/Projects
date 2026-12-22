import { absoluteUrl } from '@/lib/site'
import { RANKINGS } from '@/content/rankingCatalog'

export type HreflangLang = 'es' | 'ca' | 'pt' | 'fr' | 'en'

export interface HreflangEntry {
  lang: HreflangLang
  path: string
}

/** Cada ranking de producto es la misma guía en los cinco idiomas (el español vive en el blog). */
const RANKING_GROUPS: ReadonlyArray<ReadonlyArray<HreflangEntry>> = RANKINGS.map((r) => [
  { lang: 'es' as const, path: `/blog/${r.slugs.es}` },
  { lang: 'en' as const, path: `/en/${r.slugs.en}` },
  { lang: 'fr' as const, path: `/fr/${r.slugs.fr}` },
  { lang: 'pt' as const, path: `/pt/${r.slugs.pt}` },
  { lang: 'ca' as const, path: `/ca/${r.slugs.ca}` },
])

/**
 * Grupos de páginas que son la MISMA guía en distintos idiomas. Google exige que el
 * enlace sea recíproco, así que cada grupo se declara una sola vez aquí y todas sus
 * páginas reciben el mismo conjunto de `<link rel="alternate" hreflang>`.
 *
 * Solo van aquí páginas que cubren realmente el mismo tema: una guía de otro destino
 * NO es una traducción y no debe agruparse.
 */
export const HREFLANG_GROUPS: ReadonlyArray<ReadonlyArray<HreflangEntry>> = [
  [
    { lang: 'es', path: '/planificador-rutas-bici' },
    { lang: 'en', path: '/en/cycling-route-planner' },
    { lang: 'fr', path: '/fr/planificateur-itineraire-velo' },
    { lang: 'pt', path: '/pt/planeador-rotas-bicicleta' },
  ],
  [
    { lang: 'es', path: '/alternativa-bikemap' },
    { lang: 'en', path: '/en/bikemap-alternative' },
  ],
  [
    { lang: 'es', path: '/calcular-desnivel-ruta-bici' },
    { lang: 'en', path: '/en/calculate-cycling-route-elevation' },
    { lang: 'fr', path: '/fr/calculer-denivele-itineraire-velo' },
    { lang: 'pt', path: '/pt/calcular-desnivel-rota-bicicleta' },
  ],
  [
    { lang: 'es', path: '/ruta-circular-bicicleta' },
    { lang: 'en', path: '/en/cycling-loop-route-planner' },
    { lang: 'fr', path: '/fr/itineraire-velo-boucle' },
    { lang: 'pt', path: '/pt/rota-circular-bicicleta' },
  ],
  [
    { lang: 'es', path: '/crear-ruta-bicicleta' },
    { lang: 'en', path: '/en/create-cycling-route' },
    { lang: 'fr', path: '/fr/creer-itineraire-velo' },
    { lang: 'pt', path: '/pt/criar-rota-bicicleta' },
  ],
  [
    { lang: 'es', path: '/planificador-rutas-mtb' },
    { lang: 'en', path: '/en/mtb-route-planner' },
  ],
  [
    { lang: 'es', path: '/mejor-planificador-rutas-bici' },
    { lang: 'en', path: '/en/best-cycling-route-planner' },
  ],
  [
    { lang: 'en', path: '/en/cycling-routes-portugal' },
    { lang: 'fr', path: '/fr/itineraires-velo-portugal' },
  ],
  [
    { lang: 'en', path: '/en/cycling-routes-andorra-pyrenees' },
    { lang: 'fr', path: '/fr/itineraires-velo-andorre-pyrenees' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-andorra-pirineus' },
  ],
  [
    { lang: 'es', path: '/exportar-gpx-garmin' },
    { lang: 'en', path: '/en/export-gpx-garmin' },
    { lang: 'fr', path: '/fr/exporter-gpx-garmin' },
    { lang: 'pt', path: '/pt/exportar-gpx-garmin' },
  ],
  [
    { lang: 'es', path: '/alternativa-komoot' },
    { lang: 'en', path: '/en/komoot-alternative' },
    { lang: 'fr', path: '/fr/alternative-komoot' },
    { lang: 'pt', path: '/pt/alternativa-komoot' },
  ],
  [
    { lang: 'es', path: '/alternativa-strava-planificar' },
    { lang: 'en', path: '/en/strava-route-planner-alternative' },
  ],
  [
    { lang: 'es', path: '/alternativa-ride-with-gps' },
    { lang: 'en', path: '/en/ride-with-gps-alternative' },
  ],
  [
    { lang: 'es', path: '/pasar-ruta-wahoo' },
    { lang: 'en', path: '/en/send-route-to-wahoo' },
  ],
  [
    { lang: 'es', path: '/planificador-rutas-gravel' },
    { lang: 'en', path: '/en/gravel-route-planner' },
    { lang: 'fr', path: '/fr/planificateur-itineraire-gravel' },
    { lang: 'pt', path: '/pt/planeador-rotas-gravel' },
  ],
  [
    { lang: 'es', path: '/crear-ruta-gpx' },
    { lang: 'en', path: '/en/create-gpx-route' },
  ],
  [
    { lang: 'es', path: '/rutas-bicicleta-madrid' },
    { lang: 'en', path: '/en/cycling-routes-madrid' },
    { lang: 'fr', path: '/fr/itineraires-velo-madrid' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-madrid' },
  ],
  [
    { lang: 'es', path: '/rutas-bicicleta-barcelona' },
    { lang: 'en', path: '/en/cycling-routes-barcelona' },
    { lang: 'fr', path: '/fr/itineraires-velo-barcelone' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-barcelona' },
  ],
  [
    { lang: 'en', path: '/en/cycling-routes-spain' },
    { lang: 'fr', path: '/fr/itineraires-velo-espagne' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-espanha' },
  ],
  [
    { lang: 'en', path: '/en/cycling-routes-mallorca' },
    { lang: 'fr', path: '/fr/itineraires-velo-majorque' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-maiorca' },
  ],
  [
    { lang: 'en', path: '/en/cycling-routes-girona' },
    { lang: 'fr', path: '/fr/itineraires-velo-gerone' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-girona' },
  ],
  [
    { lang: 'en', path: '/en/cycling-routes-tenerife-teide' },
    { lang: 'fr', path: '/fr/itineraires-velo-tenerife-teide' },
    { lang: 'pt', path: '/pt/rotas-bicicleta-tenerife-teide' },
  ],
  [
    { lang: 'en', path: '/en/gravel-routes-spain' },
    { lang: 'fr', path: '/fr/itineraires-gravel-espagne' },
    { lang: 'pt', path: '/pt/rotas-gravel-espanha' },
  ],
  ...RANKING_GROUPS,
]

export const LANGUAGE_LABELS: Record<HreflangLang, string> = {
  es: 'Español',
  ca: 'Català',
  pt: 'Português',
  fr: 'Français',
  en: 'English',
}

export const OG_LOCALE: Record<HreflangLang, string> = {
  es: 'es_ES',
  ca: 'ca_ES',
  pt: 'pt_PT',
  fr: 'fr_FR',
  en: 'en_GB',
}

function normalize(path: string): string {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path
}

export function findHreflangGroup(path: string): ReadonlyArray<HreflangEntry> | undefined {
  const p = normalize(path)
  return HREFLANG_GROUPS.find((group) => group.some((entry) => entry.path === p))
}

/** x-default: la versión en español si existe; si no, la inglesa; si no, la primera. */
function defaultEntry(group: ReadonlyArray<HreflangEntry>): HreflangEntry {
  return group.find((e) => e.lang === 'es') ?? group.find((e) => e.lang === 'en') ?? group[0]
}

/** Etiquetas hreflang de la página (incluida ella misma y x-default). Vacío si no tiene grupo. */
export function hreflangLinks(path: string): Array<{ hreflang: string; href: string }> {
  const group = findHreflangGroup(path)
  if (!group) return []
  return [
    ...group.map((entry) => ({ hreflang: entry.lang, href: absoluteUrl(entry.path) })),
    { hreflang: 'x-default', href: absoluteUrl(defaultEntry(group).path) },
  ]
}

/** Enlaces de cambio de idioma visibles para el lector: las otras versiones de la página. */
export function languageSwitchLinks(path: string): Array<{ lang: HreflangLang; label: string; path: string }> {
  const group = findHreflangGroup(path)
  if (!group) return []
  const p = normalize(path)
  return group
    .filter((entry) => entry.path !== p)
    .map((entry) => ({ lang: entry.lang, label: LANGUAGE_LABELS[entry.lang], path: entry.path }))
}
