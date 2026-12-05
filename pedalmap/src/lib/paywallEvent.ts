/**
 * S06 · `paywall_shown` siempre lleva `reason` (qué límite o función lo abrió)
 * y `surface` (en qué pantalla), para saber qué muro convierte.
 */
export type PaywallShownPayload = { reason: string; surface: string }

const SAFE = /^[a-z0-9_]{1,40}$/

export function paywallSurface(pathname: string): string {
  const first = pathname.split('/').filter(Boolean)[0] ?? 'inicio'
  const clean = first.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40)
  return clean || 'inicio'
}

export function paywallShownPayload(
  reason: string | null | undefined,
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
): PaywallShownPayload {
  const r = (reason ?? '').trim().toLowerCase()
  return { reason: SAFE.test(r) ? r : 'unknown', surface: paywallSurface(pathname) }
}
