import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { isHandoffKey } from '@/lib/appAuthHandoff'
import { buildAppReturnForUser } from '@/lib/appAuthReturn'
import { getFirebaseAuth } from '@/lib/firebase'
import { authErrorMessage, authService } from '@/services/AuthService'

const PENDING_KEY = 'pm_app_bridge_key'

function keyFromHash(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const key = params.get('k')
  return isHandoffKey(key) ? key : null
}

/**
 * Se abre en el navegador del móvil desde la app Android para entrar con Microsoft
 * (no hay SDK nativo). Al terminar, devuelve la sesión cifrada a la app.
 */
export function AuthAppBridgePage() {
  const [params] = useSearchParams()
  const provider = params.get('provider')
  const [key] = useState<string | null>(() => {
    const fromHash = keyFromHash()
    try {
      if (fromHash) sessionStorage.setItem(PENDING_KEY, fromHash)
      return fromHash ?? sessionStorage.getItem(PENDING_KEY)
    } catch {
      return fromHash
    }
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [returnUrl, setReturnUrl] = useState<string | null>(null)

  async function handOff(user: Parameters<typeof buildAppReturnForUser>[0]) {
    if (!key) throw new Error('Falta la clave de la app. Vuelve a la app y pulsa otra vez el botón.')
    const url = await buildAppReturnForUser(user, key)
    try {
      sessionStorage.removeItem(PENDING_KEY)
    } catch {
      /* nada */
    }
    setReturnUrl(url)
    window.location.href = url
  }

  // Vuelta de la redirección (si el navegador bloqueó la ventana emergente).
  useEffect(() => {
    let cancelled = false
    void authService
      .completeGoogleRedirect()
      .then(async (user) => {
        if (!cancelled && user && !user.isAnonymous && key) await handOff(user)
      })
      .catch((err) => {
        if (!cancelled) setError(authErrorMessage(err, 'No se pudo completar el acceso.'))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function start() {
    setBusy(true)
    setError(null)
    try {
      const user = await authService.signInMicrosoft()
      const current = user ?? getFirebaseAuth().currentUser
      if (current && !current.isAnonymous) await handOff(current)
    } catch (err) {
      setError(authErrorMessage(err, 'No se pudo entrar con Microsoft.'))
    } finally {
      setBusy(false)
    }
  }

  const valid = provider === 'microsoft' && key

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-10 text-center">
      <p className="font-display text-2xl font-bold text-[var(--color-forest)]">PedalMap</p>
      {!valid ? (
        <p className="mt-4 text-sm text-[var(--color-danger)]" role="alert">
          Este enlace solo funciona abierto desde la app de PedalMap. Vuelve a la app e inténtalo de nuevo.
        </p>
      ) : returnUrl ? (
        <>
          <p className="mt-4 text-[var(--color-stone)]">Listo. Volviendo a la app…</p>
          <a className="mt-6 font-semibold text-[var(--color-trail)] underline" href={returnUrl}>
            Abrir PedalMap
          </a>
        </>
      ) : (
        <>
          <p className="mt-4 text-[var(--color-stone)]">Entra con tu cuenta de Microsoft para seguir en la app.</p>
          <Button className="mt-6 w-full" disabled={busy} onClick={() => void start()}>
            {busy ? 'Un momento…' : 'Continuar con Microsoft'}
          </Button>
        </>
      )}
      {error && (
        <p className="mt-4 text-sm text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
