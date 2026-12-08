import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deleteUserAccount, handleAccountDelete } from './accountDeletion'
import type { Env } from './types'

const originalImportKey = globalThis.crypto.subtle.importKey
const originalSign = globalThis.crypto.subtle.sign
const originalFetch = globalThis.fetch

const PROJECT = 'pedalmap-delete-test'
const env = {
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
    client_email: 'delete-test@example.invalid',
    private_key: '-----BEGIN PRIVATE KEY-----AQID-----END PRIVATE KEY-----',
    project_id: PROJECT,
    token_uri: 'https://oauth2.googleapis.com/token',
  }),
  FIREBASE_PROJECT_ID: PROJECT,
  STRIPE_SECRET_KEY: 'sk_test_x',
} as Env

const docName = (path: string) => `projects/${PROJECT}/databases/(default)/documents/${path}`

type Call = { method: string; url: string }
let calls: Call[]
let stripeCustomer: string | null
let stripeSubs: Array<{ id: string; status: string }>
let stripeCancelStatus: number
let existingDocs: Set<string>

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  globalThis.crypto.subtle.importKey = (async () => ({})) as typeof globalThis.crypto.subtle.importKey
  globalThis.crypto.subtle.sign = (async () => new ArrayBuffer(0)) as typeof globalThis.crypto.subtle.sign
  calls = []
  stripeCustomer = 'cus_1'
  stripeSubs = [
    { id: 'sub_live', status: 'trialing' },
    { id: 'sub_old', status: 'canceled' },
  ]
  stripeCancelStatus = 200
  existingDocs = new Set([
    docName('users/u1'),
    docName('subscriptions/u1'),
    docName('routes/r1'),
    docName('routes/r2'),
    docName('favorites/u1/items/r9'),
  ])

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    calls.push({ method, url })
    const u = new URL(url)

    if (u.hostname === 'oauth2.googleapis.com') return response({ access_token: 'tok' })

    if (u.hostname === 'api.stripe.com') {
      if (u.pathname.startsWith('/v1/customers/search')) {
        return response({ data: stripeCustomer ? [{ id: stripeCustomer }] : [] })
      }
      if (u.pathname === '/v1/subscriptions' && method === 'GET') {
        return response({ data: stripeSubs.map((s) => ({ ...s, metadata: {} })), has_more: false })
      }
      if (u.pathname.startsWith('/v1/subscriptions/') && method === 'DELETE') {
        return response({}, stripeCancelStatus)
      }
    }

    if (u.hostname === 'firestore.googleapis.com') {
      if (url.endsWith(':runQuery')) {
        const body = JSON.parse(String(init?.body))
        const collection = body.structuredQuery.from[0].collectionId
        const names = [...existingDocs].filter((n) => n.includes(`/documents/${collection}/`) && n.split('/').length === 7)
        return response(names.length ? names.map((name) => ({ document: { name } })) : [{ readTime: 'x' }])
      }
      if (method === 'GET') {
        const listPath = decodeURIComponent(u.pathname).split('/documents/')[1]
        const prefix = docName(listPath) + '/'
        const docs = [...existingDocs].filter((n) => n.startsWith(prefix)).map((name) => ({ name }))
        return response(docs.length ? { documents: docs } : {})
      }
      if (method === 'DELETE') {
        const name = decodeURIComponent(u.pathname).replace('/v1/', '')
        if (!existingDocs.has(name)) return response({}, 404)
        existingDocs.delete(name)
        return response({})
      }
    }

    if (u.hostname === 'storage.googleapis.com') {
      if (method === 'GET') return response({ items: [{ name: 'users/u1/gpx/a.gpx' }] })
      return response({})
    }

    if (u.hostname === 'identitytoolkit.googleapis.com') return response({})

    return response({ error: `unexpected ${method} ${url}` }, 500)
  }) as typeof globalThis.fetch
})

afterEach(() => {
  globalThis.crypto.subtle.importKey = originalImportKey
  globalThis.crypto.subtle.sign = originalSign
  globalThis.fetch = originalFetch
})

describe('deleteUserAccount', () => {
  it('cancela solo las suscripciones vivas y borra datos, ficheros y la cuenta', async () => {
    const result = await deleteUserAccount(env, 'u1')
    expect(result.canceledSubscriptions).toBe(1)
    expect(calls.some((c) => c.method === 'DELETE' && c.url.endsWith('/v1/subscriptions/sub_live'))).toBe(true)
    expect(calls.some((c) => c.url.endsWith('/v1/subscriptions/sub_old') && c.method === 'DELETE')).toBe(false)
    expect(existingDocs.size).toBe(0)
    expect(result.deletedDocuments).toBe(5)
    expect(result.deletedFiles).toBe(1)
    expect(result.authDeleted).toBe(true)
    const authCall = calls.findIndex((c) => c.url.includes('identitytoolkit'))
    const lastFirestore = calls.map((c) => c.url.includes('firestore')).lastIndexOf(true)
    expect(authCall).toBeGreaterThan(lastFirestore)
  })

  it('no borra nada si no puede cancelar el cobro', async () => {
    stripeCancelStatus = 500
    await expect(deleteUserAccount(env, 'u1')).rejects.toMatchObject({ code: 'billing_cancel_failed' })
    expect(existingDocs.size).toBe(5)
    expect(calls.some((c) => c.url.includes('identitytoolkit'))).toBe(false)
  })

  it('funciona sin cliente de Stripe', async () => {
    stripeCustomer = null
    const result = await deleteUserAccount(env, 'u1')
    expect(result.canceledSubscriptions).toBe(0)
    expect(existingDocs.size).toBe(0)
  })
})

describe('handleAccountDelete', () => {
  it('exige la palabra de confirmación', async () => {
    const req = new Request('https://x/account/delete', { method: 'POST', body: JSON.stringify({ confirm: 'si' }) })
    const res = await handleAccountDelete(req, env, 'u1')
    expect(res.status).toBe(400)
    expect(existingDocs.size).toBe(5)
  })

  it('borra con confirmación correcta', async () => {
    const req = new Request('https://x/account/delete', { method: 'POST', body: JSON.stringify({ confirm: 'ELIMINAR' }) })
    const res = await handleAccountDelete(req, env, 'u1')
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, authDeleted: true })
  })
})
