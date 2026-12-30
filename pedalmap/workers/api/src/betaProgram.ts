import { checkPlayIntegrity } from './playIntegrity'
import type { Env } from './types'
import { json } from './types'
import { adminGetDocument, writeUserPlan } from './firestore'
import { adminCtx, docName, docsBase, extendGiftPremiumUntil, requireAccount } from './giftCards'
import { recordBusinessEvent } from './businessEvents'
import { isAutomatedTestAccount } from './automatedAccounts'

/**
 * Beta de la app Android (prueba cerrada de Google Play).
 *
 * Quien entra con su cuenta desde la app Android durante la beta recibe 3 meses de
 * Premium, una sola vez. Se suma a `subscriptions/{uid}.giftPremiumUntil` (el mismo
 * campo que la tarjeta regalo), así que no toca Stripe ni Play.
 *
 * Límites: plazas (`BETA_ANDROID_MAX_TESTERS`) y fecha de cierre, para que el premio
 * no se convierta en Premium gratis para cualquiera que llame al endpoint.
 */
export const BETA_REWARD_DAYS = 90
export const BETA_MAX_TESTERS = 100
export const BETA_CLOSES_AT = '2027-03-31T23:59:59Z'
const PROGRAM_DOC = 'betaProgram/android'

export type BetaClaimResult =
  | { ok: true; premiumUntil: string; alreadyClaimed: boolean }
  | { ok: false; code: 'beta_closed' | 'beta_full' | 'beta_busy' }

type Fields = Record<string, { timestampValue?: string; integerValue?: string; stringValue?: string }>

export function isBetaOpen(nowMs = Date.now()): boolean {
  return nowMs <= Date.parse(BETA_CLOSES_AT)
}

