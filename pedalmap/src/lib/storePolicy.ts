import { Capacitor } from '@capacitor/core'

/**
 * Google Play exige Google Play Billing para vender contenido digital dentro de
 * la app. En Android no se muestra Stripe (checkout ni portal): Premium, el Pack
 * Grupeta y la tarjeta regalo se compran con Google Play (PlayBillingService).
 * No se dirige al usuario a pagar fuera.
 */
export function canPurchaseInApp(): boolean {
  return !Capacitor.isNativePlatform()
}

export const IN_APP_PURCHASE_UNAVAILABLE =
  'La contratación de Premium no está disponible en la app de Android.'
