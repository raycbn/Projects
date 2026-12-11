export type Plan = 'free' | 'premium'
export type CheckoutProduct = 'solo' | 'grupeta'

export interface SubRecord {
  status?: string
  plan?: string
  product?: string
  soloSubscriptionId?: string
  soloStatus?: string
  grupetaSubscriptionId?: string
  grupetaStatus?: string
  annualTrialUsed?: boolean
  /** S08: fin de Premium por tarjeta regalo (ISO). */
  giftPremiumUntil?: string
  /** Fin del periodo pagado de la suscripción de Google Play (ISO). */
  playPremiumUntil?: string
  /** S12: fin de la prueba inversa de Premium al registrarse (ISO). */
  trialPremiumUntil?: string
}

export interface StripeSubSummary {
  status: string
  product: CheckoutProduct
  id: string
  hasTrialed: boolean
}

export interface EvaluatePlanInput {
  allowlisted: boolean
  sub: SubRecord | null
  customerId?: string
  stripeSubs: StripeSubSummary[]
  /** True only when Stripe's full subscription listing completed successfully. */
  stripeLookupSucceeded?: boolean
  /** A definitive missing customer in the configured Stripe account invalidates cached paid status. */
  stripeLookupError?: string | null
  email?: string | null
  emailVerified: boolean
  hasGrupetaSeat: boolean
  annualTrialUsed?: boolean
  /** Reloj inyectable para tests (ms). */
  nowMs?: number
}

export interface EvaluatePlanResult {
  plan: Plan
  status: string
  product: CheckoutProduct
  shouldWritePlan: boolean
  shouldUpsert: boolean
  stripeSubscriptionId?: string
  soloSubscriptionId?: string
  soloStatus?: string
  grupetaSubscriptionId?: string
  grupetaStatus?: string
  annualTrialUsed: boolean
  /** Clear a Stripe customer ID after Stripe definitively reports that it does not exist. */
  clearStripeCustomerId?: boolean
  /** True when Premium comes only from a redeemed gift card (no paying subscription). */
  giftPremium?: boolean
  /** True when Premium comes from a Google Play subscription (no Stripe subscription). */
  playPremium?: boolean
  /** True when Premium comes only from the sign-up reverse trial (S12). */
  trialPremium?: boolean
}

function isPayingStatus(status?: string): boolean {
  return status === 'active' || status === 'trialing' || status === 'past_due'
}

function giftActive(until: string | undefined, nowMs: number): boolean {
  if (!until) return false
  const ms = Date.parse(until)
  return Number.isFinite(ms) && ms > nowMs
}

/**
 * Plan efectivo: suscripción de Stripe (o allowlist) y, encima, la tarjeta regalo (S08).
 * Un regalo vigente nunca baja a nadie: solo convierte un «free» en «premium» hasta su fecha fin.
 */
export function evaluatePlan(input: EvaluatePlanInput): EvaluatePlanResult {
  const base = evaluateSubscriptionPlan(input)
  if (base.plan === 'premium') return base
  const nowMs = input.nowMs ?? Date.now()
  const play = giftActive(input.sub?.playPremiumUntil, nowMs)
  const gift = giftActive(input.sub?.giftPremiumUntil, nowMs)
  const trial = giftActive(input.sub?.trialPremiumUntil, nowMs)
  if (!play && !gift && !trial) return base
  return {
    ...base,
    plan: 'premium',
    shouldWritePlan: true,
    shouldUpsert: base.shouldUpsert,
    ...(play ? { playPremium: true } : gift ? { giftPremium: true } : { trialPremium: true }),
  }
}

