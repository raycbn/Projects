import { lazy, Suspense, useEffect, useState } from 'react'
import { displayRouteTitle } from '@/lib/approximatePlace'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { RouteSummary } from '@/components/route/RouteSummary'
import { ElevationChart } from '@/components/route/ElevationChart'
import { Button } from '@/components/ui/Button'
import type { BikeType, SavedRoute } from '@/domain/types'
import { formatDistance, formatElevation, formatPlannedElevation } from '@/lib/stats'
import { routeRepository } from '@/services/RouteRepository'
import { isFirebaseConfigured } from '@/lib/firebase'
import { usePageMeta } from '@/hooks/usePageMeta'
import { usePlanner } from '@/app/PlannerContext'
import { stashReadyRoute } from '@/lib/readyRouteHandoff'
import { useAuth } from '@/app/AuthContext'
import { SignupCta } from '@/components/auth/SignupCta'
import { authHref, isPermissionDenied } from '@/lib/publicAccess'
import { ReportBlockActions } from '@/components/community/ReportBlockActions'
import { useT } from '@/i18n/i18n'
import { t as tNow } from '@/i18n/i18n'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

function bikeLabel(bike: BikeType): string {
  switch (bike) {
    case 'road':
    case 'mtb':
    case 'gravel':
    case 'urban':
    case 'ebike':
      return tNow(`bike.${bike}.label`)
    default:
      return bike
  }
}

export function SharedRoutePage() {
  const { t } = useT()
  const { shareSlug = '' } = useParams()
  const navigate = useNavigate()
  const { setDraftFromImport } = usePlanner()
  const { user } = useAuth()
  const signedIn = Boolean(user && !user.isAnonymous)
  // Sin cuenta: la ruta se deja preparada y se pasa por el registro antes de abrir la herramienta.
  const goToTool = (path: '/route-planner' | '/ruta') =>
    navigate(signedIn ? path : authHref('register', path))
  const [route, setRoute] = useState<SavedRoute | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [needsAccount, setNeedsAccount] = useState(false)

  usePageMeta({
    title: route ? `${displayRouteTitle(route.title)} | PedalMap` : `${t('shared.kicker')} | PedalMap`,
    description: route
      ? `${displayRouteTitle(route.title)}: ${formatDistance(route.stats.distanceMeters)}, ${formatElevation(route.stats.elevationGainMeters)} · PedalMap`
      : t('shared.metaDesc'),
    path: `/route/${shareSlug}`,
  })

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setError(tNow('ready.firebaseMissing'))
      return
    }
    void routeRepository
      .getByShareSlug(shareSlug)
      .then((r) => {
        // Sin cuenta, un «no encontrada» puede ser la regla antigua denegando la lectura.
        if (!r && !signedIn) setNeedsAccount(true)
        else if (!r) setError(tNow('shared.notFound'))
        else setRoute(r)
      })
      .catch((err) => {
        console.error(err)
        if (!signedIn && isPermissionDenied(err)) {
          setNeedsAccount(true)
          return
        }
        setError(tNow('shared.loadError'))
      })
  }, [shareSlug, signedIn])

  if (needsAccount) {
    return <Navigate to={authHref('login', `/route/${shareSlug}`)} replace />
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">{t('shared.unavailable')}</h1>
        <p className="mt-3 text-[var(--color-stone)]">{error}</p>
        <Link to="/route-planner" className="mt-6 inline-block">
          <Button>{t('shared.openPlanner')}</Button>
        </Link>
      </main>
    )
  }

  if (!route) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <p className="animate-pulse-soft text-[var(--color-stone)]">{t('shared.loading')}</p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 pb-24">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
        {t('shared.kicker')} · {bikeLabel(route.bikeType)}
      </p>
      <h1 className="route-title mt-2">{displayRouteTitle(route.title)}</h1>
      {route.description && (
        <p className="mt-2 text-[var(--color-stone)]">{route.description}</p>
      )}
      <p className="mt-2 text-sm text-[var(--color-stone)]">
        {formatDistance(route.stats.distanceMeters)} ·{' '}
        {formatPlannedElevation(route.stats.elevationGainMeters)} · {bikeLabel(route.bikeType)}
      </p>
      <div className="mt-6 h-[50vh] overflow-hidden rounded-3xl ring-1 ring-[var(--color-fog)]">
        <Suspense fallback={<div className="flex h-full items-center justify-center">{t('shared.loadingMap')}</div>}>
          <MapView
            waypoints={route.waypoints}
            geometry={route.geometry}
            interactive={false}
            fitKey={route.id}
          />
        </Suspense>
      </div>
      <div className="mt-6 space-y-4">
        <RouteSummary stats={route.stats} />
        <ElevationChart profile={route.elevationProfile} />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          onClick={() => {
            setDraftFromImport(route)
            stashReadyRoute({
              draft: route,
              savedRouteId: route.id,
              shareSlug: route.shareSlug ?? shareSlug,
              source: 'import',
            })
            goToTool('/route-planner')
          }}
        >
          {t('shared.openPoints')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            stashReadyRoute({
              draft: route,
              savedRouteId: route.id,
              shareSlug: route.shareSlug ?? shareSlug,
              source: 'import',
              fitNonce: Date.now(),
            })
            goToTool('/ruta')
          }}
        >
          {t('shared.viewReady')}
        </Button>
        <Link to="/">
          <Button variant="ghost">{t('shared.discover')}</Button>
        </Link>
      </div>
      {signedIn ? (
        <p className="mt-6 text-sm text-[var(--color-stone)]">
          {t('shared.publicNote')}
        </p>
      ) : (
        <SignupCta
          className="mt-6"
          source="route_share"
          action={t('shared.cta')}
        />
      )}
      {route.userId ? (
        <ReportBlockActions
          className="mt-8 border-t border-[var(--color-fog)] pt-4"
          targetType="route"
          targetId={route.id}
          ownerId={route.userId}
          returnTo={`/route/${shareSlug}`}
          onBlocked={() => navigate('/explorar')}
        />
      ) : null}
    </main>
  )
}
