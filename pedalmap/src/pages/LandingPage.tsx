import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/AuthContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useJsonLd } from '@/hooks/useJsonLd'
import {
  FREE_LIMITS,
  FREE_TRIALS,
  ANNUAL_TRIAL_DAYS,
  GRUPETA_MEMBER_SEATS,
  GRUPETA_SEAT_LIMIT,
} from '@/domain/types'
import { landingFaqs } from '@/content/faqs'
import { BRAND_CLAIMS } from '@/content/growthContent'
// TESTIMONIALS: sección oculta a petición (2026-08-12). Re-mostrar cuando el usuario lo pida.
import {
  faqPageJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from '@/lib/jsonLd'
import { useT } from '@/i18n/i18n'
import { formatEur } from '@/lib/money'
import { PRICES_CENTS } from '@/lib/paywallValue'
import type { MessageKey } from '@/i18n/messages/es'
import { isNativeApp } from '@/lib/platform'
import { HomeApp } from '@/components/home/HomeApp'

export function LandingPage() {
  const { t } = useT()
  const { profile } = useAuth()
  const isPremium = profile?.plan === 'premium'

  usePageMeta({
    title: t('landing.metaTitle'),
    description: t('landing.metaDesc'),
    path: '/',
  })

  const faqs = useMemo(
    () =>
      landingFaqs.map((_, i) => ({
        q: t(`landingFaq.${i}.q` as MessageKey),
        a: t(`landingFaq.${i}.a` as MessageKey, { saved: FREE_LIMITS.maxRoutesSaved, created: FREE_LIMITS.maxRoutesCreatedPerMonth }),
      })),
    [t],
  )

  const jsonLd = useMemo(
    () => [
      organizationJsonLd(),
      webSiteJsonLd(),
      softwareApplicationJsonLd(),
      faqPageJsonLd(faqs),
    ],
    [faqs],
  )
  useJsonLd('landing', jsonLd)

  // Pre-producción: en pantalla de móvil se ve el inicio de la app para poder revisarlo.
  const native =
    isNativeApp() ||
    (import.meta.env.VITE_PEDALMAP_STAGE === 'pre' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(max-width: 767px)').matches === true)

  return (
    <main>
      {native ? <HomeApp /> : null}
      {native ? null : (
      <section className="relative min-h-[88vh]">
        <div
          className="absolute inset-0 overflow-hidden bg-cover bg-center"
          style={{
            backgroundImage:
              'linear-gradient(115deg, rgba(7,21,16,0.78), rgba(13,59,43,0.28)), url(https://images.unsplash.com/photo-1541625602330-2277a4c46182?auto=format&fit=crop&w=2000&q=80)',
          }}
          role="img"
          aria-label={t('landing.heroAlt')}
        />
        <div className="relative mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-end px-4 pb-16 pt-24 md:justify-center md:px-6">
          <p className="animate-rise font-display text-[clamp(2.1rem,9.5vw,4.25rem)] font-extrabold leading-[0.95] tracking-[-0.03em] text-white drop-shadow md:text-7xl">
            PEDALMAP
          </p>
          <h1
            className="mt-4 max-w-2xl animate-rise text-balance text-3xl font-semibold text-white md:text-4xl"
            style={{ animationDelay: '80ms' }}
          >
            {t('landing.h1')}
          </h1>
          <p
            className="mt-4 max-w-xl animate-rise text-lg text-white/85"
            style={{ animationDelay: '140ms' }}
          >
            {t('landing.lead')}
          </p>
          <p
            className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.14em] text-white/70 animate-rise"
            style={{ animationDelay: '170ms' }}
          >
            {BRAND_CLAIMS.map((_, i) => (
              <span key={i}>{t(`landing.claim${i}` as MessageKey)}</span>
            ))}
          </p>
          <div className="mt-8 flex flex-wrap gap-3 animate-rise" style={{ animationDelay: '200ms' }}>
            <Link to="/route-planner">
              <Button className="!px-6 !py-3 text-base">{t('landing.create')}</Button>
            </Link>
            {!isPremium ? (
              <Link to="/premium">
                <Button
                  variant="ghost"
                  className="!border-white/55 !bg-white/10 !px-6 !py-3 !text-white backdrop-blur-sm"
                >
                  {t('myRoutes.seePremium')}
                </Button>
              </Link>
            ) : null}
            <Link to="/explorar">
              <Button
                variant="ghost"
                className="!border-white/55 !bg-white/10 !px-6 !py-3 !text-white backdrop-blur-sm"
              >
                {t('landing.explore')}
              </Button>
            </Link>
          </div>
        </div>
      </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">{t('gift.howTitle')}</h2>
        <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
          {t('landing.stepsLead')}
        </p>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            ['01', t('landing.s1t'), t('landing.s1')],
            ['02', t('landing.s2t'), t('landing.s2')],
            ['03', t('landing.s3t'), t('landing.s3')],
          ].map(([num, title, text]) => (
            <li key={num}>
              <p className="font-display text-4xl font-extrabold text-[var(--color-fog)]">{num}</p>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--color-forest)]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-stone)]">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          {t('landing.cmpTitle')}
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
          {t('landing.cmpLead')}
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl bg-white/70 p-5 ring-1 ring-[var(--color-fog)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">{t('landing.before')}</p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--color-stone)]">
              <li>· {t('landing.b1')}</li>
              <li>· {t('landing.b2')}</li>
              <li>· {t('landing.b3')}</li>
            </ul>
          </div>
          <div className="rounded-3xl bg-[var(--color-forest)] p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-signal)]">
              {t('landing.with')}
            </p>
            <ul className="mt-3 space-y-2 text-sm text-white/85">
              <li>· {t('landing.w1')}</li>
              <li>· {t('landing.w2')}</li>
              <li>· {t('landing.w3')}</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          {t('landing.guides')}
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
          {t('landing.guidesLead')}
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {[
            ['/crear-ruta-bicicleta', t('landing.g1')],
            ['/crear-ruta-gpx', t('landing.g2')],
            ['/calcular-desnivel-ruta-bici', t('landing.g3')],
            ['/alternativa-komoot', t('landing.g4')],
            ['/rutas-bicicleta-madrid', t('landing.g5')],
            ['/rutas-bicicleta-barcelona', t('landing.g6')],
            ['/exportar-gpx-garmin', t('landing.g7')],
            ['/pasar-ruta-wahoo', t('landing.g8')],
            ['/blog', t('landing.g9')],
          ].map(([to, label]) => (
            <li key={to}>
              <Link
                to={to}
                className="block rounded-2xl px-4 py-3 text-sm font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] transition hover:bg-[var(--color-mist)] hover:ring-[var(--color-trail)]"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Testimonios ocultos de momento — contenido en growthContent.TESTIMONIALS; reactivar cuando se pida. */}

      <section className="bg-[var(--color-mist)] px-4 py-16 md:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
            {t('landing.plansTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
            {t('landing.plansLead')}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl bg-white/80 p-6 ring-1 ring-[var(--color-fog)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-stone)]">
                Free
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--color-stone)]">
                <li>· {t('landing.f1', { n: FREE_LIMITS.maxRoutesSaved })}</li>
                <li>· {t('landing.f2', { n: FREE_LIMITS.maxRoutesCreatedPerMonth })}</li>
                <li>· {t('landing.f3', { gpx: FREE_TRIALS.gpxPerWeek, obj: FREE_TRIALS.circularPerMonth })}</li>
                <li>· {t('landing.f4', { n: FREE_LIMITS.maxActivePreferences })}</li>
                <li>· {t('landing.f5')}</li>
              </ul>
              <Link to="/route-planner" className="mt-6 inline-block">
                <Button>{t('landing.tryFree')}</Button>
              </Link>
            </div>
            <div className="rounded-3xl bg-[var(--color-panel)] p-6 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
                {t('premium.solo')}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-white/85">
                <li>· {t('landing.p1')}</li>
                <li>· {t('landing.p2')}</li>
                <li>· {t('premium.p5')}</li>
                <li>· {t('landing.p4', { days: ANNUAL_TRIAL_DAYS, price: formatEur(PRICES_CENTS.soloYear) })}</li>
                <li>· {t('landing.orMonth', { price: formatEur(PRICES_CENTS.soloMonth) })}</li>
              </ul>
              {isPremium ? (
                <p className="mt-6 text-sm font-semibold text-[var(--color-signal)]">
                  {t('landing.alreadyPremium')}
                </p>
              ) : (
                <Link to="/premium" className="mt-6 inline-block">
                  <Button className="!bg-[var(--color-signal)] !text-[var(--color-ink)]">
                    {t('landing.goPremium')}
                  </Button>
                </Link>
              )}
            </div>
            <div className="rounded-3xl bg-white/80 p-6 ring-1 ring-[var(--color-fog)] md:bg-[var(--color-panel)] md:text-white md:ring-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)] md:text-[var(--color-signal)]">
                {t('profile.grupeta')}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--color-stone)] md:text-white/85">
                <li>· {t('premium.g1', { total: GRUPETA_SEAT_LIMIT, n: GRUPETA_MEMBER_SEATS })}</li>
                <li>· {t('premium.g2')}</li>
                <li>· {t('landing.gr3')}</li>
                <li>· {t('landing.gr4', { days: ANNUAL_TRIAL_DAYS, price: formatEur(PRICES_CENTS.grupetaYear) })}</li>
                <li>· {t('landing.orMonth', { price: formatEur(PRICES_CENTS.grupetaMonth) })}</li>
              </ul>
              <Link to="/premium#grupeta" className="mt-6 inline-block">
                <Button className="md:!bg-[var(--color-signal)] md:!text-[var(--color-ink)]">
                  {t('landing.seeGrupeta')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-panel)] px-4 py-16 text-white md:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-3xl font-extrabold">{t('landing.featTitle')}</h2>
          <p className="mt-2 max-w-2xl text-white/70">
            {t('landing.featLead')}
          </p>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2">
            {[
              [t('landing.ft1'), t('landing.fd1')],
              [t('landing.ft2'), t('landing.fd2')],
              [t('landing.ft3'), t('landing.fd3')],
              [t('landing.ft4'), t('landing.fd4')],
            ].map(([title, text]) => (
              <li key={title}>
                <h3 className="font-display text-xl font-bold text-[var(--color-signal)]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          {t('landing.faq')}
        </h2>
        <div className="mt-6 space-y-3">
          {faqs.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl bg-white/80 p-4 ring-1 ring-[var(--color-fog)]"
            >
              <summary className="cursor-pointer list-none font-semibold text-[var(--color-forest)]">
                {item.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-stone)]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-4 pb-24 md:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 rounded-3xl bg-[var(--color-forest)] px-6 py-8 text-white md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-extrabold">{t('landing.ctaTitle')}</h2>
            <p className="mt-1 text-white/75">{t('landing.ctaLead')}</p>
          </div>
          <Link to="/route-planner">
            <Button>{t('landing.create')}</Button>
          </Link>
        </div>
      </section>
    </main>
  )
}
