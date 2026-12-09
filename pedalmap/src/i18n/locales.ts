export const LOCALES = ['es', 'ca', 'pt', 'fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'es'

/**
 * Mientras se traducen las pantallas (fase 1, varios PRs) el idioma queda en español y el
 * selector oculto, para no mezclar idiomas. Se activa cuando la app esté traducida entera.
 */
export const I18N_ENABLED = false

/** Nombre de cada idioma en su propio idioma (para el selector). */
export const LOCALE_NAMES: Record<Locale, string> = {
  es: 'Español',
  ca: 'Català',
  pt: 'Português',
  fr: 'Français',
  en: 'English',
}

/** Etiqueta BCP-47 para fechas y números (`toLocaleString`). */
export const INTL_TAG: Record<Locale, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  pt: 'pt-PT',
  fr: 'fr-FR',
  en: 'en-GB',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** Primer idioma soportado de la lista del navegador (`navigator.languages`). */
export function matchLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const base = String(tag || '').toLowerCase().split('-')[0]
    if (isLocale(base)) return base
    // Valenciano/aranés y gallego/euskera: en España, sin traducción propia → catalán o español.
    if (base === 'va') return 'ca'
    if (base === 'gl' || base === 'eu' || base === 'oc') return 'es'
  }
  return DEFAULT_LOCALE
}