export async function claimBetaReward(env: Env, uid: string, nowMs = Date.now()): Promise<BetaClaimResult> {
  const ctx = await adminCtx(env)
  if (!ctx) throw new Error('FIREBASE_SERVICE_ACCOUNT missing')
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const testerPath = `betaTesters/${uid}`
    const tester = await adminGetDocument(ctx.projectId, ctx.token, testerPath)
    if (tester) {
      const f = tester.fields as Fields | undefined
      return { ok: true, premiumUntil: f?.premiumUntil?.timestampValue ?? '', alreadyClaimed: true }
    }
    if (!isBetaOpen(nowMs)) return { ok: false, code: 'beta_closed' }

    const program = await adminGetDocument(ctx.projectId, ctx.token, PROGRAM_DOC)
    const claims = Number((program?.fields as Fields | undefined)?.claims?.integerValue ?? 0)
    if (claims >= BETA_MAX_TESTERS) return { ok: false, code: 'beta_full' }

    const subPath = `subscriptions/${uid}`
    const sub = await adminGetDocument(ctx.projectId, ctx.token, subPath)
    const currentUntil = (sub?.fields as Fields | undefined)?.giftPremiumUntil?.timestampValue ?? null
    const premiumUntil = extendGiftPremiumUntil(currentUntil, nowMs, BETA_REWARD_DAYS)
    const nowIso = new Date(nowMs).toISOString()

    const res = await fetch(`${docsBase(ctx)}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName(ctx, testerPath),
              fields: {
                uid: { stringValue: uid },
                claimedAt: { timestampValue: nowIso },
                premiumUntil: { timestampValue: premiumUntil },
              },
            },
            currentDocument: { exists: false },
          },
          {
            update: {
              name: docName(ctx, PROGRAM_DOC),
              fields: { claims: { integerValue: String(claims + 1) }, updatedAt: { timestampValue: nowIso } },
            },
            currentDocument:
              typeof program?.updateTime === 'string' ? { updateTime: program.updateTime } : { exists: false },
          },
          {
            update: {
              name: docName(ctx, subPath),
              fields: {
                userId: { stringValue: uid },
                giftPremiumUntil: { timestampValue: premiumUntil },
                updatedAt: { timestampValue: nowIso },
              },
            },
            updateMask: { fieldPaths: ['userId', 'giftPremiumUntil', 'updatedAt'] },
            currentDocument:
              typeof sub?.updateTime === 'string' ? { updateTime: sub.updateTime } : { exists: false },
          },
        ],
      }),
    })
    if (res.ok) {
      await writeUserPlan(env, uid, 'premium')
      return { ok: true, premiumUntil, alreadyClaimed: false }
    }
    await res.text().catch(() => '')
    if (res.status !== 409 && res.status !== 412 && res.status !== 400) {
      throw new Error(`beta claim commit failed: ${res.status}`)
    }
    // Otro probador o una compra tocó los mismos documentos: se vuelve a leer.
  }
  return { ok: false, code: 'beta_busy' }
}

export async function handleBetaClaim(request: Request, env: Env): Promise<Response> {
  const identity = await requireAccount(env, request)
  if (identity instanceof Response) return identity
  // La app Android se identifica; la web no puede reclamar el premio.
  if (request.headers.get('X-PedalMap-Platform') !== 'android') {
    return json({ error: 'El premio de la beta se activa desde la app Android.', code: 'beta_android_only' }, 403)
  }
  // Dispositivos automáticos del informe previo al lanzamiento de Play: sin premio.
  if (isAutomatedTestAccount(identity.email)) {
    return json({ error: 'Cuenta de pruebas automáticas.', code: 'beta_test_device' }, 403)
  }
  // A06 · Play Integrity (según PLAY_INTEGRITY_MODE; apagado por defecto).
  const integrity = await checkPlayIntegrity(request, env, 'beta_claim', identity.uid)
  if (integrity) return integrity
  const result = await claimBetaReward(env, identity.uid)
  if (!result.ok) {
    const messages = {
      beta_closed: ['La beta de Android ya ha terminado.', 410],
      beta_full: ['Ya no quedan plazas con premio en la beta.', 409],
      beta_busy: ['No se pudo activar ahora. Inténtalo de nuevo.', 409],
    } as const
    const [error, status] = messages[result.code]
    return json({ error, code: result.code }, status)
  }
  if (!result.alreadyClaimed) {
    await recordBusinessEvent(env, {
      id: `app_beta_${identity.uid}_beta_reward`,
      type: 'beta_reward',
      source: 'app',
      uid: identity.uid,
      product: 'beta',
    })
  }
  return json({ ok: true, plan: 'premium', premiumUntil: result.premiumUntil, alreadyClaimed: result.alreadyClaimed })
}

type ListedDoc = { name?: string; fields?: Fields }

/**
 * Retira el premio de la beta a cuentas automáticas de Play que lo reclamaron antes de
 * filtrarlas: borra su `betaTesters/{uid}`, quita el `giftPremiumUntil` que les dio la beta
 * (solo si no ha cambiado por otra vía), devuelve la plaza y recalcula su plan.
 */
export async function revokeAutomatedBetaClaims(
  env: Env,
  limit = 50,
  recompute: (uid: string, email: string) => Promise<void> = async () => undefined,
): Promise<{ checked: number; revoked: number }> {
  const ctx = await adminCtx(env)
  if (!ctx) return { checked: 0, revoked: 0 }
  const list = await fetch(`${docsBase(ctx)}/betaTesters?pageSize=300`, {
    headers: { Authorization: `Bearer ${ctx.token}` },
  })
  if (!list.ok) throw new Error(`betaTesters list failed: ${list.status}`)
  const docs = ((await list.json()) as { documents?: ListedDoc[] }).documents ?? []
  let checked = 0
  let revoked = 0
  for (const doc of docs) {
    if (revoked >= limit) break
    const uid = String(doc.name ?? '').split('/').pop() ?? ''
    if (!uid) continue
    checked += 1
    const user = await adminGetDocument(ctx.projectId, ctx.token, `users/${uid}`)
    const email = (user?.fields as Fields | undefined)?.email?.stringValue ?? ''
    if (!isAutomatedTestAccount(email)) continue

    const testerUntil = doc.fields?.premiumUntil?.timestampValue ?? null
    const subPath = `subscriptions/${uid}`
    const sub = await adminGetDocument(ctx.projectId, ctx.token, subPath)
    const giftUntil = (sub?.fields as Fields | undefined)?.giftPremiumUntil?.timestampValue ?? null
    const writes: unknown[] = [
      { delete: docName(ctx, `betaTesters/${uid}`) },
      {
        transform: {
          document: docName(ctx, PROGRAM_DOC),
          fieldTransforms: [{ fieldPath: 'claims', increment: { integerValue: '-1' } }],
        },
      },
    ]
    if (sub && giftUntil && testerUntil && Date.parse(giftUntil) === Date.parse(testerUntil)) {
      writes.push({
        update: { name: docName(ctx, subPath), fields: { updatedAt: { timestampValue: new Date().toISOString() } } },
        // giftPremiumUntil en la máscara pero no en los campos → se borra.
        updateMask: { fieldPaths: ['giftPremiumUntil', 'updatedAt'] },
        currentDocument: typeof sub.updateTime === 'string' ? { updateTime: sub.updateTime } : { exists: true },
      })
    }
    const res = await fetch(`${docsBase(ctx)}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes }),
    })
    if (!res.ok) {
      console.warn('[beta] revoke failed', { status: res.status })
      continue
    }
    revoked += 1
    await recompute(uid, email).catch((error) => console.warn('[beta] plan recompute failed', error))
  }
  return { checked, revoked }
}
