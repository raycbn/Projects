/**
 * Enlaces de afiliado del blog. Todo nace DESACTIVADO: una oferta solo se muestra
 * cuando tiene `enabled: true` Y una `url` https real (el enlace que da la red de
 * afiliados). Sin eso, el bloque no se renderiza y no se envía tráfico a nadie.
 *
 * Para activar una oferta: pegar su `url`, poner `enabled: true` y abrir PR.
 */
export type AffiliateNetwork = "awin" | "amazon" | "direct";

export interface AffiliateOffer {
  id: string;
  provider:
    "decathlon" | "deporvillage" | "myprotein" | "bulk" | "amazon" | "hsn";
  network: AffiliateNetwork;
  /** Texto del enlace, descriptivo y sin promesas de precio ni de descuento. */
  label: string;
  /** Temas del blog en los que encaja (ver `BlogPost.affiliateTopics`). */
  topics: string[];
  /** Enlace de afiliado real (https). Vacío mientras no esté aprobado. */
  url?: string;
  /** Recuadro de producto de la red (iframe de www.hsnstore.com). Alternativa a `url`. */
  embedSrc?: string;
  enabled: boolean;
}

/** Recuadro de producto de HSN (iframe con foto y precio de HSN). Los enlaces se abren en pestaña nueva. */
function hsnProductEmbed(linkId: string): string {
  const q = new URLSearchParams({
    linkid: linkId,
    border: "1",
    typeline: "solid",
    colorline: "#FF6000",
    colortext: "#405976",
    colorlink: "#405976",
    showprice: "1",
    showbtnbuy: "1",
    targetblankiframe: "1",
  });
  return `https://www.hsnstore.com/affiliate/iframe/product?${q.toString()}`;
}

