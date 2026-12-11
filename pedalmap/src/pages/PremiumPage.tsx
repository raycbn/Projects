import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { GiftRedeemCard } from '@/components/gift/GiftRedeemCard'
import { formatPremiumUntil } from '@/services/GiftService'
import { authHref } from '@/lib/publicAccess'
import { SignupCta } from '@/components/auth/SignupCta'
import { Button } from '@/components/ui/Button'
import { track } from '@/lib/analytics'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useAuth } from '@/app/AuthContext'
import { stripeService } from '@/services/StripeService'
import { canPurchaseInApp } from '@/lib/storePolicy'
import { PlayPremiumPurchase } from '@/components/premium/PlayPremiumPurchase'
import { isPlayBillingAvailable, PLAY_GRUPETA_PRODUCT_ID } from '@/services/PlayBillingService'
import { grupetaService, type GrupetaPackView } from '@/services/GrupetaService'
import { fetchServerEntitlements, syncServerPlan } from '@/lib/planSync'
import {
  ANNUAL_TRIAL_DAYS,
  GRUPETA_MEMBER_SEATS,
  GRUPETA_SEAT_LIMIT,
} from '@/domain/types'
import { GRUPETA_ANNUAL_SAVINGS, SOLO_ANNUAL_SAVINGS } from '@/lib/paywallValue'
import { useT } from '@/i18n/i18n'
import { formatEur } from '@/lib/money'
import { PRICES_CENTS } from '@/lib/paywallValue'
import { ownsPaidPremium, reverseTrialDaysLeft } from '@/lib/reverseTrial'

