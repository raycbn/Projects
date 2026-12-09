import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/app/AuthContext'
import { authErrorMessage } from '@/services/AuthService'
import { postLoginPath } from '@/lib/pendingAuthAction'
import { safeAuthReturnPath } from '@/lib/authReturnPath'
import { markSorteoSignup } from '@/lib/sorteoSignup'
import { isAuthProviderEnabled } from '@/lib/authProviders'
import { APP_AUTH_ORIGIN, browserLoginUrl, rememberHandoffKey } from '@/lib/appAuthHandoff'
import { authService } from '@/services/AuthService'
import { Capacitor } from '@capacitor/core'

type Mode = 'login' | 'register' | 'forgot'

interface AuthFormProps {
  mode: Mode
}

export function AuthForm({ mode }: AuthFormProps) {
  const {
    signInEmail,
    registerEmail,
    signInGoogle,
    resetPassword,
    firebaseReady,
    authError,
    clearAuthError,
  } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const fromSorteo = mode === 'register' && params.get('from') === 'sorteo'
  const returnPath = safeAuthReturnPath(params.get('return'))
  const afterAuthPath = returnPath ?? postLoginPath()
  const returnQuery = returnPath ? `?return=${encodeURIComponent(returnPath)}` : ''
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (fromSorteo) markSorteoSignup()
  }, [fromSorteo])

  const visibleError = error || authError
  const native = Capacitor.isNativePlatform()
  const microsoftEnabled = isAuthProviderEnabled('microsoft')
  const emailLinkEnabled = isAuthProviderEnabled('emailLink')

  async function signInMicrosoft() {
    setError(null)
    clearAuthError()
    if (fromSorteo) markSorteoSignup()
    if (native) {
      // Sin SDK nativo de Microsoft: se entra en el navegador y la sesión vuelve cifrada.
      window.location.assign(browserLoginUrl('microsoft', rememberHandoffKey()))
      return
    }
    setLoading(true)
    try {
      const user = await authService.signInMicrosoft()
      if (user) navigate(afterAuthPath, { replace: true })
    } catch (err) {
      console.error(err)
      setError(authErrorMessage(err, 'No se pudo iniciar sesión con Microsoft.'))
    } finally {
      setLoading(false)
    }
  }

  async function sendMagicLink() {
    setError(null)
    clearAuthError()
    setMessage(null)
    if (!email.trim()) {
      setError('Escribe tu email y te enviamos un enlace para entrar sin contraseña.')
      return
    }
    if (fromSorteo) markSorteoSignup()
    setLoading(true)
    try {
      const url = new URL('/auth/enlace', native ? APP_AUTH_ORIGIN : window.location.origin)
      if (native) {
        url.searchParams.set('app', '1')
        url.searchParams.set('k', rememberHandoffKey())
      } else if (returnPath) {
        url.searchParams.set('return', returnPath)
      }
      await authService.sendEmailSignInLink(email, url.toString())
      setMessage(`Te hemos enviado un enlace a ${email.trim()}. Ábrelo desde este móvil u ordenador para entrar.`)
    } catch (err) {
      console.error('[auth] email link', err)
      setError(authErrorMessage(err, 'No se pudo enviar el enlace. Inténtalo de nuevo.'))
    } finally {
      setLoading(false)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    clearAuthError()
    setMessage(null)
    if (!firebaseReady) {
      setError('Firebase no está configurado. Copia .env.example a .env y completa las claves.')
      return
    }
    setLoading(true)
    try {
      if (mode === 'login') {
        await signInEmail(email, password)
        navigate(afterAuthPath, { replace: true })
      } else if (mode === 'register') {
        await registerEmail(email, password, name)
        navigate(afterAuthPath, { replace: true })
      } else {
        await resetPassword(email)
        setMessage('Te hemos enviado un enlace para restablecer la contraseña.')
      }
    } catch (err) {
      console.error('[auth]', err)
      setError(authErrorMessage(err, 'No hemos podido completar la operación. Revisa tus datos e inténtalo de nuevo.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl bg-white/85 p-6 shadow-lg ring-1 ring-[var(--color-fog)]">
      <h1 className="font-display text-3xl font-800 text-[var(--color-forest)]">
        {mode === 'login' && 'Entrar'}
        {mode === 'register' && 'Crear cuenta'}
        {mode === 'forgot' && 'Recuperar contraseña'}
      </h1>
      <p className="mt-2 text-sm text-[var(--color-stone)]">
        {fromSorteo
          ? 'Cuenta nueva con email (Google o correo). El invitado no entra en el cupo Premium.'
          : mode === 'register'
            ? 'Crea una cuenta Free para conservar tus rutas y disfrutar de 15 creaciones al mes, 5 rutas guardadas y 1 GPX semanal. Premium es opcional.'
            : mode === 'login'
            ? 'Entra para recuperar tus rutas y preferencias. ¿Aún no tienes cuenta? Crea una cuenta Free para conservar tus rutas y continuar con tus límites mensuales.'
            : 'Te enviaremos las instrucciones para recuperar el acceso a tu cuenta.'}
      </p>

      <form className="mt-6 space-y-3" onSubmit={(e) => void onSubmit(e)}>
        {mode === 'register' && (
          <Input
            placeholder="Nombre"
            aria-label="Nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <Input
          type="email"
          required
          placeholder="Email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {mode !== 'forgot' && (
          <Input
            type="password"
            required
            minLength={6}
            placeholder="Contraseña"
            aria-label="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        {visibleError && <p className="text-sm text-[var(--color-danger)]">{visibleError}</p>}
        {message && <p className="text-sm text-[var(--color-trail)]">{message}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Un momento…' : mode === 'forgot' ? 'Enviar enlace' : 'Continuar'}
        </Button>
      </form>

      {mode !== 'forgot' && (
        <div className="mt-4 space-y-2">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={loading}
            onClick={() => {
              setError(null)
              clearAuthError()
              if (fromSorteo) markSorteoSignup()
              setLoading(true)
              void signInGoogle()
                .catch((err) => {
                  console.error(err)
                  setError(authErrorMessage(err, 'No se pudo iniciar sesión con Google.'))
                })
                .finally(() => setLoading(false))
            }}
          >
            Continuar con Google
          </Button>
          {microsoftEnabled ? (
            <Button type="button" variant="secondary" className="w-full" disabled={loading} onClick={() => void signInMicrosoft()}>
              Continuar con Microsoft
            </Button>
          ) : null}
          {emailLinkEnabled ? (
            <button
              type="button"
              className="w-full text-center text-sm font-semibold text-[var(--color-trail)] underline disabled:opacity-60"
              disabled={loading}
              onClick={() => void sendMagicLink()}
            >
              Sin contraseña: envíame un enlace al email
            </button>
          ) : null}

        </div>
      )}

      <div className="mt-4 space-y-1 text-sm text-[var(--color-stone)]">
        {mode === 'login' && (
          <>
            <p>
              ¿No tienes cuenta? <Link className="text-[var(--color-trail)] underline" to={`/register${returnQuery}`}>Regístrate</Link>
            </p>
            <p>
              <Link className="text-[var(--color-trail)] underline" to={`/forgot-password${returnQuery}`}>
                ¿Olvidaste tu contraseña?
              </Link>
            </p>
          </>
        )}
        {mode === 'register' && (
          <p>
            ¿Ya tienes cuenta?{' '}
            <Link className="text-[var(--color-trail)] underline" to={`/login${returnQuery}`}>
              Entrar
            </Link>
            {fromSorteo ? ' · Esta promo es solo para cuentas nuevas.' : null}
          </p>
        )}
        {mode === 'forgot' && (
          <p>
            <Link className="text-[var(--color-trail)] underline" to="/login">Volver a entrar</Link>
          </p>
        )}
      </div>
    </div>
  )
}
