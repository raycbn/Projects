/**
 * Push nativas de la app Android (A03) con FCM vía `@capacitor/push-notifications`.
 *
 * - Detrás de `VITE_NATIVE_PUSH=true` (lo pone el workflow de Android en las builds de la
 *   prueba cerrada; la web nunca lo usa).
 * - El permiso de Android 13+ se pide solo cuando el usuario activa «Notificaciones en el
 *   móvil» en Perfil (en contexto), nunca al abrir la app.
 * - El token se registra en el Worker (`POST /push/register`), que lo guarda en
 *   `users/{uid}.fcmTokens` (el cliente no puede escribir ese campo).
 */
import { Capacitor } from '@capacitor/core'
import { getFirebaseAuth } from '@/lib/firebase'
import { isNativeApp } from '@/lib/platform'

export const PUSH_CHANNEL_ID = 'avisos'
const TOKEN_KEY = 'pm_native_push_token'
const REGISTER_TIMEOUT_MS = 15_000

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

export function nativePushFlagOn(env: Record<string, unknown> = import.meta.env): boolean {
  return String(env.VITE_NATIVE_PUSH ?? '').trim().toLowerCase() === 'true'
}

/** True solo dentro de la app Android con el flag encendido y el plugin presente. */
export function isNativePushAvailable(): boolean {
  return nativePushFlagOn() && isNativeApp() && Capacitor.isPluginAvailable('PushNotifications')
}

/**
 * Ruta interna a la que lleva tocar un aviso. Solo rutas del SPA («/…»), nunca URLs
 * externas ni `//host`.
 */
export function pushTargetPath(data: unknown): string | null {
  const path = (data as { path?: unknown } | null)?.path
  if (typeof path !== 'string') return null
  const p = path.trim()
  if (!p.startsWith('/') || p.startsWith('//') || p.includes('\\')) return null
  if (p.length > 300) return null
  return p
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function storeToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Sin almacenamiento: el servidor conserva como máximo 5 tokens por usuario.
  }
}

async function sendToken(token: string, remove = false): Promise<boolean> {
  const base = apiBase()
  const user = getFirebaseAuth().currentUser
  if (!base || !user || user.isAnonymous) return false
  const res = await fetch(`${base}/push/register`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ token, platform: 'android', remove }),
  }).catch(() => null)
  if (!res?.ok) return false
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean }
  return data.ok === true
}

async function loadPlugin() {
  const mod = await import('@capacitor/push-notifications')
  return mod.PushNotifications
}

/** Registra el móvil en FCM y devuelve el token (o null si falla o tarda demasiado). */
async function registerAndGetToken(): Promise<string | null> {
  const push = await loadPlugin()
  await push
    .createChannel({
      id: PUSH_CHANNEL_ID,
      name: 'Avisos de PedalMap',
      description: 'Seguidores, Cheers y avisos de viento de tus rutas',
      importance: 4,
      visibility: 1,
    })
    .catch(() => null)
  return new Promise<string | null>((resolve) => {
    let done = false
    const handles: Array<{ remove: () => Promise<void> }> = []
    const finish = (value: string | null) => {
      if (done) return
      done = true
      clearTimeout(timer)
      for (const h of handles) void h.remove().catch(() => null)
      resolve(value)
    }
    const timer = setTimeout(() => finish(null), REGISTER_TIMEOUT_MS)
    void (async () => {
      handles.push(await push.addListener('registration', ({ value }) => finish(value || null)))
      handles.push(
        await push.addListener('registrationError', (err) => {
          console.warn('[push] registration error', err)
          finish(null)
        }),
      )
      await push.register().catch(() => finish(null))
    })()
  })
}

export type EnablePushResult = 'ok' | 'denied' | 'error'

/**
 * Pide permiso (Android 13+), registra el móvil y envía el token al Worker.
 * Se llama al activar el interruptor de Perfil.
 */
export async function enableNativePush(): Promise<EnablePushResult> {
  if (!isNativePushAvailable()) return 'error'
  try {
    const push = await loadPlugin()
    let perm = await push.checkPermissions()
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
      perm = await push.requestPermissions()
    }
    if (perm.receive !== 'granted') return 'denied'
    const token = await registerAndGetToken()
    if (!token) return 'error'
    if (!(await sendToken(token))) return 'error'
    storeToken(token)
    return 'ok'
  } catch (error) {
    console.warn('[push] enable', error)
    return 'error'
  }
}

/** Quita el token de este móvil en el servidor y deja de recibir avisos. */
export async function disableNativePush(): Promise<void> {
  if (!isNativePushAvailable()) return
  const token = readStoredToken()
  try {
    if (token) await sendToken(token, true)
    const push = await loadPlugin()
    await push.unregister().catch(() => null)
  } catch (error) {
    console.warn('[push] disable', error)
  } finally {
    storeToken(null)
  }
}

/**
 * Al abrir la app con la preferencia activa y el permiso ya concedido, refresca el token
 * (FCM puede rotarlo). Nunca pide permiso.
 */
export async function refreshNativePushToken(): Promise<void> {
  if (!isNativePushAvailable()) return
  try {
    const push = await loadPlugin()
    const perm = await push.checkPermissions()
    if (perm.receive !== 'granted') return
    const token = await registerAndGetToken()
    if (!token) return
    if (token !== readStoredToken() && (await sendToken(token))) storeToken(token)
  } catch (error) {
    console.warn('[push] refresh', error)
  }
}

/** Escucha los toques en un aviso y navega a su ruta dentro de la app. */
export async function listenNativePushTaps(navigate: (path: string) => void): Promise<() => void> {
  if (!isNativePushAvailable()) return () => {}
  const push = await loadPlugin()
  const handle = await push.addListener('pushNotificationActionPerformed', (action) => {
    const target = pushTargetPath(action.notification?.data)
    if (target) navigate(target)
  })
  return () => void handle.remove().catch(() => null)
}