export function PremiumPage() {
  const { t } = useT()
  usePageMeta({
    title: 'PedalMap Premium',
    description: t('premium.metaDesc', { days: ANNUAL_TRIAL_DAYS, year: formatEur(PRICES_CENTS.soloYear), month: formatEur(PRICES_CENTS.soloMonth), pct: SOLO_ANNUAL_SAVINGS }),
    path: '/premium',
  })

  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const signedIn = Boolean(user && !user.isAnonymous)
  const purchasesEnabled = canPurchaseInApp()
  const [params] = useSearchParams()
  const location = useLocation()
  const giftCodeParam = params.get('codigo') ?? ''
  const [busy, setBusy] = useState(false)
  const [syncingPlan, setSyncingPlan] = useState(false)
  const [message, setMessage] = useState<string | null>(() => {
    if (params.get('checkout') === 'success') {
      if (params.get('pack') === 'grupeta') {
        return params.get('trial') === '1'
          ? t('premium.packReadyTrial', { days: ANNUAL_TRIAL_DAYS, n: GRUPETA_MEMBER_SEATS })
          : t('premium.packReady', { n: GRUPETA_MEMBER_SEATS })
      }
      return params.get('trial') === '1'
        ? t('premium.checkoutTrial', { days: ANNUAL_TRIAL_DAYS })
        : t('premium.checkoutDone')
    }
    if (params.get('checkout') === 'cancel') return t('premium.checkoutCancelled')
    return null
  })
  const [pack, setPack] = useState<GrupetaPackView | null>(null)
  const [seatDrafts, setSeatDrafts] = useState<string[]>(['', '', ''])
  const [seatsBusy, setSeatsBusy] = useState(false)
  const stripeReady = stripeService.isConfigured()
  const isPremium = profile?.plan === 'premium'
  // S12: con la prueba inversa la cuenta es Premium, pero se puede contratar ya.
  const [trialUntil, setTrialUntil] = useState<string | null>(null)
  const trialDaysLeft = reverseTrialDaysLeft(trialUntil)
  const ownsPremium = ownsPaidPremium(isPremium, trialUntil)
  const startedWithTrial = params.get('trial') === '1'
  const wantsGrupeta = params.get('pack') === 'grupeta' || params.get('grupeta') === '1'

  const packBillable = Boolean(pack?.billable)
  const isPackOwner = pack?.viewerRole === 'owner' && packBillable
  const isPackMember = pack?.viewerRole === 'member' && packBillable
  const canBuyPack = !ownsPremium && !packBillable
  const canBuySolo = !ownsPremium

  useEffect(() => {
    if (window.location.hash !== '#grupeta') return
    const el = document.getElementById('grupeta')
    if (el) {
      window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    }
  }, [pack, wantsGrupeta])

  const memberEmailsFromPack = useMemo(
    () =>
      (pack?.seats || [])
        .filter((s) => s.role === 'member' && s.email)
        .map((s) => s.email as string),
    [pack],
  )

  useEffect(() => {
    if (memberEmailsFromPack.length === 0) return
    setSeatDrafts((prev) => {
      const next = ['', '', '']
      memberEmailsFromPack.slice(0, GRUPETA_MEMBER_SEATS).forEach((e, i) => {
        next[i] = e
      })
      // Keep typing if user already started editing empty form
      if (prev.some((p) => p.trim()) && memberEmailsFromPack.length === 0) return prev
      return next
    })
  }, [memberEmailsFromPack])

  async function reloadPack() {
    if (!user || user.isAnonymous || !grupetaService.isConfigured()) {
      setPack(null)
      return
    }
    try {
      const res = await grupetaService.getPack()
      setPack(res.pack)
    } catch (error) {
      console.warn('[grupeta] pack', error)
    }
  }

  useEffect(() => {
    if (!signedIn || !isPremium) {
      setTrialUntil(null)
      return
    }
    let cancelled = false
    void fetchServerEntitlements().then((ent) => {
      if (!cancelled) setTrialUntil(ent?.trialUntil ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [signedIn, isPremium, user?.uid])

  useEffect(() => {
    void reloadPack()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, isPremium])

  // After Stripe success, poll Worker entitlements until plan flips (webhook lag).
  useEffect(() => {
    if (params.get('checkout') !== 'success') return
    if (!user || user.isAnonymous) return
    let cancelled = false
    let tries = 0
    setSyncingPlan(true)
    const tick = async () => {
      tries += 1
      await syncServerPlan().catch(() => null)
      const ent = await fetchServerEntitlements()
      const packRes = await grupetaService.getPack().catch(() => null)
      if (packRes?.pack) setPack(packRes.pack)
      if (cancelled) return
      const grupetaCheckout = params.get('pack') === 'grupeta'
      const packReady =
        !grupetaCheckout ||
        (packRes?.pack?.viewerRole === 'owner' && packRes.pack.billable)
      if (ent?.plan === 'premium' && packReady) {
        setMessage(
          grupetaCheckout
            ? t('premium.packActive', { n: GRUPETA_MEMBER_SEATS })
            : startedWithTrial
              ? t('premium.trialActive', { days: ANNUAL_TRIAL_DAYS })
              : t('premium.activated'),
        )
        setSyncingPlan(false)
        track('premium_activated', {
          source: 'checkout_poll',
          trial: startedWithTrial,
          pack: grupetaCheckout ? 'grupeta' : 'solo',
        })
        if (grupetaCheckout) {
          window.setTimeout(() => {
            document.getElementById('grupeta')?.scrollIntoView({ behavior: 'smooth' })
          }, 100)
        }
        return
      }
      if (tries >= 12) {
        setMessage(
          t('premium.checkoutSlow'),
        )
        setSyncingPlan(false)
        return
      }
      window.setTimeout(() => {
        void tick()
      }, 2500)
    }
    void tick()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, user, startedWithTrial])

  useEffect(() => {
    if (location.hash !== '#canjear') return
    const id = window.setTimeout(() => {
      document.getElementById('canjear')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }, 50)
    return () => window.clearTimeout(id)
  }, [location.hash])

  async function startCheckout(interval: 'month' | 'year', product: 'solo' | 'grupeta' = 'solo') {
    if (!user || user.isAnonymous) {
      // S04 · /premium se ve sin cuenta; contratar pasa por el registro y vuelve aquí.
      track('premium_clicked', { source: 'premium_page_signed_out', product, interval })
      navigate(authHref('register', '/premium'))
      return
    }
    if (product === 'grupeta' && !canBuyPack) {
      setMessage(
        isPackOwner || isPackMember || isPremium
          ? t('premium.alreadyHave')
          : t('premium.packUnavailableNow'),
      )
      return
    }
    if (product === 'solo' && !canBuySolo) {
      setMessage(t('premium.alreadyPremium'))
      return
    }
    if (!stripeReady) {
      track('premium_clicked', { source: 'premium_page_preview', product })
      setMessage(
        t('premium.noWorker'),
      )
      return
    }
    setBusy(true)
    try {
      const { url } = await stripeService.startCheckout(interval, product)
      window.location.assign(url)
    } catch (error) {
      console.error('[stripe]', error)
      const msg =
        error instanceof Error
          ? error.message
          : t('premium.checkoutError')
      setMessage(msg)
      if (msg.toLowerCase().includes('portal') || msg.toLowerCase().includes('suscripción')) {
        // Offer portal path when already subscribed.
      }
    } finally {
      setBusy(false)
    }
  }

  async function openPortal() {
    if (!stripeReady) {
      setMessage(t('premium.portalLater'))
      return
    }
    setBusy(true)
    try {
      const { url } = await stripeService.openCustomerPortal()
      window.location.assign(url)
    } catch (error) {
      console.error('[stripe portal]', error)
      setMessage(
        error instanceof Error
          ? error.message
          : t('premium.noStripeSub'),
      )
    } finally {
      setBusy(false)
    }
  }

  async function saveSeats() {
    if (!user || user.isAnonymous) return
    setSeatsBusy(true)
    setMessage(null)
    try {
      const emails = seatDrafts.map((e) => e.trim()).filter(Boolean)
      const res = await grupetaService.setMemberEmails(emails)
      setPack(res.pack)
      const pending = res.pendingSignup?.length
        ? ` ${t('premium.pendingSignup', { emails: res.pendingSignup.join(', ') })}`
        : ''
      const granted = res.grantedNow?.length
        ? ` ${t('premium.grantedNow', { emails: res.grantedNow.join(', ') })}`
        : ''
      setMessage(`${t('premium.seatsSaved')}${granted}${pending}`)
      await syncServerPlan().catch(() => null)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('premium.seatsError'))
    } finally {
      setSeatsBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-24">
      <p className="label-caps text-[var(--color-trail)]">Premium</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">
        PedalMap Premium
      </h1>
      <p className="mt-3 max-w-xl text-[var(--color-stone)] leading-relaxed">
        {t('premium.intro')}
        {t('premium.annualTrial', { days: ANNUAL_TRIAL_DAYS })}
      </p>
      {!signedIn ? (
        <SignupCta
          className="mt-5 max-w-xl"
          source="premium"
          action={t('premium.signupAction')}
          returnPath="/premium"
        />
      ) : null}

      {isPremium && trialDaysLeft > 0 && trialUntil ? (
        <p
          className="mt-4 rounded-2xl bg-[var(--color-mist)] px-4 py-3 text-sm font-medium text-[var(--color-forest)]"
          data-testid="reverse-trial-notice"
        >
          {t('premium.reverseTrial', { days: trialDaysLeft, date: formatPremiumUntil(trialUntil) })}
        </p>
      ) : isPremium ? (
        <p className="mt-4 text-sm font-medium text-[var(--color-forest)]">
          {t('premium.yourAccount')}{profile?.email ? ` (${profile.email})` : ''}.
        </p>
      ) : null}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-[1.75rem] bg-[color-mix(in_oklab,var(--color-mist)_55%,white)] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-stone)]">
            Free
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[var(--color-forest)]/90">
            <li>{t('premium.free1')}</li>
            <li>{t('premium.free2')}</li>
            <li>{t('premium.free3')}</li>
            <li>{t('premium.free4')}</li>
            <li>{t('premium.free5')}</li>
          </ul>
        </div>

        <div className="rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            {t('premium.solo')}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/85">
            <li>{t('premium.p1')}</li>
            <li>{t('premium.p2')}</li>
            <li>{t('premium.p3')}</li>
            <li>{t('premium.p4')}</li>
            <li>{t('premium.p5')}</li>
            <li>
              <Link to="/fuel" className="underline decoration-white/30 underline-offset-2 hover:decoration-white">
                {t('premium.fuelIncluded')}
              </Link>
              {t('premium.fuelRest')}
            </li>
          </ul>
          {purchasesEnabled ? (
            <>
          <p className="mt-5 text-sm text-white/65">
            {t('premium.trialThen', { days: ANNUAL_TRIAL_DAYS, price: formatEur(PRICES_CENTS.soloYear) })}{' '}
            <span
              className="ml-1 inline-block rounded-full bg-[var(--color-signal)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-panel)]"
              data-testid="solo-annual-savings"
            >
              {t('premium.save', { pct: SOLO_ANNUAL_SAVINGS })}
            </span>
          </p>
          <p className="mt-1 text-xs text-white/45">{t('premium.orMonthly', { price: formatEur(PRICES_CENTS.soloMonth) })}</p>
          <div className="mt-4 space-y-2">
            <Button
              className="w-full"
              disabled={busy || !canBuySolo}
              onClick={() => void startCheckout('year', 'solo')}
            >
              {t('premium.tryAnnual', { days: ANNUAL_TRIAL_DAYS })}
            </Button>
            <Button
              variant="ghost"
              className="w-full !border-white/30 !text-white"
              disabled={busy || !canBuySolo}
              onClick={() => void startCheckout('month', 'solo')}
            >
              {t('premium.monthly', { price: formatEur(PRICES_CENTS.soloMonth) })}
            </Button>
            {ownsPremium && (
              <Button
                variant="ghost"
                className="w-full !border-white/30 !text-white"
                disabled={busy}
                onClick={() => void openPortal()}
              >
                {t('profile.manageSub')}
              </Button>
            )}
          </div>
            </>
          ) : isPlayBillingAvailable() ? (
            <PlayPremiumPurchase signedIn={signedIn} isPremium={ownsPremium} onMessage={setMessage} />
          ) : (
            <p className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85" data-testid="native-purchase-notice">
              {t('store.premiumUnavailable')}
            </p>
          )}
        </div>
      </div>

      {(message || syncingPlan) && (
        <p className="mt-6 rounded-2xl bg-[var(--color-mist)] px-4 py-3 text-sm text-[var(--color-forest)]">
          {syncingPlan && params.get('pack') !== 'grupeta'
            ? t('premium.activating')
            : message}
        </p>
      )}

      <section
        id="grupeta"
        className={`mt-10 rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white ${
          wantsGrupeta ? 'ring-2 ring-[var(--color-signal)]' : ''
        }`}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
          {t('profile.grupeta')}
        </p>
        <ul className="mt-4 space-y-2 text-sm text-white/85">
          <li>{t('premium.g1', { total: GRUPETA_SEAT_LIMIT, n: GRUPETA_MEMBER_SEATS })}</li>
          <li>{t('premium.g2')}</li>
          <li>{t('premium.g3')}</li>
          <li>{t('premium.g4', { total: GRUPETA_SEAT_LIMIT })}</li>
          <li>{t('premium.g5')}</li>
          <li>{t('premium.madeInSpain')}</li>
        </ul>
        {purchasesEnabled ? (
          <>
        <p className="mt-5 text-sm text-white/65">
          {t('premium.trialThen', { days: ANNUAL_TRIAL_DAYS, price: formatEur(PRICES_CENTS.grupetaYear) })}{' '}
          <span
            className="ml-1 inline-block rounded-full bg-[var(--color-signal)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-panel)]"
            data-testid="grupeta-annual-savings"
          >
            {t('premium.save', { pct: GRUPETA_ANNUAL_SAVINGS })}
          </span>
        </p>
        <p className="mt-1 text-xs text-white/45">
          {t('premium.orMonthly', { price: formatEur(PRICES_CENTS.grupetaMonth) })}
        </p>
          </>
        ) : null}

        {!isPackOwner && !isPackMember ? (
          !purchasesEnabled ? (
            isPlayBillingAvailable() ? (
              <PlayPremiumPurchase
                signedIn={signedIn}
                isPremium={ownsPremium}
                onMessage={setMessage}
                productId={PLAY_GRUPETA_PRODUCT_ID}
                label="Pack"
                onActivated={() => void grupetaService.getPack().then((r) => setPack(r.pack)).catch(() => null)}
              />
            ) : (
              <p className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">{t('premium.packNotInApp')}</p>
            )
          ) : (
          <div className="mt-4 space-y-2">
            <Button
              className="w-full"
              disabled={busy || !canBuyPack}
              onClick={() => void startCheckout('year', 'grupeta')}
            >
              {t('premium.tryPackAnnual', { days: ANNUAL_TRIAL_DAYS })}
            </Button>
            <Button
              variant="ghost"
              className="w-full !border-white/30 !text-white"
              disabled={busy || !canBuyPack}
              onClick={() => void startCheckout('month', 'grupeta')}
            >
              {t('premium.packMonthly', { price: formatEur(PRICES_CENTS.grupetaMonth) })}
            </Button>
            {ownsPremium ? (
              <p className="text-xs text-white/55">
                {t('premium.switchToPack')}
              </p>
            ) : null}
          </div>
          )
        ) : isPackMember ? (
          <div className="mt-5 space-y-2">
            <p className="text-sm text-white/85">
              {t('premium.packMember')}
            </p>
            {purchasesEnabled ? (
            <Button
                type="button"
                variant="ghost"
                className="w-full !border-white/30 !text-white"
                disabled={busy}
                onClick={() => void openPortal()}
              >
                {t('premium.billingPortal')}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <p className="text-sm font-semibold text-[var(--color-signal)]">
              {t('premium.packStatus')} ({pack?.status}
              {pack?.interval ? ` · ${pack.interval === 'year' ? t('premium.annual') : t('premium.monthlyWord')}` : ''}).
              {t('premium.assignUpTo', { n: GRUPETA_MEMBER_SEATS })}
            </p>
            {seatDrafts.map((value, idx) => (
              <label key={idx} className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">
                  {t('premium.mate', { n: idx + 1 })}
                </span>
                <input
                  type="email"
                  value={value}
                  onChange={(e) => {
                    const next = [...seatDrafts]
                    next[idx] = e.target.value
                    setSeatDrafts(next)
                  }}
                  placeholder={t('premium.emailPh')}
                  className="min-h-11 w-full rounded-xl border-0 bg-white/10 px-3 text-sm text-white ring-1 ring-white/20 outline-none placeholder:text-white/40 focus:ring-2 focus:ring-[var(--color-signal)]"
                />
              </label>
            ))}
            <p className="text-xs text-white/50">
              {t('premium.yourSeat', { email: profile?.email || t('profile.account').toLowerCase() })}
            </p>
            <div className="space-y-2">
              <Button
                type="button"
                className="w-full"
                disabled={seatsBusy}
                onClick={() => void saveSeats()}
              >
                {seatsBusy ? t('profile.saving') : t('premium.saveSeats')}
              </Button>
              {purchasesEnabled ? (
              <Button
                  type="button"
                  variant="ghost"
                  className="w-full !border-white/30 !text-white"
                  disabled={busy}
                  onClick={() => void openPortal()}
                >
                  {t('premium.billingPortal')}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </section>

      <GiftRedeemCard
        className="mt-10"
        signedIn={signedIn}
        initialCode={giftCodeParam}
        onRedeemed={(until) => {
          setMessage(t('premium.giftRedeemed', { date: formatPremiumUntil(until) }))
        }}
      />
      {purchasesEnabled || isPlayBillingAvailable() ? (
      <p className="mt-4 text-sm text-[var(--color-stone)]">
        ¿Buscas un regalo para alguien que sale en bici?{' '}
        <Link to="/regalo" className="font-semibold text-[var(--color-forest)] underline">
          {t('premium.giftYear', { price: formatEur(PRICES_CENTS.soloYear) })}
        </Link>
        .
      </p>
      ) : null}

      <Link to="/route-planner" className="mt-8 inline-block">
        <Button variant="ghost">{t('premium.backToCreate')}</Button>
      </Link>
    </main>
  )
}
