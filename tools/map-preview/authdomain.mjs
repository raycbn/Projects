import { GoogleAuth } from 'google-auth-library'
const PROJECT = 'pedalmap-79b3a'
const DOMAIN = 'pedalmap-79b3a--pre-r3m4eejs.web.app'
const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'] })
const client = await auth.getClient()
const base = `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROJECT}/config`
const cfg = (await client.request({ url: base, headers: { 'X-Goog-User-Project': PROJECT } })).data
const domains = cfg.authorizedDomains ?? []
console.log('antes:', domains.join(', '))
if (domains.includes(DOMAIN)) { console.log('ya estaba'); process.exit(0) }
const res = await client.request({
  url: `${base}?updateMask=authorizedDomains`, method: 'PATCH',
  headers: { 'X-Goog-User-Project': PROJECT },
  data: { authorizedDomains: [...domains, DOMAIN] },
})
console.log('después:', res.data.authorizedDomains.join(', '))
