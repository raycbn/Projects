import { getLocale, t } from '@/i18n/i18n'
import { APP_LOCALE } from '@/lib/locale'
/**
 * S11 · Precios y paywall contextual.
 *
 * Todo el texto de precios sale de aquí para que «ahorra X %» se calcule con los
 * precios publicados (no se cambian) y el muro hable de la ruta concreta que el
 * ciclista tiene delante, sin inventar nada que no esté en sus datos.
 */

/** Precios publicados (céntimos). No cambiar sin decisión explícita del usuario. */
export const PRICES_CENTS = {
  soloMonth: 499,
  soloYear: 3999,
  grupetaMonth: 1499,
  grupetaYear: 11999,
} as const

/** % que ahorra el plan anual frente a 12 meses del mensual, redondeado hacia abajo (nunca exagera). */
export function annualSavingsPercent(monthCents: number, yearCents: number): number {
  if (!(monthCents > 0) || !(yearCents > 0)) return 0
  const full = monthCents * 12
  if (yearCents >= full) return 0
  return Math.floor(((full - yearCents) / full) * 100)
}

export const SOLO_ANNUAL_SAVINGS = annualSavingsPercent(PRICES_CENTS.soloMonth, PRICES_CENTS.soloYear)
export const GRUPETA_ANNUAL_SAVINGS = annualSavingsPercent(
  PRICES_CENTS.grupetaMonth,
  PRICES_CENTS.grupetaYear,
)

export function savingsLabel(percent: number): string {
  return percent > 0 ? t('paywall.save', { pct: percent }) : ''
}

export type RouteValueInput = {
  distanceMeters?: number | null
  elevationGainMeters?: number | null
} | null | undefined

function formatKm(meters: number): string {
  const km = meters / 1000
  if (getLocale() !== 'es') return new Intl.NumberFormat(APP_LOCALE, { maximumFractionDigits: km >= 100 ? 0 : 1 }).format(km)
  if (getLocale() !== 'es') return new Intl.NumberFormat(APP_LOCALE, { maximumFractionDigits: km >= 100 ? 0 : 1 }).format(km)
  return km >= 100 ? String(Math.round(km)) : km.toFixed(1).replace('.', ',').replace(/,0$/, '')
}

function formatMeters(meters: number): string {
  // Agrupación manual: el locale es-ES no agrupa números de 4 cifras.
  if (getLocale() !== 'es') return new Intl.NumberFormat(APP_LOCALE).format(Math.round(meters))
  return String(Math.round(meters)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** «84 km y 1.250 m de desnivel» con los datos que haya; '' si no hay ruta útil. */
export function routeSummary(route: RouteValueInput): string {
  const dist = route?.distanceMeters
  if (typeof dist !== 'number' || !Number.isFinite(dist) || dist < 500) return ''
  const gain = route?.elevationGainMeters
  const km = `${formatKm(dist)} km`
  return typeof gain === 'number' && Number.isFinite(gain) && gain >= 20
    ? t('paywall.summary', { km, gain: formatMeters(gain) })
    : km
}

/**
 * Línea con el valor concreto de la ruta para el muro. Solo para muros de Premium
 * (no para los de crear cuenta) y solo si hay ruta calculada.
 */
export function routeValueMessage(reason: string | null | undefined, route: RouteValueInput): string {
  const summary = routeSummary(route)
  if (!summary) return ''
  switch (reason) {
    case 'gpx_export':
      return t('paywall.gpx', { s: summary })
    case 'save_limit':
      return t('paywall.saveLimit', { s: summary })
    case 'route_option_premium':
      return t('paywall.option', { s: summary })
    case 'wind_alert_limit':
      return t('paywall.wind', { s: summary })
    case 'free_circular_limit':
    case 'circular_premium':
    case 'create_limit':
    case 'filter_limit':
      return t('paywall.create', { s: summary })
    default:
      return ''
  }
}

/** Línea de precio del muro: anual con ahorro, mensual y que Fuel va incluido. */
export function paywallPriceLine(): string {
  const save = savingsLabel(SOLO_ANNUAL_SAVINGS)
  return t('paywall.price', { save: save ? ` (${save})` : '' })
}
