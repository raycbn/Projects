// Crea (o deja como está) la suscripción Premium en Google Play Console por API.
// Uso: PLAY_SA_JSON='{…}' node scripts/play-setup-products.mjs  (idempotente; también abre la venta en todos los países)
// Requisitos: la app existe en Play Console, hay perfil de pagos y la cuenta de
// servicio está invitada con permiso para gestionar productos.
import { createSign } from 'node:crypto'

const PKG = 'com.pedalmap.app'
const PRODUCT = 'pedalmap_premium'
const BASE = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`
const RV = 'regionsVersion.version=2022/02'

const sa = JSON.parse(process.env.PLAY_SA_JSON || '{}')
if (!sa.client_email) throw new Error('Falta PLAY_SA_JSON')

async function token() {
  const now = Math.floor(Date.now() / 1000)
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`
  const sig = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url')
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` }),
  })
  const j = await res.json()
  if (!j.access_token) throw new Error(`token: ${JSON.stringify(j)}`)
  return j.access_token
}

const T = await token()
async function api(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${T}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let parsed = {}
  try {
    parsed = text ? JSON.parse(text) : {}
  } catch {
    parsed = { raw: text.slice(0, 200) }
  }
  return { ok: res.ok, status: res.status, body: parsed }
}

const eur = (units, nanos) => ({ currencyCode: 'EUR', units: String(units), nanos })
const basePlan = (basePlanId, period, price) => ({
  basePlanId,
  autoRenewingBasePlanType: {
    billingPeriodDuration: period,
    gracePeriodDuration: 'P7D',
    resubscribeState: 'RESUBSCRIBE_STATE_ACTIVE',
  },
  regionalConfigs: [{ regionCode: 'ES', newSubscriberAvailability: true, price }],
})

async function ensureSubscription({ productId, title, benefits, description, monthly, yearly }) {
  const existing = await api('GET', `/subscriptions/${productId}`)
  if (existing.ok) {
    console.log(`${productId}: ya existe; no se toca su configuración.`)
  } else {
    const created = await api('POST', `/subscriptions?productId=${productId}&${RV}`, {
      packageName: PKG,
      productId,
      listings: [{ languageCode: 'es-ES', title, benefits, description }],
      basePlans: [basePlan('mensual', 'P1M', monthly), basePlan('anual', 'P1Y', yearly)],
    })
    if (!created.ok) throw new Error(`${productId}: ${created.status} ${JSON.stringify(created.body)}`)
    console.log(`${productId}: creada.`)
  }
  for (const id of ['mensual', 'anual']) {
    const r = await api('POST', `/subscriptions/${productId}/basePlans/${id}:activate`, {
      packageName: PKG,
      productId,
      basePlanId: id,
    })
    console.log(`${productId}/${id}:`, r.ok ? 'activo' : `${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  }
  const OFFER = 'prueba-7-dias'
  const offer = await api('GET', `/subscriptions/${productId}/basePlans/anual/offers/${OFFER}`)
  if (!offer.ok) {
    const r = await api('POST', `/subscriptions/${productId}/basePlans/anual/offers?offerId=${OFFER}&${RV}`, {
      packageName: PKG,
      productId,
      basePlanId: 'anual',
      offerId: OFFER,
      phases: [{ recurrenceCount: 1, duration: 'P7D', regionalConfigs: [{ regionCode: 'ES', free: {} }] }],
      targeting: { acquisitionRule: { scope: { anySubscriptionInApp: {} } } },
      regionalConfigs: [{ regionCode: 'ES', newSubscriberAvailability: true }],
    })
    console.log(`${productId} oferta:`, r.ok ? 'creada' : `${r.status} ${JSON.stringify(r.body).slice(0, 300)}`)
  }
  const act = await api('POST', `/subscriptions/${productId}/basePlans/anual/offers/${OFFER}:activate`, {
    packageName: PKG,
    productId,
    basePlanId: 'anual',
    offerId: OFFER,
  })
  console.log(`${productId} oferta:`, act.ok ? 'activa' : `${act.status} ${JSON.stringify(act.body).slice(0, 200)}`)
}

