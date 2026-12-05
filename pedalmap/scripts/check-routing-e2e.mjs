import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function readEnvFile(relativePath) {
  let source
  try {
    source = await readFile(path.join(root, relativePath), 'utf8')
  } catch {
    return {}
  }

  const env = {}
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!match) continue
    let value = match[2].trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    env[match[1]] = value
  }
  return env
}

function value(name, ...sources) {
  for (const source of sources) {
    const candidate = source?.[name]
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
  }
  return ''
}

function report(label, passed, detail) {
  console.log(`${passed ? 'PASS' : 'BLOCK'} ${label}: ${detail}`)
  return passed
}

const [e2eFrontendEnv, frontendEnv, workerEnv, e2eWorkerConfig] = await Promise.all([
  readEnvFile('.env.e2e.local'),
  readEnvFile('.env.local'),
  readEnvFile('workers/api/.dev.vars'),
  readFile(path.join(root, 'e2e/wrangler.local.toml'), 'utf8').catch(() => ''),
])

function tomlString(name) {
  const match = e2eWorkerConfig.match(new RegExp(`^\\s*${name}\\s*=\\s*"([^"]*)"\\s*$`, 'm'))
  return match?.[1]?.trim() || ''
}

const e2eWorkerProjectId = tomlString('FIREBASE_PROJECT_ID')
const e2eWorkerOrigin = tomlString('ALLOWED_ORIGINS')
const e2eWorkerProvider = tomlString('VALHALLA_URL')
const dedicatedLocalRoutingMode = Boolean(
  e2eWorkerConfig.includes('name = "pedalmap-api-e2e-local"') &&
  tomlString('E2E_LOCAL_TEST_MODE') === 'true' &&
  e2eWorkerProjectId === 'pedalmap-e2e-qa' &&
  e2eWorkerOrigin === 'http://127.0.0.1:5174' &&
  e2eWorkerProvider === 'https://valhalla1.openstreetmap.de'
)

const processEnv = process.env
const checks = []
const apiBase = value(
  'VITE_PEDALMAP_API_URL',
  processEnv,
  e2eFrontendEnv,
  frontendEnv,
) || value('VITE_ROUTING_PROXY_URL', processEnv, e2eFrontendEnv, frontendEnv)

let localApiUrl
if (!apiBase) {
  checks.push(report(
    'API target',
    false,
    'VITE_PEDALMAP_API_URL or VITE_ROUTING_PROXY_URL is missing from the local environment.',
  ))
} else {
  try {
    const url = new URL(apiBase)
    const loopback = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname)
    const localHttp = url.protocol === 'http:' && loopback
    const expectedPort = url.port === '18787'
    if (localHttp && expectedPort) {
      localApiUrl = url
      checks.push(report('API target', true, 'using local Worker on loopback port 18787'))
    } else {
      checks.push(report(
        'API target',
        false,
        'refusing to run routing E2E unless the API target is HTTP loopback on port 18787; no remote request was sent.',
      ))
    }
  } catch {
    checks.push(report('API target', false, 'the configured API URL is invalid; no request was sent.'))
  }
}

const allowDirectOrs = value('VITE_ALLOW_DIRECT_ORS', processEnv, e2eFrontendEnv, frontendEnv).toLowerCase() === 'true'
checks.push(report(
  'Browser routing',
  !allowDirectOrs,
  allowDirectOrs
    ? 'direct ORS mode is enabled; use the local Worker proxy to keep the test isolated.'
    : 'direct browser ORS mode is disabled; the app must use the Worker proxy.',
))

if (dedicatedLocalRoutingMode) {
  checks.push(report(
    'Worker local routing mode',
    true,
    'dedicated loopback-only E2E Worker uses public Valhalla; Firebase service-account and ORS API secrets are not required.',
  ))
} else {
  for (const name of ['FIREBASE_SERVICE_ACCOUNT', 'ORS_API_KEY']) {
    const configured = Boolean(value(name, processEnv, workerEnv))
    checks.push(report(
      `Worker config ${name}`,
      configured,
      configured ? 'configured (value hidden)' : 'missing from process environment and workers/api/.dev.vars',
    ))
  }
}

for (const name of [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]) {
  const configured = Boolean(value(name, processEnv, e2eFrontendEnv, frontendEnv))
  checks.push(report(
    `Web config ${name}`,
    configured,
    configured ? 'configured (value hidden)' : 'missing from process environment and .env.e2e.local/.env.local',
  ))
}

