import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { syncServerPlan } from '@/lib/planSync'
import {
  describeOffer,
  PLAY_PRODUCT_ID,
  loadPlayOffers,
  pickOffers,
  PLAY_MANAGE_SUBSCRIPTION_URL,
  purchasePremium,
  restorePlayPurchases,
  type PlayOffer,
} from '@/services/PlayBillingService'
import { t } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

/** ISO 8601 (P7D, P1W, P1M…) → texto. */
function trialLabel(period: string): string {
  const m = /^P(\d+)([DWMY])$/.exec(period)
  if (!m) return t('play.freeTrial')
  const n = Number(m[1])
  const unit = m[2] as 'D' | 'W' | 'M' | 'Y'
  return t(`play.trial${unit}${n === 1 ? 'One' : 'Many'}` as MessageKey, { n })
}

type Props = {
  signedIn: boolean
  isPremium: boolean
  onMessage: (m: string) => void
  /** pedalmap_premium (individual) o pedalmap_grupeta (pack de 4). */
  productId?: string
  /** Texto del plan en los botones, p. ej. «Pack». */
  label?: string
  /** Tras activar (p. ej. recargar el pack Grupeta). */
  onActivated?: () => void
}

/** Compra de Premium con Google Play (solo en la app de Android). */
export function PlayPremiumPurchase({
  signedIn,
  isPremium,
  onMessage,
  productId = PLAY_PRODUCT_ID,
  label = '',
  onActivated,
}: Props) {
  const [offers, setOffers] = useState<Partial<Record<'month' | 'year', PlayOffer>> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadPlayOffers(productId)
      .then((list) => !cancelled && setOffers(pickOffers(list)))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : t('play.unavailable')))
    return () => {
      cancelled = true
    }
  }, [productId])

  async function buy(offer: PlayOffer) {
    setBusy(true)
    try {
      const r = await purchasePremium(offer)
      await syncServerPlan().catch(() => null)
      onActivated?.()
      onMessage(r.plan === 'premium' ? t('play.activated') : t('play.received'))
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('play.notCompleted')
      if (!/cancelad/i.test(msg)) onMessage(msg)
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    setBusy(true)
    try {
      const r = await restorePlayPurchases()
      await syncServerPlan().catch(() => null)
      onMessage(r.premium ? t('play.restored') : t('play.noneActive'))
    } catch (e) {
      onMessage(e instanceof Error ? e.message : t('play.restoreError'))
    } finally {
      setBusy(false)
    }
  }

  if (isPremium) {
    return (
      <div className="mt-5 space-y-2">
        <a
          href={PLAY_MANAGE_SUBSCRIPTION_URL}
          className="flex min-h-11 w-full items-center justify-center rounded-xl border border-white/30 text-sm font-semibold text-white"
        >
          {t('play.manage')}
        </a>
      </div>
    )
  }

  if (error) {
    return <p className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">{error}</p>
  }

  if (!offers) {
    return <p className="mt-5 text-sm text-white/65" role="status">{t('play.loadingPrices')}</p>
  }

  const year = offers.year
  const month = offers.month
  const y = year ? describeOffer(year) : null
  const mo = month ? describeOffer(month) : null

  return (
    <div className="mt-5 space-y-2" data-testid="play-purchase">
      {y ? (
        <p className="text-sm text-white/65">
          {y.trialPeriod ? `${trialLabel(y.trialPeriod)} · ${t('play.then')} ` : ''}
          {y.price}{t('play.perYear')}
        </p>
      ) : null}
      {mo ? <p className="text-xs text-white/45">{t('play.orMonth', { price: mo.price })}</p> : null}
      {year ? (
        <Button className="w-full" disabled={busy || !signedIn} onClick={() => void buy(year)}>
          {y?.trialPeriod ? `${t('play.try', { trial: trialLabel(y.trialPeriod) })} · ${label ? `${label} ${t('premium.annual')}` : t('play.annual')}` : `${label ? `${label} ${t('premium.annual')}` : t('play.annual')} ${y?.price}`}
        </Button>
      ) : null}
      {month ? (
        <Button
          variant="ghost"
          className="w-full !border-white/30 !text-white"
          disabled={busy || !signedIn}
          onClick={() => void buy(month)}
        >
          {label ? `${label} ${t('premium.monthlyWord')}` : t('play.monthly')} {mo?.price}
        </Button>
      ) : null}
      {!signedIn ? <p className="text-xs text-white/55">{t('play.signUpToSubscribe')}</p> : null}
      <button type="button" className="w-full py-2 text-xs text-white/60 underline" disabled={busy} onClick={() => void restore()}>
        {t('play.restore')}
      </button>
      <p className="text-[11px] leading-snug text-white/45">
        {t('play.renewNote')}
      </p>
    </div>
  )
}
