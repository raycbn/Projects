import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useJsonLd } from '@/hooks/useJsonLd'
import { faqPageJsonLd, webPageJsonLd, breadcrumbJsonLd } from '@/lib/jsonLd'
import type { FaqItem } from '@/content/faqs'
import { OG_LOCALE, languageSwitchLinks } from '@/content/hreflang'
import type { RankingItem } from '@/content/blogTypes'
import { RankingList } from '@/components/blog/RankingList'

export interface SeoPageContent {
  path: string
  title: string
  description: string
  heading: string
  body: string[]
  related?: Array<{ to: string; label: string }>
  /** Optional FAQ block + FAQPage JSON-LD for rich results */
  faqs?: FaqItem[]
  /** Helps Explorar group guides without stuffing the UI */
  kind?: 'intent' | 'city' | 'compare'
  /** Content language (default Spanish). Sets <html lang> for markets outside Spain. */
  lang?: 'es' | 'ca' | 'pt' | 'fr' | 'en'
  /** Ranking de productos (enlaces de afiliado) que se muestra tras el texto. */
  ranking?: RankingItem[]
  /** Texto de cierre tras el ranking. */
  closing?: string[]
}

const UI_LABELS = {
  es: { open: 'Abrir planificador', about: 'Qué es PedalMap', faq: 'Preguntas frecuentes', related: 'Sigue explorando', relatedAria: 'Guías relacionadas', languages: 'También en' },
  ca: { open: 'Obrir el planificador', about: 'Què és PedalMap', faq: 'Preguntes freqüents', related: 'Continua explorant', relatedAria: 'Guies relacionades', languages: 'També en' },
  pt: { open: 'Abrir o planeador', about: 'O que é o PedalMap', faq: 'Perguntas frequentes', related: 'Continua a explorar', relatedAria: 'Guias relacionados', languages: 'Também em' },
  fr: { open: 'Ouvrir le planificateur', about: 'Qu’est-ce que PedalMap', faq: 'Questions fréquentes', related: 'Continuer', relatedAria: 'Guides associés', languages: 'Aussi en' },
  en: { open: 'Open the planner', about: 'What is PedalMap', faq: 'Frequently asked questions', related: 'Keep exploring', relatedAria: 'Related guides', languages: 'Also in' },
} as const

export function SeoContentPage({ content }: { content: SeoPageContent }) {
  // Pages for markets outside Spain declare their language for screen readers and search.
  useEffect(() => {
    if (!content.lang) return
    const previous = document.documentElement.lang
    document.documentElement.lang = content.lang
    return () => {
      document.documentElement.lang = previous
    }
  }, [content.lang])
  usePageMeta({
    title: content.title,
    description: content.description,
    path: content.path,
    ogLocale: OG_LOCALE[content.lang ?? 'es'],
  })
  const languageLinks = languageSwitchLinks(content.path)
  const L = UI_LABELS[content.lang ?? 'es']
  const jsonLd = useMemo(() => {
    const page = webPageJsonLd({
      path: content.path,
      name: content.heading,
      description: content.description,
    })
    const crumbs = breadcrumbJsonLd([
      { name: 'PedalMap', path: '/' },
      { name: content.heading, path: content.path },
    ])
    const list = content.ranking
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: content.heading,
          itemListOrder: 'https://schema.org/ItemListOrderAscending',
          numberOfItems: content.ranking.length,
          itemListElement: content.ranking.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name })),
        }
      : null
    const base = list ? [page, crumbs, list] : [page, crumbs]
    if (content.faqs && content.faqs.length > 0) {
      return [...base, faqPageJsonLd(content.faqs)]
    }
    return base
  }, [content.path, content.heading, content.description, content.faqs, content.ranking])
  useJsonLd(`seo-${content.path}`, jsonLd)

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <p className="font-display text-sm font-bold tracking-wide text-[var(--color-trail)]">
        Pedal<span className="text-[var(--color-forest)]">Map</span>
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">
        {content.heading}
      </h1>
      <div className="mt-6 space-y-4 text-[var(--color-stone)] leading-relaxed">
        {content.body.map((p) => (
          <p key={p.slice(0, 48)}>{p}</p>
        ))}
      </div>
      {content.ranking && content.ranking.length > 0 && (
        <div className="mt-8">
          <RankingList items={content.ranking} slug={content.path} lang={content.lang ?? 'es'} />
        </div>
      )}
      {content.closing && content.closing.length > 0 && (
        <div className="mt-6 space-y-4 text-[var(--color-stone)] leading-relaxed">
          {content.closing.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}
        </div>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/route-planner">
          <Button>{L.open}</Button>
        </Link>
        <Link
          to="/que-es-pedalmap"
          className="inline-flex items-center text-sm font-semibold text-[var(--color-forest)] underline-offset-4 hover:underline"
        >
          {L.about}
        </Link>
      </div>
      {languageLinks.length > 0 && (
        <p className="mt-4 text-sm text-[var(--color-stone)]">
          {L.languages}:{' '}
          {languageLinks.map((item, i) => (
            <span key={item.path}>
              {i > 0 && ' · '}
              <Link
                to={item.path}
                hrefLang={item.lang}
                lang={item.lang}
                className="font-medium text-[var(--color-trail)] underline-offset-4 hover:underline"
              >
                {item.label}
              </Link>
            </span>
          ))}
        </p>
      )}
      {content.faqs && content.faqs.length > 0 && (
        <section className="mt-12 border-t border-[var(--color-fog)] pt-6" aria-label={L.faq}>
          <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">
            {L.faq}
          </h2>
          <dl className="mt-4 space-y-4">
            {content.faqs.map((item) => (
              <div key={item.q}>
                <dt className="font-semibold text-[var(--color-forest)]">{item.q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[var(--color-stone)]">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {content.related && content.related.length > 0 && (
        <nav className="mt-12 border-t border-[var(--color-fog)] pt-6" aria-label={L.relatedAria}>
          <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">
            {L.related}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {content.related.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="font-medium text-[var(--color-trail)] underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </main>
  )
}
