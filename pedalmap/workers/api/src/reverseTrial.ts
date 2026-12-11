import type { Env } from './types'
import { adminGetDocument, writeUserPlan } from './firestore'
import { adminCtx, docName, docsBase } from './giftCards'
import { recordBusinessEvent } from './businessEvents'

/**
 * S12 · Prueba inversa: al crear la cuenta, 14 días de Premium sin tarjeta.
 *
 * - Solo con `REVERSE_TRIAL_ENABLED="true"` (apagado por defecto).
 * - Una vez por cuenta: `reverseTrials/{uid}` es create-only y solo lo escribe el Worker.
 * - El fin va en `subscriptions/{uid}.trialPremiumUntil`; el plan efectivo lo respeta
 *   igual que el regalo, y al caducar la cuenta vuelve a Free sin cargos ni Stripe.
 * - Nunca acorta otro Premium: solo convierte un «free» en «premium» hasta esa fecha.
 */
export const REVERSE_TRIAL_DAYS = 14

export type ReverseTrialResult =
  | { started: true; premiumUntil: string }
  | { started: false; reason: 'disabled' | 'already_started' | 'not_configured' | 'busy' }

export function isReverseTrialEnabled(env: Pick<Env, 'REVERSE_TRIAL_ENABLED'>): boolean {
  return env.REVERSE_TRIAL_ENABLED === 'true'
}

export function reverseTrialUntil(nowMs: number, days = REVERSE_TRIAL_DAYS): string {
  return new Date(nowMs + days * 86_400_000).toISOString()
}

export async function startReverseTrial(env: Env, uid: string, nowMs = Date.now()): Promise<ReverseTrialResult> {
  if (!isReverseTrialEnabled(env)) return { started: false, reason: 'disabled' }
  const ctx = await adminCtx(env)
  if (!ctx) return { started: false, reason: 'not_configured' }
  const trialPath = `reverseTrials/${uid}`
  const subPath = `subscriptions/${uid}`
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (await adminGetDocument(ctx.projectId, ctx.token, trialPath)) {
      return { started: false, reason: 'already_started' }
    }
    const sub = await adminGetDocument(ctx.projectId, ctx.token, subPath)
    const premiumUntil = reverseTrialUntil(nowMs)
    const nowIso = new Date(nowMs).toISOString()
    const res = await fetch(`${docsBase(ctx)}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName(ctx, trialPath),
              fields: {
                uid: { stringValue: uid },
                startedAt: { timestampValue: nowIso },
                premiumUntil: { timestampValue: premiumUntil },
              },
            },
            currentDocument: { exists: false },
          },
          {
            update: {
              name: docName(ctx, subPath),
              fields: {
                userId: { stringValue: uid },
                trialPremiumUntil: { timestampValue: premiumUntil },
                updatedAt: { timestampValue: nowIso },
              },
            },
            updateMask: { fieldPaths: ['userId', 'trialPremiumUntil', 'updatedAt'] },
            currentDocument:
              typeof sub?.updateTime === 'string' ? { updateTime: sub.updateTime } : { exists: false },
          },
        ],
      }),
    })
    if (res.ok) {
      await writeUserPlan(env, uid, 'premium')
      await recordBusinessEvent(env, {
        id: `app_reverse_trial_${uid}`,
        type: 'reverse_trial_started',
        source: 'app',
        uid,
        product: 'solo',
      })
      return { started: true, premiumUntil }
    }
    await res.text().catch(() => '')
    if (res.status !== 409 && res.status !== 412 && res.status !== 400) {
      throw new Error(`reverse trial commit failed: ${res.status}`)
    }
    // Otro proceso tocó la suscripción o ya empezó la prueba: se vuelve a leer.
  }
  return { started: false, reason: 'busy' }
}

