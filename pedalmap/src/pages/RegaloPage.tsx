import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { canPurchaseInApp } from '@/lib/storePolicy'
import { isPlayBillingAvailable, loadGiftOffer, purchaseGiftCard } from '@/services/PlayBillingService'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/AuthContext'
import { track } from '@/lib/analytics'
import { authHref } from '@/lib/publicAccess'
import { usePageMeta } from '@/hooks/usePageMeta'
import { giftService, type GiftConfig } from '@/services/GiftService'
import { printPage } from '@/lib/printPage'
import { formatEur } from '@/lib/money'
import { useT } from '@/i18n/i18n'

const POLL_DELAYS_MS = [0, 1500, 2500, 4000, 6000, 8000]

function priceLabel(cents: number): string {
  return formatEur(cents)
}

type CodeState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; code: string }
  | { kind: 'error'; message: string }

/** /regalo · tarjeta regalo de PedalMap Premium (S09, pensado para Reyes). */
export function RegaloPage() {
  const { t } = useT()
  usePageMeta({
    title: t('gift.metaTitle'),
    description: t('gift.metaDesc', { price: formatEur(3999) }),
    path: '/regalo',
  })

  const { user } = useAuth()
  const signedIn = Boolean(user && !user.isAnonymous)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const checkout = params.get('checkout')
  const sessionId = params.get('session_id') ?? ''
  const [config, setConfig] = useState<GiftConfig | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(
    checkout === 'cancel' ? t('gift.cancelled') : null,
  )
  const [codeState, setCodeState] = useState<CodeState>({ kind: 'idle' })
  const [copied, setCopied] = useState(false)
  const tracked = useRef(false)

  useEffect(() => {
    if (!tracked.current) {
      tracked.current = true
      track('gift_page_viewed', { checkout: checkout ?? 'none' })
    }
    let cancelled = false
    void giftService.getConfig().then((c) => {
      if (!cancelled) setConfig(c)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (checkout !== 'success' || !sessionId || !signedIn) return
    let cancelled = false
    setCodeState({ kind: 'loading' })
    void (async () => {
      for (const delay of POLL_DELAYS_MS) {
        if (delay) await new Promise((r) => setTimeout(r, delay))
        if (cancelled) return
        try {
          const result = await giftService.getCode(sessionId)
          if (cancelled) return
          if (result.status === 'ready') {
            setCodeState({ kind: 'ready', code: result.code })
            track('gift_code_shown', { source: 'checkout_success' })
            return
          }
        } catch (err) {
          if (cancelled) return
          setCodeState({
            kind: 'error',
            message: err instanceof Error ? err.message : t('gift.codeError'),
          })
          return
        }
      }
      if (!cancelled) {
        setCodeState({
          kind: 'error',
          message: t('gift.confirming'),
        })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [checkout, sessionId, signedIn])

  const enabled = config?.enabled === true
  const price = priceLabel(config?.amountCents ?? 3999)

  async function buy() {
    track('gift_checkout_clicked', { signedIn })
    if (!signedIn) {
      navigate(authHref('register', '/regalo'))
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const { url } = await giftService.startCheckout()
      window.location.assign(url)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('gift.startError'))
    } finally {
      setBusy(false)
    }
  }

  const [playCode, setPlayCode] = useState<string | null>(null)

  /** App de Android: el regalo se paga con Google Play (compra única). */
  async function buyWithPlay() {
    track('gift_checkout_clicked', { signedIn, source: 'play_billing' })
    if (!signedIn) {
      navigate(authHref('register', '/regalo'))
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const offer = await loadGiftOffer()
      if (!offer) throw new Error(t('gift.unavailableNow'))
      setPlayCode(await purchaseGiftCard(offer))
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('play.notCompleted')
      if (!/cancelad/i.test(msg)) setMessage(msg)
    } finally {
      setBusy(false)
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-24">
      <p className="label-caps text-[var(--color-trail)]">{t('gift.kicker')}</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">
        {t('gift.title')}
      </h1>
      <p className="mt-3 max-w-xl leading-relaxed text-[var(--color-stone)]">
        {t('gift.lead')}
      </p>

      {checkout === 'success' ? (
        <section
          aria-live="polite"
          className="mt-8 rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            {t('gift.thanks')}
          </p>
          {!signedIn ? (
            <p className="mt-3 text-sm text-white/85">
              <Link to={authHref('login', `/regalo?${params.toString()}`)} className="font-semibold underline">
                {t('gift.signIn')}
              </Link>{' '}
              {t('gift.signInRest')}
            </p>
          ) : codeState.kind === 'ready' ? (
            <>
              <p className="mt-3 text-sm text-white/75">{t('gift.yourCode')}</p>
              <p
                data-testid="gift-code"
                className="mt-2 select-all font-mono text-3xl font-bold tracking-wider text-white"
              >
                {codeState.code}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" onClick={() => void copyCode(codeState.code)}>
                  {copied ? t('gift.copied') : t('gift.copy')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="!border-white/30 !text-white"
                  onClick={() => void printPage(t('gift.printTitle'))}
                >
                  {t('gift.print')}
                </Button>
              </div>
              <p className="mt-4 text-sm text-white/75">
                {t('gift.howRedeemWeb')}
              </p>
            </>
          ) : codeState.kind === 'error' ? (
            <p role="alert" className="mt-3 text-sm text-white/85">
              {codeState.message}
            </p>
          ) : (
            <p className="mt-3 text-sm text-white/85">{t('gift.preparing')}</p>
          )}
        </section>
      ) : null}

      {playCode ? (
        <section aria-live="polite" className="mt-8 rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            {t('gift.thanks')}
          </p>
          <p className="mt-3 text-sm text-white/75">{t('gift.yourCode')}</p>
          <p data-testid="gift-code" className="mt-2 select-all font-mono text-3xl font-bold tracking-wider text-white">
            {playCode}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copyCode(playCode)}>
              {copied ? t('gift.copied') : t('gift.copy')}
            </Button>
          </div>
          <p className="mt-4 text-sm text-white/75">
            {t('gift.howRedeemApp')}
          </p>
        </section>
      ) : null}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            {t('gift.cardKicker')}
          </p>
          <p className="mt-3 font-display text-4xl font-extrabold">{price}</p>
          <p className="text-sm text-white/65">{t('gift.oneOff')}</p>
          <ul className="mt-5 space-y-2 text-sm text-white/85">
            <li>{t('premium.p1')}</li>
            <li>{t('gift.b2')}</li>
            <li>{t('gift.b3')}</li>
            <li>{t('gift.b4')}</li>
            <li>{t('gift.b5')}</li>
          </ul>
          <div className="mt-6">
            {config === undefined ? (
              <Button className="w-full" disabled>
                {t('gift.loading')}
              </Button>
            ) : !canPurchaseInApp() ? (
              enabled && isPlayBillingAvailable() ? (
                <Button className="w-full" disabled={busy} onClick={() => void buyWithPlay()}>
                  {busy ? t('gift.openingPlay') : signedIn ? t('gift.giftWithPlay') : t('gift.signUpAndGift')}
                </Button>
              ) : (
                <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">
                  {t('store.giftUnavailable')}
                </p>
              )
            ) : enabled ? (
              <Button className="w-full" disabled={busy} onClick={() => void buy()}>
                {busy ? t('gift.openingPay') : signedIn ? t('gift.giftFor', { price }) : t('gift.signUpAndGiftPrice', { price })}
              </Button>
            ) : (
              <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">
                {t('gift.soon')}
              </p>
            )}
            {message ? (
              <p role="alert" className="mt-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-forest)]">
                {message}
              </p>
            ) : null}
            <p className="mt-2 text-xs text-white/50">
              {canPurchaseInApp() ? t('gift.payStripe') : t('gift.payPlay')} {t('gift.needAccount')}
            </p>
          </div>
        </div>

        <div className="rounded-[1.75rem] bg-[color-mix(in_oklab,var(--color-mist)_55%,white)] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-stone)]">
            {t('gift.howTitle')}
          </p>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-[var(--color-forest)]/90">
            <li>{t('gift.h1', { price })}</li>
            <li>{t('gift.h2')}</li>
            <li>{t('gift.h3')}</li>
            <li>
              {t('gift.h4')}{' '}
              <Link to="/premium#canjear" className="font-semibold underline">
                {t('gift.h4Link')}
              </Link>
              .
            </li>
          </ol>
          <p className="mt-5 text-sm text-[var(--color-stone)]">
            {t('gift.stack')}
          </p>
        </div>
      </div>

      <p className="mt-8 text-sm text-[var(--color-stone)]">
        {t('gift.gotCode')}{' '}
        <Link to="/premium#canjear" className="font-semibold text-[var(--color-forest)] underline">
          {t('gift.redeemHere')}
        </Link>
        .
      </p>
    </main>
  )
}
