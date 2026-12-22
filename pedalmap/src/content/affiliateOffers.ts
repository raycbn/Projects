/**
 * Enlaces de afiliado del blog. Todo nace DESACTIVADO: una oferta solo se muestra
 * cuando tiene `enabled: true` Y una `url` https real (el enlace que da la red de
 * afiliados). Sin eso, el bloque no se renderiza y no se envía tráfico a nadie.
 *
 * Para activar una oferta: pegar su `url`, poner `enabled: true` y abrir PR.
 */
export type AffiliateNetwork = 'awin' | 'amazon' | 'direct'

export interface AffiliateOffer {
  id: string
  provider: 'decathlon' | 'deporvillage' | 'myprotein' | 'bulk' | 'amazon' | 'hsn'
  network: AffiliateNetwork
  /** Texto del enlace, descriptivo y sin promesas de precio ni de descuento. */
  label: string
  /** Temas del blog en los que encaja (ver `BlogPost.affiliateTopics`). */
  topics: string[]
  /** Enlace de afiliado real (https). Vacío mientras no esté aprobado. */
  url?: string
  enabled: boolean
}

export const AFFILIATE_OFFERS: AffiliateOffer[] = [
  {
    id: 'aff-decathlon-ciclismo',
    provider: 'decathlon',
    network: 'awin',
    label: 'Material de ciclismo en Decathlon',
    topics: ['equipamiento', 'gravel'],
    enabled: false,
  },
  {
    id: 'aff-deporvillage-ciclismo',
    provider: 'deporvillage',
    network: 'awin',
    label: 'Material de ciclismo en Deporvillage',
    topics: ['equipamiento', 'gravel', 'hidratacion'],
    enabled: false,
  },
  {
    id: 'aff-myprotein-hidratacion',
    provider: 'myprotein',
    network: 'awin',
    label: 'Bebidas de carbohidratos y electrolitos en Myprotein',
    topics: ['hidratacion'],
    enabled: false,
  },
  {
    id: 'aff-bulk-hidratacion',
    provider: 'bulk',
    network: 'awin',
    label: 'Bebidas de carbohidratos en Bulk',
    topics: ['hidratacion'],
    enabled: false,
  },
  {
    id: 'aff-amazon-ciclismo',
    provider: 'amazon',
    network: 'amazon',
    label: 'Material de ciclismo en Amazon',
    topics: ['equipamiento', 'gravel'],
    url: 'https://www.amazon.es/s?k=material+ciclismo&tag=pedalmap-21',
    enabled: true,
  },
  {
    id: 'aff-amazon-hidratacion',
    provider: 'amazon',
    network: 'amazon',
    label: 'Geles y bebidas para ciclismo en Amazon',
    topics: ['hidratacion'],
    url: 'https://www.amazon.es/s?k=geles+energeticos+ciclismo&tag=pedalmap-21',
    enabled: true,
  },
]

/** Frase obligatoria del programa de Afiliados de Amazon cuando se muestra un enlace suyo. */
export const AMAZON_ASSOCIATE_DISCLOSURE =
  'Como afiliado de Amazon, obtengo ingresos por las compras adscritas.'

export function isAffiliateOfferActive(offer: AffiliateOffer): boolean {
  if (!offer.enabled || !offer.url) return false
  try {
    return new URL(offer.url).protocol === 'https:'
  } catch {
    return false
  }
}

export function getActiveAffiliateOffers(
  topics: string[] | undefined,
  offers: AffiliateOffer[] = AFFILIATE_OFFERS,
): AffiliateOffer[] {
  if (!topics || topics.length === 0) return []
  return offers.filter((o) => isAffiliateOfferActive(o) && o.topics.some((t) => topics.includes(t)))
}

export const AMAZON_TAG = 'pedalmap-21'

/** Enlace de búsqueda en amazon.es con el tag de afiliado (por tipo de producto, no por marca). */
export function amazonSearchUrl(query: string): string {
  return `https://www.amazon.es/s?${new URLSearchParams({ k: query, tag: AMAZON_TAG }).toString()}`
}
