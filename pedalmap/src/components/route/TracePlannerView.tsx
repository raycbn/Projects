import { Suspense, lazy, type ReactNode } from 'react'
import type { FeatureCollection } from 'geojson'
import clsx from 'clsx'
import { BikeSelector } from '@/components/route/BikeSelector'
import { RoutePreferencesPanel } from '@/components/route/RoutePreferences'
import { RouteSummary } from '@/components/route/RouteSummary'
import { RouteOptionsPicker } from '@/components/route/RouteOptionsPicker'
import { TraceReadyPanel } from '@/components/route/TraceReadyPanel'
import { RideComparisonPanel } from '@/components/route/RideComparisonPanel'
import { PlannerCtaBar } from '@/components/route/PlannerCtaBar'
import { Button } from '@/components/ui/Button'
import type {
  BikeType,
  LatLng,
  PlannerStatus,
  RouteDraft,
  RouteDraftSegment,
  RouteGeometry,
  RoutePreference,
  RouteSegmentMode,
  UserProfile,
  Waypoint,
} from '@/domain/types'
import type { RankedRideOption } from '@/domain/pedalScore'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

interface TraceWindState {
  overlay: FeatureCollection | null
  caption: string | null
  showArrows: boolean
  loading: boolean
}

interface TracePlannerViewProps {
  modeChips: ReactNode
  mapExpanded: boolean
  waypoints: Waypoint[]
  activeDraft: RouteDraft | null
  displayGeometry?: RouteGeometry | null
  manualRouteGeometries?: RouteGeometry[] | null
  alternateGeometries: RouteGeometry[] | null
  hoverPoint: LatLng | null
  surfaceOverlay: FeatureCollection | null
  traceWind: TraceWindState
  showCycleNetwork: boolean
  onToggleCycleNetwork: () => void
  showWaterSources: boolean
  onToggleWaterSources: () => void
  waterOverlay?: FeatureCollection | null
  fitKey: string
  onMapClick: (position: LatLng) => void
  onWaypointDrag: (id: string, position: LatLng) => void
  status: PlannerStatus
  bikeModalityLabel: string
  tapHint: string | null
  traceSheetOpen: boolean
  onToggleSheet: () => void
  locating: boolean
  onLocate: () => void
  canReset: boolean
  onResetPlan: () => void
  onRemoveWaypoint: (id: string) => void
  bikeType: BikeType
  onBikeTypeChange: (t: BikeType) => void
  preferences: RoutePreference[]
  onPreferencesChange: (p: RoutePreference[]) => void
  profile: UserProfile | null
  onLimitReached: (reason: string) => void
  wantAlternatives: boolean
  onWantAlternativesChange: (value: boolean) => void
  panelError: string | null
  surfaceAlert: string | null
  onSelectRouteOption: (optionId: string) => void
  onPremiumRequired: () => void
  onWindOverlayChange: (v: TraceWindState) => void
  onSaveEdits: () => void
  onCancelEditing: () => void
  canUndoEdit?: boolean
  canRedoEdit?: boolean
  onUndoEdit?: () => void
  onRedoEdit?: () => void
  routeSegments: RouteDraftSegment[]
  manualSegmentId: string | null
  manualSegmentPreview: RouteGeometry | null
  onBeginManualSegment: (segmentId: string) => void
  onUndoManualSegmentPoint: () => void
  onFinishManualSegment: () => void
  onCancelManualSegment: () => void
  onSetRouteSegmentMode: (segmentId: string, mode: RouteSegmentMode) => void
  onGoToReady: () => void
  ctaDisabled: boolean
  ctaLabel: string
  onCreate: () => void
  onSelectRide?: (optionId: string) => void
  rideRecommendations?: RankedRideOption[]
}

/**
 * "Trazar en mapa" mode: the map is the protagonist, with a draggable
 * bottom sheet holding the bike/preferences form and results. Mirrors
 * Strava-style tap-to-draw flows so it stays legible while riding or
 * planning one-handed on a phone.
 */
