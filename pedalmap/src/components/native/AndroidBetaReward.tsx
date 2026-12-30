import { playIntegrityHeaders } from '@/lib/playIntegrity'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/app/AuthContext'
import { getFirebaseAuth } from '@/lib/firebase'
import { syncServerPlan } from '@/lib/planSync'
import { isNativeApp } from '@/lib/platform'
import { isAndroidBetaOpen } from '@/lib/androidBeta'
import { APP_LOCALE } from '@/lib/locale'

const DONE_KEY = 'pm_android_beta_claimed'

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

function alreadyDone(uid: string): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === uid
  } catch {
    return false
  }
}

function markDone(uid: string) {
  try {
    localStorage.setItem(DONE_KEY, uid)
  } catch {
    // Sin almacenamiento se vuelve a pedir; el servidor no lo repite.
  }
}

/** En la app Android, durante la beta, activa una vez los meses de Premium del probador. */
export function AndroidBetaReward() {
  const { user } = useAuth()
  const tried = useRef<string | null>(null)
  const [until, setUntil] = useState<string | null>(null)

  useEffect(() => {
    if (!isNativeApp() || !isAndroidBetaOpen() || !user || user.isAnonymous) return
    if (tried.current === user.uid || alreadyDone(user.uid)) return
    tried.current = user.uid
    const base = apiBase()
    const current = getFirebaseAuth().currentUser
    if (!base || !current) return
    void (async () => {
      try {
        const res = await fetch(`${base}/beta/claim`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${await current.getIdToken()}`,
            'Content-Type': 'application/json',
            'X-PedalMap-Platform': 'android',
            ...(await playIntegrityHeaders('beta_claim', current.uid)),
          },
        })
        const data = (await res.json().catch(() => ({}))) as { premiumUntil?: string; alreadyClaimed?: boolean; code?: string }
        if (res.ok) {
          markDone(user.uid)
          if (!data.alreadyClaimed && data.premiumUntil) {
            setUntil(data.premiumUntil)
            void syncServerPlan().catch(() => null)
          }
        } else if (data.code === 'beta_full' || data.code === 'beta_closed' || data.code === 'beta_test_device') {
          markDone(user.uid)
        }
      } catch {
        // Se reintenta en la próxima apertura.
      }
    })()
  }, [user])

  if (!until) return null
  const date = new Date(until).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div
      role="status"
      className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 rounded-2xl bg-[var(--color-forest)] p-4 text-white shadow-xl"
    >
      <p className="font-display text-lg font-bold">¡Gracias por probar la app! 🚴</p>
      <p className="mt-1 text-sm text-white/90">Tienes PedalMap Premium gratis hasta el {date}.</p>
      <button
        type="button"
        className="mt-3 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-semibold"
        onClick={() => setUntil(null)}
      >
        Genial
      </button>
    </div>
  )
}
