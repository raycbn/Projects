import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePlanner } from '@/app/PlannerContext'
import { RouteThumb } from '@/components/athlete/RouteThumb'
import { approximatePlaceName, displayRouteTitle, nearPlaceLabel } from '@/lib/approximatePlace'
import { coordsFromGeometry } from '@/lib/routeThumb'
import { formatDistance, formatPlannedElevation } from '@/lib/stats'
import { track } from '@/lib/analytics'
import {
  compassLabel,
  discoveryService,
  guidePoints,
  networkLabel,
  READY_LOOP_KM,
  type OsmCycleRoute,
  type WindNow,
} from '@/services/DiscoveryService'
import type { LatLng, RouteDraft, SavedRoute } from '@/domain/types'
import { useT } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'

const REMEMBER_KEY = 'pedalmap_nearby_on'

function rememberOn(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) === '1'
  } catch {
    return false
  }
}

/** Planificador vacío: bucles listos para hoy, rutas señalizadas y rutas de la comunidad cerca. */
export function NearbyDiscovery({ onPlanned }: { onPlanned: (draft: RouteDraft) => void }) {
  const { t } = useT()
  const { bikeType, planReadyLoop, planAlongPoints, status } = usePlanner()
  const [position, setPosition] = useState<LatLng | null>(null)
  const [placeLabel, setPlaceLabel] = useState<string | null>(null)
  const [wind, setWind] = useState<WindNow | null>(null)
  const [osm, setOsm] = useState<OsmCycleRoute[] | null>(null)
  const [community, setCommunity] = useState<Array<SavedRoute & { awayKm: number }> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [showAllOsm, setShowAllOsm] = useState(false)

  async function start() {
    setLocating(true)
    setError(null)
    try {
      const at = await discoveryService.currentPosition()
      setPosition(at)
      try {
        localStorage.setItem(REMEMBER_KEY, '1')
      } catch {
        // sin almacenamiento: se volverá a pedir
      }
      track('nearby_opened', { bikeType })
      void approximatePlaceName(at).then(setPlaceLabel)
      void discoveryService.windNow(at).then(setWind)
      void discoveryService.osmNearby(at).then(setOsm).catch(() => setOsm([]))
      void discoveryService.pedalmapNearby(at).then(setCommunity).catch(() => setCommunity([]))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('nearby.noLocation'))
    } finally {
      setLocating(false)
    }
  }

  useEffect(() => {
    // Solo se pide la ubicación sola si el ciclista ya la dio antes aquí.
    if (rememberOn()) void start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loop(distanceKm: number) {
    if (!position) return
    setBusyKey(`loop-${distanceKm}`)
    setError(null)
    track('ready_loop_clicked', { distanceKm, bikeType, wind: wind ? Math.round(wind.speedKmh) : -1 })
    try {
      const result = await planReadyLoop({
        start: { position, name: placeLabel ? nearPlaceLabel(placeLabel) : t('nearby.yourArea') },
        distanceMeters: distanceKm * 1000,
        headingDeg: wind && wind.speedKmh >= 6 ? wind.fromDeg : undefined,
      })
      if (result) onPlanned(result)
    } finally {
      setBusyKey(null)
    }
  }

  async function followOsm(route: OsmCycleRoute) {
    setBusyKey(`osm-${route.id}`)
    setError(null)
    track('osm_route_clicked', { network: route.network ?? 'none', kind: route.kind })
    try {
      const geo = await discoveryService.osmGeometry(route.id)
      if (!geo || geo.line.length < 2) {
        setError(t('nearby.routeLoadError'))
        return
      }
      const points = guidePoints(geo.line, position)
      const result = await planAlongPoints({
        points,
        bikeType: route.kind === 'mtb' ? 'mtb' : bikeType,
        title: route.name,
      })
      if (result) onPlanned({ ...result, title: route.name })
    } finally {
      setBusyKey(null)
    }
  }

  const busy = Boolean(busyKey) || status === 'calculating'
  const kms = READY_LOOP_KM[bikeType] ?? READY_LOOP_KM.road
  const windy = wind && wind.speedKmh >= 6

  if (!position) {
    return (
      <section className="mx-4 mt-3 max-w-2xl rounded-2xl bg-white/90 p-4 ring-1 sm:mx-auto ring-[var(--color-fog)]">
        <div className="flex items-center gap-3">
          <span aria-hidden className="text-2xl">🧭</span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[var(--color-forest)]">{t('nearby.prompt')}</p>
            <p className="text-xs text-[var(--color-stone)]">{t('nearby.promptBody')}</p>
          </div>
          <button
            type="button"
            onClick={() => void start()}
            disabled={locating}
            className="min-h-10 shrink-0 rounded-xl bg-[var(--color-forest)] px-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {locating ? t('nearby.searching') : t('nearby.seeNearby')}
          </button>
        </div>
        {error ? <p role="alert" className="mt-2 text-xs font-semibold text-[var(--color-danger)]">{error}</p> : null}
      </section>
    )
  }

  const osmList = (osm ?? []).slice(0, showAllOsm ? 10 : 4)

  return (
    <section className="mx-4 mt-3 max-w-2xl space-y-4 rounded-2xl bg-white/90 p-4 ring-1 sm:mx-auto ring-[var(--color-fog)]" aria-label={t('nearby.aria')}>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--color-forest)]">{t('nearby.readyToday')}</h2>
          {placeLabel ? <span className="truncate text-xs text-[var(--color-stone)]">📍 {placeLabel}</span> : null}
        </div>
        <p className="mt-0.5 text-xs text-[var(--color-stone)]">
          {windy
            ? t('nearby.windLine', { dir: dataLabel(compassLabel(wind!.fromDeg)), kmh: Math.round(wind!.speedKmh) })
            : t('nearby.loopsLine')}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {kms.map((km) => (
            <button
              key={km}
              type="button"
              disabled={busy}
              onClick={() => void loop(km)}
              className="flex min-h-16 flex-col items-center justify-center rounded-2xl bg-[var(--color-mist)] px-2 py-2 text-center transition hover:bg-[var(--color-fog)] disabled:opacity-60"
            >
              <span className="font-display text-lg font-bold text-[var(--color-forest)]">
                {busyKey === `loop-${km}` ? '…' : `${km} km`}
              </span>
              <span className="text-[11px] font-semibold text-[var(--color-stone)]">
                {windy ? t('nearby.headsTo', { dir: dataLabel(compassLabel(wind!.fromDeg)) }) : t('nearby.loop')}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-display text-base font-bold text-[var(--color-forest)]">{t('nearby.signed')}</h2>
        {osm === null ? (
          <div className="mt-2 h-12 animate-pulse rounded-2xl bg-[var(--color-mist)]" aria-busy="true" />
        ) : osm.length === 0 ? (
          <p className="mt-1 text-xs text-[var(--color-stone)]">{t('nearby.signedNone')}</p>
        ) : (
          <>
            <ul className="mt-1 divide-y divide-[var(--color-fog)]">
              {osmList.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void followOsm(r)}
                    className="flex w-full items-center gap-3 py-2.5 text-left disabled:opacity-60"
                  >
                    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-mist)] text-lg">
                      {r.kind === 'mtb' ? '🚵' : '🚲'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">{r.name}</span>
                      <span className="block text-xs text-[var(--color-stone)]">
                        {networkLabel(r.network, r.kind)}
                        {r.distanceKm ? ` · ${Math.round(r.distanceKm)} km` : ''}
                        {r.awayKm != null ? (r.awayKm < 0.5 ? ` · ${t('nearby.passesHere')}` : ` · ${t('nearby.awayKm', { km: r.awayKm })}`) : ''}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[var(--color-trail)]">
                      {busyKey === `osm-${r.id}` ? t('nearby.preparing') : t('nearby.follow')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-2">
              {(osm?.length ?? 0) > 4 ? (
                <button type="button" onClick={() => setShowAllOsm((v) => !v)} className="text-xs font-semibold text-[var(--color-trail)]">
                  {showAllOsm ? t('common.showLess') : t('common.showMoreN', { n: Math.min(10, osm!.length) - 4 })}
                </button>
              ) : (
                <span />
              )}
              <span className="text-[10px] text-[var(--color-stone)]">{t('nearby.osmData')}</span>
            </div>
          </>
        )}
      </div>

      {community && community.length > 0 ? (
        <div>
          <h2 className="font-display text-base font-bold text-[var(--color-forest)]">{t('nearby.community')}</h2>
          <ul className="mt-1 space-y-1.5">
            {community.map((r) => {
              const pts = coordsFromGeometry(r.geometry)
              return (
                <li key={r.id}>
                  <Link
                    to={r.shareSlug ? `/route/${r.shareSlug}` : '/explorar'}
                    className="flex items-center gap-3 rounded-xl px-1 py-1.5 transition hover:bg-[var(--color-mist)]"
                  >
                    <span className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--color-mist)]">
                      {pts.length >= 2 ? <RouteThumb points={pts} width={56} height={40} /> : <span aria-hidden>🗺️</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">{displayRouteTitle(r.title)}</span>
                      <span className="block text-xs text-[var(--color-stone)]">
                        {formatDistance(r.stats.distanceMeters)} · {formatPlannedElevation(r.stats.elevationGainMeters)} · {t('nearby.startsAway', { km: r.awayKm })}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {error ? <p role="alert" className="text-xs font-semibold text-[var(--color-danger)]">{error}</p> : null}
    </section>
  )
}
