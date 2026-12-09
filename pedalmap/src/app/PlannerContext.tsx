import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  BikeType,
  ElevationPoint,
  LatLng,
  PlannerStatus,
  RouteDraft,
  RouteDraftSegment,
  RouteGeometry,
  RoutePreference,
  RouteSegmentMode,
  RouteType,
  Waypoint,
} from '@/domain/types'
import { approximatePlaceName, CURRENT_LOCATION_LABEL, isCurrentLocationLabel, nearPlaceLabel } from '@/lib/approximatePlace'
import { RoutingError } from '@/domain/types'
import { routeService } from '@/services/RouteService'
import { track } from '@/lib/analytics'
import { paywallShownPayload } from '@/lib/paywallEvent'
import { canCreateRoute, canUseAdvancedCircular, clampPreferencesForPlan } from '@/services/EntitlementService'
import { FREE_LIMITS, FREE_TRIALS } from '@/domain/types'
import { consumeGuestCircular } from '@/lib/freemium'
import { useAuth } from '@/app/AuthContext'
import { authService } from '@/services/AuthService'
import { loadCloudDraft, saveCloudDraft, clearCloudDraft } from '@/services/DraftRepository'
import { applySelectedOption } from '@/lib/routeOptions'
import { isRouteOptionPremiumLocked } from '@/lib/routeOptionAccess'
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { clearReadyRoute } from '@/lib/readyRouteHandoff'
import { slimDraftKeepOptions } from '@/lib/slimRouteDraft'
import { createEditHistoryState, editHistoryReducer } from '@/domain/editHistory'
import {
  composeHybridRouteDraft,
  createEditableRouteSegments,
} from '@/domain/hybridRoute'
import { haversineMeters } from '@/lib/stats'

const GUEST_CREATES_KEY = 'pedalmap_guest_creates'
const LAST_DRAFT_KEY = 'pedalmap_last_draft'

interface PlannerContextValue {
  status: PlannerStatus
  errorMessage: string | null
  routeType: RouteType
  bikeType: BikeType
  preferences: RoutePreference[]
  waypoints: Waypoint[]
  draft: RouteDraft | null
  editDraft: RouteDraft | null
  canUndoEdit: boolean
  canRedoEdit: boolean
  undoEdit: () => void
  redoEdit: () => void
  routeSegments: RouteDraftSegment[]
  manualSegmentId: string | null
  manualSegmentPreview: RouteGeometry | null
  beginManualSegment: (segmentId: string) => void
  appendManualSegmentPoint: (position: LatLng) => void
  undoManualSegmentPoint: () => void
  finishManualSegment: () => void
  cancelManualSegment: () => void
  setRouteSegmentMode: (segmentId: string, mode: RouteSegmentMode) => void
  hoverPoint: LatLng | null
  guestCreates: number
  circularDistanceMeters: number
  targetElevationGainMeters: number
  circularSeed: number
  /** «Cerca de ti»: ruta que pasa por los puntos dados (p. ej. una ruta señalizada OSM). */
  planAlongPoints: (input: { points: LatLng[]; bikeType?: BikeType; title: string }) => Promise<RouteDraft | null>
  /** «Listas para hoy»: bucle desde `start` que sale hacia `headingDeg` (de dónde viene el viento). */
  planReadyLoop: (input: {
    start: { position: LatLng; name: string }
    distanceMeters: number
    headingDeg?: number
  }) => Promise<RouteDraft | null>
  wantAlternatives: boolean
  setRouteType: (t: RouteType) => void
  setBikeType: (t: BikeType) => void
  setPreferences: (p: RoutePreference[]) => void
  setCircularDistanceMeters: (meters: number) => void
  setTargetElevationGainMeters: (meters: number) => void
  setWantAlternatives: (value: boolean) => void
  bumpCircularSeed: () => void
  setStart: (position: LatLng, name?: string) => void
  setEnd: (position: LatLng, name?: string) => void
  addVia: (position: LatLng, name?: string) => void
  removeWaypoint: (id: string) => void
  updateWaypointPosition: (id: string, position: LatLng, name?: string) => void
  moveWaypoint: (id: string, direction: -1 | 1) => void
  handleMapTap: (position: LatLng) => void
  useMyLocationAsStart: () => Promise<void>
  canCalculate: boolean
  calculate: () => Promise<RouteDraft | null>
  calculateAnotherVariant: () => Promise<RouteDraft | null>
  startEditing: () => void
  cancelEditing: () => void
  saveEdits: () => Promise<void>
  selectAlternative: (index: number) => void
  selectRouteOption: (optionId: string) => void
  setHoverPoint: (p: LatLng | null) => void
  setDraftFromImport: (draft: RouteDraft) => void
  clearRoute: () => void
  /** Switch to Trazar and edit without wiping the current draft. */
  adjustOnMap: () => void
  paywallReason: string | null
  clearPaywall: () => void
  showPaywall: (reason: string) => void
}

const PlannerContext = createContext<PlannerContextValue | null>(null)

function uid(): string {
  return Math.random().toString(36).slice(2, 10)
}

function readGuestCreates(): number {
  try {
    const raw = localStorage.getItem(GUEST_CREATES_KEY)
    const n = raw ? Number(raw) : 0
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
  } catch {
    return 0
  }
}

function writeGuestCreates(n: number) {
  try {
    localStorage.setItem(GUEST_CREATES_KEY, String(n))
  } catch {
    /* ignore quota */
  }
}

/** Fresh profile after anonymous warm-up (React profile in the closure may still be null). */
async function peekLiveProfile() {
  if (!isFirebaseConfigured()) return null
  try {
    const { getFirebaseAuth } = await import('@/lib/firebase')
    const u = getFirebaseAuth().currentUser
    if (!u) return null
    return await authService.ensureProfile(u)
  } catch {
    return null
  }
}

