import { AMAZON_ASSOCIATE_DISCLOSURE, amazonSearchUrl } from '@/content/affiliateOffers'
import type { RankingItem } from '@/content/blogTypes'
import { RankingIcon } from '@/components/blog/RankingIcon'

/** Ranking ordenado por prioridad de uso. Cada puesto enlaza a una búsqueda en Amazon con el tag de afiliado. */
export function RankingList({ items, slug }: { items: RankingItem[]; slug: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
      <ol className="space-y-4">
        {items.map((item, i) => (
          <li key={item.query} className="flex gap-3">
            <div className="relative shrink-0">
              <span
                aria-hidden="true"
                className="flex h-[72px] w-[72px] items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--color-mist)_65%,white)] text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
              >
                {item.icon ? <RankingIcon name={item.icon} /> : null}
              </span>
              <span className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-forest)] font-display text-xs font-bold text-white">
                <span className="sr-only">Puesto </span>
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
                Ver opciones en Amazon
              </a>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-[var(--color-stone)]">
        Enlaces de afiliado: si compras a través de ellos, PedalMap puede recibir una comisión sin coste extra
        para ti. El orden responde a la utilidad práctica, no a la comisión. {AMAZON_ASSOCIATE_DISCLOSURE}
      </p>
    </div>
  )
}
