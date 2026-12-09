import { APP_LOCALE } from '@/lib/locale'

/** Importe en euros con el formato del idioma activo (4,99 € · €4.99). */
export function formatEur(cents: number): string {
  return new Intl.NumberFormat(APP_LOCALE, { style: 'currency', currency: 'EUR' }).format(cents / 100)
}
