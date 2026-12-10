import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { RouteList } from '@/components/route/RouteList'
import { ShareDialog } from '@/components/route/ShareDialog'
import { WindAlertBanner } from '@/components/route/WindAlertBanner'
import { Button } from '@/components/ui/Button'
import type { SavedRoute } from '@/domain/types'
import { FREE_TRIALS } from '@/domain/types'
import { exportRouteToGpx } from '@/lib/gpx'
import { saveGpxFile } from '@/lib/saveFile'
import { getPublicRouteUrl } from '@/lib/share'
import { track } from '@/lib/analytics'
import { formatWeatherWindowCaption } from '@/lib/weatherFormat'
import {
  dismissAlert,
  markAlertEmailSent,
  pickBestWindAlert,
  wasAlertEmailSent,
  type WindAlertCandidate,
} from '@/lib/windAlerts'
import { canEnableWindAlertOnRoute, canExportGpx } from '@/services/EntitlementService'
import { alertService } from '@/services/AlertService'
import { routeRepository } from '@/services/RouteRepository'
import { weatherService } from '@/services/WeatherService'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useT } from '@/i18n/i18n'

export function MyRoutesPage() {
  const { t } = useT()
  usePageMeta({
    title: `${t('nav.myRoutes')} | PedalMap`,
    description: t('myRoutes.metaDesc'),
    path: '/my-routes',
    noindex: true,
  })

  const { user, profile, loading: authLoading, firebaseReady } = useAuth()
  const [routes, setRoutes] = useState<SavedRoute[]>([])
  const [loading, setLoading] = useState(true)
  const [share, setShare] = useState<{ url: string; title: string } | null>(null)
  const [windAlert, setWindAlert] = useState<WindAlertCandidate | null>(null)
  const [windBusyId, setWindBusyId] = useState<string | null>(null)
  const [visibilityBusyId, setVisibilityBusyId] = useState<string | null>(null)
  const [alertHint, setAlertHint] = useState<string | null>(null)

  const alertsMasterOn = Boolean(profile?.notifications?.windAlertsEnabled)

  useEffect(() => {
    if (authLoading) return
    if (!user || user.isAnonymous || !firebaseReady) {
      setLoading(false)
      return
    }
    let fresh = false
    // Primero lo que ya hay en el móvil (al instante) y después lo del servidor.
    void routeRepository.listByUserCached(user.uid).then((cached) => {
      if (cached && !fresh) {
        setRoutes(cached)
        setLoading(false)
      }
    })
    void routeRepository
      .listByUser(user.uid)
      .then((r) => {
        fresh = true
        setRoutes(r)
      })
      .catch((error) => console.error(error))
      .finally(() => setLoading(false))
  }, [user, firebaseReady, authLoading])

  // Soft in-app check for opted-in routes with excellent windows soon.
  useEffect(() => {
    if (!alertsMasterOn || !user || user.isAnonymous) {
      setWindAlert(null)
      return
    }
    const watched = routes.filter((r) => r.windAlertEnabled && r.geometry?.coordinates?.length)
    if (!watched.length) {
      setWindAlert(null)
      return
    }

    let cancelled = false
    const ac = new AbortController()

    void (async () => {
      const candidates: WindAlertCandidate[] = []
      // Cap concurrent forecast requests — Free=1, Premium usually few watched.
      const batch = watched.slice(0, 8)
      await Promise.all(
        batch.map(async (route) => {
          try {
            const forecast = await weatherService.forecastForRoute(route.geometry, {
              forecastDays: 7,
              signal: ac.signal,
            })
            const top = forecast.windows[0]
            if (!top) return
            candidates.push({
              routeId: route.id,
              routeTitle: route.title,
              startHour: top.startHour,
              endHour: top.endHour,
              score: top.score,
              label: top.label,
              caption: formatWeatherWindowCaption(top.startHour, top.endHour),
            })
          } catch (error) {
            if ((error as Error)?.name !== 'AbortError') {
              console.warn('[my-routes] wind alert', route.id, error)
            }
          }
        }),
      )
      if (cancelled) return
      const best = pickBestWindAlert(candidates)
      setWindAlert(best)
      if (best) {
        track('wind_alert_shown', { routeId: best.routeId, score: best.score })
        if (
          profile?.notifications?.windAlertsEmail &&
          !wasAlertEmailSent(best.routeId, best.startHour)
        ) {
          try {
            const mail = await alertService.sendWindAlertEmail(best)
            if (mail.sent) {
              markAlertEmailSent(best.routeId, best.startHour)
            }
          } catch (error) {
            console.warn('[my-routes] alert email', error)
          }
        }
      }
    })()

    return () => {
      cancelled = true
      ac.abort()
    }
  }, [alertsMasterOn, routes, user, profile?.notifications?.windAlertsEmail])

  async function toggleWindAlert(route: SavedRoute) {
    if (!user || !profile) return
    setAlertHint(null)
    if (route.windAlertEnabled) {
      setWindBusyId(route.id)
      try {
        await routeRepository.setWindAlertEnabled(route.id, user.uid, false)
        setRoutes((prev) =>
          prev.map((r) => (r.id === route.id ? { ...r, windAlertEnabled: false } : r)),
        )
      } catch (error) {
        console.error(error)
        setAlertHint(t('myRoutes.alertUpdateError'))
      } finally {
        setWindBusyId(null)
      }
      return
    }

    const entitlement = canEnableWindAlertOnRoute(profile, routes, route.id)
    if (!entitlement.ok) {
      if (entitlement.reason === 'alerts_off') {
        setAlertHint(t('myRoutes.alertsOff'))
      } else if (entitlement.reason === 'alert_route_limit') {
        setAlertHint(
          t('myRoutes.alertLimit', { n: FREE_TRIALS.windAlertRoutes }),
        )
      } else {
        setAlertHint(t('myRoutes.alertNotAllowed'))
      }
      return
    }

    setWindBusyId(route.id)
    try {
      await routeRepository.setWindAlertEnabled(route.id, user.uid, true)
      setRoutes((prev) =>
        prev.map((r) => (r.id === route.id ? { ...r, windAlertEnabled: true } : r)),
      )
      track('wind_alert_opt_in', { scope: 'route' })
    } catch (error) {
      console.error(error)
      setAlertHint(t('myRoutes.alertEnableError'))
    } finally {
      setWindBusyId(null)
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-sm text-[var(--color-stone)]">{t('common.checkingSession')}</p>
      </main>
    )
  }

  if (!firebaseReady) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">{t('nav.myRoutes')}</h1>
        <p className="mt-3 text-[var(--color-stone)]">
          {t('myRoutes.firebaseMissing')}
        </p>
      </main>
    )
  }

  if (!user || user.isAnonymous) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">{t('nav.myRoutes')}</h1>
        <p className="mt-3 text-[var(--color-stone)]">
          {t('myRoutes.signInToSync')}
        </p>
        <Link to="/login" className="mt-4 inline-block">
          <Button>{t('auth.signIn')}</Button>
        </Link>
      </main>
    )
  }

  const alertRoute = windAlert
    ? routes.find((r) => r.id === windAlert.routeId)
    : undefined

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 pb-24">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">{t('nav.myRoutes')}</h1>
          <p className="mt-1 text-sm text-[var(--color-stone)]">
            {t(routes.length === 1 ? 'myRoutes.savedOne' : 'myRoutes.savedMany', { n: routes.length })}
            {alertsMasterOn ? ` · ${t('myRoutes.alertsOn')}` : ''}
          </p>
        </div>
        <Link to="/route-planner">
          <Button>{t('myRoutes.newRoute')}</Button>
        </Link>
      </div>

      {windAlert && (
        <WindAlertBanner
          alert={windAlert}
          route={alertRoute}
          onDismiss={() => {
            dismissAlert(windAlert.routeId, windAlert.startHour)
            setWindAlert(null)
          }}
        />
      )}

      {!alertsMasterOn && routes.length > 0 && (
        <p className="mb-4 text-sm text-[var(--color-stone)]">
          {t('myRoutes.wantAlert')}{' '}
          <Link to="/perfil" className="font-semibold text-[var(--color-trail)] hover:underline">
            {t('myRoutes.enableInProfile')}
          </Link>
        </p>
      )}

      {alertHint && (
        <p className="mb-4 text-sm text-[var(--color-trail)]">
          {alertHint}{' '}
          {alertHint.includes('Premium') && (
            <Link to="/premium" className="font-semibold underline-offset-2 hover:underline">
              {t('myRoutes.seePremium')}
            </Link>
          )}
        </p>
      )}

      {loading ? (
        <p className="animate-pulse-soft text-sm text-[var(--color-stone)]">{t('common.loadingRoutes')}</p>
      ) : (
        <RouteList
          routes={routes}
          showWindAlertToggle={alertsMasterOn}
          windAlertBusyId={windBusyId}
          visibilityBusyId={visibilityBusyId}
          onToggleWindAlert={(route) => void toggleWindAlert(route)}
          onTogglePublic={async (route) => {
            if (!user) return
            setVisibilityBusyId(route.id)
            setAlertHint(null)
            try {
              if (route.isPublic) {
                await routeRepository.makePrivate(route.id, user.uid)
                setRoutes((prev) =>
                  prev.map((r) => (r.id === route.id ? { ...r, isPublic: false } : r)),
                )
                setAlertHint(t('myRoutes.nowPrivate'))
              } else {
                const published = await routeRepository.publishForShare(user.uid, route, {
                  routeId: route.id,
                })
                setRoutes((prev) =>
                  prev.map((r) =>
                    r.id === route.id
                      ? { ...r, isPublic: true, shareSlug: published.shareSlug }
                      : r,
                  ),
                )
                setAlertHint(t('myRoutes.nowPublic'))
                track('route_shared', { via: 'my_routes_toggle', public: true })
              }
            } catch (error) {
              console.error('[my-routes] visibility', error)
              setAlertHint(t('myRoutes.visibilityError'))
            } finally {
              setVisibilityBusyId(null)
            }
          }}
          onShare={async (route) => {
            if (!user) return
            try {
              const published = await routeRepository.publishForShare(user.uid, route, {
                routeId: route.id,
              })
              const url = getPublicRouteUrl(published.shareSlug)
              setShare({ url, title: route.title })
              setRoutes((prev) =>
                prev.map((r) =>
                  r.id === route.id
                    ? { ...r, isPublic: true, shareSlug: published.shareSlug }
                    : r,
                ),
              )
            } catch (error) {
              console.error('[my-routes] share', error)
              setAlertHint(t('myRoutes.linkError'))
            }
          }}
          onDuplicate={async (route) => {
            if (!user) return
            const copy = await routeRepository.duplicate(user.uid, route)
            setRoutes((prev) => [copy, ...prev])
          }}
          onDelete={async (route) => {
            if (!user) return
            if (!confirm(t('myRoutes.confirmDelete'))) return
            await routeRepository.remove(route.id, user.uid)
            setRoutes((prev) => prev.filter((r) => r.id !== route.id))
          }}
          onExport={(route) => {
            console.log('[gpx] EXPORT BUTTON CLICK source=MyRoutesPage')
            console.log('[gpx] auth=' + (profile?.uid ? 'authenticated uid=' + profile.uid : 'guest'))
            if (!profile && !canExportGpx(null)) {
              alert(t('myRoutes.gpxUsed'))
              return
            }
            void (async () => {
              console.log('[gpx] calling saveGpxFile route=' + route.id)
              if (profile && profile.plan !== 'premium') {
                const { claimServerGpxExport } = await import('@/lib/planSync')
                const claim = await claimServerGpxExport()
                if (!claim?.allowed) {
                  alert(
                    claim?.error === 'quota_unavailable'
                      ? t('myRoutes.gpxQuotaError')
                      : t('myRoutes.gpxUsed'),
                  )
                  return
                }
              }
                const xml = exportRouteToGpx(route)
                console.log('[gpx] exporting route id=' + route.id + ' uid=' + (profile?.uid ?? 'guest'))
                console.log('[gpx] calling saveGpxFile')
                const outcome = await saveGpxFile(xml, `${route.shareSlug || route.id}.gpx`)
                console.log('[gpx] save outcome=' + outcome)
                if (outcome === 'canceled') return
                if (profile && profile.plan !== 'premium') {
                  // The Worker has already atomically consumed the GPX credit.
                  // Do not try to mutate server-owned quota fields from the client.
                  track('free_trial_used', { kind: 'gpx' })
                }
                track('gpx_exported')
            })()
          }}
        />
      )}

      {share && (
        <ShareDialog
          url={share.url}
          title={share.title}
          onClose={() => setShare(null)}
        />
      )}
    </main>
  )
}
