import { AMAZON_ASSOCIATE_DISCLOSURE, amazonSearchUrl } from '@/content/affiliateOffers'
import type { RankingItem } from '@/content/blogTypes'
import { RankingIcon } from '@/components/blog/RankingIcon'

export type RankingLang = 'es' | 'ca' | 'pt' | 'fr' | 'en'

const LABELS: Record<RankingLang, { view: string; place: string; disclosure: string }> = {
  es: {
    view: 'Ver opciones en Amazon',
    place: 'Puesto',
    disclosure:
      'Enlaces de afiliado: si compras a través de ellos, PedalMap puede recibir una comisión sin coste extra para ti. El orden responde a la utilidad práctica, no a la comisión.',
  },
  en: {
    view: 'See options on Amazon.es',
    place: 'Rank',
    disclosure:
      'Affiliate links to Amazon.es: if you buy through them, PedalMap may earn a commission at no extra cost to you. The order reflects practical usefulness, not commission.',
  },
  fr: {
    view: 'Voir les options sur Amazon.es',
    place: 'Rang',
    disclosure:
      'Liens d’affiliation vers Amazon.es : si vous achetez via ces liens, PedalMap peut percevoir une commission sans frais supplémentaires pour vous. L’ordre reflète l’utilité pratique, pas la commission.',
  },
  pt: {
    view: 'Ver opções na Amazon.es',
    place: 'Posição',
    disclosure:
      'Links de afiliado para a Amazon.es: se comprares através deles, o PedalMap pode receber uma comissão sem custo extra para ti. A ordem reflete a utilidade prática, não a comissão.',
  },
  ca: {
    view: 'Veure opcions a Amazon.es',
    place: 'Posició',
    disclosure:
      'Enllaços d’afiliat a Amazon.es: si compres a través d’ells, PedalMap pot rebre una comissió sense cost extra per a tu. L’ordre respon a la utilitat pràctica, no a la comissió.',
  },
}

/** Ranking ordenado por prioridad de uso. Cada puesto enlaza a una búsqueda en Amazon con el tag de afiliado. */
export function RankingList({ items, slug, lang = 'es' }: { items: RankingItem[]; slug: string; lang?: RankingLang }) {
  const L = LABELS[lang]
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
      <ol className="space-y-4">
        {items.map((item, i) => (
          <li key={item.query + i} className="flex gap-3">
            <div className="relative shrink-0">
              <span
                aria-hidden="true"
                className="flex h-[72px] w-[72px] items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--color-mist)_65%,white)] text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
              >
                {item.icon ? <RankingIcon name={item.icon} /> : null}
              </span>
              <span className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-forest)] font-display text-xs font-bold text-white">
                <span className="sr-only">{L.place} </span>
                {i + 1}
              </span>
            </div>
            <div>
              <p className="font-semibold text-[var(--color-forest)]">{item.name}</p>
              <p className="text-sm">{item.why}</p>
              <a
                href={amazonSearchUrl(item.query)}
                target="_blank"
                rel="sponsored noopener noreferrer"
                data-affiliate-post={slug}
                data-affiliate-rank={i + 1}
                className="mt-1 inline-block text-sm font-semibold text-[var(--color-trail)] underline-offset-2 hover:underline"
              >
                {L.view}
              </a>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-[var(--color-stone)]">
        {L.disclosure} {AMAZON_ASSOCIATE_DISCLOSURE}
      </p>
    </div>
  )
}
