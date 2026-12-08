// Sube la ficha de Google Play (textos, icono, gráfico destacado y capturas) por API.
// Uso: PLAY_SA_JSON='{…}' node scripts/play-store-listing.mjs
import { createSign } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

const PKG = 'com.pedalmap.app'
const LANG = 'es-ES'
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`
const UPLOAD = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PKG}`
const DIR = 'store/play'

const listing = {
  language: LANG,
  title: 'PedalMap: rutas en bici',
  shortDescription: 'Crea rutas en bici con desnivel, viento y superficie. Exporta el GPX a tu GPS.',
  fullDescription: `PedalMap es el planificador de rutas en bici pensado para quien sale a rodar de verdad: carretera, gravel o montaña.

CREA TU RUTA EN SEGUNDOS
• Marca inicio y destino o pide una ruta circular de los kilómetros que quieras.
• Elige tu bici (carretera, gravel, MTB, urbana) y PedalMap prioriza el tipo de vía que te conviene.
• Ve el desnivel, el perfil de altimetría y el tipo de superficie tramo a tramo.

EL VIENTO, DE TU LADO
• Consulta el viento previsto a lo largo de la ruta y la mejor hora para salir.
• Activa avisos de viento en tus rutas favoritas.

OBJETIVO
• Dile a PedalMap cuántos metros de desnivel quieres subir y te propone la ruta.

GPX A TU GPS
• Exporta la ruta en GPX para Garmin, Wahoo, iGPSport o cualquier app.
• Importa y abre GPX desde otras apps.

FUEL: QUÉ COMER Y BEBER
• Plan de comida e hidratación adaptado a cada salida.

COMUNIDAD
• Explora rutas públicas de otros ciclistas, guárdalas y compártelas con tu grupeta.
• Registra tus salidas y sigue tu progreso semanal y anual.

Gratis para empezar: guarda tus rutas, exporta GPX cada semana y prueba Objetivo cada mes.
PedalMap Premium (suscripción mensual o anual, con prueba gratis en el anual) quita los límites e incluye Fuel. También hay Pack Grupeta para 4 personas y tarjeta regalo de un año.

Hecho en España por ciclistas. Web: pedalmap.es`,
}

const sa = JSON.parse(process.env.PLAY_SA_JSON || '{}')
if (!sa.client_email) throw new Error('Falta PLAY_SA_JSON')
const now = Math.floor(Date.now() / 1000)
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`
const sig = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url')
const tok = await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` }),
})).json()
if (!tok.access_token) throw new Error(`token: ${JSON.stringify(tok)}`)
const H = { Authorization: `Bearer ${tok.access_token}` }

async function call(method, url, body, headers = {}) {
  const res = await fetch(url, { method, headers: { ...H, ...headers }, body })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${url.replace(API, '').replace(UPLOAD, '')}: ${res.status} ${text.slice(0, 400)}`)
  return text ? JSON.parse(text) : {}
}
const json = (o) => [JSON.stringify(o), { 'Content-Type': 'application/json' }]

const edit = await call('POST', `${API}/edits`, ...json({}))
const E = `${API}/edits/${edit.id}`
console.log('edit', edit.id)

if (process.env.PLAY_LISTING_DETAILS === '1') {
  await call('PATCH', `${E}/details`, ...json({ defaultLanguage: LANG, contactEmail: 'soporte@pedalmap.es', contactWebsite: 'https://pedalmap.es' }))
}
await call('PUT', `${E}/listings/${LANG}`, ...json(listing))
console.log('textos ok')

async function replaceImages(type, files) {
  await call('DELETE', `${E}/listings/${LANG}/${type}`)
  for (const f of files) {
    await call('POST', `${UPLOAD}/edits/${edit.id}/listings/${LANG}/${type}?uploadType=media`, readFileSync(f), { 'Content-Type': 'image/png' })
  }
  console.log(`${type}: ${files.length}`)
}
await replaceImages('icon', [`${DIR}/icon-512.png`])
await replaceImages('featureGraphic', [`${DIR}/feature-graphic-1024x500.png`])
const shots = readdirSync(`${DIR}/screenshots`).filter((f) => f.endsWith('.png')).sort().map((f) => `${DIR}/screenshots/${f}`)
await replaceImages('phoneScreenshots', shots)

try {
  await call('POST', `${E}:commit`)
} catch (err) {
  // Apps sin publicar: Play puede exigir no enviar a revisión al confirmar.
  console.warn(String(err))
  await call('POST', `${E}:commit?changesNotSentForReview=true`)
}
console.log('ficha publicada en Play Console (borrador de la app)')
