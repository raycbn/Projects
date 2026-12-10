import fs from 'node:fs'
import { GoogleAuth } from 'google-auth-library'
const PROJECT = 'pedalmap-79b3a', PKG = 'com.pedalmap.app.pre'
const [sha1, sha256] = [process.env.SHA1, process.env.SHA256].map((s) => (s || '').replace(/:/g, '').toLowerCase())
const client = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'] }).getClient()
const api = 'https://firebase.googleapis.com/v1beta1'
const req = async (url, opts = {}) => (await client.request({ url: url.startsWith('http') ? url : api + url, headers: { 'X-Goog-User-Project': PROJECT }, ...opts })).data
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let apps = (await req(`/projects/${PROJECT}/androidApps`)).apps || []
let app = apps.find((a) => a.packageName === PKG)
if (!app) {
  let op = await req(`/projects/${PROJECT}/androidApps`, { method: 'POST', data: { packageName: PKG, displayName: 'PedalMap PRE' } })
  for (let i = 0; i < 30 && !op.done; i++) { await sleep(2000); op = await req(`/${op.name}`) }
  if (op.error) throw new Error(JSON.stringify(op.error))
  app = op.response
  console.log('app creada', app.appId)
} else console.log('app ya existía', app.appId)
const have = ((await req(`/projects/${PROJECT}/androidApps/${app.appId}/sha`)).certificates || []).map((c) => c.shaHash.toLowerCase())
for (const [h, t] of [[sha1, 'SHA_1'], [sha256, 'SHA_256']]) {
  if (h && !have.includes(h)) { await req(`/projects/${PROJECT}/androidApps/${app.appId}/sha`, { method: 'POST', data: { shaHash: h, certType: t } }); console.log('huella añadida', t) }
}
await sleep(8000)
const cfg = await req(`/projects/${PROJECT}/androidApps/${app.appId}/config`)
const json = JSON.parse(Buffer.from(cfg.configFileContents, 'base64').toString('utf8'))
console.log('clientes:', json.client.map((c) => c.client_info.android_client_info.package_name + ' oauth=' + (c.oauth_client || []).map((o) => o.client_type).join(',')).join(' | '))
fs.mkdirSync('out', { recursive: true })
fs.writeFileSync('out/google-services.json', JSON.stringify(json, null, 2))
