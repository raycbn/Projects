/** Beta de la app Android (prueba cerrada de Google Play). */
export const ANDROID_BETA = {
  /** Fecha de cierre del premio (igual que el Worker). */
  closesAt: '2027-03-31T23:59:59Z',
  rewardMonths: 3,
  groupUrl: 'https://groups.google.com/g/pedalmap-probadores',
  optInUrl: 'https://play.google.com/apps/testing/com.pedalmap.app',
  storeUrl: 'https://play.google.com/store/apps/details?id=com.pedalmap.app',
  pagePath: '/android-beta',
} as const

export function isAndroidBetaOpen(nowMs = Date.now()): boolean {
  return nowMs <= Date.parse(ANDROID_BETA.closesAt)
}

/** Navegador web en un móvil Android (no la app nativa). */
export function isAndroidWebBrowser(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  return /Android/i.test(ua)
}
