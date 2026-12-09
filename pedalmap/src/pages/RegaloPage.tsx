import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { canPurchaseInApp, IN_APP_PURCHASE_UNAVAILABLE } from '@/lib/storePolicy'
import { isPlayBillingAvailable, loadGiftOffer, purchaseGiftCard } from '@/services/PlayBillingService'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/AuthContext'
import { track } from '@/lib/analytics'
import { authHref } from '@/lib/publicAccess'
import { usePageMeta } from '@/hooks/usePageMeta'
import { giftService, type GiftConfig } from '@/services/GiftService'
import { printPage } from '@/lib/printPage'
import { APP_LOCALE } from '@/lib/locale'

const POLL_DELAYS_MS = [0, 1500, 2500, 4000, 6000, 8000]

function priceLabel(cents: number): string {
  return `${(cents / 100).toLocaleString(APP_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
}

type CodeState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; code: string }
  | { kind: 'error'; message: string }

/** /regalo · tarjeta regalo de PedalMap Premium (S09, pensado para Reyes). */
export function RegaloPage() {
  usePageMeta({
    title: 'Regala PedalMap Premium · Tarjeta regalo',
    description:
      'Regala un año de PedalMap Premium (incluye Fuel) por 39,99 €, pago único y sin renovación automática. El código llega al momento: perfecto para Reyes.',
    path: '/regalo',
  })

  const { user } = useAuth()
  const signedIn = Boolean(user && !user.isAnonymous)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const checkout = params.get('checkout')
  const sessionId = params.get('session_id') ?? ''
  const [config, setConfig] = useState<GiftConfig | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(
    checkout === 'cancel' ? 'Pago cancelado. No se ha cobrado nada.' : null,
  )
  const [codeState, setCodeState] = useState<CodeState>({ kind: 'idle' })
  const [copied, setCopied] = useState(false)
  const tracked = useRef(false)

  useEffect(() => {
    if (!tracked.current) {
      tracked.current = true
      track('gift_page_viewed', { checkout: checkout ?? 'none' })
    }
    let cancelled = false
    void giftService.getConfig().then((c) => {
      if (!cancelled) setConfig(c)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (checkout !== 'success' || !sessionId || !signedIn) return
    let cancelled = false
    setCodeState({ kind: 'loading' })
    void (async () => {
      for (const delay of POLL_DELAYS_MS) {
        if (delay) await new Promise((r) => setTimeout(r, delay))
        if (cancelled) return
        try {
          const result = await giftService.getCode(sessionId)
          if (cancelled) return
          if (result.status === 'ready') {
            setCodeState({ kind: 'ready', code: result.code })
            track('gift_code_shown', { source: 'checkout_success' })
            return
          }
        } catch (err) {
          if (cancelled) return
          setCodeState({
            kind: 'error',
            message: err instanceof Error ? err.message : 'No se pudo recuperar el código.',
          })
          return
        }
      }
      if (!cancelled) {
        setCodeState({
          kind: 'error',
          message: 'El pago aún se está confirmando. Recarga esta página en un minuto para ver tu código.',
        })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [checkout, sessionId, signedIn])

  const enabled = config?.enabled === true
  const price = priceLabel(config?.amountCents ?? 3999)

  async function buy() {
    track('gift_checkout_clicked', { signedIn })
    if (!signedIn) {
      navigate(authHref('register', '/regalo'))
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const { url } = await giftService.startCheckout()
      window.location.assign(url)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No se pudo iniciar el pago.')
    } finally {
      setBusy(false)
    }
  }

  const [playCode, setPlayCode] = useState<string | null>(null)

  /** App de Android: el regalo se paga con Google Play (compra única). */
  async function buyWithPlay() {
    track('gift_checkout_clicked', { signedIn, source: 'play_billing' })
    if (!signedIn) {
      navigate(authHref('register', '/regalo'))
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const offer = await loadGiftOffer()
      if (!offer) throw new Error('La tarjeta regalo no está disponible ahora mismo.')
      setPlayCode(await purchaseGiftCard(offer))
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'El pago no se completó.'
      if (!/cancelad/i.test(msg)) setMessage(msg)
    } finally {
      setBusy(false)
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-24">
      <p className="label-caps text-[var(--color-trail)]">Tarjeta regalo</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">
        Regala un año de PedalMap Premium
      </h1>
      <p className="mt-3 max-w-xl leading-relaxed text-[var(--color-stone)]">
        Para la persona que siempre está mirando el viento antes de salir. Un código, 12 meses de Premium
        (incluye Fuel) y el código llega al momento: perfecto para Reyes.
      </p>

      {checkout === 'success' ? (
        <section
          aria-live="polite"
          className="mt-8 rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            ¡Gracias por tu compra!
          </p>
          {!signedIn ? (
            <p className="mt-3 text-sm text-white/85">
              <Link to={authHref('login', `/regalo?${params.toString()}`)} className="font-semibold underline">
                Inicia sesión
              </Link>{' '}
              con la cuenta con la que pagaste para ver el código.
            </p>
          ) : codeState.kind === 'ready' ? (
            <>
              <p className="mt-3 text-sm text-white/75">Este es el código para regalar:</p>
              <p
                data-testid="gift-code"
                className="mt-2 select-all font-mono text-3xl font-bold tracking-wider text-white"
              >
                {codeState.code}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" onClick={() => void copyCode(codeState.code)}>
                  {copied ? 'Copiado' : 'Copiar código'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="!border-white/30 !text-white"
                  onClick={() => void printPage('Tarjeta regalo PedalMap')}
                >
                  Imprimir
                </Button>
              </div>
              <p className="mt-4 text-sm text-white/75">
                Se canjea en pedalmap.es/premium → «Canjear tarjeta regalo», con una cuenta gratis. Solo se puede
                usar una vez: guárdalo bien (puede que también te llegue por correo).
              </p>
            </>
          ) : codeState.kind === 'error' ? (
            <p role="alert" className="mt-3 text-sm text-white/85">
              {codeState.message}
            </p>
          ) : (
            <p className="mt-3 text-sm text-white/85">Preparando tu código…</p>
          )}
        </section>
      ) : null}

      {playCode ? (
        <section aria-live="polite" className="mt-8 rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            ¡Gracias por tu compra!
          </p>
          <p className="mt-3 text-sm text-white/75">Este es el código para regalar:</p>
          <p data-testid="gift-code" className="mt-2 select-all font-mono text-3xl font-bold tracking-wider text-white">
            {playCode}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copyCode(playCode)}>
              {copied ? 'Copiado' : 'Copiar código'}
            </Button>
          </div>
          <p className="mt-4 text-sm text-white/75">
            Se canjea en Premium → «Canjear tarjeta regalo», con una cuenta gratis. Solo se puede usar una
            vez; también te lo enviamos por correo.
          </p>
        </section>
      ) : null}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            PedalMap Premium · 1 año
          </p>
          <p className="mt-3 font-display text-4xl font-extrabold">{price}</p>
          <p className="text-sm text-white/65">Pago único · sin renovación automática</p>
          <ul className="mt-5 space-y-2 text-sm text-white/85">
            <li>Rutas y guardados ilimitados</li>
            <li>GPX ilimitado a Garmin, Wahoo y apps</li>
            <li>Avisos de viento en todas sus rutas</li>
            <li>Fuel: plan de comida y bebida para cada salida</li>
            <li>El código llega al momento, listo para imprimir</li>
          </ul>
          <div className="mt-6">
            {config === undefined ? (
              <Button className="w-full" disabled>
                Cargando…
              </Button>
            ) : !canPurchaseInApp() ? (
              enabled && isPlayBillingAvailable() ? (
                <Button className="w-full" disabled={busy} onClick={() => void buyWithPlay()}>
                  {busy ? 'Abriendo Google Play…' : signedIn ? 'Regalar con Google Play' : 'Crear cuenta y regalar'}
                </Button>
              ) : (
                <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">
                  {IN_APP_PURCHASE_UNAVAILABLE.replace('Premium', 'la tarjeta regalo')}
                </p>
              )
            ) : enabled ? (
              <Button className="w-full" disabled={busy} onClick={() => void buy()}>
                {busy ? 'Abriendo el pago…' : signedIn ? `Regalar por ${price}` : `Crear cuenta y regalar · ${price}`}
              </Button>
            ) : (
              <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">
                La tarjeta regalo estará disponible muy pronto.
              </p>
            )}
            {message ? (
              <p role="alert" className="mt-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-forest)]">
                {message}
              </p>
            ) : null}
            <p className="mt-2 text-xs text-white/50">
              {canPurchaseInApp() ? 'Pago seguro con Stripe.' : 'Pago con tu cuenta de Google Play.'} Necesitas una cuenta gratis para comprar.
            </p>
          </div>
        </div>

        <div className="rounded-[1.75rem] bg-[color-mix(in_oklab,var(--color-mist)_55%,white)] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-stone)]">
            Cómo funciona
          </p>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-[var(--color-forest)]/90">
            <li>Pagas {price} una sola vez con Stripe.</li>
            <li>Ves el código al instante en esta página (PM-XXXX-XXXX-XXXX).</li>
            <li>Lo regalas: impreso, en una tarjeta o por mensaje.</li>
            <li>
              Quien lo recibe crea su cuenta gratis y lo canjea en{' '}
              <Link to="/premium#canjear" className="font-semibold underline">
                Premium → Canjear tarjeta regalo
              </Link>
              .
            </li>
          </ol>
          <p className="mt-5 text-sm text-[var(--color-stone)]">
            Si ya había canjeado otro regalo, el nuevo año se suma al final. Si paga una suscripción, puede
            cancelarla y conservará Premium hasta que acabe el regalo.
          </p>
        </div>
      </div>

      <p className="mt-8 text-sm text-[var(--color-stone)]">
        ¿Te han regalado un código?{' '}
        <Link to="/premium#canjear" className="font-semibold text-[var(--color-forest)] underline">
          Canjéalo aquí
        </Link>
        .
      </p>
    </main>
  )
}
