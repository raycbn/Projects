import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { track } from '@/lib/analytics'
import { ANDROID_BETA, isAndroidBetaOpen, isAndroidWebBrowser } from '@/lib/androidBeta'
import { isNativeApp } from '@/lib/platform'

const DISMISS_KEY = 'pm_android_beta_banner_dismissed'

function dismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/** Aviso en la web, solo en móviles Android, para captar probadores de la app. */
export function AndroidBetaBanner() {
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(dismissed)
  if (hidden || isNativeApp() || !isAndroidBetaOpen() || !isAndroidWebBrowser()) return null
  if (pathname === ANDROID_BETA.pagePath) return null

  return (
    <div className="border-b border-[var(--color-fog)] bg-[var(--color-forest)] px-4 py-2.5 text-sm text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <p className="min-w-0 flex-1">
          <strong>¿Tienes Android?</strong> Prueba nuestra app y llévate {ANDROID_BETA.rewardMonths} meses de Premium gratis.
        </p>
        <Link
          to={ANDROID_BETA.pagePath}
          onClick={() => track('android_beta_banner', { action: 'open' })}
          className="shrink-0 rounded-lg bg-[var(--color-signal)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)]"
        >
          Quiero probarla
        </Link>
        <button
          type="button"
          aria-label="Cerrar aviso"
          className="shrink-0 px-1 text-lg leading-none text-white/80"
          onClick={() => {
            try {
              localStorage.setItem(DISMISS_KEY, '1')
            } catch {
              // Sin almacenamiento, se oculta solo en esta visita.
            }
            track('android_beta_banner', { action: 'dismiss' })
            setHidden(true)
          }}
        >
          ×
        </button>
      </div>
    </div>
  )
}
