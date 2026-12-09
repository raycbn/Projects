export const LOCALES = ['es', 'ca', 'pt', 'fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'es'

/**
 * Detección automática del idioma del navegador. El selector siempre está visible y la
 * elección manual siempre se respeta; la detección se enciende cuando todas las pantallas
 * estén traducidas, para no mostrar a nadie una mezcla de idiomas sin haberla elegido.
 */
export const AUTO_DETECT_LOCALE = false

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
