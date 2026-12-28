/**
 * Post-build prerender: writes static HTML shells with real title/meta/body/JSON-LD
 * so crawlers see content without executing the SPA.
 *
 * Run after `vite build` via: npx vite-node scripts/prerender.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seoPages } from '../src/content/seoPages'
import { hreflangLinks, languageSwitchLinks } from '../src/content/hreflang'
import { blogPosts } from '../src/content/blogPosts'
import { landingFaqs } from '../src/content/faqs'
import {
  faqPageJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  webPageJsonLd,
  webSiteJsonLd,
  blogPostingJsonLd,
  breadcrumbJsonLd,
} from '../src/lib/jsonLd'
import { DEFAULT_OG_IMAGE, SITE_ORIGIN } from '../src/lib/site'
import { markdownLinksToHtml } from '../src/lib/markdownInline'
import { publicRoutePage } from '../src/lib/publicRouteSeo'
import { loadPublicRoutes } from './public-routes'
import {
  BIKE_COLLECTION_TITLE,
  collectionForRoute,
  groupRouteCollections,
  routeCollectionMeta,
  routeCollectionPath,
  routeCollectionsIndexMeta,
  routeItemFacts,
  type RouteCollectionsData,
} from '../src/content/routeCollections'
import { PROVINCES } from '../src/content/provinces'
import { SUPPLY_COUNTS, SUPPLY_SNAPSHOT_AT } from '../src/content/supplyIndex.generated'
import {
  SUPPLY_CATEGORY_TITLE,
  fmt,
  itemLine,
  provincesByCommunity,
  sameCommunity,
  supplyIndexMeta,
  supplyPath,
  supplyProvinceMeta,
  supplyTotals,
  type SupplyDetail,
} from '../src/content/supplyPages'
import {
  CLIMBS,
  averageGrade,
  climbIndexMeta,
  climbMeta,
  climbPath,
  climbProvince,
  climbsByGain,
  fmtNumber,
  nearbyClimbs,
} from '../src/content/climbs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const dist = join(root, 'dist')
const templatePath = join(dist, 'index.html')

type PageSpec = {
  path: string
  title: string
  description: string
  heading: string
  paragraphs: string[]
  jsonLd: object | object[]
  related?: Array<{ to: string; label: string }>
  ctaHtml?: string
  lang?: 'es' | 'ca' | 'pt' | 'fr' | 'en'
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function upsertMeta(html: string, attr: 'name' | 'property', key: string, content: string): string {
  const re = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`, 'i')
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`
  if (re.test(html)) return html.replace(re, tag)
  return html.replace('</head>', `    ${tag}\n  </head>`)
}

function upsertCanonical(html: string, href: string): string {
  const re = /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i
  const tag = `<link rel="canonical" href="${escapeHtml(href)}" />`
  if (re.test(html)) return html.replace(re, tag)
  return html.replace('</head>', `    ${tag}\n  </head>`)
}

function upsertAlternates(html: string, path: string): string {
  const cleaned = html.replace(/\n?\s*<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*>/gi, '')
  const links = hreflangLinks(path)
  if (links.length === 0) return cleaned
  const tags = links
    .map((l) => `<link rel="alternate" hreflang="${escapeHtml(l.hreflang)}" href="${escapeHtml(l.href)}" />`)
    .join('\n    ')
  return cleaned.replace('</head>', `    ${tags}\n  </head>`)
}

function upsertTitle(html: string, title: string): string {
  return html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`)
}

function injectJsonLd(html: string, data: object | object[]): string {
  const payload = Array.isArray(data) ? data : [data]
  const scripts = payload
    .map(
      (block) =>
        `<script type="application/ld+json">${JSON.stringify(block).replace(/</g, '\\u003c')}</script>`,
    )
    .join('\n    ')
  // Drop any previous prerender ld+json we might re-run against.
  const cleaned = html.replace(
    /\n?\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g,
    '',
  )
  return cleaned.replace('</head>', `    ${scripts}\n  </head>`)
}

const PRERENDER_LABELS = {
  es: { open: 'Abrir planificador', home: 'Inicio', related: 'Sigue explorando', relatedAria: 'Guías relacionadas', og: 'es_ES' },
  ca: { open: 'Obrir el planificador', home: 'Inici', related: 'Continua explorant', relatedAria: 'Guies relacionades', og: 'ca_ES' },
  pt: { open: 'Abrir o planeador', home: 'Início', related: 'Continua a explorar', relatedAria: 'Guias relacionados', og: 'pt_PT' },
  fr: { open: 'Ouvrir le planificateur', home: 'Accueil', related: 'Continuer', relatedAria: 'Guides associés', og: 'fr_FR' },
  en: { open: 'Open the planner', home: 'Home', related: 'Keep exploring', relatedAria: 'Related guides', og: 'en_GB' },
} as const

function prerenderBody(page: PageSpec): string {
  const related =
    page.related && page.related.length
      ? `<nav aria-label="${PRERENDER_LABELS[page.lang ?? 'es'].relatedAria}"><h2>${PRERENDER_LABELS[page.lang ?? 'es'].related}</h2><ul>${page.related
          .map((r) => `<li><a href="${escapeHtml(r.to)}">${escapeHtml(r.label)}</a></li>`)
          .join('')}</ul></nav>`
      : ''
  const paras = page.paragraphs
    .map((p) => {
      if (p.startsWith('## ')) {
        return `<h2>${escapeHtml(p.slice(3))}</h2>`
      }
      return `<p>${markdownLinksToHtml(p)}</p>`
    })
    .join('')
  const L = PRERENDER_LABELS[page.lang ?? 'es']
  const switchLinks = languageSwitchLinks(page.path)
  const languages = switchLinks.length
    ? `<p>${switchLinks
        .map((l) => `<a href="${escapeHtml(l.path)}" hreflang="${l.lang}" lang="${l.lang}">${escapeHtml(l.label)}</a>`)
        .join(' · ')}</p>`
    : ''
  const cta =
    page.ctaHtml ??
    `<p><a href="/route-planner">${L.open}</a> · <a href="/">${L.home}</a> · <a href="/blog">Blog</a></p>`
  return `<main id="prerender-root" data-prerender="true">
  <p><strong>PedalMap</strong></p>
  <h1>${escapeHtml(page.heading)}</h1>
  ${paras}
  ${cta}
  ${languages}
  ${related}
</main>`
}

function setRoot(html: string, inner: string): string {
  if (/<div id="root"\s*>\s*<\/div>/.test(html)) {
    return html.replace(/<div id="root"\s*>\s*<\/div>/, `<div id="root">${inner}</div>`)
  }
  // Vite may put the module script in <head>, so do not require a trailing <script>.
  if (/<div id="root"\s*>[\s\S]*?<\/div>/.test(html)) {
    return html.replace(/<div id="root"\s*>[\s\S]*?<\/div>/, `<div id="root">${inner}</div>`)
  }
  throw new Error('prerender: #root not found in template')
}

function writePage(template: string, page: PageSpec) {
  const url = page.path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${page.path}`
  const ogType = page.path.startsWith('/blog/') ? 'article' : 'website'
  let html = template
  html = upsertTitle(html, page.title)
  if (page.lang && page.lang !== 'es') {
    html = html.replace(/<html lang="[^"]*"/, `<html lang="${page.lang}"`)
    html = upsertMeta(html, 'property', 'og:locale', PRERENDER_LABELS[page.lang].og)
  }
  html = upsertMeta(html, 'name', 'description', page.description)
  html = upsertMeta(html, 'property', 'og:title', page.title)
  html = upsertMeta(html, 'property', 'og:description', page.description)
  html = upsertMeta(html, 'property', 'og:url', url)
  html = upsertMeta(html, 'property', 'og:type', ogType)
  html = upsertMeta(html, 'property', 'og:image', DEFAULT_OG_IMAGE)
  html = upsertMeta(html, 'property', 'og:image:width', '1200')
  html = upsertMeta(html, 'property', 'og:image:height', '630')
  html = upsertMeta(html, 'property', 'og:image:alt', page.title)
  html = upsertMeta(html, 'name', 'twitter:title', page.title)
  html = upsertMeta(html, 'name', 'twitter:description', page.description)
  html = upsertMeta(html, 'name', 'twitter:image', DEFAULT_OG_IMAGE)
  const privateAppPaths = new Set(['/route-planner', '/explorar', '/premium', '/sorteo'])
  html = upsertMeta(
    html,
    'name',
    'robots',
    privateAppPaths.has(page.path) ? 'noindex,nofollow' : 'index,follow',
  )
  html = upsertCanonical(html, url)
  html = upsertAlternates(html, page.path)
  html = injectJsonLd(html, page.jsonLd)
  html = setRoot(html, prerenderBody(page))

  const outPath =
    page.path === '/'
      ? join(dist, 'index.html')
      : join(dist, page.path.replace(/^\//, ''), 'index.html')
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, html)
  console.log('prerender', page.path, '→', outPath.replace(root + '/', ''))
}

const pages: PageSpec[] = [
  {
    path: '/',
    title: 'PedalMap — planificador de rutas bici en España, Portugal y Latinoamérica',
    description:
      'PedalMap es el planificador de rutas de bicicleta para España, Portugal, Francia y Latinoamérica (no Petal Maps): mapa, desnivel, viento y superficie según tu bici. Free para empezar, Premium cuando lo necesites.',
    heading: 'Crea tu próxima ruta en bici',
    paragraphs: [
      'PedalMap es el planificador de rutas de bicicleta para España, Portugal, Francia y Latinoamérica: mapa, desnivel, viento y superficie según carretera, gravel, MTB, urbana o e-bike.',
      'Empieza gratis, exporta GPX y pasa a Premium cuando necesites rutas y Objetivo sin límites.',
      ...landingFaqs.map((f) => `${f.q} ${f.a}`),
    ],
    jsonLd: [
      organizationJsonLd(),
      webSiteJsonLd(),
      softwareApplicationJsonLd(),
      faqPageJsonLd(landingFaqs),
    ],
    related: [
      { to: '/que-es-pedalmap', label: 'Qué es PedalMap' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta bicicleta' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas Madrid' },
      { to: '/premium', label: 'Premium' },
    ],
  },
  ...seoPages.map((p) => {
    const pageLd = webPageJsonLd({
      path: p.path,
      name: p.heading,
      description: p.description,
    })
    const crumbs = breadcrumbJsonLd([
      { name: 'PedalMap', path: '/' },
      { name: p.heading, path: p.path },
    ])
    return {
      path: p.path,
      title: p.title,
      description: p.description,
      heading: p.heading,
      paragraphs: [
        ...p.body,
        ...(p.ranking?.map((it, i) => `${i + 1}. ${it.name}: ${it.why}`) ?? []),
        ...(p.closing ?? []),
        ...(p.faqs?.flatMap((f) => [`## ${f.q}`, f.a]) ?? []),
      ],
      related: p.related,
      lang: p.lang,
      jsonLd:
        p.faqs && p.faqs.length > 0
          ? [pageLd, crumbs, faqPageJsonLd(p.faqs)]
          : [pageLd, crumbs],
    }
  }),
  {
    path: '/blog',
    title: 'Blog ciclista | PedalMap',
    description:
      'Guías prácticas: GPX a Garmin/Wahoo, gravel, alternativa a Komoot, Objetivo circular, viento y rutas en España con PedalMap.',
    heading: 'Blog PedalMap',
    paragraphs: [
      'Tutoriales cortos para crear rutas, exportar GPX y salir con datos de verdad.',
      ...blogPosts.map((p) => `${p.title}: ${p.description}`),
    ],
    jsonLd: webPageJsonLd({
      path: '/blog',
      name: 'Blog PedalMap',
      description: 'Guías prácticas de planificación ciclista',
    }),
    related: blogPosts.slice(0, 6).map((p) => ({
      to: `/blog/${p.slug}`,
      label: p.title,
    })),
  },
  ...blogPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    title: `${post.title} | PedalMap`,
    description: post.description,
    heading: post.title,
    paragraphs: [
      post.lead,
      ...post.blocks.map((b) =>
        b.type === 'h2'
          ? `## ${b.text}`
          : b.type === 'ranking'
            ? b.items.map((it, i) => `${i + 1}. ${it.name}: ${it.why}`).join(' ')
            : b.text,
      ),
    ],
    related: post.relatedPaths,
    ctaHtml: `<p><a href="${post.primaryCta.to}">${escapeHtml(post.primaryCta.label)}</a>${
      post.secondaryCtas
        ?.map((c) => ` · <a href="${c.to}">${escapeHtml(c.label)}</a>`)
        .join('') ?? ''
    }</p>`,
    jsonLd: [
      blogPostingJsonLd({
        title: post.title,
        description: post.description,
        slug: post.slug,
        date: post.date,
      }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Blog', path: '/blog' },
        { name: post.title, path: `/blog/${post.slug}` },
      ]),
    ],
  })),
  {
    path: '/premium',
    title: 'PedalMap Premium',
    description:
      'Rutas ilimitadas, GPX a tu GPS y Objetivo avanzado. Prueba 7 días con el plan anual · 39,99 €/año o 4,99 €/mes.',
    heading: 'PedalMap Premium',
    paragraphs: [
      'Premium quita los límites de creaciones, GPX y Objetivo, y añade avisos de viento en todas tus rutas guardadas.',
      'El plan anual incluye 7 días de prueba. Cancela cuando quieras desde el portal de cliente de Stripe.',
    ],
    jsonLd: webPageJsonLd({
      path: '/premium',
      name: 'PedalMap Premium',
      description: 'Suscripción Premium de PedalMap',
    }),
  },
  {
    path: '/regalo',
    title: 'Regala PedalMap Premium · Tarjeta regalo',
    description:
      'Regala un año de PedalMap Premium (incluye Fuel) por 39,99 €, pago único y sin renovación automática. El código llega al momento: perfecto para Reyes.',
    heading: 'Regala un año de PedalMap Premium',
    paragraphs: [
      'Tarjeta regalo de PedalMap Premium: 12 meses de rutas ilimitadas, GPX a tu GPS, avisos de viento y Fuel por 39,99 €, pago único.',
      'El código aparece al momento tras el pago y quien lo recibe lo canjea en PedalMap Premium con una cuenta gratis.',
    ],
    jsonLd: webPageJsonLd({
      path: '/regalo',
      name: 'Tarjeta regalo PedalMap Premium',
      description: 'Tarjeta regalo de un año de PedalMap Premium',
    }),
  },
  {
    path: '/route-planner',
    title: 'Planificador de rutas en bicicleta | PedalMap',
    description:
      'Crea rutas ciclistas con mapa, desnivel, tiempo estimado y perfil de elevación. Ideal para carretera, MTB y gravel.',
    heading: 'Planificador de rutas en bicicleta',
    paragraphs: [
      'Abre el mapa, elige salida y destino, selecciona tu tipo de bici y calcula una ruta realista con desnivel y superficie.',
    ],
    jsonLd: webPageJsonLd({
      path: '/route-planner',
      name: 'Planificador de rutas en bicicleta',
      description: 'Herramienta PedalMap para crear rutas ciclistas',
    }),
  },
  {
    path: '/explorar',
    title: 'Explorar comunidad | PedalMap',
    description: 'Rutas públicas, ciclistas, segmentos, retos y guías locales en PedalMap.',
    heading: 'Explorar',
    paragraphs: [
      'Descubre rutas de la comunidad y guías para crear salidas en Madrid, Barcelona, Valencia y Sevilla.',
    ],
    jsonLd: webPageJsonLd({
      path: '/explorar',
      name: 'Explorar comunidad',
      description: 'Comunidad y guías PedalMap',
    }),
    related: seoPages.slice(0, 6).map((p) => ({ to: p.path, label: p.heading })),
  },
  {
    path: '/privacidad',
    title: 'Privacidad | PedalMap',
    description: 'Política de privacidad y minimización de datos de PedalMap (RGPD).',
    heading: 'Privacidad',
    paragraphs: [
      'PedalMap minimiza datos personales. Consulta la política completa en esta página tras cargar la app.',
    ],
    jsonLd: webPageJsonLd({
      path: '/privacidad',
      name: 'Privacidad',
      description: 'Política de privacidad PedalMap',
    }),
  },
  {
    path: '/cookies',
    title: 'Cookies | PedalMap',
    description: 'Información sobre cookies y almacenamiento local en PedalMap.',
    heading: 'Cookies',
    paragraphs: [
      'Usamos cookies técnicas necesarias y, solo si aceptas, analítica opcional para mejorar el producto.',
    ],
    jsonLd: webPageJsonLd({
      path: '/cookies',
      name: 'Cookies',
      description: 'Cookies PedalMap',
    }),
  },
  {
    path: '/terminos',
    title: 'Términos | PedalMap',
    description: 'Términos de uso de PedalMap.',
    heading: 'Términos de uso',
    paragraphs: ['Condiciones de uso del servicio PedalMap (planificador de rutas ciclistas).'],
    jsonLd: webPageJsonLd({
      path: '/terminos',
      name: 'Términos',
      description: 'Términos de uso PedalMap',
    }),
  },
  {
    path: '/android-beta',
    title: 'Prueba la app Android de PedalMap y llévate 3 meses de Premium',
    description:
      'Buscamos ciclistas con Android para probar la app de PedalMap antes de su lanzamiento en Google Play. Premio: 3 meses de Premium gratis.',
    heading: 'Prueba la app de PedalMap antes que nadie',
    paragraphs: [
      'Únete al grupo de probadores, acepta la invitación de Google Play e instala PedalMap con tu cuenta.',
      'Úsala durante 14 días como siempre y llévate 3 meses de PedalMap Premium gratis. Hasta el 31 de marzo de 2027.',
    ],
    jsonLd: webPageJsonLd({
      path: '/android-beta',
      name: 'Beta Android',
      description: 'Beta de la app Android de PedalMap',
    }),
  },
  {
    path: '/eliminar-cuenta',
    title: 'Eliminar tu cuenta | PedalMap',
    description: 'Cómo eliminar tu cuenta de PedalMap y todos tus datos, desde la web o la app de Android.',
    heading: 'Eliminar tu cuenta de PedalMap',
    paragraphs: [
      'Inicia sesión, ve a Perfil, baja hasta «Eliminar cuenta», escribe ELIMINAR y confirma.',
      'Se borran tu cuenta, rutas, actividades, favoritos, perfil, conexiones y GPX; Premium se cancela al momento.',
      'Si no puedes entrar, escribe a soporte@pedalmap.es desde el email de tu cuenta y lo borramos en 30 días como máximo.',
    ],
    jsonLd: webPageJsonLd({
      path: '/eliminar-cuenta',
      name: 'Eliminar cuenta',
      description: 'Eliminar cuenta PedalMap',
    }),
  },
  {
    path: '/sorteo',
    title: '50 Premium × 3 meses | PedalMap',
    description:
      'Los 50 primeros que creen una cuenta nueva en PedalMap se llevan Premium 3 meses. Hasta el 23 de agosto de 2026.',
    heading: '50 Premium × 3 meses',
    paragraphs: [
      'Los 50 primeros que creen una cuenta nueva se llevan Premium 3 meses. Hasta el 23 de agosto de 2026, 23:59 (Madrid).',
      'Sigue a PedalMap en Instagram y crea una cuenta con Google o email. El invitado no cuenta.',
      'Un premio por persona. Sin obligación de compra. No está patrocinado por Instagram.',
    ],
    ctaHtml: '<p><a href="/register?from=sorteo">Crear cuenta</a> · <a href="/">Inicio</a></p>',
    jsonLd: webPageJsonLd({
      path: '/sorteo',
      name: '50 Premium × 3 meses',
      description: 'Promoción PedalMap: 50 cuentas Premium de 3 meses para los primeros registros.',
    }),
  },
]

// S13 · rutas públicas indexables (/route/:slug): título, meta y JSON-LD reales para buscadores.
const publicRoutes = await loadPublicRoutes()
const routeCollections = groupRouteCollections(publicRoutes)
for (const route of publicRoutes) {
  const page = publicRoutePage(route)
  const collection = collectionForRoute(route, routeCollections)
  const collectionProvince = collection ? PROVINCES.find((p) => p.slug === collection.provinceSlug) : undefined
  pages.push({
    ...page,
    related: [
      ...(collection && collectionProvince
        ? [
            {
              to: routeCollectionPath(collection.provinceSlug, collection.bikeType),
              label: `Rutas en ${BIKE_COLLECTION_TITLE[collection.bikeType]} por ${collectionProvince.name}`,
            },
          ]
        : []),
      { to: '/explorar', label: 'Más rutas de la comunidad' },
      { to: '/crear-ruta-bicicleta', label: 'Crear tu ruta en bici' },
    ],
    ctaHtml: `<p><a href="${escapeHtml(page.path)}">Ver mapa y perfil</a> · <a href="/route-planner">Abrir planificador</a> · <a href="/explorar">Explorar</a></p>`,
  })
}

// S16 · provincia × tipo de bici con rutas reales (mínimo 3). Datos para la web en dist/data/rutas-bici.json.
{
  const data: RouteCollectionsData = { generatedAt: new Date().toISOString(), collections: routeCollections }
  mkdirSync(join(dist, 'data'), { recursive: true })
  writeFileSync(join(dist, 'data', 'rutas-bici.json'), `${JSON.stringify(data)}\n`)
  console.log(`rutas-bici: ${routeCollections.length} páginas provincia × bici`)
  const index = routeCollectionsIndexMeta(routeCollections)
  pages.push({
    path: index.path,
    title: index.title,
    description: index.description,
    heading: index.heading,
    paragraphs: [
      ...index.intro,
      ...routeCollections.map((c) => {
        const province = PROVINCES.find((p) => p.slug === c.provinceSlug)!
        return `[Rutas en ${BIKE_COLLECTION_TITLE[c.bikeType]} por ${province.name}](${routeCollectionPath(c.provinceSlug, c.bikeType)}) (${c.total} rutas)`
      }),
    ],
    jsonLd: index.jsonLd,
  })
  const mdSafe = (s: string) => s.replace(/[[\]()*]/g, '')
  for (const c of routeCollections) {
    const province = PROVINCES.find((p) => p.slug === c.provinceSlug)!
    const meta = routeCollectionMeta(c, province)
    pages.push({
      path: meta.path,
      title: meta.title,
      description: meta.description,
      heading: meta.heading,
      paragraphs: [
        ...meta.intro,
        '## Rutas',
        ...c.routes.map((r) => `[${mdSafe(r.title)}](/route/${r.slug}) — ${routeItemFacts(r)}`),
      ],
      jsonLd: meta.jsonLd,
      related: [
        { to: '/rutas-bici', label: 'Rutas en bici por provincia' },
        ...routeCollections
          .filter((o) => o !== c && (o.provinceSlug === c.provinceSlug || o.bikeType === c.bikeType))
          .slice(0, 12)
          .map((o) => ({
            to: routeCollectionPath(o.provinceSlug, o.bikeType),
            label: `${BIKE_COLLECTION_TITLE[o.bikeType]} en ${PROVINCES.find((p) => p.slug === o.provinceSlug)!.name}`,
          })),
        { to: `/avituallamiento/${province.slug}`, label: `Avituallamiento en ${province.name}` },
      ],
      ctaHtml: `<p><a href="/route-planner">Planificar una ruta por ${escapeHtml(province.name)}</a> · <a href="/rutas-bici">Todas las provincias</a> · <a href="/">Inicio</a></p>`,
    })
  }
}

// S14 · avituallamiento por provincia: recuentos, selección de puntos y atribución ODbL.
{
  const index = supplyIndexMeta()
  pages.push({
    path: index.path,
    title: index.title,
    description: index.description,
    heading: index.heading,
    paragraphs: [
      ...index.intro,
      ...provincesByCommunity().flatMap((g) => [
        `## ${g.community}`,
        g.provinces
          .map((p) => {
            const t = supplyTotals(SUPPLY_COUNTS[p.slug])
            return `[${p.name}](${supplyPath(p.slug)}) (${fmt(t.water)} agua, ${fmt(t.food)} comida, ${fmt(t.bike_service)} bici)`
          })
          .join(' · '),
      ]),
    ],
    jsonLd: index.jsonLd,
  })
  const mdSafe = (s: string) => s.replace(/[[\]()*]/g, '')
  for (const province of PROVINCES) {
    const meta = supplyProvinceMeta(province, SUPPLY_COUNTS[province.slug], SUPPLY_SNAPSHOT_AT)
    const detail = JSON.parse(
      readFileSync(join(root, 'public', 'data', 'avituallamiento', `${province.slug}.json`), 'utf8'),
    ) as SupplyDetail
    const lists = (['water', 'food', 'bike_service'] as const).flatMap((cat) =>
      detail.lists[cat].length === 0
        ? []
        : [
            `## ${SUPPLY_CATEGORY_TITLE[cat]}`,
            ...detail.lists[cat].map((item) => `${mdSafe(itemLine(item))} — [Ver en OpenStreetMap](${item.osmUrl})`),
          ],
    )
    pages.push({
      path: meta.path,
      title: meta.title,
      description: meta.description,
      heading: meta.heading,
      paragraphs: [...meta.intro, ...lists],
      jsonLd: meta.jsonLd,
      related: [
        { to: '/avituallamiento', label: 'Todas las provincias' },
        ...sameCommunity(province).map((p) => ({ to: supplyPath(p.slug), label: `Avituallamiento en ${p.name}` })),
      ],
      ctaHtml: `<p><a href="/route-planner">Planificar una ruta por ${escapeHtml(province.name)}</a> · <a href="/avituallamiento">Todas las provincias</a> · <a href="/">Inicio</a></p>`,
    })
  }
}

// S15 · catálogo de 30 puertos: cifras de referencia, salida y enlace a Fuel (el perfil se carga en la web).
{
  const index = climbIndexMeta()
  pages.push({
    path: index.path,
    title: index.title,
    description: index.description,
    heading: index.heading,
    paragraphs: [
      ...index.intro,
      ...climbsByGain().map(
        (x) =>
          `[${x.name}](${climbPath(x.slug)}) desde ${x.start.name} (${climbProvince(x)?.name ?? ''}): ${fmtNumber(x.lengthKm, 1)} km, +${fmtNumber(x.gainM)} m, ${fmtNumber(averageGrade(x), 1)} %`,
      ),
    ],
    jsonLd: index.jsonLd,
  })
  for (const climb of CLIMBS) {
    const meta = climbMeta(climb)
    pages.push({
      path: meta.path,
      title: meta.title,
      description: meta.description,
      heading: meta.heading,
      paragraphs: meta.intro,
      jsonLd: meta.jsonLd,
      related: [
        { to: '/puertos', label: 'Todos los puertos' },
        ...nearbyClimbs(climb).map((x) => ({ to: climbPath(x.slug), label: x.name })),
      ],
      ctaHtml: `<p><a href="${meta.path}">Ver perfil por kilómetros</a> · <a href="/fuel">Plan de comida en Fuel</a> · <a href="/puertos">Todos los puertos</a></p>`,
    })
  }
}

const template = readFileSync(templatePath, 'utf8')
for (const page of pages) writePage(template, page)
console.log(`Prerendered ${pages.length} pages → ${SITE_ORIGIN}`)
