import {
  AFFILIATE_OFFERS,
  AMAZON_ASSOCIATE_DISCLOSURE,
  getActiveAffiliateOffers,
  type AffiliateOffer,
} from "@/content/affiliateOffers";

/** Enlaces de afiliado al final de una guía. No renderiza nada si no hay ofertas activas. */
export function AffiliateBox({
  topics,
  slug,
  catalog = AFFILIATE_OFFERS,
}: {
  topics?: string[];
  slug: string;
  catalog?: AffiliateOffer[];
}) {
  const active = getActiveAffiliateOffers(topics, catalog);
  if (active.length === 0) return null;
  const offers = active.filter((o) => o.url);
  const embeds = active.filter((o) => o.embedSrc && !o.url);

  return (
    <aside
      className="mt-10 rounded-2xl bg-white p-5 ring-1 ring-[var(--color-fog)]"
      aria-label="Dónde comprar el material"
    >
      <p className="font-display text-lg font-bold text-[var(--color-forest)]">
        Dónde comprar el material
      </p>
      {offers.length > 0 && (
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
      )}
      {embeds.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-4">
          {embeds.map((offer) => (
            <iframe
              key={offer.id}
              title={offer.label}
              src={offer.embedSrc}
              loading="lazy"
              scrolling="no"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer-when-downgrade"
              data-affiliate-offer={offer.id}
              data-affiliate-post={slug}
              className="h-[490px] w-[265px] max-w-full overflow-hidden border-0"
            />
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-[var(--color-stone)]">
        Son enlaces de afiliado: si compras a través de ellos, PedalMap puede
        recibir una comisión sin coste extra para ti. La guía no cambia por
        ello.
        {offers.some((o) => o.provider === "amazon")
          ? ` ${AMAZON_ASSOCIATE_DISCLOSURE}`
          : ""}
      </p>
    </aside>
  );
}
