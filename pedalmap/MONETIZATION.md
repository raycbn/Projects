# MONETIZATION — PedalMap

Ver `docs/MONETIZATION.md`.

Premium test: **4,99 €/mes** · **39,99 €/año**. Infra: Spark + Cloudflare Workers (0 €).

## Afiliados en el blog (desactivados por defecto)

- Catálogo: `src/content/affiliateOffers.ts`. Todas las ofertas nacen con `enabled: false` y sin `url`.
- Una oferta solo se muestra si tiene `enabled: true` **y** `url` https real. Si no, `AffiliateBox` no renderiza nada.
- Cada guía elige temas con `affiliateTopics` (`equipamiento`, `gravel`, `hidratacion`).
- Para activar: pegar el enlace que da Awin (o la red que sea) en `url`, poner `enabled: true`, abrir PR. El aviso de afiliación y `rel="sponsored"` ya van incluidos.
- No prometer precios ni descuentos en el texto del enlace.
