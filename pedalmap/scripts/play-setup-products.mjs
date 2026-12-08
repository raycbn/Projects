// Crea (o deja como está) la suscripción Premium en Google Play Console por API.
// Uso: PLAY_SA_JSON='{…}' node scripts/play-setup-products.mjs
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
  return { ok: res.ok, status: res.status, body: text ? JSON.parse(text) : {} }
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

const existing = await api('GET', `/subscriptions/${PRODUCT}`)
if (existing.ok) {
  console.log('La suscripción ya existe; no se toca la configuración.')
} else {
  const created = await api('POST', `/subscriptions?productId=${PRODUCT}&${RV}`, {
    packageName: PKG,
    productId: PRODUCT,
    listings: [
      {
        languageCode: 'es-ES',
        title: 'PedalMap Premium',
        benefits: ['Rutas y GPX ilimitados', 'Objetivo de desnivel ilimitado', 'Avisos de viento en todas tus rutas', 'Fuel incluido'],
        description: 'Quita los límites de PedalMap y añade Fuel.',
      },
    ],
    basePlans: [basePlan('mensual', 'P1M', eur(4, 990000000)), basePlan('anual', 'P1Y', eur(39, 990000000))],
  })
  if (!created.ok) throw new Error(`crear suscripción: ${created.status} ${JSON.stringify(created.body)}`)
  console.log('Suscripción creada.')
}

for (const id of ['mensual', 'anual']) {
  const r = await api('POST', `/subscriptions/${PRODUCT}/basePlans/${id}:activate`, {
    packageName: PKG,
    productId: PRODUCT,
    basePlanId: id,
  })
  console.log(`plan ${id}:`, r.ok ? 'activo' : `${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
}

const OFFER = 'prueba-7-dias'
const offer = await api('GET', `/subscriptions/${PRODUCT}/basePlans/anual/offers/${OFFER}`)
if (!offer.ok) {
  const r = await api('POST', `/subscriptions/${PRODUCT}/basePlans/anual/offers?offerId=${OFFER}&${RV}`, {
    packageName: PKG,
    productId: PRODUCT,
    basePlanId: 'anual',
    offerId: OFFER,
    phases: [{ recurrenceCount: 1, duration: 'P7D', regionalConfigs: [{ regionCode: 'ES', free: {} }] }],
    targeting: { acquisitionRule: { scope: { anySubscriptionInApp: {} } } },
    regionalConfigs: [{ regionCode: 'ES', newSubscriberAvailability: true }],
  })
  console.log('oferta de prueba:', r.ok ? 'creada' : `${r.status} ${JSON.stringify(r.body).slice(0, 300)}`)
}
const act = await api('POST', `/subscriptions/${PRODUCT}/basePlans/anual/offers/${OFFER}:activate`, {
  packageName: PKG,
  productId: PRODUCT,
  basePlanId: 'anual',
  offerId: OFFER,
})
console.log('oferta de prueba:', act.ok ? 'activa' : `${act.status} ${JSON.stringify(act.body).slice(0, 200)}`)