function persistDraft(draft: RouteDraft | null, uid?: string | null) {
  try {
    if (!draft) {
      localStorage.removeItem(LAST_DRAFT_KEY)
    } else {
      try {
        localStorage.setItem(LAST_DRAFT_KEY, JSON.stringify(draft))
      } catch {
        // Quota: keep opciones (slim geometries) so /ruta still shows 2–3 variants.
        localStorage.setItem(LAST_DRAFT_KEY, JSON.stringify(slimDraftKeepOptions(draft)))
      }
    }
  } catch {
    /* ignore quota */
  }
  if (!uid) return
  if (draft) {
    void saveCloudDraft(uid, draft).catch((err) => {
      console.warn('[planner] cloud draft', err)
    })
  } else {
    void clearCloudDraft(uid).catch((err) => {
      console.warn('[planner] clear cloud draft', err)
    })
  }
}

function readLastDraft(): RouteDraft | null {
  try {
    const raw = localStorage.getItem(LAST_DRAFT_KEY)
    if (!raw) return null
    return JSON.parse(raw) as RouteDraft
  } catch {
    return null
  }
}

function reorderVias(waypoints: Waypoint[], id: string, direction: -1 | 1): Waypoint[] {
  const start = waypoints.find((w) => w.kind === 'start')
  const end = waypoints.find((w) => w.kind === 'end')
  const vias = waypoints.filter((w) => w.kind === 'via')
  const index = vias.findIndex((w) => w.id === id)
  if (index < 0) return waypoints
  const target = index + direction
  if (target < 0 || target >= vias.length) return waypoints
  const next = [...vias]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return [...(start ? [start] : []), ...next, ...(end ? [end] : [])].map((w, i) => ({
    ...w,
    order: i,
  }))
}

