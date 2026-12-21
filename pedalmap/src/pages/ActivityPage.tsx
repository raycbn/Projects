import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { useGeolocation } from '@/hooks/useGeolocation'
import { usePageMeta } from '@/hooks/usePageMeta'
import {
  activityRepository,
  computeActivityStats,
} from '@/services/ActivityRepository'
import type { Activity, ActivityTrackPoint, BikeType, RouteGeometry, Waypoint } from '@/domain/types'
import { formatDistance, formatDuration, formatElevation, haversineMeters } from '@/lib/stats'
import { track } from '@/lib/analytics'
import { takeGpsRoute, type GpsRoutePacket } from '@/lib/gpsRouteHandoff'
import {
  clearActivityCheckpoint,
  loadLatestActivityCheckpoint,
  saveActivityCheckpoint,
} from '@/lib/activityCheckpoint'
import { requestScreenWakeLock, type WakeLockHandle } from '@/lib/wakeLock'
import { appendNativePoints, nativeRecorder, RATIONALE_KEY } from '@/lib/nativeRecorder'
import { useT } from '@/i18n/i18n'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

/** Ignore phone GPS jitter: require real movement (or first fix). */
const GPS_MAX_ACCURACY_M = 80
const GPS_MIN_MOVE_M = 4
/** Cada cuánto lee la web los puntos que graba el servicio nativo (A04). */
const NATIVE_POLL_MS = 3000

function readRationaleSeen(): boolean {
  try {
    return localStorage.getItem(RATIONALE_KEY) === '1'
  } catch {
    return false
  }
}

function shouldAcceptGpsSample(
  prev: ActivityTrackPoint[],
  sample: { position: { lat: number; lng: number }; accuracyMeters?: number },
): boolean {
  if (prev.length === 0) return true
  if (sample.accuracyMeters != null && sample.accuracyMeters > GPS_MAX_ACCURACY_M) {
    return false
  }
  const last = prev[prev.length - 1]
  const moved = haversineMeters(last.position, sample.position)
  const minMove = Math.max(
    GPS_MIN_MOVE_M,
    sample.accuracyMeters != null ? sample.accuracyMeters * 0.35 : GPS_MIN_MOVE_M,
  )
  return moved >= minMove
}

/** Pide la ubicación al navegador; devuelve la clave del mensaje de error o null. */
async function askWebLocation(): Promise<
  'record.permission' | 'record.noSignal' | 'record.timeout' | 'record.locationError' | null
> {
  try {
    await new Promise<void>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve(),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
      )
    })
    return null
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? Number(err.code) : 0
    if (code === 1) return 'record.permission'
    if (code === 2) return 'record.noSignal'
    if (code === 3) return 'record.timeout'
    return 'record.locationError'
  }
}

