import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { usePlanner } from '@/app/PlannerContext'
import { Button } from '@/components/ui/Button'
import { RouteSummary } from '@/components/route/RouteSummary'
import { ElevationChart } from '@/components/route/ElevationChart'
import { ClimbAnalysisPanel } from '@/components/route/ClimbAnalysisPanel'
import { RouteWeatherPanel } from '@/components/route/RouteWeatherPanel'
import { RoutePoiPanel } from '@/components/route/RoutePoiPanel'
import { RouteRoadbook } from '@/components/route/RouteRoadbook'
import { WeatherContextPanel } from '@/components/route/WeatherContextPanel'
import { BestDeparturePanel } from '@/components/route/BestDeparturePanel'
import { CircularWindDirectionPanel } from '@/components/route/CircularWindDirectionPanel'
import { GpsExportPanel } from '@/components/gpx/GpsExportPanel'
import { RideChooserSheet } from '@/components/route/RideChooserSheet'
import { RouteOptionsPicker } from '@/components/route/RouteOptionsPicker'
import { PremiumCard } from '@/components/premium/PremiumCard'
import { AuthCaptureSheet } from '@/components/auth/AuthCaptureSheet'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useResumePendingAuthAction } from '@/hooks/useResumePendingAuthAction'
import {
  clearPendingAuthAction,
  setPendingAuthAction,
  type PendingAuthKind,
} from '@/lib/pendingAuthAction'
import {
  peekReadyRoute,
  readyRouteEpoch,
  richerPacket,
  stashReadyRoute,
  type ReadyRoutePacket,
} from '@/lib/readyRouteHandoff'
import { buildInstructionAtMeters, stashGpsRoute } from '@/lib/gpsRouteHandoff'
import {
  closeWhatsAppPlaceholder,
  openWhatsAppPlaceholder,
  shareRouteCard,
  shareRouteStory,
} from '@/lib/shareCard'
import { getPublicRouteUrl } from '@/lib/share'
import { routeCameraKey } from '@/lib/mapCamera'
import { routeRepository, geometryFromStored } from '@/services/RouteRepository'
import {
  canSaveRoute,
} from '@/services/EntitlementService'
import { alertService } from '@/services/AlertService'
import { showRouteReadyNotification } from '@/lib/localNotification'
import { authService } from '@/services/AuthService'
import { formatDistance, formatElevation, formatPlannedElevation } from '@/lib/stats'
import {
  formatWeatherHourCaption,
  formatWeatherWindowCaption,
} from '@/lib/weatherFormat'
import { buildRouteWindOverlay } from '@/lib/routeWindOverlay'
import { buildSurfaceRouteOverlay } from '@/lib/surfaceRouteOverlay'
import { hasSurfaceData, scoreSurfaceSuitability } from '@/lib/bikeSurfaceProfile'
import { isNativeApp } from '@/lib/platform'
import { downloadRouteForOffline, offlineRouteIds } from '@/lib/offlineMap'
import { SLOPE_COLORS_LIGHT, buildSlopeOverlay } from '@/lib/slopeOverlay'
import { bearingLabel, windRelativePhrase } from '@/lib/wind'
import { track } from '@/lib/analytics'
import { applySelectedOption, ensureRouteOptions } from '@/lib/routeOptions'
import { openFuelStandaloneWindow, canShowFuelCta, isFuelEmbeddedApp } from '@/lib/fuel'
import { ShareMenuButton } from '@/components/route/ShareMenuButton'
import { mintCustomTokenFromIdToken } from '@/lib/authBridge'
import { isRouteOptionPremiumLocked } from '@/lib/routeOptionAccess'
import { routeService } from '@/services/RouteService'
import { routePoiService } from '@/services/RoutePoiService'
import { buildRoutePoiOverlay } from '@/lib/routePoiOverlay'
import type { RoutePoi } from '@/domain/routePoiCatalog'
import { weatherService } from '@/services/WeatherService'
import { buildWeatherTimeline, getWeatherTimelineReference } from '@/domain/routeWeatherTimeline'
import { evaluateDepartureWindows } from '@/domain/routeBestDeparture'
import type { RouteDraft } from '@/domain/types'
import type { HourlyWeatherPoint, RideWindowAdvice } from '@/services/WeatherService'
import type { BestDepartureResult } from '@/domain/routeBestDeparture'
import type { RouteWeatherTimeline } from '@/domain/routeWeatherTimeline'
import { t as tNow } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

