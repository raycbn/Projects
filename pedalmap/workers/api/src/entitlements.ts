import type { Env } from './types'
import { json } from './types'
import type { FirebaseIdentity } from './firebaseAuth'
import { isAllowlistedPremiumEmail } from './premiumAllowlist'
import {
  claimFreeGpxExport,
  FREE_GPX_PER_WEEK,
  isoWeekKey,
  readSeatIndex,
  readSubscriptionCustomerId,
  readSubscriptionRecord,
  readUserEntitlements,
  revokePremiumUnlessProtected,
  upsertSubscriptionAndPlan,
  writeUserPlan,
} from './firestore'
import { listCustomerSubscriptions, findCustomerByFirebaseUid } from './stripe'
import {
  emailDocId,
  grantPremiumFromGrupetaSeat,
  packIsBillable,
} from './grupetaPack'
import { evaluatePlan, type EvaluatePlanInput } from './entitlementRules'

const FREE_MAX_SAVED = 5

export type EffectivePlanSource = 'allowlist' | 'grupeta_seat' | 'stripe_subscription' | 'cached_subscription' | 'gift_card' | 'play_subscription' | 'reverse_trial' | 'free'

export interface EffectivePlanResolution {
  plan: 'free' | 'premium'
  allowlisted: boolean
  grupetaSeat: boolean
  planSource: EffectivePlanSource
  stripeCustomerSearchSucceeded: boolean
  stripeCustomerFound: boolean
  stripeCustomerIdFormatValid: boolean | null
  stripeLookupSucceeded: boolean
  stripeLookupError: string | null
  cachedStatus: string | null
  cachedPlan: string | null
  cachedSoloStatus: string | null
  stripeStatuses: string[]
  /** S08: fin de Premium por tarjeta regalo (ISO), si hay. */
  giftPremiumUntil?: string | null
  /** S12: fin de la prueba inversa (ISO), solo si es lo que da Premium. */
  trialPremiumUntil?: string | null
}
export async function resolveEffectivePlan(
  env: Env,
  identity: FirebaseIdentity,
): Promise<EffectivePlanResolution> {
  const email = identity.email ?? null
  const allowlisted = isAllowlistedPremiumEmail(env, email)
  if (allowlisted) {
    await writeUserPlan(env, identity.uid, 'premium')
    return { plan: 'premium', allowlisted: true, grupetaSeat: false, planSource: 'allowlist', stripeCustomerSearchSucceeded: false, stripeCustomerFound: false, stripeCustomerIdFormatValid: null, stripeLookupSucceeded: false, stripeLookupError: null, cachedStatus: null, cachedPlan: null, cachedSoloStatus: null, stripeStatuses: [] }
  }

  const sub = await readSubscriptionRecord(env, identity.uid)
  let customerId = await readSubscriptionCustomerId(env, identity.uid)
  let stripeSubs: Array<{ status: string; product: 'solo' | 'grupeta'; id: string; hasTrialed: boolean }> = []
  let stripeLookupSucceeded = false
  let stripeLookupError: string | null = null
  let stripeCustomerSearchSucceeded = false
  if (!customerId) {
    try {
      customerId = await findCustomerByFirebaseUid(env, identity.uid)
      stripeCustomerSearchSucceeded = true
    } catch (error) {
      console.warn('[plan] stripe uid lookup failed', { errorName: error instanceof Error ? error.name : 'UnknownError' })
    }
  }
  if (customerId) {
    try {
      stripeSubs = await listCustomerSubscriptions(env, customerId)
      stripeLookupSucceeded = true
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : ''
      const httpMatch = errorMessage.match(/failed:\s*(\d{3})(?::([a-z0-9_-]+))?/i)
      const httpStatus = httpMatch?.[1]
      const safeErrorCode = httpMatch?.[2] && /^[a-z0-9_-]+$/i.test(httpMatch[2]) ? httpMatch[2] : null
      stripeLookupError = httpStatus ? ('http_' + httpStatus + (safeErrorCode ? '_' + safeErrorCode : '')) : (error instanceof Error ? error.name : 'UnknownError')
      console.warn('[plan] stripe fallback failed', { errorCode: stripeLookupError })
    }
  }

  const input: EvaluatePlanInput = {
    allowlisted: false,
    sub: sub ?? null,
    customerId,
    stripeSubs,
    stripeLookupSucceeded,
    stripeLookupError,
    email,
    emailVerified: identity.emailVerified,
    hasGrupetaSeat: false,
    annualTrialUsed: sub?.annualTrialUsed,
  }

  const evaluated = evaluatePlan(input)

  if (evaluated.shouldUpsert) {
    await upsertSubscriptionAndPlan(env, {
      uid: identity.uid,
      plan: evaluated.plan,
      status: evaluated.status,
      stripeCustomerId: customerId,
      clearStripeCustomerId: evaluated.clearStripeCustomerId,
      stripeSubscriptionId: evaluated.stripeSubscriptionId,
      product: evaluated.product,
      soloSubscriptionId: evaluated.soloSubscriptionId,
      soloStatus: evaluated.soloStatus,
      grupetaSubscriptionId: evaluated.grupetaSubscriptionId,
      grupetaStatus: evaluated.grupetaStatus,
      annualTrialUsed: evaluated.annualTrialUsed,
    })
  }

  if (evaluated.shouldWritePlan) {
    await writeUserPlan(env, identity.uid, evaluated.plan)
  }

  // Seat grant requires verified email (blocks unverified register-to-steal).
  let grupetaSeat = false
  if (identity.email && identity.emailVerified) {
    try {
      grupetaSeat = await grantPremiumFromGrupetaSeat(env, identity)
    } catch (error) {
      console.warn('[plan] grupeta seat failed', { errorName: error instanceof Error ? error.name : 'UnknownError' })
    }
    if (grupetaSeat) return { plan: 'premium', allowlisted: false, grupetaSeat: true, planSource: 'grupeta_seat', stripeCustomerSearchSucceeded, stripeCustomerFound: Boolean(customerId), stripeCustomerIdFormatValid: customerId ? /^cus_[A-Za-z0-9]+$/.test(customerId) : null, stripeLookupSucceeded, stripeLookupError, cachedStatus: sub?.status ?? null, cachedPlan: sub?.plan ?? null, cachedSoloStatus: sub?.soloStatus ?? null, stripeStatuses: stripeSubs.map((item) => item.status) }
  } else if (identity.email && !identity.emailVerified) {
    const idx = await readSeatIndex(env, await emailDocId(identity.email))
    if (idx && packIsBillable(idx.status)) {
      console.info('[plan] seat pending email verification')
    }
  }

  const hasPayingStripeSubscription = stripeSubs.some((item) =>
    item.status === 'active' || item.status === 'trialing' || item.status === 'past_due',
  )
  const planSource: EffectivePlanSource = evaluated.plan === 'free'
    ? 'free'
    : evaluated.playPremium
      ? 'play_subscription'
      : evaluated.giftPremium
      ? 'gift_card'
      : evaluated.trialPremium
      ? 'reverse_trial'
      : stripeLookupSucceeded && hasPayingStripeSubscription
      ? 'stripe_subscription'
      : 'cached_subscription'
  const sourceDetails = {
    planSource,
    stripeCustomerSearchSucceeded,
    stripeCustomerFound: Boolean(customerId),
    stripeCustomerIdFormatValid: customerId ? /^cus_[A-Za-z0-9]+$/.test(customerId) : null,
    stripeLookupSucceeded,
    cachedStatus: sub?.status ?? null,
    cachedPlan: sub?.plan ?? null,
    cachedSoloStatus: sub?.soloStatus ?? null,
    stripeStatuses: stripeSubs.map((item) => item.status),
    stripeLookupError,
    giftPremiumUntil: sub?.giftPremiumUntil ?? null,
    trialPremiumUntil: evaluated.trialPremium ? (sub?.trialPremiumUntil ?? null) : null,
  }

  // Reconcile downgrade: Firestore said premium but no paying source.
  const current = await readUserEntitlements(env, identity.uid)
  if (current?.plan === 'premium') {
    await revokePremiumUnlessProtected(env, identity.uid, {
      email,
    })
    const after = await readUserEntitlements(env, identity.uid)
    const resolvedPlan = after?.plan === 'premium' ? 'premium' : 'free'
    return {
      plan: resolvedPlan,
      allowlisted: false,
      grupetaSeat: false,
      ...sourceDetails,
      ...(resolvedPlan === 'free' ? { planSource: 'free' as const } : {}),
    }
  }

  return { plan: evaluated.plan, allowlisted: false, grupetaSeat, ...sourceDetails }
}

