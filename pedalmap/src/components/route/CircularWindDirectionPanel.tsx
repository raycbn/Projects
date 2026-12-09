import { useMemo } from 'react'
import type { RouteGeometry, RouteStats } from '@/domain/types'
import type { RouteWeatherTimeline } from '@/domain/routeWeatherTimeline'
import { evaluateCircularWindDirections } from '@/domain/circularWindDirection'
import { APP_LOCALE } from '@/lib/locale'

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
  const result = useMemo(
    () => timeline ? evaluateCircularWindDirections(geometry, stats, timeline) : null,
    [geometry, stats, timeline],
  )

  return (
    <section className="rounded-2xl bg-[var(--color-mist)]/60 p-4 ring-1 ring-[var(--color-fog)]">
      <div>
        <p className="label-caps text-[var(--color-trail)]">Rutas circulares</p>
        <h2 className="mt-1 font-display text-base font-bold text-[var(--color-forest)]">
          Comparador de sentido según el viento
        </h2>
        <p className="mt-1 text-xs text-[var(--color-stone)]">
          Compara ambos sentidos dando más peso al viento de la segunda mitad de la salida.
        </p>
      </div>

      {loading ? (
        <p className="mt-3 text-sm text-[var(--color-stone)]">Calculando comparación meteorológica…</p>
      ) : !result ? (
        <p className="mt-3 text-sm text-[var(--color-stone)]">
          La comparación estará disponible cuando se cargue la previsión de esta ruta.
        </p>
      ) : result.status === 'recommended' ? (
        <>
          <p className="mt-3 text-sm font-semibold text-[var(--color-forest)]">{result.message}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Metric
              label={`Sentido actual · ${result.original.direction}`}
              value={metricLabel(result.original.returnWindLoadKmh)}
            />
            <Metric
              label={`Sentido contrario · ${result.reversed.direction}`}
              value={metricLabel(result.reversed.returnWindLoadKmh)}
            />
          </div>
          <p className="mt-2 text-xs text-[var(--color-stone)]">
            Diferencia estimada: {metricLabel(result.advantageKmh)} menos de carga de viento en la vuelta
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-[var(--color-stone)]">{result.message}</p>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-[var(--color-stone)]">
        Índice comparativo: viento de cara medio + 35% del componente lateral en la segunda mitad.
        No es una predicción de vatios ni de tiempo. La comparación invierte matemáticamente la geometría:
        no recalcula calles de sentido único, maniobras ni restricciones. Comprueba el trazado contrario
        en el planificador antes de utilizarlo.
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
