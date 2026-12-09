import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useGeolocation } from '@/hooks/useGeolocation'
import { Button } from '@/components/ui/Button'
import {
  buildInstructionAtMeters,
  instructionStepFromDistance,
  stashGpsRoute,
  takeGpsRoute,
  type GpsRoutePacket,
} from '@/lib/gpsRouteHandoff'
import {
  nearestPointOnRoute,
  offRouteThresholdMeters,
  routeProgress,
} from '@/lib/bikeCompare'
import { formatDistance, pathDistanceMeters } from '@/lib/stats'
import { buildSurfaceRouteOverlay } from '@/lib/surfaceRouteOverlay'
import { routeService } from '@/services/RouteService'
import type { Waypoint } from '@/domain/types'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

/** How long you must stay beyond the threshold before the red banner appears. */
const OFF_ROUTE_HOLD_MS = 12_000
const EMPTY_GPS_COORDINATES: [number, number][] = []

/**
 * Guided ride: follow planned geometry + next instruction + off-route warning.
 */
export function NavigationPage() {
  const { t, tRich } = useT()
  usePageMeta({
    title: `${t('nav2.title')} | PedalMap`,
    description: t('nav2.metaDesc'),
    path: '/navegacion',
    noindex: true,
  })

  const [packet, setPacket] = useState<GpsRoutePacket | null>(null)
  const [instructions, setInstructions] = useState<string[]>([])
  const [step, setStep] = useState(0)
  const [voice, setVoice] = useState(false)
  const [followReady, setFollowReady] = useState(false)
  const [offRouteAlert, setOffRouteAlert] = useState(false)
  const [rerouteBusy, setRerouteBusy] = useState(false)
  const [rerouteMsg, setRerouteMsg] = useState<string | null>(null)
  const offRouteSince = useRef<number | null>(null)
  const userPinnedStep = useRef(false)
  const { sample, error, supported } = useGeolocation(true)

  useEffect(() => {
    const p = takeGpsRoute()
    setPacket(p)
    if (p?.instructions?.length) {
      setInstructions(p.instructions)
      return
    }
    try {
      const raw = sessionStorage.getItem('pedalmap_nav_instructions')
      if (raw) setInstructions(JSON.parse(raw) as string[])
    } catch {
      /* ignore */
    }
  }, [])

  const coords = packet?.geometry?.coordinates ?? EMPTY_GPS_COORDINATES
  const position = sample?.position
  const nearest = useMemo(() => {
    if (!position || coords.length < 2) return null
    return nearestPointOnRoute(position, coords)
  }, [position, coords])

  const progress = useMemo(() => {
    if (!position || coords.length < 2) return 0
    return routeProgress(position, coords)
  }, [position, coords])

  const totalMeters = useMemo(() => {
    if (coords.length < 2) return 0
    return pathDistanceMeters(coords.map(([lng, lat]) => ({ lng, lat })))
  }, [coords])

  const thresholds = useMemo(() => {
    if (packet?.instructionAtMeters?.length) return packet.instructionAtMeters
    if (!instructions.length || totalMeters <= 0) return []
    return instructions.map((_, i) => (totalMeters * i) / instructions.length)
  }, [packet?.instructionAtMeters, instructions, totalMeters])

  const alongMeters = progress * totalMeters

  useEffect(() => {
    if (position) setFollowReady(true)
  }, [position])

  useEffect(() => {
    const distance = nearest?.distanceMeters
    if (distance == null) {
      offRouteSince.current = null
      setOffRouteAlert(false)
      return
    }

    const threshold = offRouteThresholdMeters(sample?.accuracyMeters)
    // Standing near the start with phone GPS jitter (~50–100 m) is normal — don't panic.
    const nearStart = progress < 0.04 && distance < Math.max(250, threshold + 40)
    const beyond = distance > threshold && !nearStart

    if (!beyond) {
      offRouteSince.current = null
      setOffRouteAlert(false)
      return
    }

    const now = Date.now()
    if (offRouteSince.current == null) offRouteSince.current = now
    if (now - offRouteSince.current >= OFF_ROUTE_HOLD_MS) {
      setOffRouteAlert(true)
    }
  }, [nearest?.distanceMeters, progress, sample?.accuracyMeters])

  const currentInstruction = instructions[Math.min(step, Math.max(0, instructions.length - 1))]

  // Advance by distance along the route; manual prev/next holds until GPS catches up forward.
  useEffect(() => {
    if (!thresholds.length) return
    const auto = instructionStepFromDistance(alongMeters, thresholds)
    setStep((prev) => {
      if (userPinnedStep.current && auto <= prev) return prev
      userPinnedStep.current = false
      return auto
    })
  }, [alongMeters, thresholds])

  useEffect(() => {
    if (!voice || !currentInstruction || typeof window === 'undefined') return
    if (!('speechSynthesis' in window)) return
    const utter = new SpeechSynthesisUtterance(currentInstruction)
    utter.lang = APP_LOCALE
    utter.rate = 1.05
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
  }, [voice, step, currentInstruction])

  const waypoints: Waypoint[] = useMemo(() => {
    if (coords.length < 2) return []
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
  }, [coords])

  const surfaceOverlay = useMemo(() => {
    if (!packet?.geometry) return null
    return buildSurfaceRouteOverlay(packet.geometry, packet.surfaceEdges ?? null)
  }, [packet])

  async function handleReroute() {
    if (!packet || !position || coords.length < 2) return
    const end = coords[coords.length - 1]
    setRerouteBusy(true)
    setRerouteMsg(null)
    try {
      const draft = await routeService.calculate({
        waypoints: [
          {
            id: 'here',
            name: t('nav2.here'),
            kind: 'start',
            order: 0,
            position: { lat: position.lat, lng: position.lng },
          },
          {
            id: 'end',
            name: t('planner.destination'),
            kind: 'end',
            order: 1,
            position: { lat: end[1], lng: end[0] },
          },
        ],
        bikeType: (packet.bikeType as 'road' | 'gravel' | 'mtb' | 'urban' | 'ebike') || 'road',
        preferences: [],
        routeType: 'a_to_b',
        wantAlternatives: false,
        title: packet.title,
      })
      const next: GpsRoutePacket = {
        title: draft.title || packet.title,
        bikeType: packet.bikeType,
        geometry: draft.geometry,
        instructions: draft.instructions,
        instructionAtMeters: buildInstructionAtMeters(
          draft.instructions,
          draft.stats.distanceMeters,
        ),
        surfaceEdges: draft.surfaceEdges,
      }
      stashGpsRoute(next)
      setPacket(next)
      setInstructions(draft.instructions ?? [])
      setStep(0)
      setOffRouteAlert(false)
      offRouteSince.current = null
      setRerouteMsg(t('nav2.rerouted'))
    } catch (err) {
      console.error('[nav] reroute', err)
      setRerouteMsg(t('nav2.rerouteError'))
    } finally {
      setRerouteBusy(false)
    }
  }

  if (!packet?.geometry?.coordinates?.length) {
    return (
      <main className="mx-auto max-w-lg px-4 py-10 pb-28">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          {t('nav2.title')}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-stone)]">
          {tRich('nav2.noRoute', { navigate: <strong>{t('nav2.navigate')}</strong>, gps: <strong>{t('record.start')}</strong> })}
        </p>
        <Link to="/route-planner" className="mt-6 inline-block">
          <Button>{t('nav2.goCreate')}</Button>
        </Link>
      </main>
    )
  }

  const distanceLabel =
    position && nearest
      ? nearest.distanceMeters < 40
        ? t('nav2.onRoute')
        : t('nav2.offRoute', { d: formatDistance(nearest.distanceMeters) })
      : supported
        ? t('nav2.searchingGps')
        : t('nav2.noGps')

  return (
    <div className="planner-shell flex flex-col overflow-hidden">
      <section className="relative min-h-0 flex-1 bg-[var(--color-fog)]">
        <Suspense
          fallback={
            <p className="flex h-full items-center justify-center p-4 text-sm text-[var(--color-stone)]">
              {t('trace.loadingMap')}
            </p>
          }
        >
          <MapView
            className="h-full w-full"
            waypoints={waypoints}
            geometry={packet.geometry}
            surfaceOverlay={surfaceOverlay}
            showUserLocation={position}
            followUser={Boolean(position)}
            fitKey={followReady ? undefined : `${coords.length}-${packet.title}`}
          />
        </Suspense>
        {!position && supported && !error && (
          <p className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 rounded-xl bg-white/95 px-3 py-2 text-center text-sm font-medium text-[var(--color-forest)] shadow">
            {t('nav2.activating')}
          </p>
        )}
        {offRouteAlert && (
          <div className="absolute left-3 right-3 top-3 z-10 space-y-2 rounded-xl bg-[#fff4f4] px-3 py-2 text-sm font-semibold text-[var(--color-danger)] shadow">
            <p>
              Te has alejado del trazado (~{Math.round(nearest?.distanceMeters ?? 0)} m). Vuelve a la
              ruta o recalcula desde aquí.
            </p>
            <Button
              size="sm"
              disabled={rerouteBusy || !position}
              onClick={() => void handleReroute()}
            >
              {rerouteBusy ? t('nav2.recalculating') : t('nav2.recalcHere')}
            </Button>
          </div>
        )}
      </section>

      <aside className="shrink-0 space-y-3 border-t border-[var(--color-fog)] bg-white p-4 safe-pb">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-caps text-[var(--color-trail)]">Siguiente</p>
            <p className="mt-1 font-display text-lg font-bold text-[var(--color-forest)]">
              {currentInstruction || t('nav2.followRoute')}
            </p>
          </div>
          <p className="text-right text-xs text-[var(--color-stone)]">
            {Math.round(progress * 100)}%
            <br />
            {distanceLabel}
          </p>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-[var(--color-mist)]">
          <div
            className="h-full rounded-full bg-[var(--color-signal)] transition-all"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>

        {(error || !supported) && (
          <p className="text-xs text-[var(--color-danger)]">
            {error || t('nav2.noGeolocation')}
          </p>
        )}
        {rerouteMsg ? <p className="text-xs text-[var(--color-stone)]">{rerouteMsg}</p> : null}

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={voice ? 'secondary' : 'ghost'}
            onClick={() => setVoice((v) => !v)}
          >
            {voice ? t('nav2.voiceOn') : t('nav2.voiceOff')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={step <= 0}
            onClick={() => {
              userPinnedStep.current = true
              setStep((s) => Math.max(0, s - 1))
            }}
          >
            {t('common.previous')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={step >= instructions.length - 1}
            onClick={() => {
              userPinnedStep.current = true
              setStep((s) => Math.min(instructions.length - 1, s + 1))
            }}
          >
            {t('common.next')}
          </Button>
          <Link to="/actividad">
            <Button size="sm" variant="secondary">
              {t('nav2.recordActivity')}
            </Button>
          </Link>
        </div>
      </aside>
    </div>
  )
}