export const AFFILIATE_OFFERS: AffiliateOffer[] = [
  {
    id: "aff-decathlon-ciclismo",
    provider: "decathlon",
    network: "awin",
    label: "Material de ciclismo en Decathlon",
    topics: ["equipamiento", "gravel"],
    enabled: false,
  },
  {
    id: "aff-deporvillage-ciclismo",
    provider: "deporvillage",
    network: "awin",
    label: "Material de ciclismo en Deporvillage",
    topics: ["equipamiento", "gravel", "hidratacion"],
    enabled: false,
  },
  {
    id: "aff-myprotein-hidratacion",
    provider: "myprotein",
    network: "awin",
    label: "Bebidas de carbohidratos y electrolitos en Myprotein",
    topics: ["hidratacion"],
    enabled: false,
  },
  {
    id: "aff-bulk-hidratacion",
    provider: "bulk",
    network: "awin",
    label: "Bebidas de carbohidratos en Bulk",
    topics: ["hidratacion"],
    enabled: false,
  },
  {
    id: "aff-amazon-ciclismo",
    provider: "amazon",
    network: "amazon",
    label: "Material de ciclismo en Amazon",
    topics: ["equipamiento", "gravel"],
    url: "https://www.amazon.es/s?k=material+ciclismo&tag=pedalmap-21",
    enabled: true,
  },
  {
    id: "aff-amazon-hidratacion",
    provider: "amazon",
    network: "amazon",
    label: "Geles y bebidas para ciclismo en Amazon",
    topics: ["hidratacion"],
    url: "https://www.amazon.es/s?k=geles+energeticos+ciclismo&tag=pedalmap-21",
    enabled: true,
  },
  {
    id: "aff-amazon-cafeina",
    provider: "amazon",
    network: "amazon",
    label: "Geles con cafeína para ciclismo en Amazon",
    topics: ["cafeina"],
    url: "https://www.amazon.es/s?k=geles+con+cafeina+ciclismo&tag=pedalmap-21",
    enabled: true,
  },
  {
    id: "aff-amazon-electrolitos",
    provider: "amazon",
    network: "amazon",
    label: "Electrolitos en sobres o tabletas para deporte en Amazon",
    topics: ["electrolitos"],
    url: "https://www.amazon.es/s?k=electrolitos+sobres+tabletas+deporte&tag=pedalmap-21",
    enabled: true,
  },
  {
    id: "aff-hsn-dextrosa",
    provider: "hsn",
    network: "direct",
    label: "Dextrosa en polvo de HSN",
    topics: ["hidratacion"],
    embedSrc: hsnProductEmbed(
      "cHJvZHVjdHx8SFJTLURFWHx8UEVEQUxNQVB8fGh0dHBzOi8vd3d3LmhzbnN0b3JlLmNvbS9tYXJjYXMvcmF3LXNlcmllcy9kZXh0cm9zYS1lbi1wb2x2bw==",
    ),
    enabled: true,
  },
  {
    id: "aff-hsn-gel-cafeina",
    provider: "hsn",
    network: "direct",
    label: "Evoenergy gel con cafeína de HSN",
    topics: ["cafeina"],
    embedSrc: hsnProductEmbed(
      "cHJvZHVjdHx8SFNOUy1FRUdHQ3x8UEVEQUxNQVB8fGh0dHBzOi8vd3d3LmhzbnN0b3JlLmNvbS9tYXJjYXMvc3BvcnQtc2VyaWVzL2V2b2VuZXJneS1nZWwtY29uLWNhZmVpbmE=",
    ),
    enabled: true,
  },
  {
    id: "aff-hsn-barrita",
    provider: "hsn",
    network: "direct",
    label: "Barrita de HSN",
    topics: ["hidratacion"],
    embedSrc: hsnProductEmbed(
      "cHJvZHVjdHx8SFNORi1CU1BFQ0F8fFBFREFMTUFQfHxodHRwczovL3d3dy5oc25zdG9yZS5jb20vbWFyY2FzL2Zvb2Qtc2VyaWVzL2JhcnJpdGEtc25lZWtlcnMtcHJvdGVpY2E=",
    ),
    enabled: true,
  },
  {
    id: "aff-hsn-evolytes",
    provider: "hsn",
    network: "direct",
    label: "Evolytes (sales de electrolitos) de HSN",
    topics: ["electrolitos"],
    embedSrc: hsnProductEmbed(
      "cHJvZHVjdHx8SFNOUy1FTFl8fFBFREFMTUFQfHxodHRwczovL3d3dy5oc25zdG9yZS5jb20vbWFyY2FzL3Nwb3J0LXNlcmllcy9ldm9seXRlcy1zYWxlcy1kZS1lbGVjdHJvbGl0b3M=",
    ),
    enabled: true,
  },
  {
    id: "aff-amazon-frio",
    provider: "amazon",
    network: "amazon",
    label: "Ropa de ciclismo de invierno en Amazon",
    topics: ["frio"],
    url: "https://www.amazon.es/s?k=ropa+ciclismo+invierno&tag=pedalmap-21",
    enabled: true,
  },
  {
    id: "aff-amazon-geles",
    provider: "amazon",
    network: "amazon",
    label: "Geles de carbohidratos sin cafeína para ciclismo en Amazon",
    topics: ["geles"],
    url: "https://www.amazon.es/s?k=geles+carbohidratos+ciclismo+sin+cafeina&tag=pedalmap-21",
    enabled: true,
  },
  {
    id: "aff-hsn-gel-sin-cafeina",
    provider: "hsn",
    network: "direct",
    label: "Evoenergy gel sin cafeína de HSN",
    topics: ["geles"],
    embedSrc: hsnProductEmbed(
      "cHJvZHVjdHx8SFNOUy1FRUdTQ3x8UEVEQUxNQVB8fGh0dHBzOi8vd3d3LmhzbnN0b3JlLmNvbS9tYXJjYXMvc3BvcnQtc2VyaWVzL2V2b2VuZXJneS1nZWwtc2luLWNhZmVpbmE=",
    ),
    enabled: true,
  },
];

/** Frase obligatoria del programa de Afiliados de Amazon cuando se muestra un enlace suyo. */
export const AMAZON_ASSOCIATE_DISCLOSURE =
  "Como afiliado de Amazon, obtengo ingresos por las compras adscritas.";

export function isAffiliateOfferActive(offer: AffiliateOffer): boolean {
  const target = offer.url ?? offer.embedSrc;
  if (!offer.enabled || !target) return false;
  try {
    const parsed = new URL(target);
    if (parsed.protocol !== "https:") return false;
    // Un recuadro incrustado solo se admite desde el dominio de HSN.
    return offer.url ? true : parsed.hostname === "www.hsnstore.com";
  } catch {
    return false;
  }
}

export function getActiveAffiliateOffers(
  topics: string[] | undefined,
  offers: AffiliateOffer[] = AFFILIATE_OFFERS,
): AffiliateOffer[] {
  if (!topics || topics.length === 0) return [];
  return offers.filter(
    (o) =>
      isAffiliateOfferActive(o) && o.topics.some((t) => topics.includes(t)),
  );
}

export const AMAZON_TAG = "pedalmap-21";

/** Enlace de búsqueda en amazon.es con el tag de afiliado (por tipo de producto, no por marca). */
export function amazonSearchUrl(query: string): string {
  return `https://www.amazon.es/s?${new URLSearchParams({ k: query, tag: AMAZON_TAG }).toString()}`;
}
