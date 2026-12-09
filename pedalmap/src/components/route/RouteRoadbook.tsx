import { useMemo, useState } from 'react'
import type { RouteDraft } from '@/domain/types'
import type { RoutePoi } from '@/domain/routePoiCatalog'
import { Button } from '@/components/ui/Button'
import { formatDistance, formatElevation } from '@/lib/stats'
import { buildRoadbookModel } from '@/lib/roadbook'
import { printPage } from '@/lib/printPage'
import { APP_LOCALE } from '@/lib/locale'
import { t } from '@/i18n/i18n'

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
  if (!Number.isFinite(seconds) || seconds <= 0) return t('roadbook.na')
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
          <p className="label-caps text-[var(--color-trail)]">{t('roadbook.kicker')}</p>
          <h2 className="mt-1 font-display text-lg font-bold text-[var(--color-forest)]">
            {t('roadbook.title')}
          </h2>
          <p className="mt-1 text-xs text-[var(--color-stone)]">
            {t('roadbook.lead')}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          aria-expanded={open}
          aria-controls="pedalmap-roadbook-document"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t('roadbook.hide') : t('roadbook.prepare')}
        </Button>
      </div>

      <div id="pedalmap-roadbook-document" className="roadbook-document" hidden={!open}>
        <div className="roadbook-screen-only flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-[var(--color-fog)]">
          <p className="text-xs text-[var(--color-stone)]">
            {t('roadbook.pdfTip')}
          </p>
          <Button size="sm" onClick={() => void printPage(`Roadbook ${model.title}`)} disabled={loadingPois}>
            {loadingPois ? t('roadbook.loadingPoints') : t('roadbook.print')}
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
              {model.manualSegmentCount === 1 ? t('readyPage.hybridOne') : t('readyPage.hybridMany', { n: model.manualSegmentCount })}{' '}
              {t('readyPage.hybridBody')}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label={t('roadbook.distance')} value={formatDistance(route.stats.distanceMeters)} />
            <Metric label={t('roadbook.gain')} value={formatElevation(route.stats.elevationGainMeters)} />
            <Metric label={t('roadbook.loss')} value={formatElevation(route.stats.elevationLossMeters)} />
            <Metric label={t('roadbook.duration')} value={formatDuration(route.stats.estimatedDurationSeconds)} />
          </div>
          {hasSurfaceData ? (
            <p className="text-xs text-[var(--color-stone)]">
              {t('roadbook.surface', { paved: Math.round(surfaceStats?.pavedPercent ?? 0), unpaved: Math.round(surfaceStats?.unpavedPercent ?? 0) })}
            </p>
          ) : null}
        </header>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">1. {t('roadbook.s1')}</h2>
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
            <p className="text-sm text-[var(--color-stone)]">{t('roadbook.noWaypoints')}</p>
          )}
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">2. {t('roadbook.s2')}</h2>
          {model.maneuvers.length ? (
            <>
              <p className="mb-2 text-xs text-[var(--color-stone)]">
                {t('roadbook.kmNote')}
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
                        <p className="roadbook-muted">{t('roadbook.roundabout', { n: maneuver.roundaboutExitCount })}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : model.fallbackInstructions.length ? (
            <>
              <p className="mb-2 text-xs text-[var(--color-stone)]">
                {t('roadbook.noKm')}
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {model.fallbackInstructions.map((instruction, index) => (
                  <li key={`${index}-${instruction}`}>{instruction}</li>
                ))}
              </ol>
            </>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">
              {t('roadbook.noManeuvers')}
            </p>
          )}
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">3. {t('roadbook.s3')}</h2>
          {model.profileResolution === 'coarse' ? (
            <p className="text-sm text-[var(--color-stone)]">
              {t('roadbook.coarse')}
            </p>
          ) : model.climbs.length ? (
            <div className="space-y-2">
              {model.climbs.map((climb, index) => (
                <article key={climb.id} className="roadbook-card">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>{t('roadbook.climb', { n: index + 1 })} · Km {formatKilometer(climb.startDistanceMeters)}–{formatKilometer(climb.endDistanceMeters)}</strong>
                    <span>{climb.lengthMeters >= 1000 ? `${(climb.lengthMeters / 1000).toLocaleString(APP_LOCALE, { maximumFractionDigits: 1 })} km` : `${Math.round(climb.lengthMeters)} m`}</span>
                  </div>
                  <p className="mt-1 text-sm">
                    {t('roadbook.climbStats', { gain: climb.gainMeters, avg: climb.averageGradePercent, max: climb.maxGradePercent })}
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-stone)]">
                    {climb.segments.map((segment) => `${formatKilometer(segment.startDistanceMeters)}–${formatKilometer(segment.endDistanceMeters)} km: ${segment.averageGradePercent}%`).join(' · ')}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">
              {t('roadbook.noClimbs')}
            </p>
          )}
          <p className="roadbook-muted mt-2">
            {t('roadbook.climbNote')}
          </p>
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">4. {t('roadbook.s4')}</h2>
          {loadingPois ? (
            <p className="text-sm text-[var(--color-stone)]">{t('roadbook.loadingPoi')}</p>
          ) : !coverageAvailable ? (
            <p className="text-sm text-[var(--color-stone)]">
              {t('roadbook.noCoverage')}
            </p>
          ) : model.points.length ? (
            <>
              <p className="mb-2 text-xs text-[var(--color-stone)]">
                {t('roadbook.poiNote')}
              </p>
              <ol className="roadbook-table">
                {model.points.map((point) => (
                  <li key={point.id} className="roadbook-row">
                    <strong className="roadbook-km">Km {formatKilometer(point.distanceAlongRouteMeters)}</strong>
                    <div>
                      <p><strong>{point.name}</strong> · {point.categoryLabel}</p>
                      <p className="roadbook-muted">
                        {t('roadbook.fromLine', { d: formatDistance(point.distanceFromRouteMeters) })} · {point.subtype}
                      </p>
                      <a className="roadbook-link" href={point.osmUrl} target="_blank" rel="noopener noreferrer">
                        {t('roadbook.osm')}
                      </a>
                    </div>
                  </li>
                ))}
              </ol>
              {model.omittedPoints ? (
                <p className="roadbook-muted mt-2">
                  {t('roadbook.omitted', { total: model.totalPoints })}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-[var(--color-stone)]">{t('roadbook.noPoi')}</p>
          )}
          {coverageAvailable ? (
            <p className="roadbook-muted mt-2">
              {t('roadbook.coverage', { list: coverageLabels.join(', ') })}{snapshotDate ? ` · ${t('roadbook.snapshot', { date: snapshotDate })}` : ''}.
              {' '}© OpenStreetMap contributors / Geofabrik · ODbL 1.0.
            </p>
          ) : null}
        </section>

        <section className="roadbook-section">
          <h2 className="roadbook-heading">5. {t('roadbook.s5')}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>{t('roadbook.c1')}</li>
            <li>{t('roadbook.c2')}</li>
            <li>{t('roadbook.c3')}</li>
            <li>{t('roadbook.c4')}</li>
            <li>{t('roadbook.c5')}</li>
            <li>{t('roadbook.c6')}</li>
          </ul>
        </section>

        <footer className="roadbook-footer">
          {t('roadbook.footer')}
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