function canCalculateRoute(routeType: RouteType, waypoints: Waypoint[]): boolean {
  const hasStart = waypoints.some((w) => w.kind === 'start')
  if (routeType === 'circular') return hasStart
  const hasEnd = waypoints.some((w) => w.kind === 'end')
  return hasStart && hasEnd
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [status, setStatus] = useState<PlannerStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [routeType, setRouteTypeState] = useState<RouteType>('a_to_b')
  const [bikeType, setBikeTypeState] = useState<BikeType>('road')
  const [preferences, setPreferencesState] = useState<RoutePreference[]>([])
  const [waypoints, setWaypoints] = useState<Waypoint[]>([])
  const [draft, setDraft] = useState<RouteDraft | null>(null)
  const [editSession, dispatchEditSession] = useReducer(
    editHistoryReducer<RouteDraft>,
    undefined,
    () => createEditHistoryState<RouteDraft>(),
  )
  const editDraft = editSession.present
  const editRevisionRef = useRef(0)
  const setEditDraft = useCallback(
    (
      next:
        | RouteDraft
        | null
        | ((previous: RouteDraft | null) => RouteDraft | null),
      options?: { mergeKey?: string },
    ) => {
      editRevisionRef.current += 1
      if (typeof next === 'function') {
        dispatchEditSession({
          type: 'update',
          update: next,
          mergeKey: options?.mergeKey,
          at: Date.now(),
        })
      } else {
        dispatchEditSession({ type: 'replace', value: next })
      }
    },
    [],
  )
  const [manualSegmentDraft, setManualSegmentDraft] = useState<{
    segmentId: string
    points: LatLng[]
  } | null>(null)
  const [hoverPoint, setHoverPoint] = useState<LatLng | null>(null)
  const [guestCreates, setGuestCreates] = useState(0)
  const [paywallReason, setPaywallReasonState] = useState<string | null>(null)
  // S06: every paywall opening is measured with its reason, whatever code path opens it.
  const setPaywallReason = useCallback((reason: string | null) => {
    if (reason !== null) track('paywall_shown', paywallShownPayload(reason))
    setPaywallReasonState(reason)
  }, [])
  const [circularDistanceMeters, setCircularDistanceMetersState] = useState(25000)
  const [targetElevationGainMeters, setTargetElevationGainMetersState] = useState(0)
  const [circularSeed, setCircularSeed] = useState(0)
  const [wantAlternatives, setWantAlternatives] = useState(true)
  const [hydratedProfile, setHydratedProfile] = useState(false)
  const [hydratedStorage, setHydratedStorage] = useState(false)
  const calculateGenRef = useRef(0)

  const undoCurrentEdit = useCallback(() => {
    const previous = editSession.past[editSession.past.length - 1]
    if (!previous) return
    dispatchEditSession({ type: 'undo' })
    setWaypoints(previous.waypoints)
    setManualSegmentDraft(null)
  }, [editSession])

  const redoCurrentEdit = useCallback(() => {
    const next = editSession.future[0]
    if (!next) return
    dispatchEditSession({ type: 'redo' })
    setWaypoints(next.waypoints)
    setManualSegmentDraft(null)
  }, [editSession])

  useEffect(() => {
    if (status !== 'editing') return

    function handleEditShortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]'))
      ) {
        return
      }

      const key = event.key.toLowerCase()
      const undo = key === 'z' && !event.shiftKey
      const redo = (key === 'z' && event.shiftKey) || key === 'y'

      if (undo && editSession.past.length > 0) {
        event.preventDefault()
        undoCurrentEdit()
      } else if (redo && editSession.future.length > 0) {
        event.preventDefault()
        redoCurrentEdit()
      }
    }

    window.addEventListener('keydown', handleEditShortcut)
    return () => window.removeEventListener('keydown', handleEditShortcut)
  }, [status, editSession.past.length, editSession.future.length, undoCurrentEdit, redoCurrentEdit])

  useEffect(() => {
    if (hydratedStorage) return
    setGuestCreates(readGuestCreates())
    const last = readLastDraft()
    if (last?.geometry?.coordinates?.length) {
      setDraft(last)
      setWaypoints(last.waypoints ?? [])
      setBikeTypeState(last.bikeType || 'road')
      setRouteTypeState(last.type || 'a_to_b')
      if (last.circularDistanceMeters) setCircularDistanceMetersState(last.circularDistanceMeters)
      if (last.targetElevationGainMeters !== undefined) {
        setTargetElevationGainMetersState(last.targetElevationGainMeters)
      }
      setStatus('success')
    }
    setHydratedStorage(true)
  }, [hydratedStorage])

  useEffect(() => {
    if (!profile || hydratedProfile) return
    setBikeTypeState(profile.bikePreferences?.bikeType || 'road')
    setPreferencesState(profile.bikePreferences?.preferences || [])
    setHydratedProfile(true)
    // Signed-in (incl. anonymous) uses Firestore usage — drop local guest counter.
    setGuestCreates(0)
    writeGuestCreates(0)
  }, [profile, hydratedProfile])

  // No anonymous Firebase warm-up: creating app state requires a registered account.

  // Pull cloud draft when signing in if we don't already have a local one.
  useEffect(() => {
    if (!user || user.isAnonymous || !hydratedStorage) return
    // The DEV auth fixture is synthetic; never query protected production
    // documents with its fake UID while running the visual audit locally.
    if (import.meta.env.DEV && user.uid === 'dev-001') return
    if (draft) {
      void saveCloudDraft(user.uid, draft).catch(() => undefined)
      return
    }
    let cancelled = false
    void (async () => {
      const cloud = await loadCloudDraft(user.uid)
      if (cancelled || !cloud?.geometry?.coordinates?.length) return
      setDraft(cloud)
      setWaypoints(cloud.waypoints ?? [])
      setBikeTypeState(cloud.bikeType || 'road')
      setRouteTypeState(cloud.type || 'a_to_b')
      setStatus('success')
      persistDraft(cloud)
    })()
    return () => {
      cancelled = true
    }
  }, [user, hydratedStorage]) // eslint-disable-line react-hooks/exhaustive-deps

  const canCalculate = canCalculateRoute(routeType, waypoints)
  const routeSegments = useMemo(() => {
    const active = editDraft ?? draft
    return active ? createEditableRouteSegments(active) : []
  }, [draft, editDraft])
  const manualSegmentPreview = useMemo<RouteGeometry | null>(() => {
    if (!manualSegmentDraft || !editDraft) return null
    const segment = routeSegments.find((item) => item.id === manualSegmentDraft.segmentId)
    if (!segment) return null
    const destination = editDraft.waypoints.find(
      (waypoint) => waypoint.id === segment.toWaypointId,
    )
    if (!destination) return null
    const points = [...manualSegmentDraft.points]
    const last = points[points.length - 1]
    if (!last || haversineMeters(last, destination.position) > 1) {
      points.push(destination.position)
    }
    return {
      type: 'LineString',
      coordinates: points.map((point) => [point.lng, point.lat]),
    }
  }, [manualSegmentDraft, editDraft, routeSegments])

  // Alias para que runCalculate pueda recibir valores explícitos (Listas para hoy).
  const routeTypeState = routeType
  const bikeTypeState = bikeType
  const waypointsState = waypoints
  const circularDistanceState = circularDistanceMeters

  const value = useMemo<PlannerContextValue>(() => {
    async function runCalculate(
      seed = circularSeed,
      override?: {
        routeType: RouteType
        waypoints: Waypoint[]
        circularDistanceMeters?: number
        headingDeg?: number
        bikeType?: BikeType
      },
    ): Promise<RouteDraft | null> {
      const bikeType = override?.bikeType ?? bikeTypeState
      const routeType = override?.routeType ?? routeTypeState
      const waypoints = override?.waypoints ?? waypointsState
      const circularDistanceMeters = override?.circularDistanceMeters ?? circularDistanceState
      const liveAuthUser = isFirebaseConfigured() ? getFirebaseAuth().currentUser : user
      if (!liveAuthUser || liveAuthUser.isAnonymous) {
        setStatus('error')
        setErrorMessage('Inicia sesión con una cuenta de PedalMap para crear una ruta.')
        return null
      }
      const liveProfile = profile ?? (await peekLiveProfile())
      if (!liveProfile && isFirebaseConfigured()) {
        // Do not fall back to a resettable local counter when server-backed
        // auth is configured but the account/usage profile could not be read.
        setStatus('error')
        setErrorMessage('No hemos podido verificar tu cuenta ni tus límites. Reinténtalo en unos segundos.')
        return null
      }
      const liveIsAnonymous = false
      const entitlement = canCreateRoute(liveProfile, guestCreates, liveIsAnonymous)
      if (!entitlement.ok) {
        const reason = entitlement.reason ?? 'create_limit'
        setPaywallReason(reason)
        return null
      }
      if (routeType === 'circular' && !canUseAdvancedCircular(liveProfile)) {
        setPaywallReason('circular_premium')
        return null
      }
      if (!canCalculateRoute(routeType, waypoints)) {
        setErrorMessage(
          routeType === 'circular'
            ? 'Indica el punto de partida (búsqueda, mapa o Estoy aquí).'
            : 'Indica inicio y destino antes de crear la ruta.',
        )
        setStatus('error')
        return null
      }

      setStatus('calculating')
      setErrorMessage(null)
      const gen = ++calculateGenRef.current
      try {
        const prefs = clampPreferencesForPlan(preferences, liveProfile)
        if (prefs.length !== preferences.length) {
          setPreferencesState(prefs)
          // Clamp silently — paywall already fired when the user toggled past the limit.
        }
        const result = await routeService.calculate({
          waypoints,
          bikeType,
          preferences: prefs,
          routeType,
          circularDistanceMeters:
            routeType === 'circular' ? circularDistanceMeters : undefined,
          targetElevationGainMeters:
            routeType === 'circular' && targetElevationGainMeters > 0
              ? targetElevationGainMeters
              : undefined,
          circularSeed: routeType === 'circular' ? seed : undefined,
          circularHeadingDeg: routeType === 'circular' ? override?.headingDeg : undefined,
          wantAlternatives:
            // Always ask the engine for 2–3 opciones on point-to-point (checkbox is UX-only).
            routeType === 'a_to_b' ||
            routeType === 'out_and_back' ||
            routeType === 'map_trace' ||
            routeType === 'circular',
        })
        if (gen !== calculateGenRef.current) return null
        setDraft(result)
        persistDraft(result, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        setStatus('success')
        // Monthly create counter is bumped by the Worker on successful routing.
        // Keep a local guest counter only when the profile has not hydrated yet.
        if (!liveProfile) {
          const nextGuest = guestCreates + 1
          setGuestCreates(nextGuest)
          writeGuestCreates(nextGuest)
        }
        // The Worker is the source of truth for the monthly circular trial.
        // Only retain a local counter in non-Firebase development mode; client
        // writes to usage.freeCircularUsedThisMonth are correctly denied by rules.
        if (routeType === 'circular' && liveProfile?.plan !== 'premium') {
          const currentAuthUser = isFirebaseConfigured() ? getFirebaseAuth().currentUser : user
          if (!isFirebaseConfigured()) consumeGuestCircular()
          track('free_trial_used', {
            kind: 'circular',
            guest: currentAuthUser?.isAnonymous ?? !liveProfile,
          })
        }
        track('route_created', {
          distance_km: Math.round(result.stats.distanceMeters / 1000),
          bike_type: bikeType,
          route_type: routeType,
        })
        return result
      } catch (error) {
        console.error('[planner] calculate failed', {
          errorName: error instanceof Error ? error.name : 'UnknownError',
          ...(error instanceof RoutingError ? { errorCode: error.code } : {}),
        })
        setStatus('error')
        if (error instanceof RoutingError && error.code === 'not_configured') {
          setErrorMessage(
            'El motor de rutas no está configurado. Despliega el proxy Cloudflare (VITE_PEDALMAP_API_URL).',
          )
        } else if (error instanceof RoutingError && error.code === 'rate_limited') {
          setErrorMessage(
            'Has hecho demasiadas peticiones de ruta en poco tiempo. Espera un minuto e inténtalo de nuevo.',
          )
        } else if (error instanceof RoutingError && error.code === 'create_limit') {
          setPaywallReason('create_limit')
          setErrorMessage(
            'Has alcanzado el límite de creaciones del plan Free este mes. Pasa a Premium para seguir creando rutas.',
          )
        } else if (error instanceof RoutingError && error.code === 'anonymous_limit_reached') {
          setPaywallReason('anonymous_limit_reached')
          setErrorMessage(
            'Has usado tus 3 rutas de prueba. Regístrate gratis para seguir creando rutas.',
          )
        } else if (error instanceof RoutingError && error.code === 'guest_identity_limit_reached') {
          setPaywallReason('guest_identity_limit_reached')
          setErrorMessage(
            'Esta red ya ha usado la prueba de invitado este mes. Crea una cuenta gratis para continuar.',
          )
        } else if (error instanceof RoutingError && error.code === 'quota_unavailable') {
          setErrorMessage(
            'No podemos verificar tu cuota ahora. Inténtalo de nuevo en unos segundos.',
          )
        } else if (error instanceof RoutingError && error.code === 'free_circular_limit') {
          const currentAuthUser = isFirebaseConfigured() ? getFirebaseAuth().currentUser : user
          if (currentAuthUser?.isAnonymous) {
            setPaywallReason('free_circular_guest_limit')
            setErrorMessage(
              'Has usado el Objetivo gratuito de este mes. Crea una cuenta gratis para conservar tus rutas y acceder a 15 creaciones mensuales.',
            )
          } else {
            setPaywallReason('free_circular_limit')
            setErrorMessage(
              'Has usado tu Objetivo circular gratuito de este mes. Premium desbloquea Objetivo ilimitado.',
            )
          }
        } else if (error instanceof RoutingError && error.code === 'filter_limit') {
          setPaywallReason('filter_limit')
          setErrorMessage(
            `Has alcanzado el límite de ${FREE_LIMITS.maxActivePreferences} filtros simultáneos del plan Free. Desactiva alguno o pasa a Premium.`,
          )
        } else if (error instanceof RoutingError && error.code === 'wind_alert_limit') {
          setPaywallReason('wind_alert_limit')
          setErrorMessage(
            `Has alcanzado el límite de ${FREE_TRIALS.windAlertRoutes} alerta de viento activa del plan Free. Desactiva otra o pasa a Premium.`,
          )
        } else if (error instanceof RoutingError && error.code === 'network') {
          setErrorMessage(
            'No hay conexión con el motor de rutas. Revisa tu red e inténtalo otra vez.',
          )
        } else if (
          error instanceof RoutingError &&
          (error.code === 'provider_error' ||
            error.message.toLowerCase().includes('temporarily unavailable'))
        ) {
          setErrorMessage(
            'El motor de rutas no responde bien ahora. Prueba otra vez en unos segundos o cambia el tipo de bici.',
          )
        } else if (error instanceof RoutingError && error.code === 'no_route') {
          setErrorMessage(
            'No hemos podido encontrar una ruta con esas preferencias. Prueba a reducir los filtros, cambiar el tipo de bicicleta o elegir otro punto.',
          )
        } else {
          setErrorMessage(
            'No hemos podido calcular la ruta. Prueba a cambiar el tipo de bicicleta, bajar filtros o mover el punto de inicio.',
          )
        }
        return null
      }
    }

    return {
      status,
      errorMessage,
      routeType,
      bikeType,
      preferences,
      waypoints,
      draft,
      editDraft,
      canUndoEdit: editSession.past.length > 0,
      canRedoEdit: editSession.future.length > 0,
      undoEdit: undoCurrentEdit,
      redoEdit: redoCurrentEdit,
      routeSegments,
      manualSegmentId: manualSegmentDraft?.segmentId ?? null,
      manualSegmentPreview,
      beginManualSegment(segmentId) {
        if (!editDraft) return
        const segment = routeSegments.find((item) => item.id === segmentId)
        if (!segment) return
        const start = editDraft.waypoints.find(
          (waypoint) => waypoint.id === segment.fromWaypointId,
        )
        if (!start) {
          setErrorMessage('No se encuentra el punto inicial de este tramo.')
          return
        }
        setErrorMessage(null)
        setManualSegmentDraft({ segmentId, points: [start.position] })
      },
      appendManualSegmentPoint(position) {
        setManualSegmentDraft((current) => {
          if (!current) return current
          if (current.points.length >= 501) {
            setErrorMessage('Este tramo ha alcanzado el límite de 500 puntos manuales.')
            return current
          }
          const last = current.points[current.points.length - 1]
          if (last && haversineMeters(last, position) < 4) return current
          return { ...current, points: [...current.points, position] }
        })
      },
      undoManualSegmentPoint() {
        setManualSegmentDraft((current) =>
          current && current.points.length > 1
            ? { ...current, points: current.points.slice(0, -1) }
            : current,
        )
      },
      finishManualSegment() {
        if (!editDraft || !manualSegmentDraft) return
        const segment = routeSegments.find(
          (item) => item.id === manualSegmentDraft.segmentId,
        )
        const destination = segment
          ? editDraft.waypoints.find((waypoint) => waypoint.id === segment.toWaypointId)
          : undefined
        if (!segment || !destination) {
          setErrorMessage('No se puede cerrar el tramo: falta su destino.')
          return
        }
        if (manualSegmentDraft.points.length < 2) {
          setErrorMessage('Marca al menos un punto intermedio sobre el mapa antes de terminar.')
          return
        }
        const coordinates = manualSegmentDraft.points.map(
          (point) => [point.lng, point.lat] as [number, number],
        )
        const last = manualSegmentDraft.points[manualSegmentDraft.points.length - 1]
        if (!last || haversineMeters(last, destination.position) > 1) {
          coordinates.push([destination.position.lng, destination.position.lat])
        }
        if (coordinates.length < 3) {
          setErrorMessage('El tramo manual debe tener al menos un punto intermedio.')
          return
        }
        setEditDraft((previous) => {
          if (!previous) return previous
          const segments = createEditableRouteSegments(previous)
          return {
            ...previous,
            routeSegments: segments.map((item) =>
              item.id === segment.id
                ? {
                    id: item.id,
                    fromWaypointId: item.fromWaypointId,
                    toWaypointId: item.toWaypointId,
                    mode: 'manual' as const,
                    geometry: { type: 'LineString' as const, coordinates },
                  }
                : item,
            ),
          }
        })
        setManualSegmentDraft(null)
        setErrorMessage(null)
      },
      cancelManualSegment() {
        setManualSegmentDraft(null)
      },
      setRouteSegmentMode(segmentId, mode) {
        if (mode === 'manual') return
        setManualSegmentDraft((current) =>
          current?.segmentId === segmentId ? null : current,
        )
        setEditDraft((previous) => {
          if (!previous) return previous
          const segments = createEditableRouteSegments(previous)
          return {
            ...previous,
            routeSegments: segments.map((item) =>
              item.id === segmentId
                ? {
                    id: item.id,
                    fromWaypointId: item.fromWaypointId,
                    toWaypointId: item.toWaypointId,
                    mode,
                    geometry: item.geometry,
                  }
                : item,
            ),
          }
        })
      },
      hoverPoint,
      guestCreates,
      circularDistanceMeters,
      targetElevationGainMeters,
      circularSeed,
      wantAlternatives,
      paywallReason,
      canCalculate,
      setRouteType(next) {
        calculateGenRef.current += 1
        setRouteTypeState(next)
        // Switching into Trazar with an existing route keeps geometry for "Ajustar en mapa".
        if (next === 'map_trace' && (draft || editDraft)) {
          const base = editDraft ?? draft
          if (base) {
            setEditDraft({ ...base, routeSegments: createEditableRouteSegments(base) })
            setManualSegmentDraft(null)
            setWaypoints(base.waypoints)
            setWantAlternatives(true)
            setErrorMessage(null)
            setStatus('editing')
            return
          }
        }
        setDraft(null)
        persistDraft(null, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        setErrorMessage(null)
        setStatus('idle')
        setCircularSeed(0)
        // Keep "varias opciones" for point-to-point modes; only clear for circular.
        if (next === 'circular') setWantAlternatives(false)
        else setWantAlternatives(true)
        // Drop points that don't apply to the new mode to avoid stale A→B ends on Objetivo.
        setWaypoints((prev) => {
          if (next === 'circular') {
            return prev
              .filter((w) => w.kind === 'start')
              .map((w, i) => ({ ...w, order: i }))
          }
          return prev
        })
      },
      setBikeType(next) {
        calculateGenRef.current += 1
        setBikeTypeState(next)
        // Changing modality invalidates the previous geometry (different costing).
        setDraft(null)
        persistDraft(null, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        setErrorMessage(null)
        if (status === 'success' || status === 'editing') setStatus('idle')
      },
      setPreferences(next) {
        calculateGenRef.current += 1
        setPreferencesState(next)
        setDraft(null)
        persistDraft(null, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        if (status === 'success' || status === 'editing') setStatus('idle')
      },
      setCircularDistanceMeters(meters) {
        calculateGenRef.current += 1
        setCircularDistanceMetersState(meters)
        setDraft(null)
        persistDraft(null, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        if (status === 'success' || status === 'editing') setStatus('idle')
      },
      setTargetElevationGainMeters(meters) {
        calculateGenRef.current += 1
        setTargetElevationGainMetersState(meters)
        setDraft(null)
        persistDraft(null, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        if (status === 'success' || status === 'editing') setStatus('idle')
      },
      setWantAlternatives,
      bumpCircularSeed() {
        setCircularSeed((s) => s + 1)
      },
      setHoverPoint,
      clearPaywall: () => setPaywallReason(null),
      showPaywall: (reason) => {
        setPaywallReason(reason)
      },
      setStart(position, name) {
        setWaypoints((prev) => {
          const rest = prev.filter((w) => w.kind !== 'start')
          return [
            { id: 'start', name: name ?? 'Inicio', position, order: 0, kind: 'start' },
            ...rest.map((w, i) => ({ ...w, order: i + 1 })),
          ]
        })
        setEditDraft((prev) => {
          if (!prev) return prev
          const rest = prev.waypoints.filter((w) => w.kind !== 'start')
          return {
            ...prev,
            waypoints: [
              { id: 'start', name: name ?? 'Inicio', position, order: 0, kind: 'start' as const },
              ...rest.map((w, i) => ({ ...w, order: i + 1 })),
            ],
          }
        })
      },
      setEnd(position, name) {
        setWaypoints((prev) => {
          const rest = prev.filter((w) => w.kind !== 'end')
          const ordered = rest.map((w, i) => ({ ...w, order: i }))
          return [
            ...ordered,
            {
              id: 'end',
              name: name ?? 'Destino',
              position,
              order: ordered.length,
              kind: 'end',
            },
          ]
        })
        setEditDraft((prev) => {
          if (!prev) return prev
          const rest = prev.waypoints.filter((w) => w.kind !== 'end')
          const ordered = rest.map((w, i) => ({ ...w, order: i }))
          return {
            ...prev,
            waypoints: [
              ...ordered,
              {
                id: 'end',
                name: name ?? 'Destino',
                position,
                order: ordered.length,
                kind: 'end' as const,
              },
            ],
          }
        })
      },
      addVia(position, name) {
        const nextViaId = uid()
        setWaypoints((prev) => {
          const vias = prev.filter((w) => w.kind === 'via')
          if (vias.length >= 5) {
            setErrorMessage('Máximo 5 waypoints. Elimina uno o arrastra los marcadores.')
            return prev
          }
          const start = prev.find((w) => w.kind === 'start')
          const end = prev.find((w) => w.kind === 'end')
          const nextVia: Waypoint = {
            id: nextViaId,
            name: name ?? `Punto ${vias.length + 1}`,
            position,
            order: 0,
            kind: 'via',
          }
          return [
            ...(start ? [start] : []),
            ...vias,
            nextVia,
            ...(end ? [end] : []),
          ].map((w, i) => ({ ...w, order: i }))
        })
        setEditDraft((prev) => {
          if (!prev) return prev
          const vias = prev.waypoints.filter((w) => w.kind === 'via')
          if (vias.length >= 5) return prev
          const start = prev.waypoints.find((w) => w.kind === 'start')
          const end = prev.waypoints.find((w) => w.kind === 'end')
          const nextVia: Waypoint = {
            id: nextViaId,
            name: name ?? `Punto ${vias.length + 1}`,
            position,
            order: 0,
            kind: 'via',
          }
          return {
            ...prev,
            waypoints: [
              ...(start ? [start] : []),
              ...vias,
              nextVia,
              ...(end ? [end] : []),
            ].map((w, i) => ({ ...w, order: i })),
          }
        })
      },
      removeWaypoint(id) {
        setWaypoints((prev) =>
          prev
            .filter((w) => w.id !== id)
            .map((w, i) => ({ ...w, order: i })),
        )
        setEditDraft((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            waypoints: prev.waypoints
              .filter((w) => w.id !== id)
              .map((w, i) => ({ ...w, order: i })),
          }
        })
      },
      updateWaypointPosition(id, position, name) {
        const patch = (w: Waypoint): Waypoint =>
          w.id === id
            ? { ...w, position, ...(name !== undefined ? { name } : {}) }
            : w
        setWaypoints((prev) => prev.map(patch))
        setEditDraft(
          (prev) =>
            prev
              ? {
                  ...prev,
                  waypoints: prev.waypoints.map(patch),
                }
              : prev,
          { mergeKey: `waypoint-drag:${id}` },
        )
      },
      moveWaypoint(id, direction) {
        setWaypoints((prev) => reorderVias(prev, id, direction))
        setEditDraft((prev) =>
          prev
            ? {
                ...prev,
                waypoints: reorderVias(prev.waypoints, id, direction),
              }
            : prev,
        )
      },
      handleMapTap(position) {
        const hasStart = waypoints.some((w) => w.kind === 'start')
        const hasEnd = waypoints.some((w) => w.kind === 'end')
        const label = `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`
        const commitWaypoints = (next: Waypoint[]) => {
          setWaypoints(next)
          setEditDraft((prev) => (prev ? { ...prev, waypoints: next } : prev))
        }

        if (!hasStart) {
          const rest = waypoints.filter((w) => w.kind !== 'start')
          commitWaypoints([
            { id: 'start', name: label, position, order: 0, kind: 'start' },
            ...rest.map((w, i) => ({ ...w, order: i + 1 })),
          ])
          return
        }
        if (routeType === 'circular') {
          // Replace start on Objetivo when tapping again.
          commitWaypoints([
            { id: 'start', name: label, position, order: 0, kind: 'start' },
          ])
          return
        }
        if (!hasEnd) {
          const rest = waypoints.filter((w) => w.kind !== 'end')
          const ordered = rest.map((w, i) => ({ ...w, order: i }))
          commitWaypoints([
            ...ordered,
            { id: 'end', name: label, position, order: ordered.length, kind: 'end' },
          ])
          return
        }
        const vias = waypoints.filter((w) => w.kind === 'via')
        if (vias.length >= 5) {
          setErrorMessage('Máximo 5 waypoints. Elimina uno o arrastra los marcadores.')
          return
        }

        const start = waypoints.find((w) => w.kind === 'start')
        const end = waypoints.find((w) => w.kind === 'end')
        const currentVias = waypoints.filter((w) => w.kind === 'via')

        // Trazar (Strava-style): each new tap extends the route — previous end becomes a via.
        if (routeType === 'map_trace') {
          const demoted: Waypoint | null = end
            ? { ...end, id: uid(), kind: 'via', name: end.name ?? label }
            : null
          commitWaypoints([
            ...(start ? [start] : []),
            ...currentVias,
            ...(demoted ? [demoted] : []),
            { id: 'end', name: label, position, order: 0, kind: 'end' as const },
          ].map((w, i) => ({ ...w, order: i })))
          return
        }

        // A→B / ida-vuelta: insert via before the existing end.
        const nextVia: Waypoint = {
          id: uid(),
          name: label,
          position,
          order: 0,
          kind: 'via',
        }
        commitWaypoints([
          ...(start ? [start] : []),
          ...currentVias,
          nextVia,
          ...(end ? [end] : []),
        ].map((w, i) => ({ ...w, order: i })))
      },
      async useMyLocationAsStart() {
        if (!navigator.geolocation) {
          setErrorMessage('Tu dispositivo no permite geolocalización.')
          return
        }
        setErrorMessage(null)
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const position = {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
              }
              const withCurrentLocation = (prev: Waypoint[]) => {
                const rest = prev.filter((w) => w.kind !== 'start')
                return [
                  {
                    id: 'start',
                    name: CURRENT_LOCATION_LABEL,
                    position,
                    order: 0,
                    kind: 'start' as const,
                  },
                  ...rest.map((w, i) => ({ ...w, order: i + 1 })),
                ]
              }
              setWaypoints(withCurrentLocation)
              setEditDraft((prev) =>
                prev
                  ? { ...prev, waypoints: withCurrentLocation(prev.waypoints) }
                  : prev,
              )
              resolve()
              // Nombre aproximado (barrio/pueblo) para títulos y rutas compartidas,
              // sin calle ni número por privacidad.
              void approximatePlaceName(position).then((label) => {
                if (!label) return
                const rename = (prev: Waypoint[]) =>
                  prev.map((w) =>
                    w.kind === 'start' &&
                    isCurrentLocationLabel(w.name) &&
                    w.position.lat === position.lat &&
                    w.position.lng === position.lng
                      ? { ...w, name: nearPlaceLabel(label) }
                      : w,
                  )
                setWaypoints(rename)
                setEditDraft((prev) => (prev ? { ...prev, waypoints: rename(prev.waypoints) } : prev))
              })
            },
            () => {
              setErrorMessage('No pudimos obtener tu ubicación. Revisa permisos de GPS.')
              resolve()
            },
            { enableHighAccuracy: true, timeout: 12_000 },
          )
        })
      },
      async calculate() {
        return runCalculate(circularSeed)
      },
      async planAlongPoints({ points, bikeType: nextBike, title }) {
        if (points.length < 2) return null
        const wps: Waypoint[] = points.map((p, i) => ({
          id: i === 0 ? 'start' : i === points.length - 1 ? 'end' : `via-${i}`,
          kind: i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'via',
          order: i,
          name: i === 0 ? `Inicio · ${title}` : i === points.length - 1 ? `Fin · ${title}` : `Paso ${i}`,
          position: p,
        }))
        setRouteTypeState('a_to_b')
        setWaypoints(wps)
        if (nextBike) setBikeTypeState(nextBike)
        return runCalculate(0, { routeType: 'a_to_b', waypoints: wps, bikeType: nextBike })
      },
      async planReadyLoop({ start, distanceMeters, headingDeg }) {
        const startWp: Waypoint = { id: 'start', kind: 'start', order: 0, name: start.name, position: start.position }
        setRouteTypeState('circular')
        setWaypoints([startWp])
        setCircularDistanceMetersState(distanceMeters)
        setTargetElevationGainMetersState(0)
        setCircularSeed(0)
        return runCalculate(0, {
          routeType: 'circular',
          waypoints: [startWp],
          circularDistanceMeters: distanceMeters,
          headingDeg,
        })
      },
      async calculateAnotherVariant() {
        const nextSeed = circularSeed + 1
        setCircularSeed(nextSeed)
        return runCalculate(nextSeed)
      },
      startEditing() {
        if (!draft) return
        setEditDraft({
          ...structuredClone(draft),
          routeSegments: createEditableRouteSegments(draft),
        })
        setManualSegmentDraft(null)
        setStatus('editing')
      },
      cancelEditing() {
        setEditDraft(null)
        setManualSegmentDraft(null)
        setStatus(draft ? 'success' : 'idle')
      },
      async saveEdits() {
        if (!editDraft || status !== 'editing') return
        if (manualSegmentDraft) {
          setErrorMessage('Termina o cancela el dibujo manual antes de recalcular.')
          return
        }
        const revision = editRevisionRef.current
        const generation = ++calculateGenRef.current
        const abortIfStale = () => {
          if (
            revision === editRevisionRef.current &&
            generation === calculateGenRef.current
          ) return false
          // A waypoint edit invalidates this save; restore the editor if the
          // route itself was not reset or replaced by a newer calculation.
          if (generation === calculateGenRef.current && revision !== editRevisionRef.current) {
            setStatus('editing')
          }
          return true
        }
        setStatus('calculating')
        setErrorMessage(null)
        try {
          const segments = createEditableRouteSegments(editDraft)
          const hasManualSegments = segments.some((segment) => segment.mode === 'manual')
          let result: RouteDraft

          if (!hasManualSegments) {
            result = await routeService.calculate({
              waypoints: editDraft.waypoints,
              bikeType: editDraft.bikeType,
              preferences: editDraft.preferences,
              routeType: editDraft.type,
              circularDistanceMeters: editDraft.circularDistanceMeters,
              targetElevationGainMeters: editDraft.targetElevationGainMeters,
              circularSeed: editDraft.circularSeed,
              wantAlternatives:
                editDraft.type === 'a_to_b' ||
                editDraft.type === 'out_and_back' ||
                editDraft.type === 'map_trace',
              title: editDraft.title,
            })
            if (abortIfStale()) return
          } else {
            const orderedWaypoints = [...editDraft.waypoints].sort((a, b) => a.order - b.order)
            const routedSegments: RouteDraftSegment[] = []

            // Route each automatic leg separately. Manual legs are kept byte-for-byte
            // as drawn; no routing provider is called for those geometries.
            for (const segment of segments) {
              if (segment.mode === 'manual') {
                routedSegments.push({
                  id: segment.id,
                  fromWaypointId: segment.fromWaypointId,
                  toWaypointId: segment.toWaypointId,
                  mode: 'manual',
                  geometry: segment.geometry,
                })
                continue
              }

              const from = orderedWaypoints.find(
                (waypoint) => waypoint.id === segment.fromWaypointId,
              )
              const to = orderedWaypoints.find(
                (waypoint) => waypoint.id === segment.toWaypointId,
              )
              if (!from || !to) {
                throw new Error('No se encuentran los extremos de un tramo automático.')
              }

              const routed = await routeService.calculate({
                waypoints: [from, to],
                bikeType: editDraft.bikeType,
                preferences: editDraft.preferences,
                routeType: 'a_to_b',
                wantAlternatives: false,
                title: editDraft.title,
              })
              if (abortIfStale()) return
              routedSegments.push({
                id: segment.id,
                fromWaypointId: segment.fromWaypointId,
                toWaypointId: segment.toWaypointId,
                mode: 'automatic',
                geometry: routed.geometry,
                elevationProfile: routed.elevationProfile,
                stats: routed.stats,
                instructions: routed.instructions,
                maneuvers: routed.maneuvers,
                surfaceEdges: routed.surfaceEdges,
              })
            }
            result = composeHybridRouteDraft(editDraft, routedSegments)
          }

          if (abortIfStale()) return
          setDraft(result)
          persistDraft(result, user && !user.isAnonymous ? user.uid : null)
          setWaypoints(result.waypoints)
          setEditDraft(null)
          setManualSegmentDraft(null)
          setStatus('success')
        } catch (error) {
          if (abortIfStale()) return
          console.error('[planner] saveEdits', error)
          setStatus('editing')
          setErrorMessage(
            error instanceof Error && error.message
              ? error.message
              : 'No se pudo recalcular la ruta editada. Revisa los puntos.',
          )
        }
      },
      selectAlternative(index) {
        if (!draft) return
        let options = draft.routeOptions
        if (!options?.length && draft.alternatives?.length) {
          options = [
            {
              id: 'opt-1',
              label: 'Opción 1',
              rank: 1,
              geometry: draft.geometry,
              elevationProfile: draft.elevationProfile,
              stats: draft.stats,
              instructions: draft.instructions,
              surfaceEdges: draft.surfaceEdges,
            },
            ...draft.alternatives.map((alt, i) => ({
              ...alt,
              id: alt.id || `opt-${i + 2}`,
              rank: i + 2,
            })),
          ]
        }
        const option = options?.[index]
        if (!option || !options) return
        const next = applySelectedOption({ ...draft, routeOptions: options }, option.id)
        setDraft(next)
        persistDraft(next, user && !user.isAnonymous ? user.uid : null)
      },
      selectRouteOption(optionId) {
        if (!draft?.routeOptions?.length) return
        const idx = draft.routeOptions.findIndex((o) => o.id === optionId)
        const opt = idx >= 0 ? draft.routeOptions[idx] : null
        if (!opt) return
        const isPremium = profile?.plan === 'premium'
        if (isRouteOptionPremiumLocked(opt, Boolean(isPremium), idx)) {
          setPaywallReason('route_option_premium')
          return
        }
        const next = applySelectedOption(draft, optionId)
        setDraft(next)
        persistDraft(next, user && !user.isAnonymous ? user.uid : null)
      },
      setDraftFromImport(next) {
        calculateGenRef.current += 1
        setDraft(next)
        persistDraft(next, user && !user.isAnonymous ? user.uid : null)
        setWaypoints(next.waypoints)
        setBikeTypeState(next.bikeType)
        setRouteTypeState(next.type)
        setStatus('success')
        track('gpx_imported', { points: next.geometry.coordinates.length })
      },
      clearRoute() {
        // Full plan reset: points + draft. Keeps mode, bike and preferences.
        calculateGenRef.current += 1
        setManualSegmentDraft(null)
        setWaypoints([])
        setDraft(null)
        persistDraft(null, user && !user.isAnonymous ? user.uid : null)
        setEditDraft(null)
        setHoverPoint(null)
        setCircularSeed(0)
        setStatus('idle')
        setErrorMessage(null)
        setPaywallReason(null)
        clearReadyRoute()
      },
      adjustOnMap() {
        if (!draft && !editDraft) return
        setRouteTypeState('map_trace')
        setWantAlternatives(true)
        setErrorMessage(null)
        const base = editDraft ?? draft
        if (base) {
          setEditDraft({ ...base, routeSegments: createEditableRouteSegments(base) })
          setManualSegmentDraft(null)
          setWaypoints(base.waypoints)
          setStatus('editing')
        }
      },
    }
  }, [
    status,
    errorMessage,
    routeType,
    bikeType,
    preferences,
    waypoints,
    draft,
    editDraft,
    editSession,
    setEditDraft,
    undoCurrentEdit,
    redoCurrentEdit,
    routeSegments,
    manualSegmentDraft,
    manualSegmentPreview,
    hoverPoint,
    guestCreates,
    paywallReason,
    profile,
    user,
    circularDistanceMeters,
    targetElevationGainMeters,
    circularSeed,
    wantAlternatives,
    canCalculate,
  ])

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('usePlanner must be used within PlannerProvider')
  return ctx
}

export type { ElevationPoint }