export function ActivityPage() {
  const { t } = useT()
  usePageMeta({
    title: `${t('record.title')} | PedalMap`,
    description: t('record.metaDesc'),
    path: '/actividad',
    noindex: true,
  })

  const { user, firebaseReady } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [activity, setActivity] = useState<Activity | null>(null)
  const [localTrack, setLocalTrack] = useState<ActivityTrackPoint[]>([])
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused' | 'finished'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [plannedRoute, setPlannedRoute] = useState<GpsRoutePacket | null>(null)
  const [bikeType] = useState<BikeType>((params.get('bike') as BikeType) || 'road')
  const title = params.get('title') || plannedRoute?.title || t('record.defaultTitle')
  const routeId = params.get('routeId') || undefined
  const lastFlushAt = useRef(0)
  const lastFlushLen = useRef(0)
  const wakeLockRef = useRef<WakeLockHandle | null>(null)
  const trackRef = useRef<ActivityTrackPoint[]>([])
  const activityRef = useRef<Activity | null>(null)
  const pausedTotalMs = useRef(0)
  const pauseStartedAtMs = useRef<number | null>(null)
  const [clockMs, setClockMs] = useState(() => Date.now())
  // Grabación en segundo plano de la app Android (A04): `nativeMode` = la AAB trae el servicio;
  // `nativeLinked` = la actividad actual la está grabando el servicio (la web solo lee sus puntos).
  const [nativeMode, setNativeMode] = useState(false)
  const [nativeLinked, setNativeLinked] = useState(false)
  const [showRationale, setShowRationale] = useState(false)
  const [nativeChecked, setNativeChecked] = useState(false)
  const [nativeRestoreTried, setNativeRestoreTried] = useState(false)
  const nativeCursor = useRef(0)
  const finalizeRequested = useRef(false)

  useEffect(() => {
    setPlannedRoute(takeGpsRoute())
  }, [])

  useEffect(() => {
    let cancelled = false
    void nativeRecorder.available().then((ok) => {
      if (cancelled) return
      setNativeMode(ok)
      setNativeChecked(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Live clock while recording so Tiempo updates every second (not only on GPS ticks).
  useEffect(() => {
    if (status !== 'recording') return
    const id = window.setInterval(() => setClockMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [status])

  useEffect(() => {
    trackRef.current = localTrack
  }, [localTrack])
  useEffect(() => {
    activityRef.current = activity
  }, [activity])

  const liveDurationSeconds = useMemo(() => {
    if (!activity) return 0
    if (status === 'finished') {
      return activity.stats?.durationSeconds ?? 0
    }
    const startMs = Date.parse(activity.startedAt)
    let paused = pausedTotalMs.current
    if (status === 'paused' && pauseStartedAtMs.current != null) {
      paused += Date.now() - pauseStartedAtMs.current
    }
    const endMs =
      status === 'paused' && pauseStartedAtMs.current != null
        ? pauseStartedAtMs.current
        : clockMs
    return Math.max(0, Math.round((endMs - startMs - paused) / 1000))
  }, [activity, status, clockMs])

  const liveStats = useMemo(() => {
    if (!activity) {
      return {
        distanceMeters: 0,
        durationSeconds: 0,
        elevationGainMeters: 0,
      }
    }
    return computeActivityStats(localTrack, activity.startedAt, undefined, {
      durationSeconds: liveDurationSeconds,
      elevationThresholdMeters: 3,
    })
  }, [localTrack, activity, liveDurationSeconds])

  // Restore unfinished ride from local checkpoint (survives tab close).
  useEffect(() => {
    if (!user || user.isAnonymous || status !== 'idle') return
    const ckpt = loadLatestActivityCheckpoint()
    if (!ckpt || ckpt.userId !== user.uid) return
    if (ckpt.status !== 'recording' && ckpt.status !== 'paused') return
    pausedTotalMs.current = ckpt.pausedMs ?? 0
    pauseStartedAtMs.current = ckpt.status === 'paused' ? Date.now() : null
    setClockMs(Date.now())
    setActivity({
      id: ckpt.activityId,
      userId: ckpt.userId,
      routeId: ckpt.routeId,
      title: ckpt.title,
      status: ckpt.status,
      bikeType: ckpt.bikeType,
      startedAt: ckpt.startedAt,
      track: ckpt.track,
      stats: computeActivityStats(ckpt.track, ckpt.startedAt, undefined, {
        durationSeconds: Math.max(
          0,
          Math.round(
            (Date.now() - Date.parse(ckpt.startedAt) - (ckpt.pausedMs ?? 0)) / 1000,
          ),
        ),
        elevationThresholdMeters: 3,
      }),
      createdAt: ckpt.startedAt,
      updatedAt: ckpt.updatedAt,
    })
    setLocalTrack(ckpt.track)
    setStatus(ckpt.status)
    setMessage(t('record.restored', { n: ckpt.track.length }))
  }, [user, status])

  const recording = status === 'recording'
  const { sample, error: geoError, supported } = useGeolocation(recording && !nativeLinked)

  // Tras restaurar una salida, si el servicio nativo la estaba grabando, su fichero manda:
  // se reconstruye el track entero (incluye lo grabado con la app cerrada) y se sigue leyendo.
  useEffect(() => {
    if (!nativeMode || nativeLinked || !activity) return
    if (status !== 'recording' && status !== 'paused') return
    let cancelled = false
    void (async () => {
      try {
        const state = await nativeRecorder.getState()
        if (cancelled || state.activityId !== activity.id || state.status === 'idle') return
        const { points, next } = await nativeRecorder.readFrom(0)
        if (cancelled) return
        nativeCursor.current = next
        const rebuilt = appendNativePoints([], points, shouldAcceptGpsSample)
        if (rebuilt.length >= trackRef.current.length) setLocalTrack(rebuilt)
        // Si Android paró el servicio, se vuelve a arrancar con la app ya abierta.
        if (status === 'recording' && state.status !== 'recording') {
          await nativeRecorder.start(activity.id)
        }
        setNativeLinked(true)
      } catch (err) {
        console.warn('[activity] native restore', err)
      } finally {
        if (!cancelled) setNativeRestoreTried(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [nativeMode, nativeLinked, activity, status])

  // Lee los puntos nuevos del servicio nativo mientras graba o está en pausa.
  useEffect(() => {
    if (!nativeLinked || !activity || !user) return
    if (status !== 'recording' && status !== 'paused') return
    let busy = false
    const poll = async () => {
      if (busy) return
      busy = true
      try {
        const { points, next } = await nativeRecorder.readFrom(nativeCursor.current)
        nativeCursor.current = next
        if (points.length) {
          const prev = trackRef.current
          const merged = appendNativePoints(prev, points, shouldAcceptGpsSample)
          if (merged !== prev) {
            trackRef.current = merged
            setLocalTrack(merged)
            persistTrack(activity, merged)
          }
        }
      } catch (err) {
        console.warn('[activity] native poll', err)
      } finally {
        busy = false
      }
    }
    void poll()
    const id = window.setInterval(() => void poll(), NATIVE_POLL_MS)
    return () => window.clearInterval(id)
    // persistTrack solo usa refs y el usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativeLinked, activity, user, status])

  // Screen wake lock while recording
  useEffect(() => {
    let cancelled = false
    async function syncLock() {
      if (recording && !nativeLinked) {
        if (!wakeLockRef.current) {
          const handle = await requestScreenWakeLock()
          if (!cancelled) wakeLockRef.current = handle
        }
      } else if (wakeLockRef.current) {
        await wakeLockRef.current.release()
        wakeLockRef.current = null
      }
    }
    void syncLock()
    const onVis = () => {
      if (document.visibilityState === 'visible' && recording && !nativeLinked) {
        void requestScreenWakeLock().then((h) => {
          wakeLockRef.current = h
        })
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      void wakeLockRef.current?.release()
      wakeLockRef.current = null
    }
  }, [recording, nativeLinked])

  // Flush track when leaving the page / backgrounding.
  useEffect(() => {
    const flush = () => {
      const act = activityRef.current
      const trackPts = trackRef.current
      if (!act || !user || user.isAnonymous) return
      if (status !== 'recording' && status !== 'paused') return
      let paused = pausedTotalMs.current
      if (status === 'paused' && pauseStartedAtMs.current != null) {
        paused += Date.now() - pauseStartedAtMs.current
      }
      const durationSeconds = Math.max(
        0,
        Math.round((Date.now() - Date.parse(act.startedAt) - paused) / 1000),
      )
      const stats = computeActivityStats(trackPts, act.startedAt, undefined, {
        durationSeconds,
        elevationThresholdMeters: 3,
      })
      void activityRepository
        .updateTrack(act.id, trackPts, stats, status === 'paused' ? 'paused' : 'recording')
        .catch((err) => console.warn('[activity] pagehide flush', err))
      saveActivityCheckpoint({
        activityId: act.id,
        userId: user.uid,
        title: act.title,
        bikeType: act.bikeType,
        routeId: act.routeId,
        startedAt: act.startedAt,
        status: status === 'paused' ? 'paused' : 'recording',
        track: trackPts,
        pausedMs: paused,
        updatedAt: new Date().toISOString(),
      })
    }
    window.addEventListener('pagehide', flush)
    const onHidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHidden)
    }
  }, [user, status])

  /** Checkpoint local en cada punto y subida a Firestore cada 25 puntos o 45 s. */
  function persistTrack(act: Activity, next: ActivityTrackPoint[]) {
    if (!user) return
    saveActivityCheckpoint({
      activityId: act.id,
      userId: user.uid,
      title: act.title,
      bikeType: act.bikeType,
      routeId: act.routeId,
      startedAt: act.startedAt,
      status: pauseStartedAtMs.current != null ? 'paused' : 'recording',
      track: next,
      pausedMs: pausedTotalMs.current,
      updatedAt: new Date().toISOString(),
    })
    const now = Date.now()
    if (next.length - lastFlushLen.current >= 25 || now - lastFlushAt.current > 45_000) {
      lastFlushAt.current = now
      lastFlushLen.current = next.length
      const durationSeconds = Math.max(
        0,
        Math.round((now - Date.parse(act.startedAt) - pausedTotalMs.current) / 1000),
      )
      const stats = computeActivityStats(next, act.startedAt, undefined, {
        durationSeconds,
        elevationThresholdMeters: 3,
      })
      void activityRepository
        .updateTrack(act.id, next, stats, pauseStartedAtMs.current != null ? 'paused' : 'recording')
        .catch((err) => console.warn('[activity] checkpoint flush', err))
    }
  }

  useEffect(() => {
    if (!sample || !recording || !activity || !user || nativeLinked) return
    setLocalTrack((prev) => {
      if (!shouldAcceptGpsSample(prev, sample)) {
        return prev
      }
      const next = [
        ...prev,
        {
          position: sample.position,
          elevationMeters: sample.elevationMeters,
          accuracyMeters: sample.accuracyMeters,
          recordedAt: sample.recordedAt,
        },
      ]
      persistTrack(activity, next)
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample, recording, activity, user, nativeLinked])

  // «Terminar» desde la notificación abre /actividad?finalizar=1: se guarda la salida en cuanto
  // está restaurada (y enlazada al servicio, si lo usa).
  const finalizeParam = params.get('finalizar') === '1'
  useEffect(() => {
    if (!finalizeParam || finalizeRequested.current || !activity) return
    if (status !== 'recording' && status !== 'paused') return
    if (!nativeChecked || (nativeMode && !nativeLinked && !nativeRestoreTried)) return
    finalizeRequested.current = true
    void finish().finally(() => navigate('/actividad', { replace: true }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalizeParam, activity, status, nativeChecked, nativeMode, nativeLinked, nativeRestoreTried])

  const liveGeometry: RouteGeometry | null = useMemo(() => {
    if (localTrack.length >= 2) {
      return {
        type: 'LineString',
        coordinates: localTrack.map((p) => [p.position.lng, p.position.lat]),
      }
    }
    if (plannedRoute?.geometry?.coordinates?.length) {
      return plannedRoute.geometry
    }
    return null
  }, [localTrack, plannedRoute])

  const mapWaypoints: Waypoint[] = useMemo(() => {
    const coords = liveGeometry?.coordinates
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
        name: localTrack.length >= 2 ? t('record.now') : t('record.planEnd'),
        kind: 'end',
        order: 1,
        position: { lng: end[0], lat: end[1] },
      },
    ]
  }, [liveGeometry, localTrack.length])

  async function start(rationaleAccepted = false) {
    if (!user || user.isAnonymous) {
      setMessage(t('record.signIn'))
      return
    }
    if (!firebaseReady || !activityRepository.isConfigured()) {
      setMessage(t('ready.firebaseMissing'))
      return
    }
    if (nativeMode) {
      // App Android con servicio de grabación: primero se explica por qué y para qué se usa
      // la ubicación (y la notificación fija), luego se piden los permisos.
      if (!rationaleAccepted && !readRationaleSeen()) {
        setShowRationale(true)
        return
      }
      try {
        const perms = await nativeRecorder.requestPermissions()
        if (!perms.location) {
          setMessage(t('record.permissionApp'))
          return
        }
      } catch (err) {
        console.warn('[activity] native permissions', err)
        setMessage(t('record.permissionApp'))
        return
      }
    } else if (!supported) {
      setMessage(t('nav2.noGeolocation'))
      return
    } else {
      // Ask for location up front so Android/iOS show the permission prompt
      // before we create the Firestore activity.
      const problem = await askWebLocation()
      if (problem) {
        setMessage(t(problem))
        return
      }
    }
    try {
      const created = await activityRepository.create({
        userId: user.uid,
        title,
        bikeType,
        routeId,
      })
      setActivity(created)
      setLocalTrack([])
      pausedTotalMs.current = 0
      pauseStartedAtMs.current = null
      setClockMs(Date.now())
      setStatus('recording')
      lastFlushAt.current = Date.now()
      lastFlushLen.current = 0
      saveActivityCheckpoint({
        activityId: created.id,
        userId: user.uid,
        title: created.title,
        bikeType: created.bikeType,
        routeId: created.routeId,
        startedAt: created.startedAt,
        status: 'recording',
        track: [],
        pausedMs: 0,
        updatedAt: new Date().toISOString(),
      })
      let background = false
      if (nativeMode) {
        try {
          await nativeRecorder.start(created.id)
          nativeCursor.current = 0
          setNativeLinked(true)
          background = true
        } catch (err) {
          console.warn('[activity] native start', err)
        }
      }
      track('activity_started', { bikeType, background })
      setMessage(nativeMode && !background ? t('record.nativeFallback') : null)
    } catch (error) {
      console.error('[activity] start', error)
      const raw = error instanceof Error ? error.message : String(error)
      if (/permission|insufficient|PERMISSION_DENIED/i.test(raw)) {
        setMessage(t('record.noCloudPermission'))
      } else if (/undefined|Unsupported field value/i.test(raw)) {
        setMessage(t('record.invalidData'))
      } else {
        setMessage(t('record.startError'))
      }
    }
  }

  function pause() {
    const now = Date.now()
    pauseStartedAtMs.current = now
    setStatus('paused')
    if (nativeLinked) void nativeRecorder.pause().catch((err) => console.warn('[activity] native pause', err))
    if (activity && user) {
      saveActivityCheckpoint({
        activityId: activity.id,
        userId: user.uid,
        title: activity.title,
        bikeType: activity.bikeType,
        routeId: activity.routeId,
        startedAt: activity.startedAt,
        status: 'paused',
        track: localTrack,
        pausedMs: pausedTotalMs.current,
        updatedAt: new Date().toISOString(),
      })
    }
  }

  function resume() {
    if (pauseStartedAtMs.current != null) {
      pausedTotalMs.current += Date.now() - pauseStartedAtMs.current
      pauseStartedAtMs.current = null
    }
    setClockMs(Date.now())
    setStatus('recording')
    if (nativeLinked) void nativeRecorder.resume().catch((err) => console.warn('[activity] native resume', err))
  }

  async function finish() {
    if (!activity) return
    let finalTrack = localTrack
    if (nativeLinked) {
      // El fichero del servicio es la fuente completa: se para y se relee entero.
      try {
        await nativeRecorder.stop()
        const { points, next } = await nativeRecorder.readFrom(0)
        nativeCursor.current = next
        const rebuilt = appendNativePoints([], points, shouldAcceptGpsSample)
        if (rebuilt.length >= finalTrack.length) finalTrack = rebuilt
        setLocalTrack(finalTrack)
      } catch (err) {
        console.warn('[activity] native stop', err)
      }
    }
    const finishedAt = new Date().toISOString()
    let paused = pausedTotalMs.current
    if (status === 'paused' && pauseStartedAtMs.current != null) {
      paused += Date.now() - pauseStartedAtMs.current
    }
    const durationSeconds = Math.max(
      0,
      Math.round((Date.parse(finishedAt) - Date.parse(activity.startedAt) - paused) / 1000),
    )
    const stats = computeActivityStats(finalTrack, activity.startedAt, finishedAt, {
      durationSeconds,
      elevationThresholdMeters: 3,
    })
    try {
      await activityRepository.updateTrack(activity.id, finalTrack, stats, 'finished', finishedAt)
      clearActivityCheckpoint(activity.id)
      if (nativeLinked) {
        void nativeRecorder.clear().catch(() => undefined)
        setNativeLinked(false)
      }
      setActivity({ ...activity, finishedAt, stats, status: 'finished' })
      setStatus('finished')
      track('activity_finished', { distance_m: stats.distanceMeters })
      setMessage(t('record.saved'))
    } catch (error) {
      console.error('[activity] finish', error)
      setMessage(t('record.saveError'))
    }
  }

  return (
    <div className="planner-shell flex flex-col overflow-hidden">
      <section className="relative min-h-[42vh] flex-1 bg-[var(--color-fog)]">
        <Suspense
          fallback={
            <p className="flex h-full items-center justify-center p-4 text-sm text-[var(--color-stone)]">
              {t('trace.loadingMap')}
            </p>
          }
        >
          <MapView
            className="h-full w-full"
            waypoints={mapWaypoints}
            geometry={liveGeometry}
            showUserLocation={sample?.position}
            followUser={recording && Boolean(sample)}
            fitKey={
              recording
                ? undefined
                : `${liveGeometry?.coordinates.length ?? 0}-${plannedRoute?.title ?? 'act'}`
            }
          />
        </Suspense>
        {recording && (
          <p className="pointer-events-none absolute left-3 top-3 z-10 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-[var(--color-forest)] shadow">
            {nativeLinked ? t('record.recordingBackground') : t('record.recording')}
          </p>
        )}
      </section>

      <aside className="shrink-0 space-y-3 border-t border-[var(--color-fog)] bg-white p-4 safe-pb">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
            {t('record.title')}
          </p>
          <h1 className="route-title mt-1">{title}</h1>
          {plannedRoute?.geometry?.coordinates?.length ? (
            <p className="mt-1 text-xs text-[var(--color-stone)]">
              {t('record.reference', { title: plannedRoute.title, n: plannedRoute.geometry.coordinates.length })}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Stat label={t('summary.distance')} value={formatDistance(liveStats.distanceMeters)} />
          <Stat
            label={t('summary.time')}
            value={
              status === 'recording' || status === 'paused'
                ? formatDuration(liveStats.durationSeconds, 'live')
                : formatDuration(liveStats.durationSeconds)
            }
          />
          <Stat label={t('activity.gain')} value={formatElevation(liveStats.elevationGainMeters)} />
        </div>

        <p className="text-sm text-[var(--color-stone)]">
          {t('record.points')} <strong className="text-[var(--color-forest)]">{localTrack.length}</strong>
          {status === 'recording' && localTrack.length < 2 ? (
            <span className="mt-1 block text-xs">
              {t('record.onePoint')}
            </span>
          ) : null}
        </p>

        {(geoError || message) && (
          <p className="rounded-xl bg-[var(--color-mist)] px-3 py-2 text-sm text-[var(--color-forest)]">
            {geoError || message}
          </p>
        )}

        {showRationale && status === 'idle' && (
          <div
            role="dialog"
            aria-labelledby="record-rationale-title"
            className="space-y-2 rounded-2xl border border-[var(--color-fog)] bg-[var(--color-mist)]/60 p-3"
          >
            <p id="record-rationale-title" className="text-sm font-semibold text-[var(--color-forest)]">
              {t('record.rationaleTitle')}
            </p>
            <p className="text-sm text-[var(--color-stone)]">{t('record.rationaleBody')}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  try {
                    localStorage.setItem(RATIONALE_KEY, '1')
                  } catch {
                    // Sin almacenamiento: se volverá a explicar la próxima vez.
                  }
                  setShowRationale(false)
                  void start(true)
                }}
              >
                {t('record.rationaleOk')}
              </Button>
              <Button variant="ghost" onClick={() => setShowRationale(false)}>
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {status === 'idle' && !showRationale && (
            <Button onClick={() => void start()}>{t('record.start')}</Button>
          )}
          {status === 'recording' && (
            <>
              <Button variant="secondary" onClick={pause}>
                {t('record.pause')}
              </Button>
              <Button onClick={() => void finish()}>{t('record.finish')}</Button>
            </>
          )}
          {status === 'paused' && (
            <>
              <Button onClick={resume}>{t('record.resume')}</Button>
              <Button onClick={() => void finish()}>{t('record.finish')}</Button>
            </>
          )}
          {status === 'finished' && (
            <Button onClick={() => navigate('/actividades')}>{t('record.viewActivities')}</Button>
          )}
          <Link to="/route-planner">
            <Button variant="ghost">{t('footer.planner')}</Button>
          </Link>
        </div>
      </aside>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--color-mist)]/60 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-stone)]">
        {label}
      </p>
      <p className="mt-0.5 font-display text-lg font-bold text-[var(--color-forest)]">{value}</p>
    </div>
  )
}
