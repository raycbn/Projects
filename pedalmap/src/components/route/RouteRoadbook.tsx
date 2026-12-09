import { useMemo, useState } from 'react'
import type { RouteDraft } from '@/domain/types'
import type { RoutePoi } from '@/domain/routePoiCatalog'
import { Button } from '@/components/ui/Button'
import { formatDistance, formatElevation } from '@/lib/stats'
import { buildRoadbookModel } from '@/lib/roadbook'
import { printPage } from '@/lib/printPage'
import { APP_LOCALE } from '@/lib/locale'

interface RouteRoadbookProps {
  route: RouteDraft
  pois: RoutePoi[]
  loadingPois: boolean
  coverageAvailable: boolean
  coverageLabels: string[]
  snapshotAt?: string
}

function formatKilometer(distanceMeters: number): string {
  return (distanceMeters / 1000).toLocaleString(APP_LOCALE, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return 'No disponible'
  const totalMinutes = Math.round(seconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours > 0 ? `${hours} h ${minutes.toString().padStart(2, '0')} min` : `${minutes} min`
}

function formatSnapshotDate(value?: string): string | null {
  if (!value || Number.isNaN(Date.parse(value))) return null
  return new Intl.DateTimeFormat(APP_LOCALE, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value))
}

export function RouteRoadbook({
  route,
  pois,
  loadingPois,
  coverageAvailable,
  coverageLabels,
  snapshotAt,
}: RouteRoadbookProps) {
  const [open, setOpen] = useState(false)
  const model = useMemo(() => buildRoadbookModel(route, pois), [route, pois])
  const snapshotDate = formatSnapshotDate(snapshotAt)
  const surfaceStats = route.stats.surfaceStats
  const hasSurfaceData = Number.isFinite(surfaceStats?.pavedPercent) ||
    Number.isFinite(surfaceStats?.unpavedPercent)

  return (
    <section className="space-y-3 rounded-2xl bg-[var(--color-mist)]/60 p-4 ring-1 ring-[var(--color-fog)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label-caps text-[var(--color-trail)]">Preparación de salida</p>
          <h2 className="mt-1 font-display text-lg font-bold text-[var(--color-forest)]">
            Roadbook imprimible
          </h2>
          <p className="mt-1 text-xs text-[var(--color-stone)]">
            Resumen, maniobras, subidas y puntos cartografiados en un documento A4.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          aria-expanded={open}
          aria-controls="pedalmap-roadbook-document"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Ocultar roadbook' : 'Preparar roadbook'}
        </Button>
      </div>

      <div id="pedalmap-roadbook-document" className="roadbook-document" hidden={!open}>
        <div className="roadbook-screen-only flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-[var(--color-fog)]">
          <p className="text-xs text-[var(--color-stone)]">
            Usa «Guardar como PDF» en el diálogo de impresión del navegador.
          </p>
          <Button size="sm" onClick={() => void printPage(`Roadbook ${model.title}`)} disabled={loadingPois}>
            {loadingPois ? 'Cargando puntos…' : 'Imprimir / Guardar PDF'}
          </Button>
        </div>

        <header className="roadbook-section space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-trail)]">
            PedalMap · Roadbook
          </p>
          <h1 className="text-2xl font-extrabold text-[var(--color-forest)]">{model.title}</h1>
          <p className="text-sm text-[var(--color-stone)]">
            {model.routeTypeLabel} · {model.bikeLabel}
          </p>
          {model.manualSegmentCount > 0 && (
            <p className="rounded-xl border border-[#fed7aa] bg-[#fff7ed] px-3 py-2 text-xs leading-relaxed text-[#9a3412]">
              Ruta híbrida: {model.manualSegmentCount} {model.manualSegmentCount === 1 ? 'tramo dibujado manualmente' : 'tramos dibujados manualmente'}.
              Esos trazados no están validados por el motor de routing y no tienen altitud, superficie ni maniobras verificadas.
              El desnivel es parcial y la duración no incorpora la pendiente real de esos tramos.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="Distancia" value={formatDistance(route.stats.distanceMeters)} />
            <Metric label="Desnivel positivo" value={formatElevation(route.stats.elevationGainMeters)} />
            <Metric label="Desnivel negativo" value={formatElevation(route.stats.elevationLossMeters)} />
            <Metric label="Duración estimada" value={formatDuration(route.stats.estimatedDurationSeconds)} />
          </div>
          {hasSurfaceData ? (
            <p className="text-xs text-[var(--color-stone)]">
              Superficie cartografiada: {Math.round(surfaceStats?.pavedPercent ?? 0)}% pavimentado ·{' '}
              {Math.round(surfaceStats?.unpavedPercent ?? 0)}% sin pavimentar.
            </p>
          ) : null}
        </header>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">1. Salida y puntos de paso</h2>
          {model.waypoints.length ? (
            <ol className="space-y-1">
              {model.waypoints.map((point) => (
                <li key={`${point.order}-${point.kind}`} className="flex gap-2 text-sm">
                  <strong className="min-w-24 text-[var(--color-forest)]">{point.kindLabel}</strong>
                  <span>{point.name}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">La ruta no contiene waypoints con nombre.</p>
          )}
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">2. Indicaciones de navegación</h2>
          {model.maneuvers.length ? (
            <>
              <p className="mb-2 text-xs text-[var(--color-stone)]">
                Progresivas en kilómetros tomadas de las maniobras reales del proveedor de routing.
              </p>
              <ol className="roadbook-table">
                {model.maneuvers.map((maneuver, index) => (
                  <li key={`${maneuver.distanceMeters}-${index}`} className="roadbook-row">
                    <strong className="roadbook-km">Km {formatKilometer(maneuver.distanceMeters)}</strong>
                    <div>
                      <p>{maneuver.instruction}</p>
                      {maneuver.streetNames.length ? (
                        <p className="roadbook-muted">{maneuver.streetNames.join(' · ')}</p>
                      ) : null}
                      {maneuver.roundaboutExitCount ? (
                        <p className="roadbook-muted">Salida {maneuver.roundaboutExitCount} de la rotonda</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : model.fallbackInstructions.length ? (
            <>
              <p className="mb-2 text-xs text-[var(--color-stone)]">
                El proveedor no ha facilitado progresivas fiables; se conserva el orden, sin asignar kilómetros.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {model.fallbackInstructions.map((instruction, index) => (
                  <li key={`${index}-${instruction}`}>{instruction}</li>
                ))}
              </ol>
            </>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">
              Esta ruta no contiene maniobras paso a paso. Sigue el trazado del mapa/GPS y comprueba la ruta antes de salir.
            </p>
          )}
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">3. Subidas detectadas</h2>
          {model.profileResolution === 'coarse' ? (
            <p className="text-sm text-[var(--color-stone)]">
              No se muestran subidas: la resolución del perfil de elevación es insuficiente.
            </p>
          ) : model.climbs.length ? (
            <div className="space-y-2">
              {model.climbs.map((climb, index) => (
                <article key={climb.id} className="roadbook-card">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>Subida {index + 1} · Km {formatKilometer(climb.startDistanceMeters)}–{formatKilometer(climb.endDistanceMeters)}</strong>
                    <span>{climb.lengthMeters >= 1000 ? `${(climb.lengthMeters / 1000).toLocaleString(APP_LOCALE, { maximumFractionDigits: 1 })} km` : `${Math.round(climb.lengthMeters)} m`}</span>
                  </div>
                  <p className="mt-1 text-sm">
                    +{climb.gainMeters} m · media {climb.averageGradePercent}% · máxima en ventana 200 m {climb.maxGradePercent}%
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-stone)]">
                    {climb.segments.map((segment) => `${formatKilometer(segment.startDistanceMeters)}–${formatKilometer(segment.endDistanceMeters)} km: ${segment.averageGradePercent}%`).join(' · ')}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">
              No se han detectado subidas sostenidas con el umbral de análisis de PedalMap. Esto no significa que el recorrido sea llano.
            </p>
          )}
          <p className="roadbook-muted mt-2">
            Detección estimativa sobre el perfil de elevación; no identifica ni certifica puertos oficiales.
          </p>
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">4. Puntos de interés cercanos</h2>
          {loadingPois ? (
            <p className="text-sm text-[var(--color-stone)]">Cargando catálogo de puntos de interés…</p>
          ) : !coverageAvailable ? (
            <p className="text-sm text-[var(--color-stone)]">
              No hay cobertura disponible del catálogo de POI para esta ruta.
            </p>
          ) : model.points.length ? (
            <>
              <p className="mb-2 text-xs text-[var(--color-stone)]">
                Ordenados por kilómetro de la ruta. La distancia al trazado es en línea recta, no un desvío navegable.
              </p>
              <ol className="roadbook-table">
                {model.points.map((point) => (
                  <li key={point.id} className="roadbook-row">
                    <strong className="roadbook-km">Km {formatKilometer(point.distanceAlongRouteMeters)}</strong>
                    <div>
                      <p><strong>{point.name}</strong> · {point.categoryLabel}</p>
                      <p className="roadbook-muted">
                        A {formatDistance(point.distanceFromRouteMeters)} del trazado · {point.subtype}
                      </p>
                      <a className="roadbook-link" href={point.osmUrl} target="_blank" rel="noopener noreferrer">
                        Ver objeto en OpenStreetMap
                      </a>
                    </div>
                  </li>
                ))}
              </ol>
              {model.omittedPoints ? (
                <p className="roadbook-muted mt-2">
                  Se muestran 50 de {model.totalPoints} puntos próximos; el resto se omite para mantener el documento legible.
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">No se han encontrado POI dentro de los radios de búsqueda de PedalMap.</p>
          )}
          {coverageAvailable ? (
            <p className="roadbook-muted mt-2">
              Cobertura: {coverageLabels.join(', ')}{snapshotDate ? ` · extracto publicado ${snapshotDate}` : ''}.
              {' '}© OpenStreetMap contributors / Geofabrik · base derivada bajo ODbL 1.0.
            </p>
          ) : null}
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">5. Comprobaciones antes de salir</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Comprueba meteorología, alertas, cortes y estado actual de la vía antes de iniciar la salida.</li>
            <li>Los datos cartográficos no certifican legalidad, seguridad, firme transitable ni ausencia de obras o tráfico.</li>
            <li>Una fuente etiquetada en OSM no garantiza que funcione hoy ni que el agua sea potable.</li>
            <li>Los locales pueden estar cerrados; una tienda de bicicletas no implica servicio de reparación.</li>
            <li>Una estación cercana no confirma que la línea o el tren admitan bicicletas.</li>
            <li>Este roadbook no calcula escapatorias de emergencia ni sustituye un plan de retorno.</li>
          </ul>
        </section>

        <footer className="roadbook-footer">
          Documento generado a partir de los datos de ruta disponibles en PedalMap. Revisa el trazado y las condiciones reales antes de salir.
        </footer>
      </div>
    </section>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-[var(--color-fog)]">
      <p className="text-xs text-[var(--color-stone)]">{label}</p>
      <p className="mt-1 font-display text-base font-bold text-[var(--color-forest)]">{value}</p>
    </div>
  )
}