export async function handleSyncPlan(
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  const email = identity.email ?? null
  const resolution = await resolveEffectivePlan(env, identity)
  const { plan, allowlisted, grupetaSeat } = resolution
  const current = await readUserEntitlements(env, identity.uid)

  const week = isoWeekKey()
  const used =
    current?.freeGpxWeekKey === week ? (current.freeGpxUsedThisWeek ?? 0) : 0
  const freeGpxRemaining =
    plan === 'premium' ? null : Math.max(0, FREE_GPX_PER_WEEK - used)

  return json({
    ok: true,
    uid: identity.uid,
    email,
    plan,
    allowlisted,
    grupetaSeat,
    planSource: resolution.planSource,
    stripeCustomerSearchSucceeded: resolution.stripeCustomerSearchSucceeded,
    stripeCustomerFound: resolution.stripeCustomerFound,
    stripeCustomerIdFormatValid: resolution.stripeCustomerIdFormatValid,
    stripeLookupSucceeded: resolution.stripeLookupSucceeded,
    stripeLookupError: resolution.stripeLookupError,
    cachedStatus: resolution.cachedStatus,
    cachedPlan: resolution.cachedPlan,
    cachedSoloStatus: resolution.cachedSoloStatus,
    stripeStatuses: resolution.stripeStatuses,
    premiumUntil: resolution.giftPremiumUntil ?? resolution.trialPremiumUntil ?? null,
    trialUntil: resolution.trialPremiumUntil ?? null,
    emailVerified: identity.emailVerified,
    gpxExport: plan === 'premium' || (freeGpxRemaining ?? 0) > 0,
    freeGpxRemaining,
    maxRoutesSaved: plan === 'premium' ? null : FREE_MAX_SAVED,
    routesSaved: current?.routesSaved ?? 0,
  })
}

