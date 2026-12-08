import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { GiftRedeemCard } from '@/components/gift/GiftRedeemCard'
import { formatPremiumUntil } from '@/services/GiftService'
import { authHref } from '@/lib/publicAccess'
import { SignupCta } from '@/components/auth/SignupCta'
import { Button } from '@/components/ui/Button'
import { track } from '@/lib/analytics'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useAuth } from '@/app/AuthContext'
import { stripeService } from '@/services/StripeService'
import { canPurchaseInApp, IN_APP_PURCHASE_UNAVAILABLE } from '@/lib/storePolicy'
import { PlayPremiumPurchase } from '@/components/premium/PlayPremiumPurchase'
import { isPlayBillingAvailable, PLAY_GRUPETA_PRODUCT_ID } from '@/services/PlayBillingService'
import { grupetaService, type GrupetaPackView } from '@/services/GrupetaService'
import { fetchServerEntitlements, syncServerPlan } from '@/lib/planSync'
import {
  ANNUAL_TRIAL_DAYS,
  GRUPETA_MEMBER_SEATS,
  GRUPETA_PRICE_MONTH,
  GRUPETA_PRICE_YEAR,
  GRUPETA_SEAT_LIMIT,
} from '@/domain/types'
import { GRUPETA_ANNUAL_SAVINGS, SOLO_ANNUAL_SAVINGS } from '@/lib/paywallValue'

