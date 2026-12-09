import { getFirebaseAuth } from '@/lib/firebase'
import { track } from '@/lib/analytics'
import { apiErrorMessage } from '@/i18n/apiError'
import { t } from '@/i18n/i18n'

export const ACCOUNT_DELETE_CONFIRMATION = 'ELIMINAR'

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

/**
 * Borra la cuenta y todos sus datos vía Worker (cancela Premium, borra rutas,
 * actividades, perfil y la cuenta de Firebase Auth). Requisito de Google Play.
 */
export async function deleteAccount(confirm: string): Promise<void> {
  const base = apiBase()
  if (!base) throw new Error(t('svcErr.unavailable'))
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error(t('apiErr.auth_required'))
  const token = await user.getIdToken(true)
  const res = await fetch(`${base}/account/delete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirm }),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string; authDeleted?: boolean }
  if (!res.ok) throw new Error(apiErrorMessage(data, 'apiErr.delete_failed'))
  track('account_deleted', {})
  if (!data.authDeleted) {
    // Plan B: si el Worker no pudo borrar la cuenta de Auth, la borra el propio cliente.
    try {
      await user.delete()
    } catch {
      // Los datos ya están borrados; el cierre de sesión posterior deja la cuenta vacía.
    }
  }
}
