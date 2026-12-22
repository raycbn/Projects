import type { BlogPost } from '@/content/blogTypes'
import { RANKINGS } from '@/content/rankingCatalog'
import { rankingItems } from '@/content/seoPagesRankings'

/**
 * Rankings nuevos en español (los cuatro primeros viven en blogPostsGear.ts). Mismo
 * catálogo que las versiones EN/FR/PT/CA, así el contenido no se desincroniza.
 */
const NEW_IDS = ['safety', 'winter', 'bikepacking', 'navigation']

export const blogPostsRankings: BlogPost[] = RANKINGS.filter((r) => NEW_IDS.includes(r.id)).map((r) => {
  const m = r.meta.es
  const slug = r.slugs.es
  return {
    slug,
    title: m.title.replace(/ \| PedalMap$/, ''),
    description: m.description,
    date: '2026-12-22',
    readMinutes: 4,
    tags: ['Equipamiento'],
    socialHook: m.heading,
    socialCaption: `${m.heading}\npedalmap.es/blog/${slug}\n#ciclismo #pedalmap`,
    lead: m.intro[0],
    primaryCta: { to: '/route-planner', label: 'Preparar una ruta' },
    blocks: [
      { type: 'p', text: m.intro[1] },
      { type: 'h2', text: 'El ranking' },
      { type: 'ranking', items: rankingItems(r.items, 'es') },
      { type: 'h2', text: 'Antes de comprar' },
      ...m.closing.map((text) => ({ type: 'p' as const, text })),
    ],
    relatedPaths: [
      { to: '/blog/accesorios-bicicleta-imprescindibles', label: 'Accesorios imprescindibles' },
      { to: '/blog/que-llevar-ruta-larga-bici', label: 'Qué llevar en una ruta larga' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
    ],
  }
})
