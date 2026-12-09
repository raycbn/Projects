import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { track } from '@/lib/analytics'
import { FREE_TRIALS } from '@/domain/types'
import { useAuth } from '@/app/AuthContext'
import { paywallPriceLine, routeValueMessage, type RouteValueInput } from '@/lib/paywallValue'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

const COPY_KEYS: Record<string, string> = {
  free_circular_limit: 'free_circular_limit',
  filter_limit: 'filter_limit',
  anonymous_limit_reached: 'anonymous_limit_reached',
  guest_identity_limit_reached: 'guest_identity_limit_reached',
  guest_limit: 'guest_limit',
  circular_premium: 'circular_premium',
  free_circular_guest_limit: 'free_circular_guest_limit',
  route_option_premium: 'route_option_premium',
  gpx_export: 'gpx_export',
  save_limit: 'save_limit',
  create_limit: 'create_limit',
  wind_alert_limit: 'wind_alert_limit',
}

interface PremiumCardProps {
  reason?: string | null
  onClose?: () => void
  /** S11: ruta que el ciclista tiene delante, para hablar de su valor concreto. */
  route?: RouteValueInput
}

export function PremiumCard({ reason, onClose, route }: PremiumCardProps) {
  const { t } = useT()
  const key = reason || 'default'
  const copyKey = COPY_KEYS[key]
  const copy = copyKey
    ? { title: t(`paywallCard.${copyKey}.title` as MessageKey), body: t(`paywallCard.${copyKey}.body` as MessageKey, { n: FREE_TRIALS.circularPerMonth, gpx: FREE_TRIALS.gpxPerWeek }) }
    : {
    title: t('paywallCard.default.title'),
    body: t('paywallCard.default.body'),
  }
  const auth = useAuth()
  const { signInGoogle } = auth
  const isCircularGuestWall = reason === 'free_circular_guest_limit'
  const isAnonymousWall =
    reason === 'anonymous_limit_reached' ||
    reason === 'guest_identity_limit_reached' ||
    reason === 'guest_limit' ||
    isCircularGuestWall
  const valueLine = isAnonymousWall ? '' : routeValueMessage(reason, route)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[color-mix(in_oklab,black_28%,transparent)] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="premium-title"
    >
      <div className="w-full max-w-md animate-rise rounded-t-[1.75rem] bg-[var(--color-panel)] p-6 text-white shadow-xl safe-pb sm:rounded-[1.75rem]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--color-signal)]/90">
          {isAnonymousWall ? t('authForm.titleRegister') : 'PedalMap Premium'}
        </p>
        <h2 id="premium-title" className="mt-2 font-display text-2xl font-extrabold leading-tight">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-white/70">{copy.body}</p>
        {valueLine && (
          <p
            className="mt-3 rounded-2xl bg-white/5 px-3 py-2 text-sm leading-relaxed text-white/90"
            data-testid="paywall-route-value"
          >
            {valueLine}
          </p>
        )}

        {/* Body content */}
        {isAnonymousWall ? (
          <>
            <p className="mt-3 text-sm text-white/80">
              {isCircularGuestWall
                ? t('paywallCard.guestCircular')
                : t('paywallCard.guestNoneLeft')}
            </p>
            <div className="mt-5 space-y-2 text-sm text-white/80">
              <ul className="space-y-2">
                {!isCircularGuestWall && (
                  <li className="flex gap-2">
                    <span className="text-[var(--color-signal)]" aria-hidden>·</span>
                    <span>{t('paywallCard.b1')}</span>
                  </li>
                )}
                <li className="flex gap-2">
                  <span className="text-[var(--color-signal)]" aria-hidden>·</span>
                  <span>{t('paywallCard.b2')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-signal)]" aria-hidden>·</span>
                  <span>{t('paywallCard.b3')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-signal)]" aria-hidden>·</span>
                  <span>{t('paywallCard.b4')}</span>
                </li>
              </ul>
            </div>
          </>
        ) : (
          <>
            <ul className="mt-5 space-y-2 text-sm text-white/80">
              {[
                t('premium.p1'),
                t('paywallCard.gpx'),
                t('premium.p3'),
                t('paywallCard.filters'),
                t('premium.p5'),
                t('paywallCard.fuel'),
                t('paywallCard.grupeta'),
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-[var(--color-signal)]" aria-hidden>·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs font-medium text-white/60" data-testid="paywall-price">
              {paywallPriceLine()}
            </p>
          </>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {isAnonymousWall ? (
            <>
              <Button onClick={signInGoogle} className="w-full sm:w-auto">
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.15 4.91l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {t('authForm.google')}
              </Button>
              <Link to="/register" onClick={() => track('signup_email_clicked' as const, { from: 'anonymous_limit' })}>
                <Button variant="secondary">
                  {t('planner.createFreeAccount')}
                </Button>
              </Link>
              <Link to="/login" onClick={() => track('login_existing_clicked' as const, { from: 'anonymous_limit' })}>
                <Button variant="ghost" className="!text-white/90 !border-white/15">
                  {t('paywallCard.haveAccount')}
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/premium"
                onClick={() => track('premium_clicked' as const, { reason: reason ?? 'unknown' })}
              >
                <Button>{t('myRoutes.seePremium')}</Button>
              </Link>
              <Button variant="ghost" className="!text-white/90 !border-white/15" onClick={onClose}>
                {t('paywallCard.stayFree')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}