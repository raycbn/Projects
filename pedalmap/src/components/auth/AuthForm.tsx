import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/app/AuthContext'
import { authErrorMessage } from '@/services/AuthService'
import { postLoginPath } from '@/lib/pendingAuthAction'
import { safeAuthReturnPath } from '@/lib/authReturnPath'
import { markSorteoSignup } from '@/lib/sorteoSignup'
import { useT } from '@/i18n/i18n'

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
  const { t } = useT()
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    clearAuthError()
    setMessage(null)
    if (!firebaseReady) {
      setError(t('authForm.firebaseMissing'))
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
        setMessage(t('authForm.resetSent'))
      }
    } catch (err) {
      console.error('[auth]', err)
      setError(authErrorMessage(err, t('authForm.genericError')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl bg-white/85 p-6 shadow-lg ring-1 ring-[var(--color-fog)]">
      <h1 className="font-display text-3xl font-800 text-[var(--color-forest)]">
        {mode === 'login' && t('authForm.titleLogin')}
        {mode === 'register' && t('authForm.titleRegister')}
        {mode === 'forgot' && t('authForm.titleForgot')}
      </h1>
      <p className="mt-2 text-sm text-[var(--color-stone)]">
        {fromSorteo
          ? t('authForm.introSorteo')
          : mode === 'register'
            ? t('authForm.introRegister')
            : mode === 'login'
            ? t('authForm.introLogin')
            : t('authForm.introForgot')}
      </p>

      <form className="mt-6 space-y-3" onSubmit={(e) => void onSubmit(e)}>
        {mode === 'register' && (
          <Input
            placeholder={t('authForm.name')}
            aria-label={t('authForm.name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <Input
          type="email"
          required
          placeholder={t('authForm.email')}
          aria-label={t('authForm.email')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {mode !== 'forgot' && (
          <Input
            type="password"
            required
            minLength={6}
            placeholder={t('authForm.password')}
            aria-label={t('authForm.password')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        {visibleError && <p className="text-sm text-[var(--color-danger)]">{visibleError}</p>}
        {message && <p className="text-sm text-[var(--color-trail)]">{message}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t('authForm.wait') : mode === 'forgot' ? t('authForm.sendLink') : t('authForm.continue')}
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
                  setError(authErrorMessage(err, t('authForm.googleError')))
                })
                .finally(() => setLoading(false))
            }}
          >
            {t('authForm.google')}
          </Button>

        </div>
      )}

      <div className="mt-4 space-y-1 text-sm text-[var(--color-stone)]">
        {mode === 'login' && (
          <>
            <p>
              {t('authForm.noAccount')} <Link className="text-[var(--color-trail)] underline" to={`/register${returnQuery}`}>{t('authForm.signUp')}</Link>
            </p>
            <p>
              <Link className="text-[var(--color-trail)] underline" to={`/forgot-password${returnQuery}`}>
                {t('authForm.forgot')}
              </Link>
            </p>
          </>
        )}
        {mode === 'register' && (
          <p>
            {t('authForm.haveAccount')}{' '}
            <Link className="text-[var(--color-trail)] underline" to={`/login${returnQuery}`}>
              {t('authForm.titleLogin')}
            </Link>
            {fromSorteo ? t('authForm.sorteoOnlyNew') : null}
          </p>
        )}
        {mode === 'forgot' && (
          <p>
            <Link className="text-[var(--color-trail)] underline" to="/login">{t('authForm.backToLogin')}</Link>
          </p>
        )}
      </div>
    </div>
  )
}
