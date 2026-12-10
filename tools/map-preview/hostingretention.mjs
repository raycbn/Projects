import { GoogleAuth } from 'google-auth-library'
const SITE = 'pedalmap-79b3a'
const client = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'] }).getClient()
const url = `https://firebasehosting.googleapis.com/v1beta1/projects/-/sites/${SITE}/config`
const h = { 'X-Goog-User-Project': SITE }
console.log('antes:', JSON.stringify((await client.request({ url, headers: h })).data))
const res = await client.request({ url: `${url}?updateMask=maxVersions`, method: 'PATCH', headers: h, data: { maxVersions: 10 } })
console.log('después:', JSON.stringify(res.data))
const v = (await client.request({ url: `https://firebasehosting.googleapis.com/v1beta1/sites/${SITE}/versions?pageSize=100`, headers: h })).data
const list = v.versions || []
console.log('versiones listadas:', list.length, 'estados:', [...new Set(list.map((x) => x.status))].join(','))