await ensureSubscription({
  productId: PRODUCT,
  title: 'PedalMap Premium',
  benefits: ['Rutas y GPX ilimitados', 'Objetivo de desnivel ilimitado', 'Avisos de viento en todas tus rutas', 'Fuel incluido'],
  description: 'Quita los límites de PedalMap y añade Fuel.',
  monthly: eur(4, 990000000),
  yearly: eur(39, 990000000),
})

await ensureSubscription({
  productId: 'pedalmap_grupeta',
  title: 'PedalMap Pack Grupeta',
  benefits: ['4 cuentas Premium', 'Tú + 3 compañeros', 'Fuel para las 4 plazas', 'Asignas los emails tú'],
  description: 'Premium para ti y tres compañeros de grupeta.',
  monthly: eur(14, 990000000),
  yearly: eur(119, 990000000),
})

// Tarjeta regalo: producto de compra única (API nueva de productos únicos).
// legacyCompatible para que la Billing Library y purchases.products lo traten como siempre.
const GIFT = 'pedalmap_regalo_anual'
const OPTION = 'compra'
const gift = await api('PATCH', `/onetimeproducts/${GIFT}?allowMissing=true&${RV}&updateMask=listings,purchaseOptions`, {
  packageName: PKG,
  productId: GIFT,
  listings: [
    {
      languageCode: 'es-ES',
      title: 'Tarjeta regalo · 1 año Premium',
      description: 'Un código para regalar un año de PedalMap Premium.',
    },
  ],
  purchaseOptions: [
    {
      purchaseOptionId: OPTION,
      buyOption: { legacyCompatible: true, multiQuantityEnabled: false },
      regionalPricingAndAvailabilityConfigs: [
        { regionCode: 'ES', price: eur(39, 990000000), availability: 'AVAILABLE' },
      ],
    },
  ],
})
console.log(`${GIFT}:`, gift.ok ? 'creado/actualizado' : `${gift.status} ${JSON.stringify(gift.body).slice(0, 400)}`)
const giftAct = await api('POST', `/oneTimeProducts/${GIFT}/purchaseOptions:batchUpdateStates`, {
  requests: [{ activatePurchaseOptionRequest: { packageName: PKG, productId: GIFT, purchaseOptionId: OPTION } }],
})
console.log(`${GIFT} activación:`, giftAct.ok ? 'activo' : `${giftAct.status} ${JSON.stringify(giftAct.body).slice(0, 400)}`)
const giftNow = await api('GET', `/onetimeproducts/${GIFT}`)
console.log(`${GIFT} estado:`, JSON.stringify(giftNow.body?.purchaseOptions ?? giftNow.body).slice(0, 600))

// ---------------------------------------------------------------------------
// Venta en todos los países con pagos de Google Play (no solo España).
// Google convierte el precio en euros a la moneda local de cada región
// (pricing:convertRegionPrices) y se activa la venta en todas. otherRegionsConfig
// deja también disponibles los países que Google añada en el futuro.
// ---------------------------------------------------------------------------
// Las monedas cambian con el tiempo (p. ej. Argentina pasó a ARS, Bulgaria a EUR):
// hay que guardar los precios con la misma versión de regiones con la que Google
// los ha convertido, no con la de 2022.
let CONVERT_RV = RV
async function convert(price) {
  const r = await api('POST', '/pricing:convertRegionPrices', { price })
  if (!r.ok) throw new Error(`convertRegionPrices: ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`)
  const v = r.body?.regionVersion?.version
  if (v) CONVERT_RV = `regionsVersion.version=${encodeURIComponent(v)}`
  return r.body
}

function regionalFrom(conv, extra = {}) {
  return Object.values(conv.convertedRegionPrices ?? {}).map((c) => ({
    regionCode: c.regionCode,
    newSubscriberAvailability: true,
    price: c.price,
    ...extra,
  }))
}

