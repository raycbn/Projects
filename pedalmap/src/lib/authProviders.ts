/**
 * Métodos de acceso opcionales. Se activan con la variable de repo PEDALMAP_AUTH_PROVIDERS
 * (→ VITE_AUTH_PROVIDERS, lista separada por comas) una vez habilitados en Firebase Auth,
 * para no enseñar botones que fallarían con `auth/operation-not-allowed`.
 */
export type OptionalAuthProvider = 'microsoft' | 'emailLink'

export function enabledAuthProviders(raw = String(import.meta.env.VITE_AUTH_PROVIDERS || '')): Set<OptionalAuthProvider> {
  const out = new Set<OptionalAuthProvider>()
  for (const part of raw.split(',')) {
    const p = part.trim().toLowerCase()
    if (p === 'microsoft') out.add('microsoft')
    if (p === 'emaillink' || p === 'email_link' || p === 'enlace') out.add('emailLink')
  }
  return out
}

export function isAuthProviderEnabled(provider: OptionalAuthProvider): boolean {
  return enabledAuthProviders().has(provider)
}
