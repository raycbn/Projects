import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { syncServerPlan } from '@/lib/planSync'
import {
  describeOffer,
  PLAY_PRODUCT_ID,
  loadPlayOffers,
  pickOffers,
  PLAY_MANAGE_SUBSCRIPTION_URL,
  purchasePremium,
  restorePlayPurchases,
  type PlayOffer,
} from '@/services/PlayBillingService'

/** ISO 8601 (P7D, P1W, P1M…) → texto. */
function trialLabel(period: string): string {
  const m = /^P(\d+)([DWMY])$/.exec(period)
  if (!m) return 'Prueba gratis'
  const n = Number(m[1])
  const unit = { D: n === 1 ? 'día' : 'días', W: n === 1 ? 'semana' : 'semanas', M: n === 1 ? 'mes' : 'meses', Y: n === 1 ? 'año' : 'años' }[m[2] as 'D']
  return `${n} ${unit} gratis`
}

type Props = {
  signedIn: boolean
  isPremium: boolean
  onMessage: (m: string) => void
  /** pedalmap_premium (individual) o pedalmap_grupeta (pack de 4). */
  productId?: string
  /** Texto del plan en los botones, p. ej. «Pack». */
  label?: string
  /** Tras activar (p. ej. recargar el pack Grupeta). */
  onActivated?: () => void
}

/** Compra de Premium con Google Play (solo en la app de Android). */
export function PlayPremiumPurchase({
  signedIn,
  isPremium,
  onMessage,
  productId = PLAY_PRODUCT_ID,
  label = '',
  onActivated,
}: Props) {
  const [offers, setOffers] = useState<Partial<Record<'month' | 'year', PlayOffer>> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadPlayOffers(productId)
      .then((list) => !cancelled && setOffers(pickOffers(list)))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Google Play no está disponible.'))
    return () => {
      cancelled = true
    }
  }, [productId])

  async function buy(offer: PlayOffer) {
    setBusy(true)
    try {
      const r = await purchasePremium(offer)
      await syncServerPlan().catch(() => null)
      onActivated?.()
      onMessage(r.plan === 'premium' ? '¡Premium activado! Gracias por apoyar PedalMap.' : 'Pago recibido; Premium se activará en unos minutos.')
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'El pago no se completó.'
      if (!/cancelad/i.test(msg)) onMessage(msg)
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    setBusy(true)
    try {
      const r = await restorePlayPurchases()
      await syncServerPlan().catch(() => null)
      onMessage(r.premium ? 'Suscripción restaurada: Premium activo.' : 'No hay suscripciones activas de Google Play en esta cuenta.')
    } catch (e) {
      onMessage(e instanceof Error ? e.message : 'No se pudieron restaurar las compras.')
    } finally {
      setBusy(false)
    }
  }

  if (isPremium) {
    return (
      <div className="mt-5 space-y-2">
        <a
          href={PLAY_MANAGE_SUBSCRIPTION_URL}
          className="flex min-h-11 w-full items-center justify-center rounded-xl border border-white/30 text-sm font-semibold text-white"
        >
          Gestionar suscripción en Google Play
        </a>
      </div>
    )
  }

  if (error) {
    return <p className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">{error}</p>
  }

  if (!offers) {
    return <p className="mt-5 text-sm text-white/65" role="status">Cargando precios de Google Play…</p>
  }

  const year = offers.year
  const month = offers.month
  const y = year ? describeOffer(year) : null
  const mo = month ? describeOffer(month) : null

  return (
    <div className="mt-5 space-y-2" data-testid="play-purchase">
      {y ? (
        <p className="text-sm text-white/65">
          {y.trialPeriod ? `${trialLabel(y.trialPeriod)} · luego ` : ''}
          {y.price}/año
        </p>
      ) : null}
      {mo ? <p className="text-xs text-white/45">o {mo.price}/mes</p> : null}
      {year ? (
        <Button className="w-full" disabled={busy || !signedIn} onClick={() => void buy(year)}>
          {y?.trialPeriod ? `Probar ${trialLabel(y.trialPeriod)} · ${label ? `${label} anual` : 'Anual'}` : `${label ? `${label} anual` : 'Anual'} ${y?.price}`}
        </Button>
      ) : null}
      {month ? (
        <Button
          variant="ghost"
          className="w-full !border-white/30 !text-white"
          disabled={busy || !signedIn}
          onClick={() => void buy(month)}
        >
          {label ? `${label} mensual` : 'Mensual'} {mo?.price}
        </Button>
      ) : null}
      {!signedIn ? <p className="text-xs text-white/55">Crea una cuenta gratis para suscribirte.</p> : null}
      <button type="button" className="w-full py-2 text-xs text-white/60 underline" disabled={busy} onClick={() => void restore()}>
        Restaurar compras
      </button>
      <p className="text-[11px] leading-snug text-white/45">
        El pago se hace con tu cuenta de Google Play. La suscripción se renueva sola hasta que la
        canceles en Play Store.
      </p>
    </div>
  )
}
