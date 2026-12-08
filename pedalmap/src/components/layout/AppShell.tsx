import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { CookieBanner } from '@/components/legal/CookieBanner'
import { BRAND_EMAILS } from '@/lib/brandEmails'
import { isNativeApp } from '@/lib/platform'
import { NativeTabBar } from '@/components/native/NativeTabBar'
import { AndroidBetaBanner } from '@/components/native/AndroidBetaBanner'

const navClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'rounded-lg px-3 py-2 text-sm font-medium transition',
    isActive
      ? 'bg-[var(--color-forest)] text-white'
      : 'text-[var(--color-forest)] hover:bg-[var(--color-fog)]',
  )

export function AppShell() {
  const { user, profile, logout } = useAuth()
  const { pathname } = useLocation()
  const isPlanner = pathname.startsWith('/route-planner')
  // Exact /ruta only — do not match SEO /rutas-*
  const isReadyRoute = pathname === '/ruta'
  const isNav = pathname.startsWith('/navegacion')
  const hideTabbar = isPlanner || isReadyRoute || isNav
  const wash = !isPlanner && !isReadyRoute && !isNav
  const native = isNativeApp()

  return (
    <div className={clsx('min-h-dvh', wash && 'page-wash')}>
      <header className="sticky top-0 z-40 h-[var(--header-h)] border-b border-[var(--color-fog)]/80 bg-[color-mix(in_oklab,var(--color-mist)_88%,white)]/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 md:gap-4 md:px-6">
          <Link
            to="/"
            className="font-display text-lg font-extrabold tracking-tight text-[var(--color-forest)] md:text-xl"
          >
            Pedal<span className="text-[var(--color-trail)]">Map</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
            <NavLink to="/route-planner" className={navClass}>
              Crear ruta
            </NavLink>
            <NavLink to="/explorar" className={navClass}>
              Explorar
            </NavLink>
            <NavLink to="/my-routes" className={navClass}>
              Mis rutas
            </NavLink>
            <NavLink to="/actividades" className={navClass}>
              Rodadas
            </NavLink>
            <NavLink to="/premium" className={navClass}>
              Premium
            </NavLink>
            <a
              href="https://fuel.pedalmap.es/"
              target="_blank"
              rel="noopener noreferrer"
              className={navClass({ isActive: false })}
            >
              Nutrición
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            {native ? (
              user && !user.isAnonymous ? null : (
                <Link to="/login">
                  <Button variant="secondary" size="sm" className="!min-h-10">
                    Entrar
                  </Button>
                </Link>
              )
            ) : user && !user.isAnonymous ? (
              <>
                <Link
                  to="/perfil"
                  className="hidden max-w-[9rem] truncate text-sm font-medium text-[var(--color-forest)] sm:inline"
                >
                  {profile?.displayName || 'Perfil'}
                </Link>
                <Button variant="ghost" size="sm" className="!min-h-10" onClick={() => void logout()}>
                  Cerrar sesión
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button variant="secondary" size="sm" className="!min-h-10">
                  Entrar
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <AndroidBetaBanner />
      <Outlet />

      {native && !isPlanner && !isNav && !isReadyRoute ? (
        <footer className="px-4 pb-[calc(var(--native-tabbar-h)+1rem)] pt-6 text-xs text-[var(--color-stone)]">
          <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2" aria-label="Legal">
            <Link to="/privacidad">Privacidad</Link>
            <Link to="/terminos">Términos</Link>
            <Link to="/eliminar-cuenta">Eliminar cuenta</Link>
            <button type="button" onClick={() => window.dispatchEvent(new Event('pedalmap:open-cookie-settings'))}>
              Privacidad de analítica
            </button>
            <a href={`mailto:${BRAND_EMAILS.hello}`}>Contacto</a>
          </nav>
        </footer>
      ) : null}

      {!native && !isPlanner && !isNav && !isReadyRoute && (
        <footer className="border-t border-[var(--color-fog)] bg-[color-mix(in_oklab,var(--color-mist)_70%,white)] px-4 py-8 pb-24 md:pb-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-[var(--color-stone)] md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-lg font-bold text-[var(--color-forest)]">
                Pedal<span className="text-[var(--color-trail)]">Map</span>
              </p>
              <p className="mt-0.5 text-xs">Planifica con el suelo y el viento a tu favor.</p>
            </div>
            <nav className="flex flex-wrap gap-4" aria-label="Pie de página">
              <Link className="hover:text-[var(--color-forest)]" to="/que-es-pedalmap">
                Qué es
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/explorar">
                Explorar
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/blog">
                Blog
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/crear-ruta-bicicleta">
                Crear ruta
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/crear-ruta-gpx">
                GPX
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/planificador-rutas-bici">
                Planificador
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/planificador-rutas-gravel">
                Gravel
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/calcular-desnivel-ruta-bici">
                Desnivel
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/ruta-circular-bicicleta">
                Circular
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/alternativa-komoot">
                vs Komoot
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/rutas-bicicleta-madrid">
                Madrid
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/rutas-bicicleta-barcelona">
                Barcelona
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/premium">
                Premium
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/privacidad">
                Privacidad
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/cookies">
                Cookies
              </Link>
              <button
                type="button"
                className="text-left hover:text-[var(--color-forest)]"
                onClick={() => window.dispatchEvent(new Event('pedalmap:open-cookie-settings'))}
              >
                Ajustes de cookies
              </button>
              <Link className="hover:text-[var(--color-forest)]" to="/terminos">
                Términos
              </Link>
              <a
                className="hover:text-[var(--color-forest)]"
                href={`mailto:${BRAND_EMAILS.hello}`}
              >
                Contacto
              </a>
            </nav>
          </div>
        </footer>
      )}

      <CookieBanner showFloatingSettings={hideTabbar} />

      {native && !hideTabbar ? <NativeTabBar /> : null}

      {!native && !hideTabbar && (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid h-[var(--tabbar-h)] grid-cols-7 border-t border-[var(--color-fog)] bg-white/95 px-0.5 safe-pb md:hidden"
          aria-label="Móvil"
        >
          {[
            { to: '/', label: 'Inicio', external: false },
            { to: '/route-planner', label: 'Crear', external: false },
            { to: '/explorar', label: 'Explorar', external: false },
            { to: '/my-routes', label: 'Mis rutas', external: false },
            { to: '/actividades', label: 'Rodadas', external: false },
            { to: 'https://fuel.pedalmap.es/', label: 'Nutrición', external: true },
            { to: '/perfil', label: 'Perfil', external: false },
          ].map((item) => {
            const { to, label, external } = item
            if (external) {
              return (
                <a
                  key={to}
                  href={to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-center rounded-lg px-0.5 text-center text-[10px] font-semibold leading-tight sm:text-[11px] text-[var(--color-stone)]"
                >
                  {label}
                </a>
              )
            }
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  clsx(
                    'flex min-h-11 items-center justify-center rounded-lg px-0.5 text-center text-[10px] font-semibold leading-tight sm:text-[11px]',
                    isActive
                      ? 'bg-[var(--color-signal)] text-[var(--color-ink)]'
                      : 'text-[var(--color-stone)]',
                  )
                }
              >
                {label}
              </NavLink>
            )
          })}
        </nav>
      )}
    </div>
  )
}