function evaluateSubscriptionPlan(input: EvaluatePlanInput): EvaluatePlanResult {
  if (input.allowlisted) {
    return {
      plan: 'premium',
      status: 'active',
      product: 'solo',
      shouldWritePlan: true,
      shouldUpsert: false,
      stripeSubscriptionId: undefined,
      annualTrialUsed: input.annualTrialUsed ?? false,
    }
  }

  const sub = input.sub

  // A successful Stripe listing is authoritative over cached Firestore statuses.
  // Keep cached status only for transient lookup failures; resource_missing is a
  // definitive absence from the configured Stripe account, not a transient outage.
  const stripeCustomerDefinitelyMissing = input.stripeLookupError === 'http_400_resource_missing'
  if (input.customerId && (input.stripeLookupSucceeded || stripeCustomerDefinitelyMissing)) {
    const selectSide = (product: CheckoutProduct): StripeSubSummary | undefined => {
      const matching = input.stripeSubs.filter((item) => item.product === product)
      return matching.find((item) => isPayingStatus(item.status)) ?? matching[0]
    }
    const stripeSolo = selectSide('solo')
    const stripeGrupeta = selectSide('grupeta')
    const nextSoloId = stripeSolo?.id ?? sub?.soloSubscriptionId
    const nextSoloStatus = stripeSolo?.status ??
      (sub?.soloStatus || sub?.soloSubscriptionId ? 'canceled' : undefined)
    const nextGrupetaId = stripeGrupeta?.id ?? sub?.grupetaSubscriptionId
    const nextGrupetaStatus = stripeGrupeta?.status ??
      (sub?.grupetaStatus || sub?.grupetaSubscriptionId ? 'canceled' : undefined)
    const soloPay = isPayingStatus(nextSoloStatus)
    const grupetaPay = isPayingStatus(nextGrupetaStatus)
    const plan: Plan = soloPay || grupetaPay ? 'premium' : 'free'
    const product: CheckoutProduct = grupetaPay
      ? 'grupeta'
      : soloPay
        ? 'solo'
        : stripeGrupeta
          ? 'grupeta'
          : sub?.product === 'grupeta' && !stripeSolo
            ? 'grupeta'
            : 'solo'
    const status = grupetaPay
      ? nextGrupetaStatus!
      : soloPay
        ? nextSoloStatus!
        : (product === 'grupeta' ? nextGrupetaStatus : nextSoloStatus) || 'canceled'
    const annualTrialUsed = Boolean(
      input.annualTrialUsed || sub?.annualTrialUsed || input.stripeSubs.some((item) => item.hasTrialed),
    )
    const shouldUpsert = sub
      ? sub.plan !== plan ||
        sub.status !== status ||
        sub.product !== product ||
        sub.soloSubscriptionId !== nextSoloId ||
        sub.soloStatus !== nextSoloStatus ||
        sub.grupetaSubscriptionId !== nextGrupetaId ||
        sub.grupetaStatus !== nextGrupetaStatus ||
        Boolean(sub.annualTrialUsed) !== annualTrialUsed
      : input.stripeSubs.length > 0

    return {
      plan,
      status,
      product,
      shouldWritePlan: sub?.plan !== plan,
      shouldUpsert,
      stripeSubscriptionId: product === 'grupeta' ? nextGrupetaId : nextSoloId,
      soloSubscriptionId: nextSoloId,
      soloStatus: nextSoloStatus,
      grupetaSubscriptionId: nextGrupetaId,
      grupetaStatus: nextGrupetaStatus,
      annualTrialUsed,
      clearStripeCustomerId: stripeCustomerDefinitelyMissing,
    }
  }

  const soloPay = isPayingStatus(sub?.soloStatus)
  const grupetaPay = isPayingStatus(sub?.grupetaStatus)
  const legacyPay = isPayingStatus(sub?.status) && !sub?.soloStatus && !sub?.grupetaStatus

  if (soloPay || grupetaPay || legacyPay) {
    const product: CheckoutProduct = grupetaPay ? 'grupeta' : 'solo'
    const status = sub?.status || (grupetaPay ? sub?.grupetaStatus ?? 'active' : sub?.soloStatus ?? 'active')
    return {
      plan: 'premium',
      status,
      product,
      shouldWritePlan: sub?.plan !== 'premium',
      shouldUpsert: false,
      stripeSubscriptionId: sub?.soloStatus ? sub?.soloSubscriptionId : sub?.grupetaSubscriptionId,
      soloSubscriptionId: sub?.soloSubscriptionId,
      soloStatus: sub?.soloStatus,
      grupetaSubscriptionId: sub?.grupetaSubscriptionId,
      grupetaStatus: sub?.grupetaStatus,
      annualTrialUsed: input.annualTrialUsed ?? false,
    }
  }

  if (input.customerId && input.stripeSubs.length > 0) {
    const stripePaying = input.stripeSubs.filter((s) => isPayingStatus(s.status))
    if (stripePaying.length > 0) {
      const stripeSub = stripePaying[0]
      const product: CheckoutProduct = stripeSub.product === 'grupeta' ? 'grupeta' : 'solo'
      const nextSoloId = product === 'solo' ? stripeSub.id : sub?.soloSubscriptionId
      const nextSoloStatus = product === 'solo' ? stripeSub.status : sub?.soloStatus
      const nextGrupetaId = product === 'grupeta' ? stripeSub.id : sub?.grupetaSubscriptionId
      const nextGrupetaStatus = product === 'grupeta' ? stripeSub.status : sub?.grupetaStatus
      return {
        plan: 'premium',
        status: stripeSub.status,
        product,
        shouldWritePlan: true,
        shouldUpsert: true,
        stripeSubscriptionId: stripeSub.id,
        soloSubscriptionId: nextSoloId,
        soloStatus: nextSoloStatus,
        grupetaSubscriptionId: nextGrupetaId,
        grupetaStatus: nextGrupetaStatus,
        annualTrialUsed: Boolean(stripeSub.hasTrialed || input.annualTrialUsed),
      }
    }
  }

  return {
    plan: 'free',
    status: 'canceled',
    product: 'solo',
    shouldWritePlan: true,
    shouldUpsert: false,
    stripeSubscriptionId: undefined,
    annualTrialUsed: input.annualTrialUsed ?? false,
  }
}
