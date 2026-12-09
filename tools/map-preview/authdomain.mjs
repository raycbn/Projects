import { GoogleAuth } from 'google-auth-library'
const DOMAIN = 'pedalmap-79b3a--pre-r3m4eejs.web.app'
const P = 'pedalmap-79b3a'
const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'] })
const client = await auth.getClient()
const url = `https://identitytoolkit.googleapis.com/admin/v2/projects/${P}/config`
const { data } = await client.request({ url })
const domains = data.authorizedDomains || []
console.log('antes:', domains.length, 'dominios; ya estaba:', domains.includes(DOMAIN))
if (!domains.includes(DOMAIN)) {
  const r = await client.request({ url: `${url}?updateMask=authorizedDomains`, method: 'PATCH', data: { authorizedDomains: [...domains, DOMAIN] } })
  console.log('después incluye:', (r.data.authorizedDomains || []).includes(DOMAIN))
}
