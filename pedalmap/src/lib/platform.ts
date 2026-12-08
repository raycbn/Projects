import { Capacitor } from '@capacitor/core'

/** True dentro de la app de Android (Capacitor), false en la web/PWA. */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform()
}
