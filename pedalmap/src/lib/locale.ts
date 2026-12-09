/**
 * Etiqueta de formato (fechas, números) del idioma activo. Es un `let` exportado: los módulos
 * que la importan ven el valor actual (enlace vivo de ES modules) cuando cambia el idioma.
 */
export let APP_LOCALE = 'es-ES'

export function appLocale(): string {
  return APP_LOCALE
}

/** Solo lo llama `i18n/i18n.ts` al cambiar de idioma. */
export function setAppLocaleTag(tag: string): void {
  APP_LOCALE = tag
}