// The current local .env files point to the live Firebase project. A loopback
// Worker alone does not make Playwright safe if the browser/Worker can still
// write to production Firestore. Require one matching, explicitly non-live QA
// project for the browser, Worker and service account before E2E can run.
const productionProjectId = 'pedalmap-79b3a'
const webProjectId = value('VITE_FIREBASE_PROJECT_ID', processEnv, e2eFrontendEnv, frontendEnv)
const workerProjectId = dedicatedLocalRoutingMode
  ? e2eWorkerProjectId
  : value('FIREBASE_PROJECT_ID', processEnv, workerEnv)
const webAuthDomain = value('VITE_FIREBASE_AUTH_DOMAIN', processEnv, e2eFrontendEnv, frontendEnv)
const isolatedQaProject = Boolean(
  webProjectId &&
  workerProjectId &&
  webProjectId === workerProjectId &&
  webProjectId !== productionProjectId &&
  webAuthDomain !== `${productionProjectId}.firebaseapp.com`
)
checks.push(report(
  'Firebase QA isolation',
  isolatedQaProject,
  isolatedQaProject
    ? 'browser and Worker target the same non-production Firebase project'
    : 'refusing to run with the live Firebase project or mismatched/missing browser and Worker project configuration.',
))

if (dedicatedLocalRoutingMode) {
  checks.push(report(
    'Firebase service account isolation',
    true,
    'local routing E2E intentionally performs no Firebase calls or Firestore writes; identity bypass is loopback/origin/project restricted.',
  ))
} else {
  const serviceAccountRaw = value('FIREBASE_SERVICE_ACCOUNT', processEnv, workerEnv)
  let serviceAccountProjectId = ''
  try {
    serviceAccountProjectId = JSON.parse(serviceAccountRaw).project_id || ''
  } catch {
    // Intentionally keep service-account contents out of the output.
  }
  const serviceAccountIsQa = Boolean(
    serviceAccountProjectId &&
    workerProjectId &&
    serviceAccountProjectId === workerProjectId &&
    serviceAccountProjectId !== productionProjectId
  )
  checks.push(report(
    'Firebase service account isolation',
    serviceAccountIsQa,
    serviceAccountIsQa
      ? 'Worker service account matches the configured non-production Firebase project'
      : 'service account is missing, invalid, or not tied to the non-production Worker Firebase project; no credential values were displayed.',
  ))
}

if (localApiUrl) {
  try {
    const response = await fetch(new URL('/health', localApiUrl), {
      signal: AbortSignal.timeout(5000),
    })
    checks.push(report(
      'Worker health',
      response.status === 200,
      response.status === 200
        ? 'local /health responded HTTP 200'
        : `local /health responded HTTP ${response.status}`,
    ))
  } catch {
    checks.push(report(
      'Worker health',
      false,
      'local /health is unreachable; start workers/api with QA-only configuration before E2E.',
    ))
  }

  try {
    const origin = 'http://127.0.0.1:5174'
    const response = await fetch(new URL('/valhalla/bike-route', localApiUrl), {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,content-type',
      },
      signal: AbortSignal.timeout(5000),
    })
    const allowedOrigin = response.headers.get('access-control-allow-origin')
    const allowedHeaders = (response.headers.get('access-control-allow-headers') || '').toLowerCase()
    const corsOk = (response.status === 204 || response.status === 200) &&
      allowedOrigin === origin &&
      allowedHeaders.includes('authorization') &&
      allowedHeaders.includes('content-type')
    checks.push(report(
      'Worker CORS preflight',
      corsOk,
      corsOk
        ? 'local web origin 127.0.0.1:5174 may POST with Authorization and Content-Type'
        : 'local web origin 127.0.0.1:5174 is not explicitly allowed to POST with Authorization and Content-Type',
    ))
  } catch {
    checks.push(report(
      'Worker CORS preflight',
      false,
      'preflight to the local Worker failed; no routing/provider request was sent.',
    ))
  }
}

const failed = checks.filter((passed) => !passed).length
console.log(`\nRouting E2E preflight: ${checks.length - failed}/${checks.length} checks passed.`)
if (failed > 0) {
  console.error('Blocked. Configure a dedicated QA environment; do not copy production credentials or route tests to a remote API.')
  process.exitCode = 1
} else {
  console.log('Ready to run the two real-routing Playwright specs against the local Worker.')
}
