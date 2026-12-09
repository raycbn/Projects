import React, { useMemo, useState } from 'react'
import clsx from 'clsx'
import { Button } from '@/components/ui/Button'
import { formatDistance } from '@/lib/stats'
import {
  ROUTE_POI_CATEGORIES,
  type RoutePoi,
  type RoutePoiCategory,
} from '@/domain/routePoiCatalog'
import { POI_CATEGORY_STYLE } from '@/lib/poiStyle'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'

type Filter = 'all' | RoutePoiCategory

interface RoutePoiPanelProps {
  pois: RoutePoi[]
  loading?: boolean
  degraded?: boolean
  coverageAvailable: boolean
  coverageLabels: string[]
  snapshotAt?: string
  onFocusMap?: (poi: RoutePoi) => void
  onNavigate?: (poi: RoutePoi) => void
  className?: string
}

const CATEGORY_ICONS: Record<RoutePoiCategory, string> = Object.fromEntries(
  Object.entries(POI_CATEGORY_STYLE).map(([k, v]) => [k, v.emoji]),
) as Record<RoutePoiCategory, string>

export function RoutePoiPanel({
  pois,
  loading = false,
  degraded = false,
  coverageAvailable,
  coverageLabels,
  snapshotAt,
  onFocusMap,
  onNavigate,
  className,
}: RoutePoiPanelProps) {
  const { t } = useT()
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<RoutePoi | null>(null)
  const pageSize = 8

  const counts = useMemo(() => {
    const result: Record<RoutePoiCategory, number> = {
      water: 0,
      food: 0,
      bike_service: 0,
      viewpoint: 0,
      rail_station: 0,
    }
    for (const poi of pois) result[poi.category] += 1
    return result
  }, [pois])

  const filtered = useMemo(
    () => filter === 'all' ? pois : pois.filter((poi) => poi.category === filter),
    [filter, pois],
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages - 1)
  const visible = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize)

  if (loading) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/70 px-3 py-3 animate-pulse-soft', className)}>
        <div className="h-4 w-44 rounded bg-[var(--color-fog)]" />
        <div className="mt-2 h-3 w-56 rounded bg-[var(--color-fog)]" />
      </section>
    )
  }

  if (degraded) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
        <h2 className="font-display text-base font-bold text-[var(--color-forest)]">
          {t('poi.title')}
        </h2>
        <p className="mt-1 text-xs text-[var(--color-stone)]">
          {t('poi.loadError')}
        </p>
      </section>
    )
  }

  if (!coverageAvailable) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
        <h2 className="font-display text-base font-bold text-[var(--color-forest)]">
          {t('poi.title')}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--color-stone)]">
          {t('poi.noCoverage')}
        </p>
      </section>
    )
  }

  if (!pois.length) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
        <h2 className="font-display text-base font-bold text-[var(--color-forest)]">
          {t('poi.title')}
        </h2>
        <p className="mt-1 text-xs text-[var(--color-stone)]">
          {t('poi.none')}
        </p>
        <Attribution snapshotAt={snapshotAt} coverageLabels={coverageLabels} />
      </section>
    )
  }

  return (
    <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="label-caps text-[var(--color-trail)]">{t('poi.kicker')}</p>
          <h2 className="mt-1 font-display text-base font-bold text-[var(--color-forest)]">
            {t('poi.title')}
          </h2>
        </div>
        <span className="text-[11px] text-[var(--color-stone)]">
          {t('poi.nearCount', { n: pois.length })}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" aria-label={t('poi.filter')}>
        <FilterButton active={filter === 'all'} onClick={() => { setFilter('all'); setPage(0) }}>
          {t('poi.all', { n: pois.length })}
        </FilterButton>
        {ROUTE_POI_CATEGORIES.map((category) => {
          const count = counts[category]
          if (!count) return null
          return (
            <FilterButton
              key={category}
              active={filter === category}
              onClick={() => { setFilter(category); setPage(0) }}
            >
              <span
                aria-hidden="true"
                className="mr-1 inline-flex size-5 items-center justify-center rounded-full text-[11px] ring-2 ring-white"
                style={{ backgroundColor: POI_CATEGORY_STYLE[category].color }}
              >
                {CATEGORY_ICONS[category]}
              </span>
              {t(`poi.cat.${category}`)} ({count})
            </FilterButton>
          )
        })}
      </div>

      <ul className="mt-3 space-y-2" role="list" aria-label={t('poi.listAria')}>
        {visible.map((poi) => (
          <li key={poi.id} className="rounded-xl bg-white px-3 py-2 ring-1 ring-[var(--color-fog)]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--color-forest)]">
                  {poi.name && poi.name !== poi.label ? poi.name : dataLabel(poi.label)}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-stone)]">
                  {CATEGORY_ICONS[poi.category]} {dataLabel(poi.label)} · {t('poi.fromStart', { d: formatDistance(poi.distanceAlongRouteMeters) })}
                </p>
                <p className="text-[11px] text-[var(--color-stone)]">
                  {t('poi.offRoute', { d: formatDistance(poi.distanceFromRouteMeters) })}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setSelected(poi)}
                className="shrink-0 !px-2 !py-1 !text-[11px]"
              >
                {t('poi.details')}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 ? (
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-[var(--color-stone)]">
            {safePage + 1}/{totalPages}
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="secondary" disabled={safePage === 0} onClick={() => setPage((v) => Math.max(0, v - 1))}>
              {t('common.previous')}
            </Button>
            <Button size="sm" variant="secondary" disabled={safePage >= totalPages - 1} onClick={() => setPage((v) => Math.min(totalPages - 1, v + 1))}>
              {t('common.next')}
            </Button>
          </div>
        </div>
      ) : null}

      <Attribution snapshotAt={snapshotAt} coverageLabels={coverageLabels} />

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="presentation">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={t('poi.closeDetails')}
            onClick={() => setSelected(null)}
          />
          <div
            className="relative w-full max-w-lg rounded-t-2xl bg-white p-4 shadow-lg sm:rounded-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="route-poi-detail-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--color-trail)]">
                  {CATEGORY_ICONS[selected.category]} {dataLabel(selected.label)}
                </p>
                <h3 id="route-poi-detail-title" className="mt-1 text-base font-bold text-[var(--color-forest)]">
                  {selected.name || dataLabel(selected.label)}
                </h3>
                <p className="mt-1 text-xs text-[var(--color-stone)]">
                  {t('poi.fromStart', { d: formatDistance(selected.distanceAlongRouteMeters) })} · {t('poi.offRoute', { d: formatDistance(selected.distanceFromRouteMeters) })}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-[var(--color-stone)]" aria-label={t('common.close')}>
                ✕
              </button>
            </div>

            <div className="mt-3 space-y-2 text-xs text-[var(--color-stone)]">
              <p>{t('poi.osmClass')} {selected.subtype}</p>
              {selected.category === 'water' ? (
                <p>{t('poi.waterNote')}</p>
              ) : null}
              {selected.category === 'food' ? (
                <p>{t('poi.foodNote')}</p>
              ) : null}
              {selected.category === 'bike_service' ? (
                <p>{t('poi.bikeNote')}</p>
              ) : null}
              <a href={selected.osmUrl} target="_blank" rel="noopener noreferrer" className="inline-block underline">
                {t('poi.viewOsm')}
              </a>
            </div>

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
              {onFocusMap ? (
                <Button size="sm" variant="secondary" className="w-full sm:w-auto" onClick={() => { onFocusMap(selected); setSelected(null) }}>
                  {t('common.viewOnMap')}
                </Button>
              ) : null}
              {onNavigate ? (
                <Button size="sm" variant="primary" className="w-full sm:w-auto" onClick={() => { onNavigate(selected); setSelected(null) }}>
                  {t('common.directions')}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={clsx(
        'rounded-full px-2.5 py-1.5 text-[11px] font-semibold ring-1 transition-colors',
        active
          ? 'bg-[var(--color-forest)] text-white ring-[var(--color-forest)]'
          : 'bg-white text-[var(--color-stone)] ring-[var(--color-fog)] hover:text-[var(--color-forest)]',
      )}
    >
      {children}
    </button>
  )
}

function Attribution({
  snapshotAt,
  coverageLabels,
}: {
  snapshotAt?: string
  coverageLabels: string[]
}) {
  const { t } = useT()
  const formattedDate = snapshotAt
    ? new Intl.DateTimeFormat(APP_LOCALE, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(snapshotAt))
    : undefined

  return (
    <p className="mt-3 text-[10px] leading-relaxed text-[var(--color-stone)]">
      {t('poi.coverage')} {coverageLabels.join(', ')}{formattedDate ? ` · ${t('poi.snapshot', { date: formattedDate })}` : ''}.
      {' '}© OpenStreetMap contributors / Geofabrik. {t('poi.odbl')}
      {' '}<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer" className="underline">ODbL 1.0</a>.
    </p>
  )
}