function bikeLabel(bike: RouteDraft['bikeType']): string {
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

function normalizeDraftGeometry(draft: RouteDraft): RouteDraft {
  const withOpts = ensureRouteOptions(draft)
  return {
    ...withOpts,
    geometry: geometryFromStored(withOpts.geometry),
    routeOptions: withOpts.routeOptions?.map((opt) => ({
      ...opt,
      geometry: geometryFromStored(opt.geometry),
    })),
    alternatives: withOpts.alternatives?.map((opt) => ({
      ...opt,
      geometry: geometryFromStored(opt.geometry),
    })),
  }
}

export function ReadyRoutePage() {
  const { t } = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { user, profile, firebaseReady, loading: authLoading } = useAuth()
  const { draft: plannerDraft, showPaywall, paywallReason, clearPaywall } = usePlanner()

  const [packet, setPacket] = useState<ReadyRoutePacket | null>(() => peekReadyRoute())
  const [loadError, setLoadError] = useState<string | null>(null)
  const [routeLoading, setRouteLoading] = useState(Boolean(params.get('routeId')))
  const [rideOpen, setRideOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [windOpen, setWindOpen] = useState(true)
  const [shareBusy, setShareBusy] = useState(false)
  const [storyBusy, setStoryBusy] = useState(false)
  const [saveBusy, setSaveBusy] = useState(false)
  const [publishBusy, setPublishBusy] = useState(false)
  const [optionsBusy, setOptionsBusy] = useState(false)
  const [windWatchBusy, setWindWatchBusy] = useState(false)
  const [postSaveHint, setPostSaveHint] = useState<'wind' | 'explore' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [authSheetOpen, setAuthSheetOpen] = useState(false)
  const [authSheetKind, setAuthSheetKind] = useState<PendingAuthKind>('save')
  const [selectedWindWindow, setSelectedWindWindow] = useState<RideWindowAdvice | null>(null)
  const [selectedWindHour, setSelectedWindHour] = useState<HourlyWeatherPoint | null>(null)
  const [bestLine, setBestLine] = useState<string | null>(null)
  const [showWindArrows, setShowWindArrows] = useState(true)
  const [mapLayer, setMapLayer] = useState<'slope' | 'surface' | 'wind'>('slope')
  const [offline, setOffline] = useState<{ done: number; total: number; state: 'idle' | 'busy' | 'ok' | 'fail' }>({ done: 0, total: 0, state: 'idle' })
  const [windLoading, setWindLoading] = useState(false)

  const [routePois, setRoutePois] = useState<RoutePoi[]>([])
  const [poiLoading, setPoiLoading] = useState(false)
  const [poiDegraded, setPoiDegraded] = useState(false)
  const [poiCoverageAvailable, setPoiCoverageAvailable] = useState(false)
  const [poiCoverageLabels, setPoiCoverageLabels] = useState<string[]>([])
  const [poiSnapshotAt, setPoiSnapshotAt] = useState<string | undefined>(undefined)
  const poiOverlay = useMemo(() => buildRoutePoiOverlay(routePois), [routePois])

  const [weatherTimeline, setWeatherTimeline] = useState<RouteWeatherTimeline | undefined>(undefined)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [weatherDegraded, setWeatherDegraded] = useState(false)
  const [weatherReason, setWeatherReason] = useState<string | undefined>(undefined)
  const [weatherManualTime, setWeatherManualTime] = useState<Date | null>(null)

  const [departureResult, setDepartureResult] = useState<BestDepartureResult | undefined>(undefined)
  const [departureLoading, setDepartureLoading] = useState(false)
  const [departureDegraded, setDepartureDegraded] = useState(false)
  const [departureReason, setDepartureReason] = useState<string | undefined>(undefined)
  const exportRef = useRef<HTMLDetailsElement | null>(null)
  const actionMsgRef = useRef<HTMLDivElement | null>(null)
  const optionsRef = useRef<HTMLDivElement | null>(null)
  const handoffEpochRef = useRef(readyRouteEpoch())

  const handleFocusRoutePoi = (poi: RoutePoi) => {
    const url = `https://www.google.com/maps?q=${poi.position.lat},${poi.position.lng}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleNavigateToRoutePoi = (poi: RoutePoi) => {
    const lat = poi.position.lat
    const lng = poi.position.lng
    const googleUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=bicycling`
    const appleUrl = `maps://maps.apple.com/?daddr=${lat},${lng}&dirflg=b`
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    const isMac = /Macintosh/.test(navigator.userAgent) && !/Mobile/.test(navigator.userAgent)
    if (isIOS || isMac) {
      window.location.href = appleUrl
    } else {
      window.open(googleUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const routeIdParam = params.get('routeId')
  const draft = useMemo(
    () => (packet?.draft ? normalizeDraftGeometry(packet.draft) : null),
    [packet?.draft],
  )

  function flashMessage(next: string | null) {
    setMessage(next)
    if (next) {
      window.requestAnimationFrame(() => {
        actionMsgRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      })
    }
  }

  usePageMeta({
    title: `${draft?.title || t('readyPage.title')} | PedalMap`,
    description: draft
      ? `${formatDistance(draft.stats.distanceMeters)} · ${formatElevation(draft.stats.elevationGainMeters)}`
      : t('readyPage.metaDesc'),
    path: '/ruta',
    noindex: true,
  })

  // Abrir desde Mis rutas: routeId gana siempre (no mezclar con draft del planner).
  useEffect(() => {
    if (!routeIdParam) {
      setRouteLoading(false)
      return
    }
    if (!firebaseReady || !routeRepository.isConfigured()) return
    let cancelled = false
    setRouteLoading(true)
    setLoadError(null)
    void routeRepository
      .getById(routeIdParam)
      .then((route) => {
        if (cancelled) return
        if (!route) {
          setLoadError(tNow('readyPage.notFound'))
          setRouteLoading(false)
          return
        }
        const next: ReadyRoutePacket = {
          draft: ensureRouteOptions(route),
          savedRouteId: route.id,
          shareSlug: route.shareSlug ?? null,
          isPublic: route.isPublic === true,
          source: 'saved',
        }
        stashReadyRoute(next)
        setPacket(next)
        setRouteLoading(false)
      })
      .catch((err) => {
        console.error('[ready-route] load', err)
        if (!cancelled) {
          setLoadError(tNow('shared.loadError'))
          setRouteLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [routeIdParam, firebaseReady])

  // Tras Crear ruta / Ver ruta lista: re-leer handoff + draft del planner (con opciones).
  useEffect(() => {
    if (routeIdParam) return
    const peeked = peekReadyRoute()
    const fromPlanner: ReadyRoutePacket | null = plannerDraft?.geometry?.coordinates?.length
      ? {
          draft: ensureRouteOptions(plannerDraft),
          savedRouteId: packet?.savedRouteId ?? null,
          shareSlug: packet?.shareSlug ?? null,
          source: packet?.source ?? 'calculate',
          fitNonce: packet?.fitNonce,
        }
      : null
    const best = richerPacket(richerPacket(packet, peeked), fromPlanner)
    if (!best?.draft) return
    const epoch = readyRouteEpoch()
    const curOpts = packet?.draft.routeOptions?.length ?? 0
    const bestOpts = best.draft.routeOptions?.length ?? 0
    const curAlts = packet?.draft.alternatives?.length ?? 0
    const bestAlts = best.draft.alternatives?.length ?? 0
    const newerHandoff = epoch !== handoffEpochRef.current
    if (!packet?.draft || bestOpts > curOpts || bestAlts > curAlts || newerHandoff) {
      handoffEpochRef.current = epoch
      setPacket({
        ...best,
        draft: ensureRouteOptions(best.draft),
      })
    }
    // packet intentionally omitted — we merge toward richer handoff/planner only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeIdParam, location.key, plannerDraft])

  // Reset manual weather selection when a brand-new route calculation arrives.
  useEffect(() => {
    if (packet?.source === 'calculate') {
      setWeatherManualTime(null)
    }
  }, [packet])

  const fitKey = useMemo(
    () => routeCameraKey(draft?.geometry, packet?.fitNonce ?? packet?.source ?? 'ready'),
    [draft, packet?.fitNonce, packet?.source],
  )

  const windOverlay = useMemo(() => {
    if (!draft?.geometry) return null
    if (!selectedWindHour && !selectedWindWindow) return null
    return buildRouteWindOverlay(draft.geometry, {
      routeType: draft.type,
      hour: selectedWindHour,
      window: selectedWindHour ? null : selectedWindWindow,
    })
  }, [draft, selectedWindHour, selectedWindWindow])

  const windCaption = useMemo(() => {
    if (selectedWindHour) {
      return `${formatWeatherHourCaption(selectedWindHour.time)} · ${selectedWindHour.windSpeedKmh} km/h ${dataLabel(bearingLabel(selectedWindHour.windDirectionDeg))}`
    }
    if (selectedWindWindow) {
      return `${formatWeatherWindowCaption(selectedWindWindow.startHour, selectedWindWindow.endHour)} · ${selectedWindWindow.windSpeedKmh} km/h ${dataLabel(selectedWindWindow.windDirLabel)} (${dataLabel(windRelativePhrase(selectedWindWindow.relative))})`
    }
    return null
  }, [selectedWindHour, selectedWindWindow])

  const surfaceOverlay = useMemo(() => {
    if (!draft?.geometry) return null
    return buildSurfaceRouteOverlay(draft.geometry, draft.surfaceEdges)
  }, [draft])

  const slopeOverlay = useMemo(
    () => (draft?.geometry ? buildSlopeOverlay(draft.geometry, draft.elevationProfile) : null),
    [draft?.geometry, draft?.elevationProfile],
  )

  const alternateGeometries = useMemo(() => {
    const opts = draft?.routeOptions
    if (!opts || opts.length < 2) return null
    const selected = draft.selectedOptionId ?? opts[0]?.id
    return opts
      .filter((o) => o.id !== selected)
      .map((o) => o.geometry)
      .filter((g) => (g?.coordinates?.length ?? 0) >= 2)
  }, [draft?.routeOptions, draft?.selectedOptionId])

  // Clear wind selection when draft geometry identity changes (avoid stale overlay).
  useEffect(() => {
    setSelectedWindWindow(null)
    setSelectedWindHour(null)
    setBestLine(null)
  }, [fitKey])

  // Bring opciones into view right after calculate handoff.
  useEffect(() => {
    if ((draft?.routeOptions?.length ?? 0) < 2) return
    if (packet?.source !== 'calculate') return
    const t = window.setTimeout(() => {
      optionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 120)
    return () => window.clearTimeout(t)
  }, [draft?.routeOptions?.length, draft?.selectedOptionId, packet?.source])

  // Show map "Cargando viento…" until the first forecast paints an overlay.
  useEffect(() => {
    if (!draft?.geometry?.coordinates?.length) return
    setWindLoading(true)
  }, [draft?.geometry, draft?.selectedOptionId, draft?.stats.distanceMeters])

  useEffect(() => {
    if (windOverlay?.features?.length) setWindLoading(false)
  }, [windOverlay])

  useEffect(() => {
    if (!draft?.geometry) {
      setRoutePois([])
      setPoiLoading(false)
      setPoiDegraded(false)
      setPoiCoverageAvailable(false)
      setPoiCoverageLabels([])
      setPoiSnapshotAt(undefined)
      return
    }

    let cancelled = false
    setPoiLoading(true)
    setPoiDegraded(false)
    routePoiService
      .fetchForRoute(draft.geometry)
      .then((result) => {
        if (cancelled) return
        setRoutePois(result.pois)
        setPoiCoverageAvailable(result.coverageAvailable)
        setPoiCoverageLabels(result.coverageLabels)
        setPoiSnapshotAt(result.snapshotAt)
        setPoiDegraded(result.degraded)
        setPoiLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setRoutePois([])
        setPoiCoverageAvailable(false)
        setPoiCoverageLabels([])
        setPoiSnapshotAt(undefined)
        setPoiDegraded(true)
        setPoiLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [draft?.geometry])

  useEffect(() => {
    if (!draft?.geometry || !draft?.stats) {
      setWeatherTimeline(undefined)
      setWeatherDegraded(false)
      setWeatherReason(undefined)
      return
    }

    let cancelled = false
    setWeatherLoading(true)
    setWeatherDegraded(false)
    setWeatherReason(undefined)

    const reference = getWeatherTimelineReference({
      manualTime: weatherManualTime,
      departureStartTime: departureResult?.recommended?.startTime,
    })

    weatherService
      .forecastForRoute(draft.geometry, { forecastDays: 7 })
      .then((forecast) => {
        if (cancelled) return
        const timeline = buildWeatherTimeline(draft.geometry, forecast, draft.stats, {
          startTime: reference.startTime,
        })
        setWeatherTimeline(timeline)
        setWeatherDegraded(timeline.degraded)
        setWeatherReason(timeline.reason)
        setWeatherLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setWeatherTimeline(undefined)
        setWeatherDegraded(true)
        setWeatherReason('network_error')
        setWeatherLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [draft?.geometry, draft?.stats, weatherManualTime, departureResult?.recommended?.startTime])

  useEffect(() => {
    if (!draft?.geometry || !draft?.stats || !weatherTimeline?.hours?.length) {
      setDepartureResult(undefined)
      setDepartureDegraded(false)
      setDepartureReason(undefined)
      return
    }

    if (weatherTimeline.degraded || weatherDegraded) {
      setDepartureResult(undefined)
      setDepartureDegraded(true)
      setDepartureReason('weather_degraded')
      return
    }

    let cancelled = false
    setDepartureLoading(true)
    setDepartureDegraded(false)
    setDepartureReason(undefined)

    try {
      const result = evaluateDepartureWindows(
        draft.geometry,
        {
          latitude: 0,
          longitude: 0,
          timezone: 'UTC',
          routeBearingDeg: null,
          routeBearingLabel: null,
          hours: weatherTimeline.hours,
          windows: [],
          attribution: weatherTimeline.provider,
        },
        draft.stats,
        {},
        { now: new Date(), maxWindows: 3 },
      )
      if (!cancelled) {
        setDepartureResult(result)
        setDepartureLoading(false)
      }
    } catch {
      if (!cancelled) {
        setDepartureResult(undefined)
        setDepartureDegraded(true)
        setDepartureReason('evaluation_error')
        setDepartureLoading(false)
      }
    }

    return () => {
      cancelled = true
    }
  }, [draft?.geometry, draft?.stats, weatherTimeline?.hours, weatherTimeline?.degraded, weatherDegraded])

  function stashForRide() {
    if (!draft) return
    stashGpsRoute({
      title: draft.title || t('readyPage.defaultRide'),
      bikeType: draft.bikeType,
      geometry: draft.geometry,
      instructions: draft.instructions,
      maneuvers: draft.maneuvers,
      instructionAtMeters: buildInstructionAtMeters(
        draft.instructions,
        draft.stats.distanceMeters,
      ),
      surfaceEdges: draft.surfaceEdges,
    })
  }

  async function handleRefreshOptions() {
    if (!draft || !packet) return
    const can =
      draft.type === 'a_to_b' ||
      draft.type === 'out_and_back' ||
      draft.type === 'map_trace' ||
      draft.type === 'circular'
    if (!can) return
    if ((draft.waypoints?.length ?? 0) < (draft.type === 'circular' ? 1 : 2)) {
      flashMessage(t('readyPage.missingPoints'))
      return
    }
    setOptionsBusy(true)
    flashMessage(t('readyPage.searchingOptions'))
    try {
      const result = await routeService.calculate({
        waypoints: draft.waypoints,
        bikeType: draft.bikeType,
        preferences: draft.preferences ?? [],
        routeType: draft.type,
        circularDistanceMeters: draft.circularDistanceMeters,
        targetElevationGainMeters: draft.targetElevationGainMeters,
        circularSeed: draft.circularSeed,
        wantAlternatives: true,
        title: draft.title,
      })
      const withOpts = ensureRouteOptions(result)
      if ((withOpts.routeOptions?.length ?? 0) < 2) {
        flashMessage(t('readyPage.oneOption'))
        return
      }
      const next = {
        ...packet,
        draft: withOpts,
        source: packet.source === 'saved' ? ('saved' as const) : ('calculate' as const),
      }
      stashReadyRoute(next)
      handoffEpochRef.current = readyRouteEpoch()
      setPacket(next)
      flashMessage(t('readyPage.optionsReady', { n: withOpts.routeOptions!.length }))
      window.setTimeout(() => {
        optionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 80)
    } catch (error) {
      console.error('[ready-route] refresh options', error)
      flashMessage(t('readyPage.optionsError'))
    } finally {
      setOptionsBusy(false)
    }
  }

  function requestAccount(kind: PendingAuthKind) {
    if (packet) stashReadyRoute(packet)
    setPendingAuthAction({ kind, source: 'ready_route', returnPath: '/ruta' })
    track('auth_prompt_shown', { reason: kind, via: 'ready_route' })
    setAuthSheetKind(kind)
    setAuthSheetOpen(true)
  }

  async function handleSave(opts?: { afterAuth?: boolean }) {
    if (!draft) return
    if (!user || user.isAnonymous) {
      requestAccount('save')
      return
    }
    const entitlement = canSaveRoute(profile)
    if (!entitlement.ok) {
      showPaywall(entitlement.reason ?? 'save_limit')
      return
    }
    if (!firebaseReady || !routeRepository.isConfigured()) {
      flashMessage(t('ready.firebaseMissing'))
      return
    }
    setSaveBusy(true)
    flashMessage(null)
    try {
      const draftToSave: RouteDraft =
        selectedWindWindow && draft
          ? {
              ...draft,
              bestWindWindow: {
                startHour: selectedWindWindow.startHour,
                endHour: selectedWindWindow.endHour,
                score: selectedWindWindow.score,
                label: selectedWindWindow.label,
                caption: formatWeatherWindowCaption(
                  selectedWindWindow.startHour,
                  selectedWindWindow.endHour,
                ),
              },
            }
          : draft
      if (packet?.savedRouteId) {
        await routeRepository.update(packet.savedRouteId, user.uid, draftToSave)
        flashMessage(t('ready.updated'))
        setPostSaveHint('explore')
      } else {
        const saved = await routeRepository.save(user.uid, draftToSave, { isPublic: false })
        const next = {
          draft: draftToSave,
          savedRouteId: saved.id,
          shareSlug: saved.shareSlug ?? null,
          isPublic: false,
          source: 'saved' as const,
        }
        stashReadyRoute(next)
        handoffEpochRef.current = readyRouteEpoch()
        setPacket(next)
        flashMessage(
          draftToSave.bestWindWindow
            ? t('ready.savedBestWindow', { caption: draftToSave.bestWindWindow.caption })
            : t('ready.saved'),
        )
        setPostSaveHint('wind')
      }
      const routeSlugForNotification = packet?.shareSlug ?? null
      track('route_saved', {
        distance_m: draft.stats.distanceMeters,
        via: 'ready_route',
        after_auth: Boolean(opts?.afterAuth),
      })
      void alertService.notifyRouteSaved({
        routeTitle: draft.title,
        distanceMeters: draft.stats.distanceMeters,
        elevationGainMeters: draft.stats.elevationGainMeters,
      })
      // Local notification: route ready
      void showRouteReadyNotification({
        routeSlug: routeSlugForNotification ?? undefined,
      })
    } catch (error) {
      console.error('[ready-route] save', error)
      const msg = error instanceof Error ? error.message : ''
      if (msg === 'save_limit' || msg.includes('permission')) {
        showPaywall('save_limit')
        return
      }
      flashMessage(t('ready.saveError'))
    } finally {
      setSaveBusy(false)
    }
  }

  async function publishPublic(
    shareAfter = false,
    waWindow?: Window | null,
  ): Promise<string | null> {
    if (!draft) return null
    if (!user || user.isAnonymous || !firebaseReady || !routeRepository.isConfigured()) {
      flashMessage(t('ready.signInToPublish'))
      return null
    }
    const published = await routeRepository.publishForShare(user.uid, draft, {
      routeId: packet?.savedRouteId,
    })
    const next = {
      draft,
      savedRouteId: published.routeId,
      shareSlug: published.shareSlug,
      isPublic: true,
      source: packet?.source ?? ('calculate' as const),
    }
    stashReadyRoute(next)
    handoffEpochRef.current = readyRouteEpoch()
    setPacket(next)
    const url = getPublicRouteUrl(published.shareSlug)
    if (shareAfter) {
      const result = await shareRouteCard(draft, url, { waWindow })
      flashMessage(
        result === 'whatsapp' || result === 'shared'
          ? t('ready.whatsappReady', { url })
          : result === 'copied'
            ? t('ready.messageCopied', { url })
            : t('ready.link', { url }),
      )
    } else {
      flashMessage(t('readyPage.published', { url }))
      setPostSaveHint(null)
    }
    track('route_shared', { via: 'ready_route', public: true, share_after: shareAfter })
    return url
  }

  async function handleShare(opts?: { afterAuth?: boolean }) {
    if (!user || user.isAnonymous) {
      requestAccount('share')
      return
    }
    // Open WhatsApp tab in the same user-gesture turn (before await publish).
    const waWindow = opts?.afterAuth ? null : openWhatsAppPlaceholder()
    setShareBusy(true)
    flashMessage(t('ready.publishing'))
    try {
      const url = await publishPublic(true, waWindow)
      if (!url) closeWhatsAppPlaceholder(waWindow)
    } catch (error) {
      closeWhatsAppPlaceholder(waWindow)
      console.error('[ready-route] share', error)
      const msg = error instanceof Error ? error.message : ''
      if (msg.includes('save_limit')) {
        showPaywall('save_limit')
        flashMessage('Has alcanzado el límite de rutas guardadas en Free.')
        return
      }
      flashMessage(
        msg
          ? t('readyPage.publishError', { reason: msg.replace(/^(save_failed:|worker_publish:)/, '') })
          : t('ready.shareError'),
      )
    } finally {
      setShareBusy(false)
    }
  }

  async function handleStory(opts?: { afterAuth?: boolean }) {
    if (!draft) return
    if (!user || user.isAnonymous) {
      requestAccount('story')
      return
    }
    setStoryBusy(true)
    flashMessage(t('ready.preparingStory'))
    try {
      let url = packet?.shareSlug
        ? getPublicRouteUrl(packet.shareSlug)
        : null
      if (!url) {
        url = await publishPublic(false)
      }
      if (!url) return
      const result = await shareRouteStory(draft, url)
      flashMessage(
        result === 'shared'
          ? t('ready.storyReady')
          : t('ready.storyDownloaded'),
      )
      track('route_shared', {
        via: 'instagram_story',
        public: true,
        after_auth: Boolean(opts?.afterAuth),
      })
    } catch (error) {
      console.error('[ready-route] story', error)
      const msg = error instanceof Error ? error.message : ''
      if (msg.includes('save_limit')) {
        showPaywall('save_limit')
        flashMessage('Has alcanzado el límite de rutas guardadas en Free.')
        return
      }
      flashMessage(t('ready.storyError'))
    } finally {
      setStoryBusy(false)
    }
  }

  useResumePendingAuthAction({
    source: 'ready_route',
    ready: Boolean(draft) && !routeLoading && !authLoading,
    onSave: () => handleSave({ afterAuth: true }),
    onShare: () => handleShare({ afterAuth: true }),
    onStory: () => handleStory({ afterAuth: true }),
  })

  async function handlePublishExplore() {
    setPublishBusy(true)
    try {
      await publishPublic(false)
    } catch (error) {
      console.error('[ready-route] publish', error)
      flashMessage(t('readyPage.exploreError'))
    } finally {
      setPublishBusy(false)
    }
  }

  async function handleMakePrivate() {
    if (!packet?.savedRouteId || !user || user.isAnonymous) {
      flashMessage(t('readyPage.saveFirstVisibility'))
      return
    }
    setPublishBusy(true)
    try {
      await routeRepository.makePrivate(packet.savedRouteId, user.uid)
      const next = {
        ...packet,
        isPublic: false,
        shareSlug: null as string | null,
      }
      stashReadyRoute(next)
      handoffEpochRef.current = readyRouteEpoch()
      setPacket(next)
      flashMessage(t('readyPage.nowPrivate'))
      track('route_shared', { via: 'ready_route', public: false })
    } catch (error) {
      console.error('[ready-route] private', error)
      flashMessage(t('readyPage.privateError'))
    } finally {
      setPublishBusy(false)
    }
  }

  async function handleEnableWindWatch() {
    if (!user || user.isAnonymous || !packet?.savedRouteId) {
      flashMessage(t('readyPage.saveFirstWind'))
      return
    }
    setWindWatchBusy(true)
    flashMessage(null)
    try {
      if (!profile?.notifications?.windAlertsEnabled) {
        await authService.updateNotifications(user.uid, {
          windAlertsEnabled: true,
          windAlertsEmail: true,
        })
      }
      await routeRepository.setWindAlertEnabled(packet.savedRouteId, user.uid, true)
      setPostSaveHint(null)
      flashMessage(t('readyPage.windOn'))
      track('wind_alert_opt_in', { via: 'ready_route_save', email: true })
    } catch (error) {
      console.error('[ready-route] wind watch', error)
      flashMessage(t('readyPage.windError'))
    } finally {
      setWindWatchBusy(false)
    }
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 pb-28 text-center">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          {t('shared.unavailable')}
        </h1>
        <p className="mt-3 text-[var(--color-stone)]">{loadError}</p>
        <Link to="/my-routes" className="mt-8 inline-block">
          <Button>{t('nav.myRoutes')}</Button>
        </Link>
      </main>
    )
  }

  // Avoid flashing a stale planner draft while ?routeId=… is loading.
  const packetMismatch =
    Boolean(routeIdParam) &&
    (routeLoading || (Boolean(packet?.draft) && packet?.savedRouteId !== routeIdParam))

  if (packetMismatch || (routeIdParam && !draft && !loadError)) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 pb-28 text-center">
        <p className="animate-pulse-soft text-[var(--color-stone)]">{t('shared.loading')}</p>
      </main>
    )
  }

  if (!draft) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 pb-28 text-center">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          {t('readyPage.none')}
        </h1>
        <p className="mt-3 text-[var(--color-stone)]">
          {t('readyPage.noneBody')}
        </p>
        <Link to="/route-planner" className="mt-8 inline-block">
          <Button>{t('nav.createRoute')}</Button>
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl pb-10">
      {/* Explicit height — MapLibre needs a real computed height, not only min-height + h-full */}
      <div className="relative h-[min(52vh,28rem)] w-full overflow-hidden bg-[var(--color-fog)] sm:h-[min(58vh,34rem)]">
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-stone)]">
              {t('shared.loadingMap')}
            </div>
          }
        >
          <MapView
            className="absolute inset-0 h-full w-full"
            waypoints={draft.waypoints}
            geometry={draft.geometry}
            alternateGeometries={alternateGeometries}
            windOverlay={mapLayer === 'wind' ? windOverlay : null}
            windCaption={mapLayer === 'wind' ? windCaption : null}
            showWindArrows={showWindArrows}
            surfaceOverlay={mapLayer === 'surface' ? surfaceOverlay : null}
            slopeOverlay={mapLayer === 'slope' ? slopeOverlay : null}
            showWaterSources={poiOverlay.features.length > 0}
            waterOverlay={poiOverlay}
            fitKey={fitKey}
            interactive={false}
          />
        </Suspense>
        <div
          role="radiogroup"
          aria-label={t('ready.mapLayer')}
          className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 gap-0.5 rounded-2xl bg-white/95 p-1 shadow-sm ring-1 ring-[var(--color-fog)]"
        >
          {(['slope', 'surface', 'wind'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mapLayer === m}
              onClick={() => setMapLayer(m)}
              className={`min-h-9 rounded-xl px-3 text-xs font-semibold ${
                mapLayer === m ? 'bg-[var(--color-forest)] text-white' : 'text-[var(--color-forest)]'
              }`}
            >
              {t(`ready.layer.${m}` as MessageKey)}
            </button>
          ))}
        </div>
        {mapLayer === 'slope' && slopeOverlay ? (
          <div className="pointer-events-none absolute left-3 top-[3.75rem] z-10 flex gap-2.5 rounded-xl bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-[var(--color-stone)] shadow-sm ring-1 ring-[var(--color-fog)]">
            {['<3%', '3–6', '6–9', '>9%'].map((label, i) => (
              <span key={label} className="flex items-center gap-1">
                <span className="h-1 w-2.5 rounded-full" style={{ background: SLOPE_COLORS_LIGHT[i] }} />
                {label}
              </span>
            ))}
          </div>
        ) : null}
        {mapLayer === 'slope' && !slopeOverlay ? (
          <p className="pointer-events-none absolute left-3 top-[3.75rem] z-10 rounded-xl bg-white/95 px-3 py-1.5 text-xs text-[var(--color-stone)] shadow-sm ring-1 ring-[var(--color-fog)]">
            {t('ready.layer.noSlope')}
          </p>
        ) : null}
        {mapLayer === 'wind' && windLoading && !windOverlay?.features?.length ? (
          <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-[var(--color-forest)] shadow-sm ring-1 ring-[var(--color-fog)]">
            {t('readyPage.loadingWind')}
          </p>
        ) : null}
        {mapLayer === 'wind' && windOverlay?.features?.length ? (
          <button
            type="button"
            className="absolute right-3 top-[3.75rem] z-10 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-[var(--color-forest)] shadow-sm ring-1 ring-[var(--color-fog)]"
            aria-pressed={showWindArrows}
            onClick={() => setShowWindArrows((v) => !v)}
          >
            {showWindArrows ? t('ready.hideArrows') : t('ready.showArrows')}
          </button>
        ) : null}
      </div>

      <div className="mx-auto w-full max-w-xl space-y-4 px-4 py-5">
        <div>
          <p
            className="text-[11px] uppercase tracking-[0.08em] text-[var(--color-trail)]"
            style={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}
          >
            {bikeLabel(draft.bikeType)} · {t('readyPage.title')}
          </p>
          <h1 className="route-title mt-1 !text-[26px] !font-bold !leading-[1.05]">
            {draft.title || t('readyPage.yourRoute')}
          </h1>
          <div
            className="mt-3 grid grid-cols-4 text-[10px] uppercase text-[var(--color-stone)]"
            style={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}
          >
            <span>
              <b className="block font-k text-[19px] normal-case text-[var(--color-forest)]">
                {formatDistance(draft.stats.distanceMeters)}
              </b>
              {t('ready.statDistance')}
            </span>
            <span className="border-l border-[var(--color-fog)] pl-2.5">
              <b className="block font-k text-[19px] normal-case text-[var(--color-forest)]">
                {formatPlannedElevation(draft.stats.elevationGainMeters)}
              </b>
              {t('ready.statClimb')}
            </span>
            <span className="border-l border-[var(--color-fog)] pl-2.5">
              <b className="block font-k text-[19px] normal-case text-[var(--color-forest)]">
                {Math.floor(draft.stats.estimatedDurationSeconds / 3600)}h{' '}
                {String(Math.round((draft.stats.estimatedDurationSeconds % 3600) / 60)).padStart(2, '0')}
              </b>
              {t('ready.statTime')}
            </span>
            <span className="border-l border-[var(--color-fog)] pl-2.5">
              <b className="block font-k text-[19px] normal-case text-[var(--color-forest)]">
                {draft.stats.surfaceStats && hasSurfaceData(draft.stats.surfaceStats)
                  ? `${Math.round(scoreSurfaceSuitability(draft.bikeType, draft.stats.surfaceStats).score)}%`
                  : '—'}
              </b>
              {t('ready.statSuitable')}
            </span>
          </div>
          {isNativeApp() && draft.geometry ? (
            <button
              type="button"
              disabled={offline.state === 'busy'}
              onClick={() => {
                const id = packet?.savedRouteId ?? draft.title ?? 'ruta'
                setOffline({ done: 0, total: 0, state: 'busy' })
                void downloadRouteForOffline(id, draft.geometry!, (done, total) =>
                  setOffline({ done, total, state: 'busy' }),
                ).then((r) => setOffline((o) => ({ ...o, state: r.ok ? 'ok' : 'fail' })))
              }}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--color-fog)] px-3 text-sm font-semibold text-[var(--color-forest)]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
              </svg>
              {offline.state === 'busy'
                ? t('ready.offlineProgress', { done: offline.done, total: offline.total || '…' })
                : offline.state === 'ok' || offlineRouteIds().includes(packet?.savedRouteId ?? draft.title ?? '')
                  ? t('ready.offlineDone')
                  : offline.state === 'fail'
                    ? t('ready.offlineFail')
                    : t('ready.offline')}
            </button>
          ) : null}
          {(draft.routeSegments?.filter((segment) => segment.mode === 'manual').length ?? 0) > 0 && (
            <div className="mt-3 rounded-2xl border border-[#fed7aa] bg-[#fff7ed] px-3 py-3 text-sm leading-relaxed text-[#9a3412]" role="note">
              <strong>
                {draft.routeSegments!.filter((segment) => segment.mode === 'manual').length === 1
                  ? t('readyPage.hybridOne')
                  : t('readyPage.hybridMany', { n: draft.routeSegments!.filter((segment) => segment.mode === 'manual').length })}
              </strong>
              {' '}{t('readyPage.hybridBody')}
            </div>
          )}
          {bestLine && (
            <button
              type="button"
              className="mt-3 w-full rounded-2xl bg-[color-mix(in_oklab,var(--color-signal)_22%,white)] px-3 py-3 text-left text-sm font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-trail)]/30"
              onClick={() => setWindOpen(true)}
            >
              {t('ready.bestStart')} · {bestLine}
            </button>
          )}
        </div>

        {(draft.routeOptions?.length ?? 0) > 1 ? (
          <div ref={optionsRef} className="scroll-mt-4">
            <RouteOptionsPicker
              options={draft.routeOptions!}
              selectedOptionId={draft.selectedOptionId}
              isPremium={profile?.plan === 'premium'}
              onSelect={(optionId) => {
                if (!packet?.draft) return
                const base = ensureRouteOptions(packet.draft)
                const idx = base.routeOptions?.findIndex((o) => o.id === optionId) ?? -1
                const opt = idx >= 0 ? base.routeOptions?.[idx] : null
                if (opt && isRouteOptionPremiumLocked(opt, profile?.plan === 'premium', idx)) {
                  showPaywall('route_option_premium')
                  return
                }
                const nextDraft = applySelectedOption(base, optionId)
                const next = { ...packet, draft: nextDraft }
                stashReadyRoute(next)
                handoffEpochRef.current = readyRouteEpoch()
                setPacket(next)
              }}
              onPremiumRequired={() => showPaywall('route_option_premium')}
            />
          </div>
        ) : (
          <div ref={optionsRef} className="space-y-2 rounded-2xl bg-[var(--color-mist)] px-3 py-3">
            <p className="text-xs text-[var(--color-stone)]">
              {t('readyPage.noVariants')}
            </p>
            {(draft.type === 'a_to_b' ||
              draft.type === 'out_and_back' ||
              draft.type === 'map_trace' ||
              draft.type === 'circular') &&
            (draft.waypoints?.length ?? 0) >= (draft.type === 'circular' ? 1 : 2) ? (
              <Button
                variant="secondary"
                className="w-full"
                disabled={optionsBusy}
                onClick={() => void handleRefreshOptions()}
              >
                {optionsBusy ? t('readyPage.searchingShort') : t('readyPage.searchOptions')}
              </Button>
            ) : null}
          </div>
        )}

        <div className="space-y-2">
          <Button className="w-full !py-3 text-base" onClick={() => setRideOpen(true)}>
            {t('ready.goRide')}
          </Button>
          {(() => {
            const distanceKm = draft.stats.distanceMeters / 1000
            const durationMinutes = draft.stats.estimatedDurationSeconds / 60
            const elevationGainM = draft.stats.elevationGainMeters
            const temperatureC = selectedWindHour?.temperatureC
            const fuelContext = { sport: 'cycling', distanceKm, durationMinutes, elevationGainM, temperatureC }
            if (!canShowFuelCta(fuelContext)) {
              return null
            }

              const handleClick = () => {
                if (isFuelEmbeddedApp()) {
                  navigate('/fuel/planner', { state: fuelContext })
                  return
                }
                void openFuelWeb()
              }

            async function openFuelWeb() {
              let getCustomToken: (() => Promise<string>) | undefined
              if (user && !user.isAnonymous) {
                getCustomToken = async () => {
                  const idToken = await user.getIdToken()
                  return mintCustomTokenFromIdToken(idToken)
                }
              }
              await openFuelStandaloneWindow(
                fuelContext,
                () => window.open('about:blank', '_blank'),
                getCustomToken,
              )
            }

            return (
              <Button
                variant="secondary"
                className="w-full flex-col !py-3"
                onClick={handleClick}
              >
                <span className="text-sm font-semibold">{t('readyPage.fuelCta')}</span>
                <span className="text-xs opacity-80">{t('readyPage.fuelCtaSub')}</span>
              </Button>
            )
          })()}
          <div className="grid grid-cols-2 gap-2">
            <ShareMenuButton
              busy={shareBusy || storyBusy}
              onShareLink={() => void handleShare()}
              onShareStory={() => void handleStory()}
            />
            <Button variant="ghost" disabled={saveBusy} onClick={() => void handleSave()}>
              {saveBusy ? '…' : packet?.savedRouteId ? t('ready.update') : t('ready.save')}
            </Button>
          </div>
          <div ref={actionMsgRef}>
            {message ? (
              <div
                className="rounded-2xl bg-[var(--color-mist)] px-3 py-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
                role="status"
              >
                <p>{message}</p>
                {message === t('ready.signInToPublish') ? (
                  <button
                    type="button"
                    className="mt-2 inline-block font-semibold text-[var(--color-trail)] underline"
                    onClick={() => requestAccount('share')}
                  >
                    {t('ready.createOrSignIn')}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
          {packet?.savedRouteId ? (
            packet.isPublic ? (
              <Button
                variant="ghost"
                className="w-full"
                disabled={publishBusy}
                onClick={() => void handleMakePrivate()}
              >
                {publishBusy ? t('profile.saving') : t('readyPage.makePrivate')}
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="w-full"
                disabled={publishBusy}
                onClick={() => void handlePublishExplore()}
              >
                {publishBusy ? t('readyPage.publishingShort') : t('readyPage.makePublicExplore')}
              </Button>
            )
          ) : null}
          {packet?.isPublic ? (
            <p className="text-center text-xs text-[var(--color-trail)]">
              {t('readyPage.publicNote')}
            </p>
          ) : null}
          {postSaveHint === 'wind' && packet?.savedRouteId ? (
            <div className="rounded-2xl bg-[color-mix(in_oklab,var(--color-signal)_18%,white)] px-3 py-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-trail)]/25">
              <p className="font-semibold">{t('readyPage.windQ')}</p>
              <p className="mt-1 text-[var(--color-stone)]">
                {t('readyPage.windQBody')}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={windWatchBusy}
                  onClick={() => void handleEnableWindWatch()}
                >
                  {windWatchBusy ? t('readyPage.activating') : t('readyPage.activateWatch')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPostSaveHint('explore')}>
                  {t('common.notNow')}
                </Button>
              </div>
            </div>
          ) : null}
          {postSaveHint === 'explore' && packet?.savedRouteId && !packet.isPublic ? (
            <div className="rounded-2xl bg-[var(--color-mist)] px-3 py-3 text-sm text-[var(--color-forest)]">
              <p className="font-semibold">{t('readyPage.publicQ')}</p>
              <p className="mt-1 text-[var(--color-stone)]">
                {t('readyPage.publicQBody')}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={publishBusy}
                  onClick={() => void handlePublishExplore()}
                >
                  {publishBusy ? t('readyPage.publishingShort') : t('readyPage.makePublic')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPostSaveHint(null)}>
                  {t('readyPage.keepPrivate')}
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <RouteSummary stats={draft.stats} />
        <ElevationChart profile={draft.elevationProfile} />
        <ClimbAnalysisPanel profile={draft.elevationProfile} />

        <BestDeparturePanel
          result={departureResult}
          loading={departureLoading}
          degraded={departureDegraded}
          degradedReason={departureReason}
          onSelectWindow={(w) => {
            if (!w) return
            setWeatherManualTime(w.startTime)
          }}
        />

        {draft.type === 'circular' ? (
          <CircularWindDirectionPanel
            geometry={draft.geometry}
            stats={draft.stats}
            timeline={weatherTimeline}
            loading={weatherLoading}
          />
        ) : null}

        <RoutePoiPanel
          pois={routePois}
          loading={poiLoading}
          degraded={poiDegraded}
          coverageAvailable={poiCoverageAvailable}
          coverageLabels={poiCoverageLabels}
          snapshotAt={poiSnapshotAt}
          onFocusMap={handleFocusRoutePoi}
          onNavigate={handleNavigateToRoutePoi}
        />

        <RouteRoadbook
          route={draft}
          pois={routePois}
          loadingPois={poiLoading}
          coverageAvailable={poiCoverageAvailable}
          coverageLabels={poiCoverageLabels}
          snapshotAt={poiSnapshotAt}
        />

        <WeatherContextPanel
          timeline={weatherTimeline}
          loading={weatherLoading}
          degraded={weatherDegraded}
          degradedReason={weatherReason}
        />

        <details
          className="rounded-2xl bg-[var(--color-mist)]/50"
          open={windOpen}
          onToggle={(e) => setWindOpen((e.target as HTMLDetailsElement).open)}
        >
          <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-[var(--color-forest)]">
            {t('ready.windTitle')}
          </summary>
          <div className="border-t border-[var(--color-fog)] px-1 pb-2 pt-1">
            <RouteWeatherPanel
              route={draft}
              selectedWindow={selectedWindWindow}
              selectedHour={selectedWindHour}
              onForecast={(f) => {
                setWindLoading(false)
                const best = f?.windows?.[0]
                if (!best) {
                  setBestLine(null)
                  return
                }
                setBestLine(
                  `${formatWeatherWindowCaption(best.startHour, best.endHour)} · ${dataLabel(best.label)}`,
                )
              }}
              onSelectWindow={(w) => {
                setSelectedWindWindow(w)
                setWeatherManualTime(w ? new Date(w.startHour) : null)
              }}
              onSelectHour={(h) => {
                setSelectedWindHour(h)
                setWeatherManualTime(h ? new Date(h.time) : null)
              }}
            />
          </div>
        </details>

        <details
          ref={exportRef}
          className="rounded-2xl bg-[var(--color-mist)]/50"
          open={exportOpen}
          onToggle={(e) => setExportOpen((e.target as HTMLDetailsElement).open)}
        >
          <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-[var(--color-forest)]">
            {t('readyPage.exportTitle')}
          </summary>
          <div className="border-t border-[var(--color-fog)] px-1 pb-2 pt-1">
            <GpsExportPanel
              route={draft}
              onPremiumRequired={(reason) =>
            showPaywall(reason === 'guest_identity_limit_reached' ? reason : 'gpx_export')
          }
            />
          </div>
        </details>

        <div className="flex flex-wrap gap-3 text-sm">
          <Link
            to="/route-planner?reset=1"
            className="font-semibold text-[var(--color-forest)] underline-offset-2 hover:underline"
          >
            {t('readyPage.startAnother')}
          </Link>
          <Link
            to={
              packet?.savedRouteId
                ? `/route-planner?routeId=${packet.savedRouteId}&edit=1`
                : '/route-planner'
            }
            className="font-semibold text-[var(--color-trail)] underline-offset-2 hover:underline"
          >
            {t('readyPage.editInPlanner')}
          </Link>
          <Link
            to="/my-routes"
            className="font-semibold text-[var(--color-stone)] underline-offset-2 hover:underline"
          >
            {t('nav.myRoutes')}
          </Link>
        </div>
      </div>

      <RideChooserSheet
        open={rideOpen}
        onClose={() => setRideOpen(false)}
        onNavigate={() => {
          stashForRide()
          setRideOpen(false)
          if (!draft.instructions?.length) {
            flashMessage(t('readyPage.navNoSteps'))
          }
          navigate('/navegacion')
        }}
        onRecord={() => {
          stashForRide()
          setRideOpen(false)
          navigate(
            `/actividad?title=${encodeURIComponent(draft.title || t('readyPage.defaultRide'))}&bike=${draft.bikeType}`,
          )
        }}
        onExportGpx={() => {
          console.log('[gpx] EXPORT BUTTON CLICK source=ReadyRoutePage')
          console.log('[gpx] handler ENTER source=ReadyRoutePage')
          setRideOpen(false)
          setExportOpen(true)
          window.setTimeout(() => {
            exportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }, 50)
        }}
      />

      <AuthCaptureSheet
        open={authSheetOpen}
        kind={authSheetKind}
        onDismiss={() => {
          setAuthSheetOpen(false)
          clearPendingAuthAction()
        }}
        onAuthenticated={() => setAuthSheetOpen(false)}
      />

      {paywallReason && <PremiumCard reason={paywallReason} onClose={clearPaywall} route={draft?.stats ?? plannerDraft?.stats} />}
    </main>
  )
}
