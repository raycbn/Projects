import type { SeoPageContent } from '@/pages/SeoContentPage'
import type { RankingItem } from '@/content/blogTypes'
import { CATALOG, RANKINGS, type RankLang } from '@/content/rankingCatalog'

/** Ranking de un idioma a partir del catálogo común. */
export function rankingItems(itemKeys: string[], lang: RankLang): RankingItem[] {
  return itemKeys.map((key) => {
    const it = CATALOG[key]
    const [name, why] = it[lang]
    return { name, why, query: it.query, icon: it.icon }
  })
}

const FAQ: Record<Exclude<RankLang, 'es'>, { q: string; a: string }> = {
  en: {
    q: 'How is the order of this ranking decided?',
    a: 'By practical usefulness: how often the item is used on a ride and what problem it avoids. It does not depend on brands or on the commission PedalMap may earn from the links.',
  },
  fr: {
    q: 'Comment l’ordre de ce classement est-il décidé ?',
    a: 'Selon l’utilité pratique : la fréquence d’usage en sortie et le problème évité. Il ne dépend ni des marques ni de la commission que PedalMap peut percevoir via les liens.',
  },
  pt: {
    q: 'Como é decidida a ordem deste ranking?',
    a: 'Pela utilidade prática: a frequência de uso em cada saída e o problema que evita. Não depende de marcas nem da comissão que o PedalMap possa receber pelos links.',
  },
  ca: {
    q: 'Com es decideix l’ordre d’aquest rànquing?',
    a: 'Per utilitat pràctica: la freqüència d’ús en cada sortida i el problema que evita. No depèn de marques ni de la comissió que PedalMap pugui rebre pels enllaços.',
  },
}

const LANGS = ['en', 'fr', 'pt', 'ca'] as const

/** Rankings de producto en EN/FR/PT/CA (el español vive en el blog). */
export const seoPagesRankings: SeoPageContent[] = LANGS.flatMap((lang) =>
  RANKINGS.map((r): SeoPageContent => {
    const m = r.meta[lang]
    return {
      path: `/${lang}/${r.slugs[lang]}`,
      lang,
      kind: 'intent',
      title: m.title,
      description: m.description,
      heading: m.heading,
      body: m.intro.map((t) => t.replace(/\*\*/g, '')),
      ranking: rankingItems(r.items, lang),
      closing: m.closing,
      faqs: [FAQ[lang]],
      related: RANKINGS.filter((o) => o.id !== r.id)
        .slice(0, 3)
        .map((o) => ({ to: `/${lang}/${o.slugs[lang]}`, label: o.meta[lang].heading })),
    }
  }),
)
