import { GoogleAuth } from 'google-auth-library'
const SITE = 'pedalmap-79b3a'
const client = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'] }).getClient()
const base = `https://firebasehosting.googleapis.com/v1beta1/sites/${SITE}/config`
console.log('antes:', JSON.stringify((await client.request({ url: base })).data))
const res = await client.request({ url: `${base}?updateMask=maxVersions`, method: 'PATCH', data: { maxVersions: 10 } })
console.log('después:', JSON.stringify(res.data))
