import { getLocale, t } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

/** Códigos de error del Worker con texto propio en el catálogo (apiErr.<code>). */
const KNOWN_CODES = new Set([
  'auth_required',
  'registration_required',
  'beta_android_only',
  'beta_test_device',
  'no_pack',
  'pack_inactive',
  'owner_duplicate',
  'delete_failed',
  'gift_disabled',
  'gift_invalid',
  'gift_unavailable',
  'gift_session_invalid',
  'billing_unavailable',
  'checkout_unavailable',
  'checkout_processing',
  'checkout_in_progress',
  'portal_unavailable',
  'customer_unavailable',
  'already_subscribed',
  'play_failed',
  'route_not_found',
  'publish_failed',
  'strava_not_configured',
  'strava_not_connected',
  'strava_reauth',
  'strava_provider_error',
  'invalid_body',
  'invalid_json',
  'quota_unavailable',
  'rate_limited',
  'no_route',
  'provider_error',
])

type ApiErrorBody = { error?: unknown; code?: unknown } | null | undefined

/**
 * Mensaje para el usuario a partir de la respuesta del Worker: el texto del
 * catálogo para el código si lo hay; en español, el texto del servidor; si no,
 * el mensaje genérico indicado.
 */
export function apiErrorMessage(body: ApiErrorBody, fallback: MessageKey): string {
  const code = typeof body?.code === 'string' ? body.code : ''
  if (code && KNOWN_CODES.has(code)) return t(`apiErr.${code}` as MessageKey)
  const serverText = typeof body?.error === 'string' ? body.error.trim() : ''
  if (serverText && getLocale() === 'es') return serverText
  return t(fallback)
}
