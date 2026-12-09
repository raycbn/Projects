import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { ReportBlockActions } from '@/components/community/ReportBlockActions'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'
import { activityRepository } from '@/services/ActivityRepository'
import { routeRepository } from '@/services/RouteRepository'
import type { Activity, RouteDraft, RouteGeometry, Waypoint } from '@/domain/types'
import {
  formatDistance,
  formatDuration,
  formatElevation,
  formatSpeedKmh,
} from '@/lib/stats'
import {
  closeWhatsAppPlaceholder,
  openWhatsAppPlaceholder,
  shareActivityCard,
} from '@/lib/shareCard'
import { track } from '@/lib/analytics'
import { canSaveRoute } from '@/services/EntitlementService'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

/**
 * Post-ride analysis — Free tier shows more than Strava Free basics
 * (moving time, elev loss, grade, VAM, estimated power/kcal, km splits).
 */
export function ActivityDetailPage() {
  const { t } = useT()
  const { activityId = '' } = useParams()
  const navigate = useNavigate()
  const { user, profile, firebaseReady } = useAuth()
  const [activity, setActivity] = useState<Activity | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [shareBusy, setShareBusy] = useState(false)
  const [publishBusy, setPublishBusy] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [hint, setHint] = useState<string | null>(null)

  usePageMeta({
    title: activity ? `${activity.title} | PedalMap` : `${t('activity.title')} | PedalMap`,
    description: t('activity.metaDesc'),
    path: activityId ? `/actividades/${activityId}` : '/actividades',
  })

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!firebaseReady || !activityRepository.isConfigured() || !activityId) {
        setLoading(false)
        return
      }
      try {
        const row = await activityRepository.getById(activityId)
        if (cancelled) return
        if (!row) {
          setError(t('activity.notFound'))
          return
        }
        if (user && !user.isAnonymous && row.userId !== user.uid && row.isPublic !== true) {
          setError(t('activity.otherAccount'))
          return
        }
        // Public activities are readable by anyone (rules + opt-in). Private only by owner.
        if (
          row.isPublic !== true &&
          (!user || user.isAnonymous || row.userId !== user.uid)
        ) {
          setError(t('activity.notPublic'))
          return
        }
        setActivity(row)
      } catch (err) {
        console.error('[activity detail]', err)
        if (!cancelled) setError(t('activity.loadError'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [activityId, firebaseReady, user])

  const geometry: RouteGeometry | null = useMemo(() => {
    if (!activity || activity.track.length < 2) return null
    return {
      type: 'LineString',
      coordinates: activity.track.map((p) => [p.position.lng, p.position.lat]),
    }
  }, [activity])

  const waypoints: Waypoint[] = useMemo(() => {
    const coords = geometry?.coordinates
    if (!coords || coords.length < 2) return []
    const start = coords[0]
    const end = coords[coords.length - 1]
    return [
      {
        id: 'start',
        name: t('planner.start'),
        kind: 'start',
        order: 0,
        position: { lng: start[0], lat: start[1] },
      },
      {
        id: 'end',
        name: 'Fin',
        kind: 'end',
        order: 1,
        position: { lng: end[0], lat: end[1] },
      },
    ]
  }, [geometry])

  async function handleWhatsAppShare() {
    if (!activity) return
    const waWindow = openWhatsAppPlaceholder()
    setShareBusy(true)
    setHint(null)
    try {
      const url = `${window.location.origin}/actividades/${activity.id}`
      const result = await shareActivityCard(
        {
          title: activity.title,
          distanceMeters: activity.stats.distanceMeters,
          elevationGainMeters: activity.stats.elevationGainMeters,
          durationSeconds: activity.stats.movingTimeSeconds ?? activity.stats.durationSeconds,
          bikeType: activity.bikeType,
        },
        url,
        { waWindow },
      )
      setHint(
        result === 'whatsapp'
          ? t('activity.waOpened')
          : result === 'copied'
            ? t('activity.messageCopied')
            : t('activity.cardReady'),
      )
      track('activity_shared', { via: 'whatsapp' })
    } catch (err) {
      closeWhatsAppPlaceholder(waWindow)
      console.error('[activity share]', err)
      setHint(t('activity.shareError'))
    } finally {
      setShareBusy(false)
    }
  }

  async function handlePublishExplore() {
    if (!activity || !geometry || !user || user.isAnonymous) {
      setHint(t('activity.signInToPublish'))
      return
    }
    const entitlement = canSaveRoute(profile)
    if (!entitlement.ok) {
      setHint(t('ready.freeLimit'))
      return
    }
    setPublishBusy(true)
    setHint(null)
    try {
      const draft: RouteDraft = {
        title: activity.title || t('activity.publishedDefault'),
        type: 'a_to_b',
        bikeType: activity.bikeType,
        preferences: [],
        waypoints,
        geometry,
        elevationProfile: activity.track.map((p) => ({
          distanceMeters: 0,
          elevationMeters: p.elevationMeters ?? 0,
          position: p.position,
        })),
        stats: {
          distanceMeters: activity.stats.distanceMeters,
          elevationGainMeters: activity.stats.elevationGainMeters,
          elevationLossMeters: activity.stats.elevationLossMeters ?? 0,
          estimatedDurationSeconds: activity.stats.durationSeconds,
          difficulty: 'moderate',
        },
      }
      const published = await routeRepository.publishForShare(user.uid, draft)
      setHint(t('activity.published', { path: `/route/${published.shareSlug}` }))
      track('route_shared', { via: 'activity_publish', public: true })
    } catch (err) {
      console.error('[activity publish]', err)
      setHint(t('activity.publishError'))
    } finally {
      setPublishBusy(false)
    }
  }

  async function handleDelete() {
    if (!activity || !user || user.isAnonymous || activity.userId !== user.uid) return
    if (!confirm(t('activities.confirmDelete'))) return
    setDeleteBusy(true)
    try {
      await activityRepository.remove(activity.id, user.uid)
      track('activity_deleted', { source: activity.source ?? 'gps' })
      navigate('/actividades', { replace: true })
    } catch (err) {
      console.error('[activity delete]', err)
      setHint(t('activities.deleteError'))
      setDeleteBusy(false)
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-sm text-[var(--color-stone)]">{t('activity.loadingAnalysis')}</p>
      </main>
    )
  }

  if (error || !activity) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-sm text-red-700">{error || t('activity.unavailable')}</p>
        <Link to="/actividades" className="mt-4 inline-block">
          <Button variant="ghost">{t('common.back')}</Button>
        </Link>
      </main>
    )
  }

  const s = activity.stats
  const power = s.estimatedPowerWatts ?? s.averagePowerWatts

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 pb-28">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
            {t('activity.saved')}
          </p>
          <h1 className="route-title mt-2">{activity.title}</h1>
          <p className="mt-1 text-sm text-[var(--color-stone)]">
            {new Date(activity.startedAt).toLocaleString(APP_LOCALE)} · análisis Free incluido
          </p>
        </div>
        <Link to="/actividades">
          <Button variant="ghost">{t('activity.history')}</Button>
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={shareBusy}
          onClick={() => void handleWhatsAppShare()}
        >
          {shareBusy ? t('nearby.preparing') : 'WhatsApp'}
        </Button>
        <Button
          variant="ghost"
          disabled={shareBusy}
          onClick={() => {
            if (!activity) return
            setShareBusy(true)
            void shareActivityCard(
              {
                title: activity.title,
                distanceMeters: activity.stats.distanceMeters,
                elevationGainMeters: activity.stats.elevationGainMeters,
                durationSeconds: activity.stats.movingTimeSeconds ?? activity.stats.durationSeconds,
                bikeType: activity.bikeType,
              },
              `${window.location.origin}/actividades/${activity.id}`,
              { alsoInstagram: true },
            )
              .then(() => {
                setHint(t('activity.igCard'))
                track('activity_shared', { via: 'instagram' })
              })
              .catch(() => setHint(t('activity.cardError')))
              .finally(() => setShareBusy(false))
          }}
        >
          Instagram
        </Button>
        {user && activity.userId === user.uid && activity.source === 'strava' ? (
          <span className="inline-flex min-h-11 items-center text-xs text-[var(--color-stone)]">
            {t('activity.stravaPrivate')}
          </span>
        ) : user && activity.userId === user.uid ? (
          <Button
            variant="ghost"
            onClick={() => {
              const next = !activity.isPublic
              if (next && !profile?.notifications?.activitiesPublic) {
                setHint(
                  t('activity.enablePublicFirst'),
                )
                return
              }
              void activityRepository
                .setPublic(activity.id, next)
                .then(() => {
                  setActivity({ ...activity, isPublic: next })
                  setHint(next ? t('activity.nowPublic') : t('activity.nowPrivate'))
                })
                .catch(() => setHint(t('activity.visibilityError')))
            }}
          >
            {activity.isPublic ? t('routeCard.makePrivate') : t('routeCard.makePublic')}
          </Button>
        ) : null}
        {user && !user.isAnonymous && activity.userId === user.uid ? (
          <Button
            variant="ghost"
            className="!text-[var(--color-danger)]"
            disabled={deleteBusy}
            onClick={() => void handleDelete()}
          >
            {deleteBusy ? t('activity.deleting') : t('routeCard.delete')}
          </Button>
        ) : null}
        {user && !user.isAnonymous && geometry ? (
          <Button
            variant="ghost"
            disabled={publishBusy}
            onClick={() => void handlePublishExplore()}
          >
            {publishBusy ? t('activity.publishing') : t('activity.publish')}
          </Button>
        ) : null}
      </div>
      {hint ? <p className="mt-2 text-sm text-[var(--color-stone)]">{hint}</p> : null}

      <section className="mt-6 h-56 overflow-hidden rounded-2xl bg-[var(--color-fog)] ring-1 ring-[var(--color-fog)]">
        <Suspense
          fallback={
            <p className="flex h-full items-center justify-center text-sm text-[var(--color-stone)]">
              {t('activity.mapLoading')}
            </p>
          }
        >
          <MapView
            className="h-full w-full"
            waypoints={waypoints}
            geometry={geometry}
            fitKey={activity.id}
          />
        </Suspense>
      </section>

      <section className="mt-6">
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">
          {t('activity.moreThanBasics')}
        </h2>
        <p className="mt-1 text-sm text-[var(--color-stone)]">
          {t('activity.freeIncludes')}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Metric label={t('summary.distance')} value={formatDistance(s.distanceMeters)} />
          <Metric
            label={t('activity.moving')}
            value={formatDuration(s.movingTimeSeconds ?? s.durationSeconds)}
          />
          <Metric label={t('activity.totalTime')} value={formatDuration(s.durationSeconds)} />
          <Metric label={t('activity.gain')} value={formatElevation(s.elevationGainMeters)} />
          <Metric
            label={t('activity.loss')}
            value={
              s.elevationLossMeters !== undefined
                ? formatElevation(-Math.abs(s.elevationLossMeters))
                : '—'
            }
          />
          <Metric
            label={t('activity.avgSpeed')}
            value={
              s.averageSpeedMetersPerSecond !== undefined
                ? formatSpeedKmh(s.averageSpeedMetersPerSecond)
                : '—'
            }
          />
          <Metric
            label={t('activity.maxSpeed')}
            value={
              s.maxSpeedMetersPerSecond !== undefined
                ? formatSpeedKmh(s.maxSpeedMetersPerSecond)
                : '—'
            }
          />
          <Metric label={t('activity.power')} value={power !== undefined ? `${power} W` : '—'} />
          <Metric
            label="VAM"
            value={s.vamMetersPerHour !== undefined ? `${s.vamMetersPerHour} m/h` : '—'}
          />
          <Metric
            label={t('activity.avgGrade')}
            value={s.averageGradePercent !== undefined ? `${s.averageGradePercent} %` : '—'}
          />
          <Metric
            label={t('activity.maxGrade')}
            value={s.maxGradePercent !== undefined ? `${s.maxGradePercent} %` : '—'}
          />
          <Metric
            label={t('activity.energy')}
            value={
              s.estimatedCaloriesKcal !== undefined ? `${s.estimatedCaloriesKcal} kcal` : '—'
            }
          />
          {s.averageHeartRateBpm !== undefined && (
            <Metric label={t('activity.avgHr')} value={`${s.averageHeartRateBpm} ppm`} />
          )}
          {s.averageCadenceRpm !== undefined && (
            <Metric label={t('activity.cadence')} value={`${s.averageCadenceRpm} rpm`} />
          )}
          {s.coastingPercent !== undefined && (
            <Metric label={t('activity.coasting')} value={`${s.coastingPercent} %`} />
          )}
        </div>
      </section>

      {s.splits && s.splits.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">
            {t('activity.splits')}
          </h2>
          <ul className="mt-3 divide-y divide-[var(--color-fog)]">
            {s.splits.map((split) => (
              <li
                key={split.index}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="font-semibold text-[var(--color-forest)]">{t('activity.km', { n: split.index })}</span>
                <span className="text-[var(--color-stone)]">
                  {formatDuration(split.durationSeconds)} ·{' '}
                  {formatSpeedKmh(split.averageSpeedMetersPerSecond)}
                  {split.elevationGainMeters > 0
                    ? ` · ${formatElevation(split.elevationGainMeters)}`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8">
        <Link to="/actividad">
          <Button>{t('activity.newGps')}</Button>
        </Link>
      </div>
      {!user || activity.userId !== user.uid ? (
        <ReportBlockActions
          className="mt-8 border-t border-[var(--color-fog)] pt-4"
          targetType="activity"
          targetId={activity.id}
          ownerId={activity.userId}
          returnTo={`/actividades/${activity.id}`}
          onBlocked={() => navigate('/explorar')}
        />
      ) : null}
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--color-mist)]/60 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-stone)]">
        {label}
      </p>
      <p className="mt-0.5 font-display text-lg font-bold text-[var(--color-forest)]">{value}</p>
    </div>
  )
}
