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
]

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