export async function handleEntitlements(
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  const email = identity.email ?? null
  const resolution = await resolveEffectivePlan(env, identity)
  const { plan, allowlisted, grupetaSeat } = resolution
  const current = await readUserEntitlements(env, identity.uid)

  const week = isoWeekKey()
  const used =
    current?.freeGpxWeekKey === week ? (current.freeGpxUsedThisWeek ?? 0) : 0
  const freeGpxRemaining =
    plan === 'premium' ? null : Math.max(0, FREE_GPX_PER_WEEK - used)

  return json({
    ok: true,
    uid: identity.uid,
    email,
    plan,
    allowlisted,
    grupetaSeat,
    planSource: resolution.planSource,
    stripeCustomerSearchSucceeded: resolution.stripeCustomerSearchSucceeded,
    stripeCustomerFound: resolution.stripeCustomerFound,
    stripeCustomerIdFormatValid: resolution.stripeCustomerIdFormatValid,
    stripeLookupSucceeded: resolution.stripeLookupSucceeded,
    stripeLookupError: resolution.stripeLookupError,
    cachedStatus: resolution.cachedStatus,
    cachedPlan: resolution.cachedPlan,
    cachedSoloStatus: resolution.cachedSoloStatus,
    stripeStatuses: resolution.stripeStatuses,
    premiumUntil: resolution.giftPremiumUntil ?? resolution.trialPremiumUntil ?? null,
    trialUntil: resolution.trialPremiumUntil ?? null,
    emailVerified: identity.emailVerified,
    gpxExport: plan === 'premium' || (freeGpxRemaining ?? 0) > 0,
    freeGpxRemaining,
    maxRoutesSaved: plan === 'premium' ? null : FREE_MAX_SAVED,
    routesSaved: current?.routesSaved ?? 0,
    canSaveRoute:
      plan === 'premium' || (current?.routesSaved ?? 0) < FREE_MAX_SAVED,
  })
}

export async function handleClaimGpx(
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  // Anonymous guests are allowed a server-enforced Free GPX trial too.
  // The router enforces the monthly pseudonymous-IP identity gate before this handler.
  try {
    const result = await claimFreeGpxExport(env, identity.uid)
    if (!result.allowed) {
      return json(
        {
          ok: false,
          allowed: false,
          plan: result.plan,
          remaining: result.remaining,
          code: result.reason || 'gpx_week_limit',
          error: 'Tu GPX Free de esta semana ya está usado. Premium = ilimitado.',
        },
        403,
      )
    }
    return json({
      ok: true,
      allowed: true,
      plan: result.plan,
      remaining: result.remaining === Number.POSITIVE_INFINITY ? null : result.remaining,
    })
  } catch (error) {
    console.error('[claim-gpx] quota operation failed', { errorName: error instanceof Error ? error.name : 'UnknownError' })
    return json(
      { error: 'No se pudo verificar ni registrar la cuota GPX.', code: 'quota_unavailable' },
      503,
    )
  }
}
