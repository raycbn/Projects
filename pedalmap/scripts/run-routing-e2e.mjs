import { spawn, spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const workerCli = path.join(root, 'workers', 'api', 'node_modules', 'wrangler', 'bin', 'wrangler.js')
const webEnvPath = path.join(root, '.env.e2e.local')
const workerConfig = path.join(root, 'e2e', 'wrangler.local.toml')
const apiOrigin = 'http://127.0.0.1:18787'

function parseEnv(source) {
  const result = {}
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!match) continue
    let value = match[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    result[match[1]] = value
  }
  return result
}

async function portIsFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', (error) => resolve(error.code !== 'EADDRINUSE'))
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
  })
}

async function waitForWorker(worker, logs) {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    if (worker.exitCode !== null) {
      throw new Error(`The isolated E2E Worker exited during startup.\n${logs.value}`)
    }
    try {
      const response = await fetch(`${apiOrigin}/health`, { signal: AbortSignal.timeout(700) })
      if (response.status === 200) return
    } catch {
      // Startup is still in progress; retry only the loopback health endpoint.
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`Timed out waiting for the isolated E2E Worker.\n${logs.value}`)
}

function run(command, args, env, timeout = 600_000) {
  const result = spawnSync(command, args, {
    cwd: root,
    env,
    encoding: 'utf8',
    timeout,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  })
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  if (result.error) throw result.error
  return result.status ?? 1
}

async function stopWorker(worker) {
  if (worker.exitCode !== null || worker.signalCode !== null) return
  worker.kill('SIGINT')
  await Promise.race([
    new Promise((resolve) => worker.once('exit', resolve)),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ])
  if (worker.exitCode === null && worker.signalCode === null && process.platform === 'win32') {
    // Terminate only the process tree started by this script; never a generic port/PID search.
    spawnSync('taskkill', ['/PID', String(worker.pid), '/T', '/F'], { encoding: 'utf8', windowsHide: true })
  } else if (worker.exitCode === null && worker.signalCode === null) {
    worker.kill('SIGTERM')
  }
}

async function main() {
  const webEnvSource = await readFile(webEnvPath, 'utf8').catch(() => '')
  if (!webEnvSource) {
    throw new Error('Missing .env.e2e.local. Copy .env.e2e.example to .env.e2e.local; do not reuse .env.local.')
  }
  if (!await portIsFree(18787)) {
    throw new Error('Port 18787 is already occupied. Refusing to reuse an unknown Worker; stop/check that specific local process, then retry.')
  }
  if (!await portIsFree(5174)) {
    throw new Error('Port 5174 is already occupied. Refusing to reuse an existing web server with unknown environment.')
  }

  const webEnv = parseEnv(webEnvSource)
  if (webEnv.VITE_FIREBASE_PROJECT_ID !== 'pedalmap-e2e-qa' || webEnv.VITE_PEDALMAP_API_URL !== apiOrigin || webEnv.VITE_ALLOW_DIRECT_ORS === 'true') {
    throw new Error('The local web E2E config is not the expected isolated QA configuration.')
  }

  const childEnv = { ...process.env, ...webEnv }
  for (const key of Object.keys(childEnv)) {
    if (/^(FIREBASE_SERVICE_ACCOUNT|ORS_API_KEY|STRIPE_SECRET_KEY|STRIPE_WEBHOOK_SECRET|STADIA_API_KEY|GUEST_QUOTA_HMAC_SECRET|STRAVA_CLIENT_SECRET|WAHOO_CLIENT_SECRET|IGPSPORT_CLIENT_SECRET|GARMIN_CLIENT_SECRET|INSTAGRAM_ACCESS_TOKEN|INSTAGRAM_OPS_TOKEN|RECONCILE_OPS_TOKEN)$/.test(key)) {
      delete childEnv[key]
    }
  }

  const logs = { value: '' }
  const worker = spawn(process.execPath, [workerCli, 'dev', '--config', workerConfig, '--port', '18787', '--ip', '127.0.0.1'], {
    cwd: root,
    env: childEnv,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const collect = (chunk) => {
    logs.value = (logs.value + chunk.toString()).slice(-8000)
    process.stdout.write(chunk)
  }
  worker.stdout.on('data', collect)
  worker.stderr.on('data', collect)

  try {
    await waitForWorker(worker, logs)
    console.log('\n[QA] Isolated loopback Worker is healthy; provider calls are limited to the routing E2E specs.')

    const preflightCode = run(process.execPath, [path.join(root, 'scripts', 'check-routing-e2e.mjs')], childEnv, 30_000)
    if (preflightCode !== 0) return preflightCode

    const playwrightCode = run(process.execPath, [
      path.join(root, 'node_modules', 'playwright', 'cli.js'),
      'test',
      'e2e/smoke.spec.ts',
      'e2e/registered-account-required.spec.ts',
      'e2e/planner-happy.spec.ts',
      'e2e/ors-route.spec.ts',
      'e2e/planner-recommendation.spec.ts',
      '--workers=1',
      ...process.argv.slice(2),
    ], childEnv)
    return playwrightCode
  } finally {
    await stopWorker(worker)
    await new Promise((resolve) => setTimeout(resolve, 300))
    if (!await portIsFree(18787)) {
      console.error('WARNING: port 18787 remains occupied after stopping the E2E Worker; inspect the process started by this run before another attempt.')
    } else {
      console.log('[QA] Isolated E2E Worker stopped; loopback port 18787 is free.')
    }
  }
}

main()
  .then((code) => {
    process.exitCode = code
  })
  .catch((error) => {
    console.error(error instanceof Error ? error.message : 'Routing E2E runner failed.')
    process.exitCode = 1
  })
