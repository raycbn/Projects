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
import { HomeWebHero } from '@/components/home/HomeWebHero'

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
    <main className="pmk bg-[var(--k-bg)] text-[var(--k-text)]">
      {native ? <HomeApp /> : null}
      {native ? null : <HomeWebHero isPremium={isPremium} />}

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <h2 className="font-k text-3xl font-bold tracking-[-0.02em] text-[var(--k-text)]">{t('gift.howTitle')}</h2>
        <p className="mt-2 max-w-2xl text-[var(--k-mut)]">
          {t('landing.stepsLead')}
        </p>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            ['01', t('landing.s1t'), t('landing.s1')],
            ['02', t('landing.s2t'), t('landing.s2')],
            ['03', t('landing.s3t'), t('landing.s3')],
          ].map(([num, title, text]) => (
            <li key={num}>
              <p className="font-k text-4xl font-bold text-[var(--k-line2)]">{num}</p>
              <h3 className="mt-2 font-k text-xl font-bold text-[var(--k-text)]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--k-mut)]">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <h2 className="font-k text-3xl font-bold tracking-[-0.02em] text-[var(--k-text)]">
          {t('landing.cmpTitle')}
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--k-mut)]">
          {t('landing.cmpLead')}
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl bg-[var(--k-card)] p-5 ring-1 ring-[var(--k-line)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--k-mut)]">{t('landing.before')}</p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--k-mut)]">
              <li>· {t('landing.b1')}</li>
              <li>· {t('landing.b2')}</li>
              <li>· {t('landing.b3')}</li>
            </ul>
          </div>
          <div className="rounded-3xl bg-[var(--k-hero)] p-5 text-[#e3ebe6] ring-1 ring-[var(--k-line)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c8e27c]">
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
        <h2 className="font-k text-3xl font-bold tracking-[-0.02em] text-[var(--k-text)]">
          {t('landing.guides')}
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--k-mut)]">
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
                className="block rounded-2xl px-4 py-3 text-sm font-semibold text-[var(--k-text)] ring-1 ring-[var(--k-line)] transition hover:bg-[var(--k-bg2)] hover:ring-[var(--color-trail)]"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Testimonios ocultos de momento — contenido en growthContent.TESTIMONIALS; reactivar cuando se pida. */}

      <section className="bg-[var(--k-bg2)] px-4 py-16 md:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-k text-3xl font-bold tracking-[-0.02em] text-[var(--k-text)]">
            {t('landing.plansTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-[var(--k-mut)]">
            {t('landing.plansLead')}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl bg-[var(--k-card)] p-6 ring-1 ring-[var(--k-line)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--k-mut)]">
                Free
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--k-mut)]">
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
            <div className="rounded-3xl bg-[var(--k-hero)] p-6 text-[#e3ebe6] ring-1 ring-[var(--k-line)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c8e27c]">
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
                <p className="mt-6 text-sm font-semibold text-[#c8e27c]">
                  {t('landing.alreadyPremium')}
                </p>
              ) : (
                <Link to="/premium" className="mt-6 inline-block">
                  <Button className="!bg-[#c8e27c] !text-[var(--color-ink)]">
                    {t('landing.goPremium')}
                  </Button>
                </Link>
              )}
            </div>
            <div className="rounded-3xl bg-[var(--k-card)] p-6 ring-1 ring-[var(--k-line)] md:bg-[var(--k-hero)] md:text-white md:ring-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)] md:text-[#c8e27c]">
                {t('profile.grupeta')}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--k-mut)] md:text-white/85">
                <li>· {t('premium.g1', { total: GRUPETA_SEAT_LIMIT, n: GRUPETA_MEMBER_SEATS })}</li>
                <li>· {t('premium.g2')}</li>
                <li>· {t('landing.gr3')}</li>
                <li>· {t('landing.gr4', { days: ANNUAL_TRIAL_DAYS, price: formatEur(PRICES_CENTS.grupetaYear) })}</li>
                <li>· {t('landing.orMonth', { price: formatEur(PRICES_CENTS.grupetaMonth) })}</li>
              </ul>
              <Link to="/premium#grupeta" className="mt-6 inline-block">
                <Button className="md:!bg-[#c8e27c] md:!text-[var(--color-ink)]">
                  {t('landing.seeGrupeta')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--k-hero)] px-4 py-16 text-[#e3ebe6] md:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-k text-3xl font-bold tracking-[-0.02em]">{t('landing.featTitle')}</h2>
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
                <h3 className="font-k text-xl font-bold text-[#c8e27c]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 md:px-6">
        <h2 className="font-k text-3xl font-bold tracking-[-0.02em] text-[var(--k-text)]">
          {t('landing.faq')}
        </h2>
        <div className="mt-6 space-y-3">
          {faqs.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl bg-[var(--k-card)] p-4 ring-1 ring-[var(--k-line)]"
            >
              <summary className="cursor-pointer list-none font-semibold text-[var(--k-text)]">
                {item.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--k-mut)]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-4 pb-24 md:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 rounded-3xl bg-[var(--k-hero)] px-6 py-8 text-[#e3ebe6] ring-1 ring-[var(--k-line)] md:flex-row md:items-center">
          <div>
            <h2 className="font-k text-2xl font-bold">{t('landing.ctaTitle')}</h2>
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
