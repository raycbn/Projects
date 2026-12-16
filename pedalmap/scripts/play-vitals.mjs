// A02 · Informe de Android vitals de los últimos 28 días (Play Developer Reporting API, gratis).
// Uso: PLAY_SA_JSON='{…}' node scripts/play-vitals.mjs   → Markdown por stdout.
// Requisitos: API «Google Play Developer Reporting» activada en el proyecto de la cuenta de
// servicio y la cuenta invitada en Play Console con «Ver información de la app».
// Si falta algo, lo dice y sale con 0 (no rompe el workflow). Sale con 2 si se supera un umbral.
import { createSign } from 'node:crypto'
import { breaches, latestDailyEnd, renderReport, summarize, toDate } from './play-vitals-lib.mjs'

const PKG = 'com.pedalmap.app'
const BASE = `https://playdeveloperreporting.googleapis.com/v1beta1/apps/${PKG}`
const sa = JSON.parse(process.env.PLAY_SA_JSON || '{}')
if (!sa.client_email) {
  console.log('Sin PLAY_SA_JSON: no se puede leer Android vitals.')
  process.exit(0)
}

async function token() {
  const now = Math.floor(Date.now() / 1000)
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/playdeveloperreporting',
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
  if (!j.access_token) throw new Error(`token: ${j.error || res.status}`)
  return j.access_token
}

const T = await token()
async function api(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${T}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = j?.error?.message || `HTTP ${res.status}`
    console.log(`Android vitals no disponible (${res.status}): ${msg}`)
    console.log('Si dice que la API está desactivada, actívala en Google Cloud: «Google Play Developer Reporting API».')
    process.exit(0)
  }
  return j
}

async function querySet(name, metrics) {
  const set = await api('GET', `/${name}`)
  const end = latestDailyEnd(set) || toDate(new Date(), -2)
  const endDate = new Date(Date.UTC(end.year, end.month - 1, end.day))
  const timelineSpec = {
    aggregationPeriod: 'DAILY',
    startTime: { ...toDate(endDate, -28), timeZone: { id: 'America/Los_Angeles' } },
    endTime: { ...end, timeZone: { id: 'America/Los_Angeles' } },
  }
  const out = await api('POST', `/${name}:query`, { timelineSpec, metrics: [...metrics, 'distinctUsers'] })
  return { rows: out.rows || [], timelineSpec }
}

const crashQ = await querySet('crashRateMetricSet', ['userPerceivedCrashRate'])
const anrQ = await querySet('anrRateMetricSet', ['userPerceivedAnrRate'])
const issues = (await api('GET', `/errorIssues:search?pageSize=5`)).errorIssues || []

const s = crashQ.timelineSpec
const fmt = (d) => `${d.day}/${d.month}/${d.year}`
const result = {
  crash: summarize(crashQ.rows, 'userPerceivedCrashRate'),
  anr: summarize(anrQ.rows, 'userPerceivedAnrRate'),
  issues,
  window: `${fmt(s.startTime)} – ${fmt(s.endTime)}`,
}
console.log(renderReport(result))
if (breaches(result)) process.exit(2)
