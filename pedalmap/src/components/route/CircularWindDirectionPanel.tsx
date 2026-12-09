import { useMemo } from 'react'
import type { RouteGeometry, RouteStats } from '@/domain/types'
import type { RouteWeatherTimeline } from '@/domain/routeWeatherTimeline'
import { evaluateCircularWindDirections } from '@/domain/circularWindDirection'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'

interface CircularWindDirectionPanelProps {
  geometry: RouteGeometry
  stats: RouteStats
  timeline?: RouteWeatherTimeline
  loading?: boolean
}

function metricLabel(value: number): string {
  return `${value.toLocaleString(APP_LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km/h`
}

export function CircularWindDirectionPanel({
  geometry,
  stats,
  timeline,
  loading = false,
}: CircularWindDirectionPanelProps) {
  const { t } = useT()
  const result = useMemo(
    () => timeline ? evaluateCircularWindDirections(geometry, stats, timeline) : null,
    [geometry, stats, timeline],
  )

  return (
    <section className="rounded-2xl bg-[var(--color-mist)]/60 p-4 ring-1 ring-[var(--color-fog)]">
      <div>
        <p className="label-caps text-[var(--color-trail)]">{t('cwd.kicker')}</p>
        <h2 className="mt-1 font-display text-base font-bold text-[var(--color-forest)]">
          {t('cwd.title')}
        </h2>
        <p className="mt-1 text-xs text-[var(--color-stone)]">
          {t('cwd.lead')}
        </p>
      </div>

      {loading ? (
        <p className="mt-3 text-sm text-[var(--color-stone)]">{t('cwd.loading')}</p>
      ) : !result ? (
        <p className="mt-3 text-sm text-[var(--color-stone)]">
          {t('cwd.notYet')}
        </p>
      ) : result.status === 'recommended' ? (
        <>
          <p className="mt-3 text-sm font-semibold text-[var(--color-forest)]">{result.message}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Metric
              label={`${t('cwd.current')} · ${dataLabel(result.original.direction)}`}
              value={metricLabel(result.original.returnWindLoadKmh)}
            />
            <Metric
              label={`${t('cwd.reverse')} · ${dataLabel(result.reversed.direction)}`}
              value={metricLabel(result.reversed.returnWindLoadKmh)}
            />
          </div>
          <p className="mt-2 text-xs text-[var(--color-stone)]">
            {t('cwd.diff', { v: metricLabel(result.advantageKmh) })}
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-[var(--color-stone)]">{result.message}</p>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-[var(--color-stone)]">
        {t('cwd.note')}
      </p>
    </section>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-[var(--color-fog)]">
      <p className="text-[11px] text-[var(--color-stone)]">{label}</p>
      <p className="mt-1 font-display text-base font-bold tabular-nums text-[var(--color-forest)]">{value}</p>
    </div>
  )
}