export function TracePlannerView({
  modeChips,
  mapExpanded,
  waypoints,
  activeDraft,
  displayGeometry,
  manualRouteGeometries,
  alternateGeometries,
  hoverPoint,
  surfaceOverlay,
  traceWind,
  showCycleNetwork,
  onToggleCycleNetwork,
  showWaterSources,
  onToggleWaterSources,
  waterOverlay,
  fitKey,
  onMapClick,
  onWaypointDrag,
  status,
  bikeModalityLabel,
  tapHint,
  traceSheetOpen,
  onToggleSheet,
  locating,
  onLocate,
  canReset,
  onResetPlan,
  onRemoveWaypoint,
  bikeType,
  onBikeTypeChange,
  preferences,
  onPreferencesChange,
  profile,
  onLimitReached,
  wantAlternatives,
  onWantAlternativesChange,
  panelError,
  surfaceAlert,
  onSelectRouteOption,
  onPremiumRequired,
  onWindOverlayChange,
  onSaveEdits,
  onCancelEditing,
  canUndoEdit,
  canRedoEdit,
  onUndoEdit,
  onRedoEdit,
  routeSegments,
  manualSegmentId,
  manualSegmentPreview,
  onBeginManualSegment,
  onUndoManualSegmentPoint,
  onFinishManualSegment,
  onCancelManualSegment,
  onSetRouteSegmentMode,
  onGoToReady,
  ctaDisabled,
  ctaLabel,
  onCreate,
  onSelectRide,
  rideRecommendations,
}: TracePlannerViewProps) {
  const editing = status === 'editing'
  const hasManualSegments = routeSegments.some((segment) => segment.mode === 'manual')

  return (
    <div
      className={clsx(
        'relative flex min-h-[calc(100dvh-var(--header-h,3.5rem))] flex-col bg-[var(--color-fog)]',
        mapExpanded && 'max-lg:fixed max-lg:inset-0 max-lg:z-50',
      )}
    >
      <div className="relative min-h-0 flex-1">
        <Suspense
          fallback={
            <div className="flex h-full min-h-[50vh] items-center justify-center text-sm text-[var(--color-stone)]">
              Cargando mapa…
            </div>
          }
        >
          <MapView
            className="absolute inset-0 h-full w-full"
            waypoints={waypoints}
            geometry={displayGeometry ?? activeDraft?.geometry}
            manualRouteGeometries={manualRouteGeometries}
            manualDrawingGeometry={manualSegmentPreview}
            alternateGeometries={alternateGeometries}
            hoverPoint={hoverPoint}
            surfaceOverlay={surfaceOverlay}
            windOverlay={traceWind.overlay}
            windCaption={traceWind.caption}
            showWindArrows={traceWind.showArrows}
            showCycleNetwork={showCycleNetwork}
            showWaterSources={showWaterSources}
            waterOverlay={waterOverlay}
            fitKey={fitKey}
            onMapClick={onMapClick}
            onWaypointDrag={onWaypointDrag}
          />
        </Suspense>

        <div className="absolute left-3 right-3 top-3 z-10 flex flex-wrap gap-2">{modeChips}</div>

        <div className="absolute right-3 top-[4.75rem] z-10 flex flex-col items-end gap-2">
          <button
            type="button"
            className={clsx(
              'rounded-xl px-3 py-2 text-xs font-semibold shadow-sm ring-1 ring-[var(--color-fog)] transition',
              showCycleNetwork
                ? 'bg-[var(--color-forest)] text-white'
                : 'bg-white/95 text-[var(--color-forest)]',
            )}
            aria-pressed={showCycleNetwork}
            title="Redes ciclistas señalizadas (EuroVelo, Vías Verdes…) — capa gratis, datos OSM"
            onClick={onToggleCycleNetwork}
          >
            {showCycleNetwork ? 'Ocultar red ciclista' : 'Ver red ciclista'}
          </button>
          <button
            type="button"
            className={clsx(
              'rounded-xl px-3 py-2 text-xs font-semibold shadow-sm ring-1 ring-[var(--color-fog)] transition',
              showWaterSources
                ? 'bg-[var(--color-signal)] text-white'
                : 'bg-white/95 text-[var(--color-forest)]',
            )}
            aria-pressed={showWaterSources}
            title="Puntos de interés del catálogo OpenStreetMap"
            onClick={onToggleWaterSources}
          >
            {showWaterSources ? 'Ocultar POI' : 'Puntos de interés'}
          </button>
        </div>

        {traceWind.loading && activeDraft && !traceWind.overlay?.features?.length ? (
          <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-[var(--color-forest)] shadow-sm ring-1 ring-[var(--color-fog)]">
            Cargando viento…
          </p>
        ) : null}

        {status === 'calculating' && (
          <p className="pointer-events-none absolute left-3 top-24 z-10 max-w-[min(92%,20rem)] rounded-xl bg-white/95 px-3 py-2 text-sm font-medium text-[var(--color-forest)] shadow-sm animate-pulse-soft">
            Buscando mejores caminos y superficie para {bikeModalityLabel}…
          </p>
        )}
      </div>

      <div
        className={clsx(
          'z-20 flex flex-col rounded-t-2xl border-t border-[var(--color-fog)] bg-white/95 backdrop-blur transition-[max-height] duration-200 ease-out',
          traceSheetOpen
            ? activeDraft
              ? 'max-h-[62vh]'
              : 'max-h-[48vh]'
            : 'max-h-[3.25rem] overflow-hidden',
        )}
      >
        <button
          type="button"
          className="flex w-full shrink-0 flex-col items-center gap-1.5 pt-2 pb-1"
          onClick={onToggleSheet}
          aria-expanded={traceSheetOpen}
        >
          <span className="h-1.5 w-10 rounded-full bg-[var(--color-fog)]" aria-hidden="true" />
        </button>

        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-fog)] px-4 pb-2">
          <p className="min-w-0 flex-1 truncate text-xs font-semibold text-[var(--color-forest)]">
            {status === 'calculating'
              ? `Optimizando · ${bikeModalityLabel}`
              : editing
                ? 'Ajustando ruta · recalcula al terminar'
                : tapHint ?? 'Trazar en mapa'}
          </p>
          <button
            type="button"
            className="shrink-0 rounded-lg bg-[var(--color-mist)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-forest)]"
            onClick={onToggleSheet}
          >
            {traceSheetOpen ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>

        <div
          className={clsx(
            'min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3',
            !traceSheetOpen && 'hidden',
          )}
        >
          <div>
            <h1 className="font-display text-xl font-extrabold text-[var(--color-forest)]">
              Trazar en mapa
            </h1>
            <p className="mt-0.5 text-sm text-[var(--color-stone)]">
              Toca puntos como en Strava. PedalMap busca la mejor red para{' '}
              <strong className="text-[var(--color-forest)]">{bikeModalityLabel}</strong> (superficie
              y tipo de vía), no solo la línea recta.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={locating} onClick={onLocate}>
              {locating ? 'Localizando…' : 'Estoy aquí'}
            </Button>
            {canReset && (
              <Button size="sm" variant="ghost" onClick={onResetPlan}>
                Empezar otra
              </Button>
            )}
          </div>

          {waypoints.length > 0 && (
            <ul className="space-y-1.5">
              {[...waypoints]
                .sort((a, b) => a.order - b.order)
                .map((w, i) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--color-mist)] px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate font-semibold text-[var(--color-forest)]">
                      {w.kind === 'start' ? 'Inicio' : w.kind === 'end' ? 'Destino' : `Punto ${i}`}
                      <span className="ml-2 font-normal text-[var(--color-stone)]">
                        {w.name || `${w.position.lat.toFixed(4)}, ${w.position.lng.toFixed(4)}`}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="shrink-0 text-xs font-semibold text-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={Boolean(manualSegmentId)}
                      onClick={() => onRemoveWaypoint(w.id)}
                    >
                      Quitar
                    </button>
                  </li>
                ))}
            </ul>
          )}

          {editing && routeSegments.length > 0 && (
            <section className="space-y-3 rounded-2xl border border-[var(--color-fog)] bg-white p-3">
              <div>
                <h2 className="text-sm font-bold text-[var(--color-forest)]">
                  Edición híbrida por tramos
                </h2>
                <p className="mt-1 text-xs text-[var(--color-stone)]">
                  Cada tramo puede seguir el motor de rutas o conservar una línea dibujada a mano.
                  La línea naranja discontinua es el trazado manual en curso.
                </p>
              </div>

              <div className="space-y-2">
                {routeSegments.map((segment, index) => {
                  const from = waypoints.find((waypoint) => waypoint.id === segment.fromWaypointId)
                  const to = waypoints.find((waypoint) => waypoint.id === segment.toWaypointId)
                  const isDrawing = manualSegmentId === segment.id
                  const isLoop = segment.fromWaypointId === segment.toWaypointId
                  const label = isLoop
                    ? `Circular · ${from?.name ?? 'Inicio'}`
                    : `${from?.name ?? `Punto ${index + 1}`} → ${to?.name ?? `Punto ${index + 2}`}`

                  return (
                    <div
                      key={segment.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--color-mist)] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--color-forest)]">
                          Tramo {index + 1} · {label}
                        </p>
                        <p className="text-xs text-[var(--color-stone)]">
                          {isDrawing
                            ? 'Dibujando · pulsa puntos intermedios en el mapa'
                            : segment.mode === 'manual'
                              ? 'Manual · geometría no validada por routing'
                              : 'Automático · se recalculará con el motor de rutas'}
                        </p>
                      </div>
                      {isDrawing ? (
                        <span className="rounded-lg bg-[#ffedd5] px-2 py-1 text-xs font-semibold text-[#9a3412]">
                          En curso
                        </span>
                      ) : segment.mode === 'manual' ? (
                        <button
                          type="button"
                          className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
                          disabled={Boolean(manualSegmentId)}
                          onClick={() => onSetRouteSegmentMode(segment.id, 'automatic')}
                        >
                          Volver a automático
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
                          disabled={Boolean(manualSegmentId)}
                          onClick={() => onBeginManualSegment(segment.id)}
                        >
                          Dibujar manual
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>

              {manualSegmentId && (
                <div className="space-y-2 rounded-xl border border-[#fed7aa] bg-[#fff7ed] p-3">
                  <p className="text-sm font-semibold text-[#9a3412]">
                    Puntos intermedios: {Math.max(0, (manualSegmentPreview?.coordinates.length ?? 2) - 2)}
                  </p>
                  <p className="text-xs text-[#9a3412]">
                    El inicio y el final se anclan a los waypoints. Añade al menos un punto intermedio.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#9a3412] ring-1 ring-[#fed7aa] disabled:opacity-40"
                      disabled={(manualSegmentPreview?.coordinates.length ?? 0) <= 2}
                      onClick={onUndoManualSegmentPoint}
                    >
                      Deshacer punto
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-[#9a3412] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                      disabled={(manualSegmentPreview?.coordinates.length ?? 0) < 3}
                      onClick={onFinishManualSegment}
                    >
                      Terminar tramo
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#9a3412] ring-1 ring-[#fed7aa]"
                      onClick={onCancelManualSegment}
                    >
                      Cancelar dibujo
                    </button>
                  </div>
                </div>
              )}

              {routeSegments.some((segment) => segment.mode === 'manual') && (
                <p className="text-xs leading-relaxed text-[var(--color-stone)]">
                  Los tramos manuales no tienen altitud, superficie, legalidad ni maniobras verificadas.
                  El desnivel de la ruta resultante será parcial y se indicará como tal.
                </p>
              )}
            </section>
          )}

          <BikeSelector value={bikeType} onChange={onBikeTypeChange} />

          <RoutePreferencesPanel
            value={preferences}
            onChange={onPreferencesChange}
            profile={profile}
            onLimitReached={onLimitReached}
          />

          {!hasManualSegments && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--color-trail)]"
                checked={wantAlternatives}
                onChange={(e) => onWantAlternativesChange(e.target.checked)}
              />
              Pedir varias opciones (hasta 3 · la 3.�� es Premium)
            </label>
          )}

          {panelError && (
            <div className="rounded-2xl bg-[#fff4f4] px-3 py-3 text-sm text-[var(--color-danger)]" role="alert">
              {panelError}
            </div>
          )}

          {activeDraft && (
            <div className="space-y-2">
              {!hasManualSegments && (activeDraft.routeOptions?.length ?? 0) > 1 && (
                <RouteOptionsPicker
                  options={activeDraft.routeOptions!}
                  selectedOptionId={activeDraft.selectedOptionId}
                  isPremium={profile?.plan === 'premium'}
                  onSelect={onSelectRouteOption}
                  onPremiumRequired={onPremiumRequired}
                  heading={`Mejores opciones para ${bikeModalityLabel}`}
                />
              )}
              {!hasManualSegments && activeDraft.stats.surfaceStats?.suitability && (
                <p className="rounded-2xl bg-[color-mix(in_oklab,var(--color-signal)_22%,white)] px-3 py-2 text-xs font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-trail)]/25">
                  Aptitud {bikeModalityLabel}:{' '}
                  {activeDraft.stats.surfaceStats.suitability.label.replaceAll('_', ' ')} ·{' '}
                  {Math.round(activeDraft.stats.surfaceStats.suitability.score)}/100
                  {activeDraft.stats.surfaceStats.suitability.notes[0]
                    ? ` · ${activeDraft.stats.surfaceStats.suitability.notes[0]}`
                    : ''}
                </p>
              )}
              <RouteSummary stats={activeDraft.stats} />
              {hasManualSegments && editing && (
                <p className="rounded-xl border border-[#fed7aa] bg-[#fff7ed] px-3 py-2 text-xs leading-relaxed text-[#9a3412]">
                  Las métricas mostradas corresponden al trazado anterior hasta pulsar Recalcular.
                  Después, la altitud y el desnivel seguirán siendo parciales en los tramos manuales.
                </p>
              )}
              {!hasManualSegments && surfaceAlert && (
                <p className="rounded-2xl bg-[#fff8f0] px-3 py-2 text-xs text-[#9a4b00]">{surfaceAlert}</p>
              )}

              {!hasManualSegments && rideRecommendations && onSelectRide && (
                <RideComparisonPanel
                  ranked={rideRecommendations}
                  activeOptionId={activeDraft.selectedOptionId}
                  onSelect={onSelectRide}
                />
              )}

              {!editing ? (
                <TraceReadyPanel
                  draft={activeDraft}
                  showPaywall={onLimitReached}
                  onWindOverlayChange={onWindOverlayChange}
                />
              ) : null}

              {editing ? (
                <>
                  <div className="flex flex-wrap items-center gap-2" aria-label="Historial de edición">
                    <button
                      type="button"
                      className="rounded-xl bg-[var(--color-mist)] px-3 py-2 text-xs font-semibold text-[var(--color-forest)] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Deshacer última edición"
                      aria-keyshortcuts="Control+Z Meta+Z"
                      title="Deshacer · Ctrl/Cmd + Z"
                      disabled={!canUndoEdit}
                      onClick={onUndoEdit}
                    >
                      Deshacer
                    </button>
                    <button
                      type="button"
                      className="rounded-xl bg-[var(--color-mist)] px-3 py-2 text-xs font-semibold text-[var(--color-forest)] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Rehacer edición"
                      aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
                      title="Rehacer · Ctrl/Cmd + Shift + Z"
                      disabled={!canRedoEdit}
                      onClick={onRedoEdit}
                    >
                      Rehacer
                    </button>
                    <span className="text-xs text-[var(--color-stone)]">
                      Ctrl/Cmd + Z · Ctrl/Cmd + Shift + Z
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                  <Button className="flex-1" onClick={onSaveEdits}>
                    Recalcular
                  </Button>
                  <Button variant="ghost" className="flex-1" onClick={onCancelEditing}>
                    Cancelar
                  </Button>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={status === 'calculating'}
                    onClick={onGoToReady}
                  >
                    Ver ruta lista
                  </Button>
                  <Button variant="ghost" className="w-full" onClick={onResetPlan}>
                    Empezar otra ruta
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <PlannerCtaBar
        variant="sticky"
        editing={editing}
        ctaLabel={ctaLabel}
        ctaDisabled={ctaDisabled}
        onCreate={onCreate}
        onSaveEdits={onSaveEdits}
        onCancelEdits={onCancelEditing}
      />
    </div>
  )
}
