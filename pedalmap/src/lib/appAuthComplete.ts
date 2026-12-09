import { decryptHandoff, takeHandoffKey } from '@/lib/appAuthHandoff'
import { authService } from '@/services/AuthService'

/** App: descifra la sesión que devuelve el navegador y entra con ella. */
export async function completeAppReturn(cipher: string): Promise<void> {
  const key = takeHandoffKey()
  if (!key) throw new Error('No hay un inicio de sesión pendiente (o caducó).')
  const customToken = await decryptHandoff(key, cipher)
  await authService.completeCustomToken(customToken, 'browser_handoff')
}
