import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getConsent, setConsent, type ConsentValue } from '@/lib/consent'
import { isNativeApp } from '@/lib/platform'

type CookieBannerProps = {
  /** Show a compact, persistent settings entry on full-screen app routes without a footer. */
  showFloatingSettings?: boolean
}

export function CookieBanner({ showFloatingSettings = false }: CookieBannerProps) {
  const [bannerOpen, setBannerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false)
  const { pathname } = useLocation()
  const onPlanner = pathname.startsWith('/route-planner')
  const onNav = pathname.startsWith('/navegacion')
  const onReadyRoute = pathname === '/ruta'
  const hideTabbar = onPlanner || onNav || onReadyRoute

  useEffect(() => {
    const saved = getConsent()
    setAnalyticsAllowed(saved === 'accepted')

    const openSettings = () => {
      setAnalyticsAllowed(getConsent() === 'accepted')
      setBannerOpen(false)
      setSettingsOpen(true)
    }
    window.addEventListener('pedalmap:open-cookie-settings', openSettings)

    let timer: number | undefined
    if (saved === null) {
      if (onPlanner) {
        timer = window.setTimeout(() => setBannerOpen(true), 1800)
      } else {
        setBannerOpen(true)
      }
    }

    return () => {
      window.removeEventListener('pedalmap:open-cookie-settings', openSettings)
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [onPlanner])

  function save(value: ConsentValue) {
    setConsent(value)
    setAnalyticsAllowed(value === 'accepted')
    setBannerOpen(false)
    setSettingsOpen(false)
  }

  const bottomClass = hideTabbar
    ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] md:bottom-4'
    : isNativeApp()
      ? 'bottom-[calc(var(--native-tabbar-h)+0.5rem)]'
      : 'bottom-[calc(var(--tabbar-h)+0.5rem)] md:bottom-4'

  return (
    <>
      {showFloatingSettings && !bannerOpen && !settingsOpen ? (
        <button
          type="button"
          onClick={() => {
            setAnalyticsAllowed(getConsent() === 'accepted')
            setSettingsOpen(true)
          }}
          className="fixed right-3 top-[calc(var(--header-h)+0.5rem)] z-[65] rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-[var(--color-stone)] shadow ring-1 ring-black/10 backdrop-blur"
          aria-label="Abrir preferencias de cookies"
        >
          Cookies
        </button>
      ) : null}

      {bannerOpen ? (
        <div
          className={`fixed inset-x-0 z-[70] mx-auto max-w-lg px-3 ${bottomClass}`}
          role="dialog"
          aria-modal="false"
          aria-label="Consentimiento de cookies"
        >
          <div className="rounded-2xl bg-[var(--color-panel)] p-4 text-sm text-white shadow-2xl ring-1 ring-white/15">
            <p className="font-semibold">Cookies y analítica</p>
            <p className="mt-1 text-white/80">
              Usamos almacenamiento técnico para el funcionamiento de PedalMap. La analítica es opcional
              y solo se activa si la autorizas. Más información en{' '}
              <Link className="underline" to="/cookies">cookies</Link> y{' '}
              <Link className="underline" to="/privacidad">privacidad</Link>.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => save('accepted')} className="min-h-11 rounded-xl bg-white px-4 py-2 font-semibold text-[var(--color-ink)]">
                Aceptar analítica
              </button>
              <button type="button" onClick={() => save('rejected')} className="min-h-11 rounded-xl border border-white/30 px-4 py-2 font-semibold text-white">
                Rechazar opcionales
              </button>
              <button type="button" onClick={() => { setAnalyticsAllowed(false); setSettingsOpen(true); setBannerOpen(false) }} className="min-h-11 rounded-xl px-3 py-2 font-semibold text-white underline">
                Personalizar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <div
          className={`fixed inset-x-0 z-[75] mx-auto max-w-lg px-3 ${bottomClass}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
        >
          <div className="rounded-2xl bg-[var(--color-panel)] p-4 text-sm text-white shadow-2xl ring-1 ring-white/15">
            <div className="flex items-start justify-between gap-3">
              <h2 id="cookie-preferences-title" className="font-semibold">Preferencias de cookies</h2>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false)
                  if (getConsent() === null) setBannerOpen(true)
                }}
                className="min-h-9 rounded-lg px-2 text-white/80 underline"
              >
                Cerrar
              </button>
            </div>
            <div className="mt-3 rounded-xl bg-white/10 p-3">
              <p className="font-semibold">Almacenamiento técnico</p>
              <p className="mt-1 text-xs text-white/75">
                Necesario para la sesión y las funciones esenciales. Siempre activo.
              </p>
            </div>
            <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-white/10 p-3">
              <input
                type="checkbox"
                checked={analyticsAllowed}
                onChange={(event) => setAnalyticsAllowed(event.currentTarget.checked)}
                className="h-5 w-5 accent-white"
              />
              <span>
                <span className="block font-semibold">Analítica opcional</span>
                <span className="block text-xs text-white/75">
                  Permite medir el uso del sitio para mejorar el servicio. Puedes revocarla cuando quieras.
                </span>
              </span>
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => save(analyticsAllowed ? 'accepted' : 'rejected')} className="min-h-11 rounded-xl bg-white px-4 py-2 font-semibold text-[var(--color-ink)]">
                Guardar preferencias
              </button>
              <button type="button" onClick={() => save('rejected')} className="min-h-11 rounded-xl border border-white/30 px-4 py-2 font-semibold text-white">
                Rechazar opcionales
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
