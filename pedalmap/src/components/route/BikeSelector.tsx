import type { BikeType } from '@/domain/types'
import { getBikeModality } from '@/lib/bikeSurfaceProfile'
import clsx from 'clsx'
import { useT } from '@/i18n/i18n'
import { surfaceLabel } from '@/i18n/surfaces'

const OPTIONS: BikeType[] = ['road', 'mtb', 'gravel', 'urban', 'ebike']

interface BikeSelectorProps {
  value: BikeType
  onChange: (value: BikeType) => void
}

export function BikeSelector({ value, onChange }: BikeSelectorProps) {
  const { t } = useT()
  const modality = getBikeModality(value)

  return (
    <fieldset>
      <legend className="label-caps mb-2">{t('bike.type')}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('bike.type')}>
        {OPTIONS.map((id) => {
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={value === id}
              title={t(`bike.${id}.blurb`)}
              onClick={() => onChange(id)}
              className={clsx(
                'min-h-11 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                value === id
                  ? 'bg-[var(--color-signal)] text-[var(--color-ink)]'
                  : 'bg-white text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] hover:bg-[var(--color-mist)]',
              )}
            >
              {t(`bike.${id}.label`)}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[var(--color-stone)]">
        <span className="font-semibold text-[var(--color-forest)]">{t('bike.ideal')}</span>{' '}
        {modality.idealSurfaces.slice(0, 3).map(surfaceLabel).join(' · ')}
        <span className="mx-1.5 text-[var(--color-fog)]">·</span>
        <span className="font-semibold text-[var(--color-forest)]">{t('bike.avoid')}</span>{' '}
        {modality.avoidSurfaces.slice(0, 3).map(surfaceLabel).join(' · ')}
      </p>
      <p className="mt-1 text-[11px] text-[var(--color-stone)]">
        {t('bike.engine', { bike: t(`bike.${value}.label`) })}
      </p>
    </fieldset>
  )
}
