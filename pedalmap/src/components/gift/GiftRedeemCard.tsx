import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { track } from '@/lib/analytics'
import { authHref } from '@/lib/publicAccess'
import { syncServerPlan } from '@/lib/planSync'
import {
  formatGiftCodeInput,
  formatPremiumUntil,
  giftService,
  isCompleteGiftCode,
} from '@/services/GiftService'

interface Props {
  signedIn: boolean
  initialCode?: string
  /** Se llama tras un canje correcto (para refrescar el plan en la página). */
  onRedeemed?: (premiumUntil: string) => void
  className?: string
}

/** Canje de tarjeta regalo en /premium (S09). */
export function GiftRedeemCard({ signedIn, initialCode = '', onRedeemed, className }: Props) {
  const [code, setCode] = useState(() => formatGiftCodeInput(initialCode))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [until, setUntil] = useState<string | null>(null)
  const returnPath = `/premium${code ? `?codigo=${encodeURIComponent(code)}` : ''}#canjear`

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!isCompleteGiftCode(code)) {
      setError('El código tiene este formato: PM-XXXX-XXXX-XXXX.')
      return
    }
    setBusy(true)
    setError(null)
    track('gift_redeem_submitted', { source: 'premium' })
    try {
      const result = await giftService.redeem(code)
      setUntil(result.premiumUntil)
      track('gift_redeemed', { source: 'premium', already: result.alreadyRedeemed })
      await syncServerPlan().catch(() => null)
      onRedeemed?.(result.premiumUntil)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo canjear el código.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      id="canjear"
      aria-labelledby="canjear-titulo"
      className={`scroll-mt-24 rounded-[1.75rem] border border-[var(--color-fog)] bg-white p-6 ${className ?? ''}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
        Tarjeta regalo
      </p>
      <h2 id="canjear-titulo" className="mt-1 font-display text-2xl font-bold text-[var(--color-forest)]">
        Canjear tarjeta regalo
      </h2>
      <p className="mt-2 text-sm text-[var(--color-stone)]">
        ¿Te han regalado PedalMap Premium? Pega tu código y tendrás 12 meses de Premium (incluye Fuel), sin
        renovación automática.
      </p>

      {until ? (
        <p role="status" className="mt-4 rounded-2xl bg-[var(--color-mist)] px-4 py-3 text-sm font-semibold text-[var(--color-forest)]">
          ¡Listo! Tienes Premium hasta el {formatPremiumUntil(until)}.
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="gift-code">
            Código de la tarjeta regalo
          </label>
          <input
            id="gift-code"
            value={code}
            onChange={(e) => {
              setCode(formatGiftCodeInput(e.target.value))
              setError(null)
            }}
            placeholder="PM-XXXX-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            className="min-h-11 flex-1 rounded-xl border border-[var(--color-fog)] px-3 font-mono text-base tracking-wider text-[var(--color-forest)] outline-none focus:ring-2 focus:ring-[var(--color-signal)]"
          />
          {signedIn ? (
            <Button type="submit" disabled={busy || !code}>
              {busy ? 'Canjeando…' : 'Canjear'}
            </Button>
          ) : (
            <Link
              to={authHref('register', returnPath)}
              onClick={() => track('signup_started', { source: 'gift_redeem', action: 'canjear tarjeta regalo' })}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-signal)] px-4 text-sm font-semibold text-[var(--color-ink)]"
            >
              Crear cuenta y canjear
            </Link>
          )}
        </form>
      )}
      {!signedIn && !until ? (
        <p className="mt-2 text-xs text-[var(--color-stone)]">
          Necesitas una cuenta gratis para guardar el Premium a tu nombre. ¿Ya tienes?{' '}
          <Link to={authHref('login', returnPath)} className="font-semibold underline">
            Inicia sesión
          </Link>
          .
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  )
}
