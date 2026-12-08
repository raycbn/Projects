import { Capacitor } from '@capacitor/core'

/**
 * Google Play exige Google Play Billing para vender contenido digital dentro de
 * la app. Mientras PedalMap cobre con Stripe, la app de Android no muestra
 * botones de compra, precios de pago ni el portal de facturación: quien ya es
 * Premium lo sigue disfrutando, pero la contratación solo se ofrece en la web.
 * (Tampoco se puede dirigir al usuario a pagar fuera, por eso el aviso es neutro.)
 */
export function canPurchaseInApp(): boolean {
  return !Capacitor.isNativePlatform()
}

export const IN_APP_PURCHASE_UNAVAILABLE =
  'La contratación de Premium no está disponible en la app de Android.'
