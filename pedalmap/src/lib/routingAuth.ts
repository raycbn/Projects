import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'

export class RegisteredAccountRequiredError extends Error {
  readonly code = 'registration_required'

  constructor() {
    super('Crea una cuenta gratis o inicia sesión para utilizar PedalMap.')
    this.name = 'RegisteredAccountRequiredError'
  }
}

/**
 * Feature API calls require an existing, registered Firebase identity.
 * Never create anonymous sessions implicitly: unauthenticated users are sent
 * through the login/register flow by RequireAuth and rejected by the Worker.
 */
export async function routingAuthHeaders(
  extra: HeadersInit = {},
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  Object.assign(headers, normalizeHeaders(extra))

  // The isolated routing E2E harness intentionally runs without Firebase Auth.
  if (!isFirebaseConfigured()) return headers

  const user = getFirebaseAuth().currentUser
  if (!user || user.isAnonymous) throw new RegisteredAccountRequiredError()

  const token = await user.getIdToken(true)
  headers.Authorization = `Bearer ${token}`
  return headers
}

function normalizeHeaders(extra: HeadersInit): Record<string, string> {
  if (extra instanceof Headers) {
    const out: Record<string, string> = {}
    extra.forEach((v, k) => {
      out[k] = v
    })
    return out
  }
  if (Array.isArray(extra)) {
    return Object.fromEntries(extra)
  }
  return { ...extra }
}
