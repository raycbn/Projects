import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { isNativePushAvailable, listenNativePushTaps, refreshNativePushToken } from '@/lib/nativePush'

/**
 * App Android (A03): abre la pantalla del aviso al tocarlo y, si el usuario tiene
 * activadas las notificaciones en el móvil, refresca el token de FCM al entrar.
 * Fuera de la app o con el flag apagado no hace nada.
 */
export function NativePushSync() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const refreshedFor = useRef<string | null>(null)
  const wantsPush = Boolean(profile?.notifications?.followAlertsPush)

  useEffect(() => {
    if (!isNativePushAvailable()) return
    let cleanup: (() => void) | null = null
    let cancelled = false
    void listenNativePushTaps((path) => navigate(path)).then((fn) => {
      if (cancelled) fn()
      else cleanup = fn
    })
    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [navigate])

  useEffect(() => {
    if (!isNativePushAvailable() || !user || user.isAnonymous || !wantsPush) return
    if (refreshedFor.current === user.uid) return
    refreshedFor.current = user.uid
    void refreshNativePushToken()
  }, [user, wantsPush])

  return null
}
