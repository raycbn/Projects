import { useMemo } from 'react'
import type { ElevationPoint } from '@/domain/types'
import {
  analyseRouteClimbs,
  type ClimbGradeBand,
  type DetectedClimb,
} from '@/domain/climbAnalysis'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

interface ClimbAnalysisPanelProps {
  profile: ElevationPoint[]
}

const BAND_STYLES: Record<ClimbGradeBand, string> = {
  easy: 'bg-emerald-100 text-emerald-900',
  moderate: 'bg-lime-100 text-lime-900',
  hard: 'bg-amber-100 text-amber-950',
  very_hard: 'bg-orange-100 text-orange-950',
  extreme: 'bg-rose-100 text-rose-950',
}

const BAND_LABELS: Record<ClimbGradeBand, MessageKey> = {
  easy: 'climb.band.easy',
  moderate: 'climb.band.moderate',
  hard: 'climb.band.hard',
  very_hard: 'climb.band.veryHard',
  extreme: 'climb.band.extreme',
}

function kmLabel(distanceMeters: number): string {
  return (distanceMeters / 1000).toLocaleString(APP_LOCALE, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

function ClimbCard({ climb, index }: { climb: DetectedClimb; index: number }) {
  const { t } = useT()
  return (
    <article className="rounded-xl border border-[var(--color-fog)] bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-[var(--color-forest)]">
            {t('climb.n', { n: index + 1 })}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-stone)]">
            Km {kmLabel(climb.startDistanceMeters)}–{kmLabel(climb.endDistanceMeters)} ·{' '}
            {(climb.lengthMeters / 1000).toLocaleString(APP_LOCALE, { maximumFractionDigits: 1 })} km
          </p>
        </div>
        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${BAND_STYLES[climb.band]}`}>
          {t(BAND_LABELS[climb.band])}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-xs text-[var(--color-stone)]">{t('climb.gain')}</p>
          <p className="font-bold text-[var(--color-forest)]">+{climb.gainMeters} m</p>
        </div>
        <div>
          <p className="text-xs text-[var(--color-stone)]">{t('climb.average')}</p>
          <p className="font-bold text-[var(--color-forest)]">{climb.averageGradePercent}%</p>
        </div>
        <div>
          <p className="text-xs text-[var(--color-stone)]">{t('climb.max200')}</p>
          <p className="font-bold text-[var(--color-forest)]">{climb.maxGradePercent}%</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold text-[var(--color-stone)]">
          {t('climb.perKm')}
        </p>
        <div className="flex items-end gap-1.5">
          {climb.segments.map((segment, segmentIndex) => (
            <div
              key={segment.startDistanceMeters}
              className="min-w-0 flex-1"
              title={`Km ${kmLabel(segment.startDistanceMeters)}–${kmLabel(segment.endDistanceMeters)}: ${segment.averageGradePercent}% ${t('climb.avgSuffix')}`}
            >
              <div
                className={`flex h-10 items-center justify-center rounded-md px-1 text-xs font-bold ${BAND_STYLES[segment.band]}`}
              >
                {segment.averageGradePercent}%
              </div>
              <p className="mt-1 truncate text-center text-[10px] text-[var(--color-stone)]">
                {segmentIndex + 1}
              </p>
            </div>
          ))}
        </div>
      </div>
    </article>
  )
}

export function ClimbAnalysisPanel({ profile }: ClimbAnalysisPanelProps) {
  const { t } = useT()
  const analysis = useMemo(() => analyseRouteClimbs(profile), [profile])

  if (profile.length < 2) return null

  return (
    <section
      className="space-y-3 rounded-2xl bg-[var(--color-mist)]/60 p-4 ring-1 ring-[var(--color-fog)]"
      aria-labelledby="climb-analysis-title"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="label-caps text-[var(--color-trail)]">{t('climb.terrain')}</p>
          <h2 id="climb-analysis-title" className="mt-1 font-display text-lg font-bold text-[var(--color-forest)]">
            {t('climb.title')}
          </h2>
        </div>
        <p className="text-xs text-[var(--color-stone)]">
          {t(analysis.climbs.length === 1 ? 'climb.detectedOne' : 'climb.detectedMany', { n: analysis.climbs.length })}
        </p>
      </div>

      {analysis.profileResolution === 'coarse' ? (
        <p className="text-sm text-[var(--color-stone)]">
          {t('climb.coarse')}
        </p>
      ) : analysis.climbs.length === 0 ? (
        <p className="text-sm text-[var(--color-stone)]">
          {t('climb.none')}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-xs text-[var(--color-stone)]">{t('climb.totalGain')}</p>
              <p className="mt-1 font-display text-lg font-bold text-[var(--color-forest)]">
                +{analysis.totalClimbGainMeters} m
              </p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-xs text-[var(--color-stone)]">{t('climb.criterion')}</p>
              <p className="mt-1 text-xs font-semibold text-[var(--color-forest)]">
                {t('climb.criterionValue')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {analysis.climbs.map((climb, index) => (
              <ClimbCard key={climb.id} climb={climb} index={index} />
            ))}
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[var(--color-stone)]">
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-300" />&lt;3% {t('climb.band.easy').toLowerCase()}</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-lime-300" />3–5% {t('climb.band.moderate').toLowerCase()}</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-300" />5–8% {t('climb.band.hard').toLowerCase()}</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-300" />8–12% {t('climb.band.veryHard').toLowerCase()}</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-300" />≥12% {t('climb.band.extreme').toLowerCase()}</span>
          </div>
        </>
      )}

      <p className="text-[10px] leading-relaxed text-[var(--color-stone)]">
        {t('climb.disclaimer')}
      </p>
    </section>
  )
}
