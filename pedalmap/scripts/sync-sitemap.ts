/**
 * Regenerates public/sitemap.xml from public SEO landing pages, blog posts and (S13)
 * public community routes.
 * Private application routes (which require a registered account) are deliberately
 * excluded. Run via vite-node scripts/sync-sitemap.ts before prerender.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seoPages } from '../src/content/seoPages'
import { blogPosts } from '../src/content/blogPosts'
import { publicRouteSitemapEntries } from '../src/lib/publicRouteSeo'
import { loadPublicRoutes } from './public-routes'
import { hreflangLinks } from '../src/content/hreflang'
import { PROVINCES } from '../src/content/provinces'
import { SUPPLY_INDEX_PATH, supplyPath } from '../src/content/supplyPages'
import { SUPPLY_SNAPSHOT_AT } from '../src/content/supplyIndex.generated'
import { CLIMBS, CLIMB_INDEX_PATH, climbPath } from '../src/content/climbs'
import { ROUTE_COLLECTIONS_INDEX_PATH, groupRouteCollections, routeCollectionPath } from '../src/content/routeCollections'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const out = join(root, 'public', 'sitemap.xml')

type Entry = { loc: string; changefreq: string; priority: string; lastmod?: string }

const today = new Date().toISOString().slice(0, 10)

/**
 * `lastmod` real por página: se guarda una huella del contenido de cada página SEO en
 * scripts/sitemap-lastmod.json. Si la huella no cambia, se conserva la fecha anterior;
 * si la página es nueva o su contenido cambió, la fecha es hoy. Así Google puede fiarse
 * de `lastmod` (con «hoy» en todas las páginas aprendería a ignorarlo).
 */
const manifestPath = join(__dirname, 'sitemap-lastmod.json')
type Manifest = Record<string, { hash: string; lastmod: string }>
const previous: Manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
const manifest: Manifest = {}
function lastmodFor(path: string, content: unknown): string {
  const hash = createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 16)
  const before = previous[path]
  const lastmod = before && before.hash === hash ? before.lastmod : today
  manifest[path] = { hash, lastmod }
  return lastmod
}

const staticEntries: Entry[] = [
  { loc: 'https://pedalmap.es/', changefreq: 'weekly', priority: '1.0' },
  { loc: 'https://pedalmap.es/blog', changefreq: 'weekly', priority: '0.85', lastmod: blogPosts.map((post) => post.date).sort().at(-1) },
  { loc: 'https://pedalmap.es/planificador-demo', changefreq: 'monthly', priority: '0.8' },
  { loc: 'https://pedalmap.es/regalo', changefreq: 'monthly', priority: '0.8' },
  { loc: 'https://pedalmap.es/privacidad', changefreq: 'yearly', priority: '0.3' },
  { loc: 'https://pedalmap.es/cookies', changefreq: 'yearly', priority: '0.3' },
  { loc: 'https://pedalmap.es/terminos', changefreq: 'yearly', priority: '0.3' },
  { loc: 'https://pedalmap.es/android-beta', changefreq: 'weekly', priority: '0.5' },
  { loc: 'https://pedalmap.es/eliminar-cuenta', changefreq: 'yearly', priority: '0.2' },
]

const seoEntries: Entry[] = seoPages.map((page) => ({
  loc: `https://pedalmap.es${page.path}`,
  changefreq: 'monthly',
  priority:
    page.kind === 'compare' || page.path === '/que-es-pedalmap'
      ? '0.9'
      : page.kind === 'intent'
        ? '0.85'
        : '0.75',
  lastmod: lastmodFor(page.path, page),
}))

const blogEntries: Entry[] = blogPosts.map((post) => ({
  loc: `https://pedalmap.es/blog/${post.slug}`,
  changefreq: 'monthly',
  priority: '0.8',
  lastmod: post.date,
}))

// S13 · rutas públicas de la comunidad con enlace compartido.
const publicRoutes = await loadPublicRoutes()
const routeEntries: Entry[] = publicRouteSitemapEntries(publicRoutes)

// S16 · provincia × tipo de bici (solo las que tienen al menos 3 rutas reales).
const collectionEntries: Entry[] = [
  { loc: `https://pedalmap.es${ROUTE_COLLECTIONS_INDEX_PATH}`, changefreq: 'weekly', priority: '0.7' },
  ...groupRouteCollections(publicRoutes).map((c) => {
    const lastmod = c.routes.map((r) => r.updatedAt ?? '').sort().at(-1)
    return {
      loc: `https://pedalmap.es${routeCollectionPath(c.provinceSlug, c.bikeType)}`,
      changefreq: 'weekly',
      priority: '0.65',
      ...(lastmod ? { lastmod } : {}),
    }
  }),
]

// S14 · avituallamiento por provincia (lastmod = fecha del extracto OSM).
const supplyLastmod = SUPPLY_SNAPSHOT_AT.slice(0, 10) || today
const supplyEntries: Entry[] = [
  { loc: `https://pedalmap.es${SUPPLY_INDEX_PATH}`, changefreq: 'monthly', priority: '0.75', lastmod: supplyLastmod },
  ...PROVINCES.map((p) => ({
    loc: `https://pedalmap.es${supplyPath(p.slug)}`,
    changefreq: 'monthly',
    priority: '0.7',
    lastmod: supplyLastmod,
  })),
]

// S15 · catálogo de puertos (lastmod = fecha de esta versión del catálogo).
const climbsLastmod = '2026-12-23'
const climbEntries: Entry[] = [
  { loc: `https://pedalmap.es${CLIMB_INDEX_PATH}`, changefreq: 'monthly', priority: '0.75', lastmod: climbsLastmod },
  ...CLIMBS.map((x) => ({ loc: `https://pedalmap.es${climbPath(x.slug)}`, changefreq: 'monthly', priority: '0.7', lastmod: climbsLastmod })),
]

const seen = new Set<string>()
const all: Entry[] = []
for (const entry of [...staticEntries, ...seoEntries, ...blogEntries, ...supplyEntries, ...climbEntries, ...collectionEntries, ...routeEntries]) {
  if (seen.has(entry.loc)) continue
  seen.add(entry.loc)
  all.push(entry)
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${all
  .map((entry) => {
    const lastmod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''
    const path = entry.loc.replace('https://pedalmap.es', '') || '/'
    const alternates = hreflangLinks(path)
      .map((l) => `<xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${l.href}"/>`)
      .join('')
    return `  <url><loc>${entry.loc}</loc>${lastmod}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority>${alternates}</url>`
  })
  .join('\n')}
</urlset>
`

writeFileSync(out, xml)
writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n')
console.log(`sitemap.xml → ${all.length} public URLs`)