export function PremiumPage() {
  usePageMeta({
    title: 'PedalMap Premium',
    description: `Rutas ilimitadas, GPX a tu GPS, Objetivo avanzado y Fuel incluido. Prueba ${ANNUAL_TRIAL_DAYS} días con el plan anual · 39,99 €/año (ahorra ${SOLO_ANNUAL_SAVINGS} %) o 4,99 €/mes. Pack Grupeta: 4 plazas.`,
    path: '/premium',
  })

  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const signedIn = Boolean(user && !user.isAnonymous)
  const purchasesEnabled = canPurchaseInApp()
  const [params] = useSearchParams()
  const location = useLocation()
  const giftCodeParam = params.get('codigo') ?? ''
  const [busy, setBusy] = useState(false)
  const [syncingPlan, setSyncingPlan] = useState(false)
  const [message, setMessage] = useState<string | null>(() => {
    if (params.get('checkout') === 'success') {
      if (params.get('pack') === 'grupeta') {
        return params.get('trial') === '1'
          ? `Pack Grupeta listo. Activando prueba de ${ANNUAL_TRIAL_DAYS} días… Luego asigna hasta ${GRUPETA_MEMBER_SEATS} emails.`
          : `Pack Grupeta listo. Activando… Luego asigna hasta ${GRUPETA_MEMBER_SEATS} emails.`
      }
      return params.get('trial') === '1'
        ? `Checkout completado. Activando tu prueba de ${ANNUAL_TRIAL_DAYS} días…`
        : 'Checkout completado. Activando Premium…'
    }
    if (params.get('checkout') === 'cancel') return 'Checkout cancelado.'
    return null
  })
  const [pack, setPack] = useState<GrupetaPackView | null>(null)
  const [seatDrafts, setSeatDrafts] = useState<string[]>(['', '', ''])
  const [seatsBusy, setSeatsBusy] = useState(false)
  const stripeReady = stripeService.isConfigured()
  const isPremium = profile?.plan === 'premium'
  const startedWithTrial = params.get('trial') === '1'
  const wantsGrupeta = params.get('pack') === 'grupeta' || params.get('grupeta') === '1'

  const packBillable = Boolean(pack?.billable)
  const isPackOwner = pack?.viewerRole === 'owner' && packBillable
  const isPackMember = pack?.viewerRole === 'member' && packBillable
  const canBuyPack = !isPremium && !packBillable
  const canBuySolo = !isPremium

  useEffect(() => {
    if (window.location.hash !== '#grupeta') return
    const el = document.getElementById('grupeta')
    if (el) {
      window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    }
  }, [pack, wantsGrupeta])

  const memberEmailsFromPack = useMemo(
    () =>
      (pack?.seats || [])
        .filter((s) => s.role === 'member' && s.email)
        .map((s) => s.email as string),
    [pack],
  )

  useEffect(() => {
    if (memberEmailsFromPack.length === 0) return
    setSeatDrafts((prev) => {
      const next = ['', '', '']
      memberEmailsFromPack.slice(0, GRUPETA_MEMBER_SEATS).forEach((e, i) => {
        next[i] = e
      })
      // Keep typing if user already started editing empty form
      if (prev.some((p) => p.trim()) && memberEmailsFromPack.length === 0) return prev
      return next
    })
  }, [memberEmailsFromPack])

  async function reloadPack() {
    if (!user || user.isAnonymous || !grupetaService.isConfigured()) {
      setPack(null)
      return
    }
    try {
      const res = await grupetaService.getPack()
      setPack(res.pack)
    } catch (error) {
      console.warn('[grupeta] pack', error)
    }
  }

  useEffect(() => {
    void reloadPack()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, isPremium])

  // After Stripe success, poll Worker entitlements until plan flips (webhook lag).
  useEffect(() => {
    if (params.get('checkout') !== 'success') return
    if (!user || user.isAnonymous) return
    let cancelled = false
    let tries = 0
    setSyncingPlan(true)
    const tick = async () => {
      tries += 1
      await syncServerPlan().catch(() => null)
      const ent = await fetchServerEntitlements()
      const packRes = await grupetaService.getPack().catch(() => null)
      if (packRes?.pack) setPack(packRes.pack)
      if (cancelled) return
      const grupetaCheckout = params.get('pack') === 'grupeta'
      const packReady =
        !grupetaCheckout ||
        (packRes?.pack?.viewerRole === 'owner' && packRes.pack.billable)
      if (ent?.plan === 'premium' && packReady) {
        setMessage(
          grupetaCheckout
            ? `Pack Grupeta activo. Asigna hasta ${GRUPETA_MEMBER_SEATS} emails de tu grupeta abajo.`
            : startedWithTrial
              ? `¡Prueba de ${ANNUAL_TRIAL_DAYS} días activa! Premium listo: Objetivo, GPX y guardados ilimitados.`
              : '¡Premium activado! Ya puedes usar Objetivo, GPX y guardados ilimitados.',
        )
        setSyncingPlan(false)
        track('premium_activated', {
          source: 'checkout_poll',
          trial: startedWithTrial,
          pack: grupetaCheckout ? 'grupeta' : 'solo',
        })
        if (grupetaCheckout) {
          window.setTimeout(() => {
            document.getElementById('grupeta')?.scrollIntoView({ behavior: 'smooth' })
          }, 100)
        }
        return
      }
      if (tries >= 12) {
        setMessage(
          'Checkout OK. Si Premium no aparece en unos minutos, revisa el webhook Stripe o recarga el perfil.',
        )
        setSyncingPlan(false)
        return
      }
      window.setTimeout(() => {
        void tick()
      }, 2500)
    }
    void tick()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, user, startedWithTrial])

  useEffect(() => {
    if (location.hash !== '#canjear') return
    const id = window.setTimeout(() => {
      document.getElementById('canjear')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }, 50)
    return () => window.clearTimeout(id)
  }, [location.hash])

  async function startCheckout(interval: 'month' | 'year', product: 'solo' | 'grupeta' = 'solo') {
    if (!user || user.isAnonymous) {
      // S04 · /premium se ve sin cuenta; contratar pasa por el registro y vuelve aquí.
      track('premium_clicked', { source: 'premium_page_signed_out', product, interval })
      navigate(authHref('register', '/premium'))
      return
    }
    if (product === 'grupeta' && !canBuyPack) {
      setMessage(
        isPackOwner || isPackMember || isPremium
          ? 'Ya tienes Premium o un Pack activo. Usa el portal para gestionar la suscripción.'
          : 'No se puede contratar el Pack ahora.',
      )
      return
    }
    if (product === 'solo' && !canBuySolo) {
      setMessage('Ya eres Premium. Gestiona la suscripción en el portal.')
      return
    }
    if (!stripeReady) {
      track('premium_clicked', { source: 'premium_page_preview', product })
      setMessage(
        'Falta el Worker API (VITE_PEDALMAP_API_URL) o VITE_STRIPE_ENABLED. Sin Blaze: usa Cloudflare Workers.',
      )
      return
    }
    setBusy(true)
    try {
      const { url } = await stripeService.startCheckout(interval, product)
      window.location.assign(url)
    } catch (error) {
      console.error('[stripe]', error)
      const msg =
        error instanceof Error
          ? error.message
          : 'No se pudo abrir Stripe Checkout. Revisa el Worker y los precios.'
      setMessage(msg)
      if (msg.toLowerCase().includes('portal') || msg.toLowerCase().includes('suscripción')) {
        // Offer portal path when already subscribed.
      }
    } finally {
      setBusy(false)
    }
  }

  async function openPortal() {
    if (!stripeReady) {
      setMessage('Portal disponible cuando el Worker Stripe esté activo.')
      return
    }
    setBusy(true)
    try {
      const { url } = await stripeService.openCustomerPortal()
      window.location.assign(url)
    } catch (error) {
      console.error('[stripe portal]', error)
      setMessage(
        error instanceof Error
          ? error.message
          : 'No hay suscripción Stripe asociada a esta cuenta.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function saveSeats() {
    if (!user || user.isAnonymous) return
    setSeatsBusy(true)
    setMessage(null)
    try {
      const emails = seatDrafts.map((e) => e.trim()).filter(Boolean)
      const res = await grupetaService.setMemberEmails(emails)
      setPack(res.pack)
      const pending = res.pendingSignup?.length
        ? ` Pendientes de registrarse: ${res.pendingSignup.join(', ')}.`
        : ''
      const granted = res.grantedNow?.length
        ? ` Premium ya activo para: ${res.grantedNow.join(', ')}.`
        : ''
      setMessage(`Plazas guardadas.${granted}${pending}`)
      await syncServerPlan().catch(() => null)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudieron guardar las plazas.')
    } finally {
      setSeatsBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-24">
      <p className="label-caps text-[var(--color-trail)]">Premium</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">
        PedalMap Premium
      </h1>
      <p className="mt-3 max-w-xl text-[var(--color-stone)] leading-relaxed">
        Free ya deja probar: 1 GPX a la semana y 1 Objetivo al mes. Premium quita los topes.
        El anual incluye {ANNUAL_TRIAL_DAYS} días de prueba.
      </p>
      {!signedIn ? (
        <SignupCta
          className="mt-5 max-w-xl"
          source="premium"
          action="empezar con el plan gratuito o pasarte a Premium"
          returnPath="/premium"
        />
      ) : null}

      {isPremium && (
        <p className="mt-4 text-sm font-medium text-[var(--color-forest)]">
          Tu cuenta es Premium{profile?.email ? ` (${profile.email})` : ''}.
        </p>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-[1.75rem] bg-[color-mix(in_oklab,var(--color-mist)_55%,white)] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-stone)]">
            Free
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[var(--color-forest)]/90">
            <li>Hasta 5 rutas guardadas</li>
            <li>15 creaciones / mes</li>
            <li>1 GPX / semana · 1 Objetivo / mes</li>
            <li>2 filtros a la vez</li>
            <li>1 ruta con aviso de viento</li>
          </ul>
        </div>

        <div className="rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
            Premium individual
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/85">
            <li>Rutas y guardados ilimitados</li>
            <li>GPX ilimitado a Garmin / Wahoo / apps</li>
            <li>Objetivo ilimitado</li>
            <li>Filtros sin techo</li>
            <li>Avisos de viento en todas tus rutas</li>
            <li>
              <Link to="/fuel" className="underline decoration-white/30 underline-offset-2 hover:decoration-white">
                Fuel incluido
              </Link>
              : plan de comida y bebida para cada salida
            </li>
          </ul>
          {purchasesEnabled ? (
            <>
          <p className="mt-5 text-sm text-white/65">
            {ANNUAL_TRIAL_DAYS} días gratis con el anual · luego 39,99 €/año{' '}
            <span
              className="ml-1 inline-block rounded-full bg-[var(--color-signal)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-panel)]"
              data-testid="solo-annual-savings"
            >
              Ahorra {SOLO_ANNUAL_SAVINGS} %
            </span>
          </p>
          <p className="mt-1 text-xs text-white/45">o 4,99 €/mes sin prueba</p>
          <div className="mt-4 space-y-2">
            <Button
              className="w-full"
              disabled={busy || !canBuySolo}
              onClick={() => void startCheckout('year', 'solo')}
            >
              Probar {ANNUAL_TRIAL_DAYS} días · Anual
            </Button>
            <Button
              variant="ghost"
              className="w-full !border-white/30 !text-white"
              disabled={busy || !canBuySolo}
              onClick={() => void startCheckout('month', 'solo')}
            >
              Mensual 4,99 €
            </Button>
            {isPremium && (
              <Button
                variant="ghost"
                className="w-full !border-white/30 !text-white"
                disabled={busy}
                onClick={() => void openPortal()}
              >
                Gestionar suscripción
              </Button>
            )}
          </div>
            </>
          ) : isPlayBillingAvailable() ? (
            <PlayPremiumPurchase signedIn={signedIn} isPremium={isPremium} onMessage={setMessage} />
          ) : (
            <p className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85" data-testid="native-purchase-notice">
              {IN_APP_PURCHASE_UNAVAILABLE}
            </p>
          )}
        </div>
      </div>

      {(message || syncingPlan) && (
        <p className="mt-6 rounded-2xl bg-[var(--color-mist)] px-4 py-3 text-sm text-[var(--color-forest)]">
          {syncingPlan && !message?.includes('activo') && !message?.includes('Prueba') && !message?.includes('Pack')
            ? 'Activando Premium…'
            : message}
        </p>
      )}

      <section
        id="grupeta"
        className={`mt-10 rounded-[1.75rem] bg-[var(--color-panel)] p-6 text-white ${
          wantsGrupeta ? 'ring-2 ring-[var(--color-signal)]' : ''
        }`}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
          Pack Grupeta
        </p>
        <ul className="mt-4 space-y-2 text-sm text-white/85">
          <li>{GRUPETA_SEAT_LIMIT} plazas Premium (tú + {GRUPETA_MEMBER_SEATS})</li>
          <li>Asignas los emails después del pago</li>
          <li>Mismas ventajas: GPX, Objetivo, filtros, viento</li>
          <li>Fuel incluido para las {GRUPETA_SEAT_LIMIT} plazas</li>
          <li>¿Tienes un código promocional? Lo introduces en el pago</li>
          <li>Hecho en España</li>
        </ul>
        {purchasesEnabled ? (
          <>
        <p className="mt-5 text-sm text-white/65">
          {ANNUAL_TRIAL_DAYS} días gratis con el anual · luego {GRUPETA_PRICE_YEAR} €/año{' '}
          <span
            className="ml-1 inline-block rounded-full bg-[var(--color-signal)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-panel)]"
            data-testid="grupeta-annual-savings"
          >
            Ahorra {GRUPETA_ANNUAL_SAVINGS} %
          </span>
        </p>
        <p className="mt-1 text-xs text-white/45">
          o {GRUPETA_PRICE_MONTH} €/mes sin prueba
        </p>
          </>
        ) : null}

        {!isPackOwner && !isPackMember ? (
          !purchasesEnabled ? (
            isPlayBillingAvailable() ? (
              <PlayPremiumPurchase
                signedIn={signedIn}
                isPremium={isPremium}
                onMessage={setMessage}
                productId={PLAY_GRUPETA_PRODUCT_ID}
                label="Pack"
                onActivated={() => void grupetaService.getPack().then((r) => setPack(r.pack)).catch(() => null)}
              />
            ) : (
              <p className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">El Pack Grupeta no está disponible en la app.</p>
            )
          ) : (
          <div className="mt-4 space-y-2">
            <Button
              className="w-full"
              disabled={busy || !canBuyPack}
              onClick={() => void startCheckout('year', 'grupeta')}
            >
              Probar {ANNUAL_TRIAL_DAYS} días · Pack anual
            </Button>
            <Button
              variant="ghost"
              className="w-full !border-white/30 !text-white"
              disabled={busy || !canBuyPack}
              onClick={() => void startCheckout('month', 'grupeta')}
            >
              Pack mensual {GRUPETA_PRICE_MONTH} €
            </Button>
            {isPremium ? (
              <p className="text-xs text-white/55">
                Ya tienes Premium. Cancela o gestiona en el portal si quieres pasar al Pack.
              </p>
            ) : null}
          </div>
          )
        ) : isPackMember ? (
          <div className="mt-5 space-y-2">
            <p className="text-sm text-white/85">
              Formas parte de un Pack Grupeta activo. Disfrutas Premium gracias a tu grupeta.
            </p>
            {purchasesEnabled ? (
            <Button
                type="button"
                variant="ghost"
                className="w-full !border-white/30 !text-white"
                disabled={busy}
                onClick={() => void openPortal()}
              >
                Portal de facturación
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <p className="text-sm font-semibold text-[var(--color-signal)]">
              Pack activo ({pack?.status}
              {pack?.interval ? ` · ${pack.interval === 'year' ? 'anual' : 'mensual'}` : ''}).
              Asigna hasta {GRUPETA_MEMBER_SEATS} emails:
            </p>
            {seatDrafts.map((value, idx) => (
              <label key={idx} className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">
                  Compañero {idx + 1}
                </span>
                <input
                  type="email"
                  value={value}
                  onChange={(e) => {
                    const next = [...seatDrafts]
                    next[idx] = e.target.value
                    setSeatDrafts(next)
                  }}
                  placeholder="email@ejemplo.com"
                  className="min-h-11 w-full rounded-xl border-0 bg-white/10 px-3 text-sm text-white ring-1 ring-white/20 outline-none placeholder:text-white/40 focus:ring-2 focus:ring-[var(--color-signal)]"
                />
              </label>
            ))}
            <p className="text-xs text-white/50">
              Tu email ({profile?.email || 'cuenta'}) ya ocupa 1 plaza.
            </p>
            <div className="space-y-2">
              <Button
                type="button"
                className="w-full"
                disabled={seatsBusy}
                onClick={() => void saveSeats()}
              >
                {seatsBusy ? 'Guardando…' : 'Guardar plazas'}
              </Button>
              {purchasesEnabled ? (
              <Button
                  type="button"
                  variant="ghost"
                  className="w-full !border-white/30 !text-white"
                  disabled={busy}
                  onClick={() => void openPortal()}
                >
                  Portal de facturación
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </section>

      <GiftRedeemCard
        className="mt-10"
        signedIn={signedIn}
        initialCode={giftCodeParam}
        onRedeemed={(until) => {
          setMessage(`Tarjeta regalo canjeada: Premium activo hasta el ${formatPremiumUntil(until)}.`)
        }}
      />
      {purchasesEnabled || isPlayBillingAvailable() ? (
      <p className="mt-4 text-sm text-[var(--color-stone)]">
        ¿Buscas un regalo para alguien que sale en bici?{' '}
        <Link to="/regalo" className="font-semibold text-[var(--color-forest)] underline">
          Regala un año de Premium por 39,99 €
        </Link>
        .
      </p>
      ) : null}

      <Link to="/route-planner" className="mt-8 inline-block">
        <Button variant="ghost">Volver a crear ruta</Button>
      </Link>
    </main>
  )
}
