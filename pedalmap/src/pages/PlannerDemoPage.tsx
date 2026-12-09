import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { RouteSummary } from '@/components/route/RouteSummary'
import { ElevationChart } from '@/components/route/ElevationChart'
import { SignupCta } from '@/components/auth/SignupCta'
import { Button } from '@/components/ui/Button'
import type { LatLng, RouteDraft } from '@/domain/types'
import { usePageMeta } from '@/hooks/usePageMeta'
import { track } from '@/lib/analytics'
import { authHref } from '@/lib/publicAccess'
import { DEMO_END, DEMO_START, loadDemoRoute } from '@/lib/demoRoute'
import { useT } from '@/i18n/i18n'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

/** Adónde vuelve el visitante tras registrarse: al planificador de verdad. */
export const DEMO_RETURN_PATH = '/route-planner'

/**
 * S05 · Planner de demostración sin cuenta. Muestra una ruta de ejemplo precalculada
 * (fichero estático, 0 € de routing) con mapa, desnivel y tiempo estimado. Pulsar
 * «Calcular» lleva al registro y, después, al planificador real.
 */
export function PlannerDemoPage() {
  const { t } = useT()
  const navigate = useNavigate()
  const [route, setRoute] = useState<RouteDraft | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [hoverPoint, setHoverPoint] = useState<LatLng | null>(null)

  usePageMeta({
    title: t('demo.metaTitle'),
    description: t('demo.metaDesc'),
    path: '/planificador-demo',
  })

  useEffect(() => {
    track('demo_planner_viewed', {})
    let cancelled = false
    void loadDemoRoute().then((draft) => {
      if (cancelled) return
      setRoute(draft)
      setLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const onCalculate = () => {
    track('demo_calculate_clicked', { source: 'planner_demo' })
    track('signup_started', { source: 'planner_demo', action: 'calcular tu ruta' })
    navigate(authHref('register', DEMO_RETURN_PATH))
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 pb-24">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
        {t('demo.kicker')}
      </p>
      <h1 className="route-title mt-2">{t('demo.title')}</h1>
      <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
        {t('demo.lead')}
      </p>

      <section
        aria-label={t('demo.aria')}
        className="mt-6 grid gap-3 rounded-3xl bg-white p-4 ring-1 ring-[var(--color-fog)] md:grid-cols-[1fr_1fr_auto_auto] md:items-end"
      >
        <label className="block text-sm">
          <span className="label-caps">{t('demo.origin')}</span>
          <input
            readOnly
            value={DEMO_START.name}
            className="mt-1 w-full rounded-xl border border-[var(--color-fog)] bg-[var(--color-mist)]/40 px-3 py-2 text-[var(--color-forest)]"
          />
        </label>
        <label className="block text-sm">
          <span className="label-caps">{t('plannerErr.destination')}</span>
          <input
            readOnly
            value={DEMO_END.name}
            className="mt-1 w-full rounded-xl border border-[var(--color-fog)] bg-[var(--color-mist)]/40 px-3 py-2 text-[var(--color-forest)]"
          />
        </label>
        <p className="text-sm">
          <span className="label-caps block">{t('shareCard.bike')}</span>
          <span className="mt-1 inline-flex min-h-10 items-center rounded-xl bg-[var(--color-fog)] px-3 font-semibold text-[var(--color-forest)]">
            {t('bike.road.label')}
          </span>
        </p>
        <Button onClick={onCalculate}>{t('demo.calc')}</Button>
      </section>

      <div className="mt-6 h-[45vh] overflow-hidden rounded-3xl ring-1 ring-[var(--color-fog)]">
        {route ? (
          <Suspense fallback={<div className="flex h-full items-center justify-center">{t('shared.loadingMap')}</div>}>
            <MapView
              waypoints={route.waypoints}
              geometry={route.geometry}
              hoverPoint={hoverPoint}
              interactive={false}
              fitKey="planner-demo"
            />
          </Suspense>
        ) : (
          <div className="flex h-full items-center justify-center bg-[var(--color-mist)]/40 px-4 text-center text-sm text-[var(--color-stone)]">
            {loaded
              ? t('demo.unavailable')
              : t('demo.loading')}
          </div>
        )}
      </div>

      {route ? (
        <div className="mt-6 space-y-4">
          <h2 className="font-display text-xl font-extrabold text-[var(--color-forest)]">{route.title}</h2>
          <RouteSummary stats={route.stats} />
          <ElevationChart profile={route.elevationProfile} onHover={(p) => setHoverPoint(p)} />
          <p className="text-xs text-[var(--color-stone)]">
            {t('demo.note')}
          </p>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button onClick={onCalculate}>{t('demo.calcFree')}</Button>
        <Link to="/explorar">
          <Button variant="ghost">{t('demo.community')}</Button>
        </Link>
      </div>

      <SignupCta
        className="mt-6"
        source="planner_demo"
        action="calcular tu propia ruta"
        returnPath={DEMO_RETURN_PATH}
      />
    </main>
  )
}
