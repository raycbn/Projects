import clsx from 'clsx'
import { formatDistance } from '@/lib/stats'
import { formatWeatherHour } from '@/lib/weatherFormat'
import { Button } from '@/components/ui/Button'
import type { RouteWeatherPoint, RouteWeatherTimeline } from '@/domain/routeWeatherTimeline'
import { useT } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'

interface WeatherContextPanelProps {
  timeline: RouteWeatherTimeline | undefined
  loading?: boolean
  degraded?: boolean
  degradedReason?: string
  onSelectPoint?: (point: RouteWeatherPoint) => void
  className?: string
}

function relativeWindLabel(rel: RouteWeatherPoint['relativeWind']): string {
  switch (rel) {
    case 'cara':
      return dataLabel('de cara')
    case 'cola':
      return dataLabel('a favor')
    default:
      return dataLabel('lateral')
  }
}

function conditionClass(rel: RouteWeatherPoint['relativeWind'], precipMm: number): string {
  if (precipMm > 2) return 'border-l-[var(--color-danger)]'
  if (rel === 'cara') return 'border-l-[var(--color-warning)]'
  return 'border-l-transparent'
}

export function WeatherContextPanel({
  timeline,
  loading = false,
  degraded = false,
  degradedReason,
  onSelectPoint,
  className,
}: WeatherContextPanelProps) {
  const { t } = useT()
  if (loading) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/70 px-3 py-3 animate-pulse-soft', className)}>
        <div className="h-4 w-36 rounded bg-[var(--color-fog)]" />
        <div className="mt-2 h-3 w-48 rounded bg-[var(--color-fog)]" />
      </section>
    )
  }

  if (degraded) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
        <p className="text-xs text-[var(--color-stone)]">
          {t('weather.contextError')}{degradedReason ? ` (${degradedReason})` : ''}
        </p>
      </section>
    )
  }

  if (!timeline?.points.length) {
    return (
      <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
        <p className="text-xs text-[var(--color-stone)]">
          {t('weather.none')}
        </p>
      </section>
    )
  }

  return (
    <section className={clsx('rounded-2xl bg-[var(--color-mist)]/60 px-3 py-3 ring-1 ring-[var(--color-fog)]', className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[var(--color-forest)]">
          🌤️ {t('weather.onRoute')}
        </h2>
        <span className="text-[11px] text-[var(--color-stone)]">
          {t('weather.points', { n: timeline.points.length })}
        </span>
      </div>

      <ul className="mt-2 space-y-2" role="list" aria-label={t('weather.alongRoute')}>
        {timeline.points.map((pt, idx) => (
          <li
            key={idx}
            className={clsx(
              'rounded-xl bg-white px-3 py-2 ring-1 ring-[var(--color-fog)] border-l-4',
              conditionClass(pt.relativeWind, pt.precipitationMm),
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--color-forest)]">
                  {formatWeatherHour(pt.timestamp)}
                  <span className="ml-2 text-[var(--color-stone)]">
                    · {formatDistance(pt.distanceAlongRouteMeters)}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-stone)]">
                  {Math.round(pt.temperatureC)}°C
                  {pt.precipitationMm > 0 ? ` · ${t('weather.rain', { mm: pt.precipitationMm.toFixed(1) })}` : ` · ${t('weather.noRain')}`}
                  {` · ${t('weather.wind')} `}
                  {Math.round(pt.windSpeedKmh)} km/h {relativeWindLabel(pt.relativeWind)}
                  {pt.windGustsKmh > 0 ? ` · ${t('weather.gusts', { kmh: Math.round(pt.windGustsKmh) })}` : ''}
                </p>
              </div>
              {onSelectPoint && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onSelectPoint(pt)}
                  className="shrink-0 !text-[11px] !px-2 !py-1"
                >
                  {t('common.view')}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
