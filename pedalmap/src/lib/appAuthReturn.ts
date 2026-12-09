import type { User } from 'firebase/auth'
import { appReturnUrl, encryptHandoff } from '@/lib/appAuthHandoff'
import { mintCustomTokenFromIdToken } from '@/lib/authBridge'

/**
 * Navegador → app: convierte la sesión recién iniciada en un custom token cifrado con la
 * clave de la app y devuelve la URL `pedalmap://auth?ct=…` para abrir la app.
 */
export async function buildAppReturnForUser(user: User, key: string): Promise<string> {
  const idToken = await user.getIdToken()
  const customToken = await mintCustomTokenFromIdToken(idToken)
  return appReturnUrl(await encryptHandoff(key, customToken))
}
