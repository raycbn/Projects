import { registerPlugin } from '@capacitor/core'
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { isNativeApp } from '@/lib/platform'

interface PushPluginApi {
  getToken(): Promise<{ token: string }>
  deleteToken(): Promise<void>
}

const Push = registerPlugin<PushPluginApi>('Push')
const LS_KEY = 'pm_push_token_sent'

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

/** Solo rutas internas sencillas: lo que llega en un aviso push nunca abre otra web. */
export function safePushPath(path: unknown): string | null {
  return typeof path === 'string' && /^\/(?!\/)[A-Za-z0-9/_-]{0,120}$/.test(path) ? path : null
}

/**
 * App Android: registra el token de avisos push de este móvil en la cuenta (una vez por token y usuario).
 * No pide permisos: el permiso de notificaciones se pide al activar los avisos.
 */
export async function registerNativePush(): Promise<boolean> {
  if (!isNativeApp() || !isFirebaseConfigured() || !apiBase()) return false
  const user = getFirebaseAuth().currentUser
  if (!user || user.isAnonymous) return false
  try {
    const { token } = await Push.getToken()
    if (!token) return false
    const marker = `${user.uid}:${token.slice(-24)}`
    let sent: string | null = null
    try {
      sent = localStorage.getItem(LS_KEY)
    } catch {
      /* sin almacenamiento */
    }
    if (sent === marker) return true
    const idToken = await user.getIdToken()
    const res = await fetch(`${apiBase()}/push/register`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, platform: 'android' }),
    })
    if (!res.ok) return false
    try {
      localStorage.setItem(LS_KEY, marker)
    } catch {
      /* sin almacenamiento */
    }
    return true
  } catch {
    return false
  }
}
