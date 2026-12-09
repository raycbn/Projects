import { LOCALES, LOCALE_NAMES, type Locale } from '@/i18n/locales'
import { setLocale, useT } from '@/i18n/i18n'
import { track } from '@/lib/analytics'

/** Selector de idioma (pie de página y perfil). */
export function LanguageSelect({ className }: { className?: string }) {
  const { t, locale } = useT()
  return (
    <label className={className}>
      <span className="sr-only">{t('language.label')}</span>
      <select
        aria-label={t('language.label')}
        className="rounded-lg border border-[var(--color-fog)] bg-white px-2 py-1 text-sm text-[var(--color-forest)]"
        value={locale}
        onChange={(e) => {
          const next = e.target.value as Locale
          setLocale(next)
          track('language_changed', { locale: next })
        }}
      >
        {LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  )
}