async function expandSubscription(productId) {
  const cur = await api('GET', `/subscriptions/${productId}`)
  if (!cur.ok) throw new Error(`${productId}: ${cur.status}`)
  const sub = cur.body
  for (const bp of sub.basePlans ?? []) {
    const es = (bp.regionalConfigs ?? []).find((c) => c.regionCode === 'ES')
    if (!es?.price) continue
    const conv = await convert(es.price)
    const byRegion = new Map((bp.regionalConfigs ?? []).map((c) => [c.regionCode, c]))
    for (const c of regionalFrom(conv)) if (!byRegion.has(c.regionCode)) byRegion.set(c.regionCode, c)
    bp.regionalConfigs = [...byRegion.values()]
    bp.otherRegionsConfig = {
      usdPrice: conv.convertedOtherRegionsPrice?.usdPrice,
      eurPrice: conv.convertedOtherRegionsPrice?.eurPrice,
      newSubscriberAvailability: true,
    }
    console.log(`${productId}/${bp.basePlanId}: ${bp.regionalConfigs.length} regiones`)
  }
  const r = await api('PATCH', `/subscriptions/${productId}?updateMask=basePlans&${CONVERT_RV}`, sub)
  console.log(`${productId} regiones (${CONVERT_RV}):`, r.ok ? 'ok' : `${r.status} ${JSON.stringify(r.body).slice(0, 400)}`)
  if (!r.ok) return

  // La prueba gratis de 7 días del plan anual, en las mismas regiones.
  const OFFER = 'prueba-7-dias'
  const off = await api('GET', `/subscriptions/${productId}/basePlans/anual/offers/${OFFER}`)
  if (!off.ok) return
  const anual = (sub.basePlans ?? []).find((b) => b.basePlanId === 'anual')
  const regions = (anual?.regionalConfigs ?? []).map((c) => c.regionCode)
  const offer = off.body
  offer.regionalConfigs = regions.map((regionCode) => ({ regionCode, newSubscriberAvailability: true }))
  offer.otherRegionsConfig = { otherRegionsNewSubscriberAvailability: true }
  offer.phases = (offer.phases ?? []).map((ph) => ({
    ...ph,
    regionalConfigs: regions.map((regionCode) => ({ regionCode, free: {} })),
    otherRegionsConfig: { free: {} },
  }))
  const ro = await api(
    'PATCH',
    `/subscriptions/${productId}/basePlans/anual/offers/${OFFER}?updateMask=phases,regionalConfigs,otherRegionsConfig&${CONVERT_RV}`,
    offer,
  )
  console.log(`${productId} oferta regiones:`, ro.ok ? 'ok' : `${ro.status} ${JSON.stringify(ro.body).slice(0, 400)}`)
}

async function expandGift() {
  const conv = await convert(eur(39, 990000000))
  const configs = [
    { regionCode: 'ES', price: eur(39, 990000000), availability: 'AVAILABLE' },
    ...Object.values(conv.convertedRegionPrices ?? {})
      .filter((c) => c.regionCode !== 'ES')
      .map((c) => ({ regionCode: c.regionCode, price: c.price, availability: 'AVAILABLE' })),
  ]
  const r = await api('PATCH', `/onetimeproducts/${GIFT}?${CONVERT_RV}&updateMask=purchaseOptions`, {
    packageName: PKG,
    productId: GIFT,
    purchaseOptions: [
      {
        purchaseOptionId: OPTION,
        buyOption: { legacyCompatible: true, multiQuantityEnabled: false },
        regionalPricingAndAvailabilityConfigs: configs,
      },
    ],
  })
  console.log(`${GIFT} regiones:`, r.ok ? `ok (${configs.length})` : `${r.status} ${JSON.stringify(r.body).slice(0, 400)}`)
}

await expandSubscription(PRODUCT)
await expandSubscription('pedalmap_grupeta')
await expandGift()
