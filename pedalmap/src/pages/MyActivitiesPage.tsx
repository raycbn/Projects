import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'
import { activityRepository } from '@/services/ActivityRepository'
import {
  gpsSyncService,
  type GpsProviderId,
  type GpsProviderStatus,
} from '@/services/GpsSyncService'
import { stravaService } from '@/services/StravaService'
import { healthConnectService } from '@/services/HealthConnectService'
import type { Activity, ActivityTrackPoint } from '@/domain/types'
import {
  formatDistance,
  formatDuration,
  formatElevation,
  formatSpeedKmh,
} from '@/lib/stats'
import { parseGpx } from '@/lib/gpx'
import { track } from '@/lib/analytics'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'

export function MyActivitiesPage() {
  const { t, tRich } = useT()
  usePageMeta({
    title: `${t('activities.title')} | PedalMap`,
    description:
      t('activities.metaDesc'),
    path: '/actividades',
    noindex: true,
  })

  const { user, firebaseReady, loading: authLoading } = useAuth()
  const [params] = useSearchParams()
  const [items, setItems] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [providers, setProviders] = useState<GpsProviderStatus[]>([])
  const [gpsStatusLoading, setGpsStatusLoading] = useState(false)
  const [busyProvider, setBusyProvider] = useState<GpsProviderId | null>(null)
  const [cloudConfigured, setCloudConfigured] = useState(false)
  const [cloudConnected, setCloudConnected] = useState(false)
  const [cloudBusy, setCloudBusy] = useState(false)
  const [importBusy, setImportBusy] = useState(false)
  const [deleteBusyId, setDeleteBusyId] = useState<string | null>(null)

  async function reload() {
    if (!user || user.isAnonymous || !activityRepository.isConfigured()) return
    const list = await activityRepository.listForUser(user.uid)
    setItems(list)
  }

  async function refreshCloudStatus() {
    if (!stravaService.isApiReady()) {
      setCloudConfigured(false)
      setCloudConnected(false)
      return
    }
    try {
      const st = await stravaService.status()
      setCloudConfigured(st.configured)
      setCloudConnected(st.connected)
    } catch (err) {
      console.warn('[activities] cloud status', err)
    }
  }

  async function pullCloudRides(announce = true) {
    if (!user || user.isAnonymous) return
    setCloudBusy(true)
    if (announce) setMessage(t('activities.fetching'))
    try {
      const result = await stravaService.syncRecentToPedalMap(user.uid, (uid, input) =>
        activityRepository.importFinished(uid, input),
      )
      await reload()
      setMessage(
        result.imported > 0
          ? t('activities.importedN', { n: result.imported }) +
              (result.skipped ? ` · ${t('activities.skippedN', { n: result.skipped })}` : '') +
              t('activities.openBelow')
          : result.skipped
            ? t('activities.noNewBike')
            : t('activities.noneRecent'),
      )
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('activities.fetchError'))
    } finally {
      setCloudBusy(false)
    }
  }

  useEffect(() => {
    const gpsFlag = params.get('gps')
    const provider = params.get('provider')
    if (gpsFlag === 'connected') {
      setMessage(
        provider === 'wahoo'
          ? t('activities.wahooConnected')
          : t('activities.providerConnected', { provider: provider || 'GPS' }),
      )
    }
    if (gpsFlag === 'error') {
      setMessage(t('activities.gpsConnectError', { reason: params.get('reason') || 'error' }))
    }

    const stravaFlag = params.get('strava')
    if (stravaFlag === 'connected') {
      setCloudConnected(true)
      setMessage(t('activities.syncOnFetching'))
    }
    if (stravaFlag === 'error') {
      const reason = params.get('reason') || 'error'
      const messages: Record<string, string> = {
        missing_activity_scope: t('activities.stravaScope'),
        app_inactive_subscription: t('activities.stravaInactive'),
        forbidden_probe: t('activities.stravaForbidden'),
      }
      setMessage(messages[reason] || t('activities.syncEnableErrorReason', { reason }))
    }
  }, [params])

  // App Android con Health Connect conectado: trae las salidas nuevas al abrir Actividades
  // (Android no deja leer recorridos de otras apps en segundo plano). Una vez por sesión.
  useEffect(() => {
    if (!user || user.isAnonymous || !firebaseReady) return
    let cancelled = false
    void (async () => {
      try {
        if (sessionStorage.getItem('pm_hc_synced') === '1') return
        const hc = await healthConnectService.availability()
        if (!hc?.declared || !hc.granted) return
        sessionStorage.setItem('pm_hc_synced', '1')
        const known = new Set(items.map((a) => a.externalId).filter((x): x is string => Boolean(x)))
        const r = await healthConnectService.syncRecent((input) => activityRepository.importFinished(user.uid, input), known)
        if (!cancelled && r.imported > 0) {
          await reload()
          setMessage(`${r.imported} salidas nuevas desde Health Connect.`)
        }
      } catch (err) {
        console.warn('[activities] health connect', err)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, firebaseReady])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (authLoading) return
      if (!user || user.isAnonymous || !firebaseReady || !activityRepository.isConfigured()) {
        setLoading(false)
        return
      }
      // Keep GPS / cloud status independent of the activities query so a missing
      // Firestore index never hides the sync button.
      void (async () => {
        try {
          if (gpsSyncService.isApiReady()) {
            setGpsStatusLoading(true)
            const st = await gpsSyncService.status()
            if (!cancelled) setProviders(st)
          }
        } catch (err) {
          console.warn('[activities] gps status', err)
          // Keep Wahoo connectable even if status fails — oauth/start is the source of truth.
          if (!cancelled) {
            setProviders((prev) =>
              prev.length
                ? prev
                : [
                    {
                      id: 'wahoo',
                      label: 'Wahoo',
                      configured: true,
                      connected: false,
                      externalUserId: null,
                    },
                  ],
            )
          }
        } finally {
          if (!cancelled) setGpsStatusLoading(false)
        }
        if (!cancelled) await refreshCloudStatus()
        if (!cancelled && params.get('strava') === 'connected') {
          await pullCloudRides(false)
        }
        // After Wahoo OAuth, pull recent workouts once (webhooks cover future rides).
        if (
          !cancelled &&
          params.get('gps') === 'connected' &&
          (params.get('provider') === 'wahoo' || params.get('provider') === 'polar') &&
          gpsSyncService.isApiReady()
        ) {
          const brandId = params.get('provider') as 'wahoo' | 'polar'
          const brandLabel = brandId === 'polar' ? 'Polar' : 'Wahoo'
          try {
            const result = await gpsSyncService.sync(brandId)
            if (!cancelled) {
              await reload()
              setMessage(
                result.imported > 0
                  ? t('activities.brandReadyN', { brand: brandLabel, n: result.imported })
                  : t('activities.brandReadyNone', { brand: brandLabel }),
              )
              const st = await gpsSyncService.status()
              if (!cancelled) setProviders(st)
            }
          } catch (err) {
            console.warn('[activities] wahoo auto-sync', err)
            if (!cancelled) {
              setMessage(
                err instanceof Error
                  ? t('activities.brandSyncFailedDetail', { brand: brandLabel, detail: err.message })
                  : t('activities.brandSyncFailed', { brand: brandLabel }),
              )
            }
          }
        }
      })()

      // Primero lo guardado en el móvil (al instante) y después lo del servidor.
      let fresh = false
      void activityRepository.listForUserCached(user.uid).then((cached) => {
        if (cached && !cancelled && !fresh) {
          setItems(cached)
          setLoading(false)
        }
      })
      try {
        const list = await activityRepository.listForUser(user.uid)
        fresh = true
        if (!cancelled) setItems(list)
      } catch (err) {
        console.error('[activities]', err)
        if (!cancelled) setError(t('activities.loadError'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot load + oauth return
  }, [user, firebaseReady, authLoading])

  async function connect(provider: GpsProviderId) {
    setBusyProvider(provider)
    setMessage(null)
    try {
      if (!gpsSyncService.isApiReady()) {
        throw new Error(t('connect.noApi'))
      }
      const { url } = await gpsSyncService.startConnect(provider)
      // Full navigation (more reliable on mobile than assign after await).
      window.location.href = url
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.openError'))
      setBusyProvider(null)
    }
  }

  async function disconnect(provider: GpsProviderId) {
    setBusyProvider(provider)
    try {
      await gpsSyncService.disconnect(provider)
      setProviders((prev) =>
        prev.map((p) => (p.id === provider ? { ...p, connected: false, externalUserId: null } : p)),
      )
      setMessage(`${provider} desconectado.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.disconnectError'))
    } finally {
      setBusyProvider(null)
    }
  }

  async function syncNow(provider: GpsProviderId) {
    setBusyProvider(provider)
    setMessage(null)
    try {
      const result = await gpsSyncService.sync(provider)
      await reload()
      setMessage(t('connect.syncResult', { provider, imported: result.imported, skipped: result.skipped }))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.syncError'))
    } finally {
      setBusyProvider(null)
    }
  }

  async function connectCloudBridge() {
    setCloudBusy(true)
    setMessage(
      t('activities.openingAuth'),
    )
    try {
      const { url } = await stravaService.startConnect()
      // Brief OAuth hop only — callback always returns to /actividades?strava=connected.
      window.location.assign(url)
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : t('activities.cloudSyncError'),
      )
      setCloudBusy(false)
    }
  }

  async function disconnectCloudBridge() {
    setCloudBusy(true)
    try {
      await stravaService.disconnect()
      setCloudConnected(false)
      setMessage(t('activities.syncOff'))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('activities.disableError'))
    } finally {
      setCloudBusy(false)
    }
  }

  async function importGpxFile(file: File) {
    if (!user || user.isAnonymous) {
      setMessage(t('activities.signInToImport'))
      return
    }
    const lower = file.name.toLowerCase()
    if (lower.endsWith('.fit')) {
      setMessage(
        t('activities.fitHint'),
      )
      return
    }
    setImportBusy(true)
    setMessage(null)
    try {
      const text = await file.text()
      const imported = parseGpx(text)
      const trackPoints: ActivityTrackPoint[] = imported.points.map((p) => ({
        position: { lat: p.lat, lng: p.lng },
        elevationMeters: p.elevationMeters,
        recordedAt: p.time || new Date().toISOString(),
      }))
      const startedAt = trackPoints[0]?.recordedAt || new Date().toISOString()
      const finishedAt =
        trackPoints[trackPoints.length - 1]?.recordedAt || new Date().toISOString()
      const { activity, created } = await activityRepository.importFinished(user.uid, {
        title: imported.name || file.name.replace(/\.[^.]+$/, ''),
        status: 'finished',
        bikeType: 'road',
        source: 'gpx',
        externalId: `gpx:${file.name}:${Math.round(imported.distanceMeters)}`,
        startedAt,
        finishedAt,
        track: trackPoints,
        stats: {
          distanceMeters: Math.round(imported.distanceMeters),
          durationSeconds: Math.max(
            0,
            Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000),
          ),
          elevationGainMeters: 0,
        },
      })
      await reload()
      setMessage(
        created
          ? t('activities.imported', { title: activity.title })
          : t('activities.alreadyHere', { title: activity.title }),
      )
      track('gpx_imported', { distance_m: activity.stats.distanceMeters })
    } catch (err) {
      console.error('[activities] import', err)
      setMessage(err instanceof Error ? err.message : t('activities.importError'))
    } finally {
      setImportBusy(false)
    }
  }

  async function handleDeleteActivity(activityId: string) {
    if (!user || user.isAnonymous) return
    if (!confirm(t('activities.confirmDelete'))) return
    setDeleteBusyId(activityId)
    try {
      await activityRepository.remove(activityId, user.uid)
      setItems((prev) => prev.filter((row) => row.id !== activityId))
      track('activity_deleted', { via: 'list' })
    } catch (err) {
      console.error('[activities] delete', err)
      setMessage(t('activities.deleteError'))
    } finally {
      setDeleteBusyId(null)
    }
  }

  const list: GpsProviderStatus[] =
    providers.length > 0
      ? providers
      : [
          {
            id: 'wahoo',
            label: 'Wahoo',
            // Optimistic: secrets are live; status confirms when it arrives.
            configured: true,
            connected: false,
            externalUserId: null,
          },
          {
            id: 'igpsport',
            label: 'iGPSPORT',
            configured: false,
            connected: false,
            externalUserId: null,
          },
          {
            id: 'garmin',
            label: 'Garmin',
            configured: false,
            connected: false,
            externalUserId: null,
          },
        ]
  const wahoo =
    list.find((p) => p.id === 'wahoo') ??
    ({
      id: 'wahoo' as const,
      label: 'Wahoo',
      configured: true,
      connected: false,
      externalUserId: null,
    } satisfies GpsProviderStatus)

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 pb-28">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
            GPS
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[var(--color-forest)]">
            {t('activities.title')}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--color-stone)]">
            {t('activities.intro')}
          </p>
        </div>
        <Link to="/actividad" className="w-full shrink-0 sm:w-auto">
          <Button className="w-full sm:w-auto">{t('activities.new')}</Button>
        </Link>
      </div>

      <section
        id="importar"
        className="mt-6 scroll-mt-24 rounded-2xl bg-white/90 p-4 ring-1 ring-[var(--color-fog)]"
      >
        <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">
          {t('connect.importTitle')}
        </h2>
        <p className="mt-1 text-sm text-[var(--color-stone)]">
          {t('activities.importBody')}
        </p>
        {user && !user.isAnonymous ? (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2">
            <span className="rounded-xl bg-[var(--color-signal)] px-3 py-2 text-sm font-semibold text-[var(--color-ink)]">
              {importBusy ? t('activities.importing') : t('activities.chooseFile')}
            </span>
            <input
              type="file"
              accept=".gpx,.fit,application/gpx+xml"
              className="sr-only"
              disabled={importBusy}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void importGpxFile(file)
              }}
            />
          </label>
        ) : (
          <p className="mt-3 text-sm text-[var(--color-stone)]">
            <Link to="/login" className="font-semibold text-[var(--color-trail)]">
              {t('connect.signIn')}
            </Link>{' '}
            {t('activities.toImport')}
          </p>
        )}
      </section>

      <section
        id="wahoo"
        className="mt-6 scroll-mt-24 rounded-2xl bg-[var(--color-mist)]/50 p-4 ring-1 ring-[var(--color-fog)]"
      >
        <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">
          {t('activities.connectYourGps')}
        </h2>
        <p className="mt-1 text-sm text-[var(--color-stone)]">
          {t('activities.wahooOfficial')}
        </p>
        {authLoading ? (
        <p className="mt-6 text-sm text-[var(--color-stone)]">{t('activities.checkingSession')}</p>
      ) : !user || user.isAnonymous ? (
          <p className="mt-3 text-sm text-[var(--color-stone)]">
            <Link to="/login" className="font-semibold text-[var(--color-trail)]">
              {t('connect.signIn')}
            </Link>{' '}
            {t('activities.toLinkGps')}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl bg-[var(--color-forest)] px-4 py-4 text-white">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-bold">Wahoo</p>
                  <p className="mt-1 text-sm text-white/80">
                    {gpsStatusLoading
                      ? t('activities.checkingConnection')
                      : wahoo.connected
                        ? t('activities.wahooConnectedShort')
                        : t('activities.wahooPitch')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {wahoo.connected ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        className="!bg-[var(--color-signal)] !text-[var(--color-ink)]"
                        disabled={busyProvider === 'wahoo'}
                        onClick={() => void syncNow('wahoo')}
                      >
                        {t('activities.syncNow')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="!border-white/40 !text-white"
                        disabled={busyProvider === 'wahoo'}
                        onClick={() => void disconnect('wahoo')}
                      >
                        {t('planner.remove')}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      className="!bg-[var(--color-signal)] !text-[var(--color-ink)]"
                      disabled={busyProvider === 'wahoo' || gpsStatusLoading}
                      onClick={() => void connect('wahoo')}
                    >
                      {busyProvider === 'wahoo' ? t('connect.opening', { name: 'Wahoo' }) : t('connect.connectTo', { name: 'Wahoo' })}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {message ? (
          <p className="mt-3 rounded-xl bg-white/90 px-3 py-2 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]">
            {message}
          </p>
        ) : null}
      </section>

      <section
        id="gps-cloud"
        className="mt-4 scroll-mt-24 rounded-2xl bg-white/90 p-4 ring-1 ring-[var(--color-fog)]"
      >
        <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">
          {t('activities.otherGpsTitle')}
        </h2>
        <p className="mt-1 text-sm text-[var(--color-stone)]">
          {tRich('activities.otherGpsBody', { here: <strong className="font-semibold text-[var(--color-forest)]">{t('activities.bringHere')}</strong> })}
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--color-stone)]">
          <li>{t('activities.bullet1')}</li>
          <li>{t('activities.bullet2')}</li>
          <li>{t('activities.bullet3')}</li>
        </ul>

        {!user || user.isAnonymous ? (
          <p className="mt-3 text-sm text-[var(--color-stone)]">
            <Link to="/login" className="font-semibold text-[var(--color-trail)]">
              {t('connect.signIn')}
            </Link>{' '}
            {t('activities.toEnableSync')}
          </p>
        ) : !cloudConfigured ? (
          <p className="mt-4 rounded-xl bg-[var(--color-mist)] px-3 py-2 text-sm text-[var(--color-stone)]">
            {t('activities.cloudNotReady')}
          </p>
        ) : !cloudConnected ? (
          <div className="mt-4 space-y-2">
            <Button disabled={cloudBusy} onClick={() => void connectCloudBridge()}>
              {cloudBusy ? t('connect.openingShort') : `${t('connect.enableSync')} → PedalMap`}
            </Button>
            <p className="text-xs text-[var(--color-stone)]">
              {tRich('activities.authBody', { back: <strong className="font-semibold text-[var(--color-forest)]">{t('activities.alwaysBack')}</strong> })}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm font-semibold text-[var(--color-forest)]">
              {t('activities.syncActive')}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={cloudBusy} onClick={() => void pullCloudRides(true)}>
                {cloudBusy ? t('activities.importing') : t('activities.bringToPedalmap')}
              </Button>
              <Button variant="ghost" disabled={cloudBusy} onClick={() => void disconnectCloudBridge()}>
                {t('activities.disableSync')}
              </Button>
            </div>
            <p className="text-xs text-[var(--color-stone)]">
              {t('activities.flow')}
            </p>
          </div>
        )}
      </section>

      {message && (
        <p className="mt-4 rounded-xl bg-white px-3 py-2 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]">
          {message}
        </p>
      )}

      {!user || user.isAnonymous ? (
        <p className="mt-6 text-sm text-[var(--color-stone)]">
          <Link to="/login" className="font-semibold text-[var(--color-trail)]">
            {t('connect.signIn')}
          </Link>{' '}
          {t('activities.toRecord')}
        </p>
      ) : loading ? (
        <p className="mt-6 text-sm text-[var(--color-stone)]">{t('common.loading')}</p>
      ) : error ? (
        <p className="mt-6 text-sm text-red-700">{error}</p>
      ) : items.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--color-stone)]">
          {t('activities.empty')}{' '}
          <Link to="/actividad" className="font-semibold text-[var(--color-trail)]">
            {t('activities.startRecording')}
          </Link>{' '}
          {t('activities.orEnableSync')}
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((a) => (
            <li
              key={a.id}
              className="rounded-2xl bg-white/80 ring-1 ring-[var(--color-fog)] transition hover:bg-[var(--color-mist)]/40"
            >
              <div className="flex items-start gap-2 px-4 py-3">
                <Link to={`/actividades/${a.id}`} className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="route-title-card">{a.title}</p>
                      <p className="text-xs text-[var(--color-stone)]">
                        {new Date(a.startedAt).toLocaleString(APP_LOCALE)}
                        {a.source === 'strava' ? ` · ${t('activities.importedTag')}` : a.source && a.source !== 'gps' ? ` · ${a.source}` : ''}
                        {a.status !== 'finished' ? ` · ${a.status}` : ''}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-[var(--color-forest)]">
                      {formatDistance(a.stats.distanceMeters)}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-[var(--color-stone)]">
                    {formatDuration(a.stats.movingTimeSeconds ?? a.stats.durationSeconds)} {t('activities.movingShort')} ·{' '}
                    {formatElevation(a.stats.elevationGainMeters)}
                    {a.stats.averageSpeedMetersPerSecond !== undefined
                      ? ` · ${formatSpeedKmh(a.stats.averageSpeedMetersPerSecond)}`
                      : ''}
                    {a.stats.estimatedPowerWatts !== undefined ||
                    a.stats.averagePowerWatts !== undefined
                      ? ` · ${a.stats.estimatedPowerWatts ?? a.stats.averagePowerWatts} W`
                      : ''}
                  </p>
                </Link>
                <button
                  type="button"
                  className="shrink-0 pt-0.5 text-sm font-semibold text-[var(--color-danger)]"
                  disabled={deleteBusyId === a.id}
                  onClick={() => void handleDeleteActivity(a.id)}
                >
                  {deleteBusyId === a.id ? '…' : t('routeCard.delete')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
