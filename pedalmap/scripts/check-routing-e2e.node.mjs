import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const preflight = path.join(root, 'scripts', 'check-routing-e2e.mjs')
const qaProject = 'pedalmap-e2e-qa'

function runPreflight(overrides = {}) {
  // Use a deliberately remote-looking invalid hostname. The preflight must
  // reject it before any fetch, so these tests never contact external systems.
  const env = {
    ...process.env,
    VITE_PEDALMAP_API_URL: 'https://routing-test.invalid',
    VITE_ROUTING_PROXY_URL: '',
    VITE_ALLOW_DIRECT_ORS: 'false',
    VITE_FIREBASE_API_KEY: 'synthetic-test-value',
    VITE_FIREBASE_AUTH_DOMAIN: `${qaProject}.firebaseapp.com`,
    VITE_FIREBASE_PROJECT_ID: qaProject,
    VITE_FIREBASE_APP_ID: 'synthetic-test-app',
    FIREBASE_PROJECT_ID: qaProject,
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: qaProject }),
    ORS_API_KEY: 'synthetic-test-value',
    ...overrides,
  }

  return spawnSync(process.execPath, [preflight], {
    cwd: root,
    env,
    encoding: 'utf8',
    timeout: 10_000,
    windowsHide: true,
  })
}

test('rejects remote API targets before attempting health or CORS requests', () => {
  const result = runPreflight({ VITE_PEDALMAP_API_URL: 'https://pedalmap.es' })
  const output = `${result.stdout || ''}\n${result.stderr || ''}`

  assert.equal(result.error, undefined, result.error?.message)
  assert.equal(result.status, 1, output)
  assert.match(output, /refusing to run routing E2E unless the API target is HTTP loopback/i)
  assert.match(output, /no remote request was sent/i)
  assert.match(output, /PASS Firebase QA isolation/)
  assert.doesNotMatch(output, /Worker health:/)
  assert.doesNotMatch(output, /Worker CORS preflight:/)
})

test('rejects production Firebase project and production service-account identity', () => {
  const result = runPreflight({
    VITE_FIREBASE_AUTH_DOMAIN: 'pedalmap-79b3a.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'pedalmap-79b3a',
    FIREBASE_PROJECT_ID: 'pedalmap-79b3a',
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'pedalmap-79b3a' }),
  })
  const output = `${result.stdout || ''}\n${result.stderr || ''}`

  assert.equal(result.error, undefined, result.error?.message)
  assert.equal(result.status, 1, output)
  assert.match(output, /BLOCK Firebase QA isolation/)
  assert.match(output, /PASS Firebase service account isolation/)
  assert.doesNotMatch(output, /Worker health:/)
})

test('rejects mismatched frontend and Worker Firebase QA projects', () => {
  const result = runPreflight({
    VITE_FIREBASE_AUTH_DOMAIN: 'different-qa-project.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'different-qa-project',
  })
  const output = `${result.stdout || ''}\n${result.stderr || ''}`

  assert.equal(result.error, undefined, result.error?.message)
  assert.equal(result.status, 1, output)
  assert.match(output, /BLOCK Firebase QA isolation/)
  assert.match(output, /PASS Firebase service account isolation/)
  assert.doesNotMatch(output, /Worker health:/)
})

test('accepts a matching synthetic non-production project identity but still refuses remote routing', () => {
  const result = runPreflight()
  const output = `${result.stdout || ''}\n${result.stderr || ''}`

  assert.equal(result.error, undefined, result.error?.message)
  assert.equal(result.status, 1, output)
  assert.match(output, /PASS Firebase QA isolation/)
  assert.match(output, /PASS Firebase service account isolation/)
  assert.match(output, /refusing to run routing E2E unless the API target is HTTP loopback/i)
  assert.doesNotMatch(output, /Worker health:/)
})
