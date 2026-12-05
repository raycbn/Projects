import { safeAuthReturnPath } from '@/lib/authReturnPath'

/**
 * S04 · puertas abiertas en lectura.
 * Las pantallas de lectura (ruta compartida, ciclista, explorar, premium y la portada de
 * Fuel) se ven sin cuenta; calcular, guardar, exportar y navegar siguen pidiendo registro.
 */

/** Builds /register or /login with a sanitized return path so the visitor lands back where they were. */
export function authHref(kind: 'register' | 'login', returnPath?: string | null): string {
  const safe = safeAuthReturnPath(returnPath ?? null)
  return safe ? `/${kind}?return=${encodeURIComponent(safe)}` : `/${kind}`
}

export type FuelPublicDecision = 'public' | 'register' | 'login' | 'auth'

/**
 * Only the Fuel landing (/fuel) is public. Fuel's own login/register screens are mapped
 * to PedalMap's account pages (returning to /fuel); everything else keeps RequireAuth.
 */
export function fuelPathAccess(pathname: string): FuelPublicDecision {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/fuel') return 'public'
  if (path === '/fuel/register') return 'register'
  if (path === '/fuel/login') return 'login'
  return 'auth'
}

/** True when Firestore denied a read (e.g. visitor without account while public-read rules are not live yet). */
export function isPermissionDenied(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = (error as { code?: unknown }).code
  if (code === 'permission-denied') return true
  const message = (error as { message?: unknown }).message
  return typeof message === 'string' && /permission|insufficient permissions/i.test(message)
}
