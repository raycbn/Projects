import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { isHandoffKey } from '@/lib/appAuthHandoff'
import { buildAppReturnForUser } from '@/lib/appAuthReturn'
import { safeAuthReturnPath } from '@/lib/authReturnPath'
import { postLoginPath } from '@/lib/pendingAuthAction'
import { authErrorMessage, authService } from '@/services/AuthService'

/** Aterrizaje del enlace mágico por email (web, o navegador del móvil si se pidió desde la app). */
export function EmailLinkPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const fromApp = params.get('app') === '1'
  const appKey = params.get('k')
  const [link] = useState(() => window.location.href)
  const [email, setEmail] = useState(() => authService.pendingEmailForLink() ?? '')
  const [needsEmail, setNeedsEmail] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [returnUrl, setReturnUrl] = useState<string | null>(null)
  const started = useRef(false)

  const valid = (() => {
    try {
      return authService.isEmailSignInLink(link)
    } catch {
      return false
    }
  })()

  async function complete(address: string) {
    setBusy(true)
    setError(null)
    try {
      const user = await authService.completeEmailSignInLink(address, link)
      if (fromApp && isHandoffKey(appKey)) {
        const url = await buildAppReturnForUser(user, appKey)
        setReturnUrl(url)
        window.location.href = url
        return
      }
      navigate(safeAuthReturnPath(params.get('return')) ?? postLoginPath(), { replace: true })
    } catch (err) {
      setError(authErrorMessage(err, 'No se pudo entrar con el enlace.'))
      setNeedsEmail(true)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (started.current || !valid) return
    started.current = true
    if (email) void complete(email)
    else setNeedsEmail(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valid])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (email.trim()) void complete(email)
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-10 text-center">
      <p className="font-display text-2xl font-bold text-[var(--color-forest)]">PedalMap</p>
      {!valid ? (
        <p className="mt-4 text-sm text-[var(--color-danger)]" role="alert">
          Este enlace no es válido o está incompleto. Pide uno nuevo desde «Entrar».
        </p>
      ) : returnUrl ? (
        <>
          <p className="mt-4 text-[var(--color-stone)]">Listo. Volviendo a la app…</p>
          <a className="mt-6 font-semibold text-[var(--color-trail)] underline" href={returnUrl}>
            Abrir PedalMap
          </a>
        </>
      ) : needsEmail ? (
        <form className="mt-6 w-full space-y-3 text-left" onSubmit={onSubmit}>
          <p className="text-sm text-[var(--color-stone)]">
            Por seguridad, confirma el email al que te enviamos el enlace.
          </p>
          <Input type="email" required placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      ) : (
        <p className="mt-4 text-[var(--color-stone)]">{busy ? 'Entrando…' : 'Comprobando el enlace…'}</p>
      )}
      {error && (
        <p className="mt-4 text-sm text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
