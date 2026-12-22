import { AFFILIATE_OFFERS, AMAZON_ASSOCIATE_DISCLOSURE, getActiveAffiliateOffers, type AffiliateOffer } from '@/content/affiliateOffers'

/** Enlaces de afiliado al final de una guía. No renderiza nada si no hay ofertas activas. */
export function AffiliateBox({
  topics,
  slug,
  catalog = AFFILIATE_OFFERS,
}: {
  topics?: string[]
  slug: string
  catalog?: AffiliateOffer[]
}) {
  const offers = getActiveAffiliateOffers(topics, catalog)
  if (offers.length === 0) return null

  return (
    <aside
      className="mt-10 rounded-2xl bg-white p-5 ring-1 ring-[var(--color-fog)]"
      aria-label="Dónde comprar el material"
    >
      <p className="font-display text-lg font-bold text-[var(--color-forest)]">Dónde comprar el material</p>
      <ul className="mt-3 space-y-2 text-sm">
        {offers.map((offer) => (
          <li key={offer.id}>
            <a
              href={offer.url}
              target="_blank"
              rel="sponsored noopener noreferrer"
              data-affiliate-offer={offer.id}
              data-affiliate-post={slug}
              className="font-semibold text-[var(--color-trail)] underline-offset-2 hover:underline"
            >
              {offer.label}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-[var(--color-stone)]">
        Son enlaces de afiliado: si compras a través de ellos, PedalMap puede recibir una comisión sin coste
        extra para ti. La guía no cambia por ello.
        {offers.some((o) => o.provider === 'amazon') ? ` ${AMAZON_ASSOCIATE_DISCLOSURE}` : ''}
      </p>
    </aside>
  )
}
