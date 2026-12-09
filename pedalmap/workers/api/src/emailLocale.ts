/**
 * Idioma de los correos. El cliente guarda `users/{uid}.locale` (es, ca, pt, fr, en);
 * si falta o no es válido, los correos salen en español como hasta ahora.
 */
export type EmailLocale = 'es' | 'ca' | 'pt' | 'fr' | 'en'

export const EMAIL_LOCALES: readonly EmailLocale[] = ['es', 'ca', 'pt', 'fr', 'en']

const INTL_TAG: Record<EmailLocale, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  pt: 'pt-PT',
  fr: 'fr-FR',
  en: 'en-GB',
}

export function normalizeEmailLocale(value: unknown): EmailLocale {
  const v = typeof value === 'string' ? value.trim().toLowerCase().slice(0, 2) : ''
  return (EMAIL_LOCALES as readonly string[]).includes(v) ? (v as EmailLocale) : 'es'
}

type UserDoc = { fields?: Record<string, unknown> } | null | undefined

/** Idioma guardado en el documento de Firestore del usuario (REST). */
export function userLocale(doc: UserDoc): EmailLocale {
  const raw = (doc?.fields?.locale as { stringValue?: string } | undefined)?.stringValue
  return normalizeEmailLocale(raw)
}

export function intlTag(locale: EmailLocale): string {
  return INTL_TAG[locale]
}

/** «12 de enero» / «12 January»… en la zona de Madrid, como el resto de fechas de facturación. */
export function formatEmailDate(seconds: number, locale: EmailLocale): string {
  return new Intl.DateTimeFormat(INTL_TAG[locale], {
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Madrid',
  }).format(new Date(seconds * 1000))
}

export function formatEmailAmount(amountCents: number, currency: string, locale: EmailLocale): string {
  return new Intl.NumberFormat(INTL_TAG[locale], {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amountCents / 100)
}
