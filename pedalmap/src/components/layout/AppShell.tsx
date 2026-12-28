import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { CookieBanner } from '@/components/legal/CookieBanner'
import { BRAND_EMAILS } from '@/lib/brandEmails'
import { TELEGRAM_CHANNEL_URL } from '@/lib/socialLinks'
import { isNativeApp } from '@/lib/platform'
import { NativeTabBar } from '@/components/native/NativeTabBar'
import { AndroidBetaBanner } from '@/components/native/AndroidBetaBanner'
import { LanguageSelect } from '@/components/ui/LanguageSelect'
import { useT } from '@/i18n/i18n'

const navClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'rounded-lg px-3 py-2 text-sm font-medium transition',
    isActive
      ? 'bg-[var(--color-forest)] text-white'
      : 'text-[var(--color-forest)] hover:bg-[var(--color-fog)]',
  )


/** Enlaces rastreables a guías, comparativas y páginas por idioma (ayudan a que Google las descubra e indexe). */
const FOOTER_GUIDE_LINKS: ReadonlyArray<readonly [string, string]> = [
  ['/alternativa-bikemap', 'Alternativa a Bikemap'],
  ['/alternativa-ride-with-gps', 'Alternativa a Ride with GPS'],
  ['/alternativa-strava-planificar', 'Planificar rutas: alternativa a Strava'],
  ['/exportar-gpx-garmin', 'Exportar GPX a Garmin'],
  ['/pasar-ruta-wahoo', 'Pasar una ruta a Wahoo'],
  ['/planificador-rutas-mtb', 'Planificador de rutas MTB'],
  ['/android-beta', 'App Android (beta)'],
  ['/en/cycling-route-planner', 'Cycling route planner'],
  ['/en/cycling-routes-andorra-pyrenees', 'Cycling routes: Andorra & Pyrenees'],
  ['/en/cycling-routes-portugal', 'Cycling routes in Portugal'],
  ['/fr/planificateur-itineraire-velo', 'Planificateur d\u2019itinéraire vélo'],
  ['/fr/mont-ventoux-velo', 'Mont Ventoux à vélo'],
  ['/pt/planeador-rotas-bicicleta', 'Planeador de rotas de bicicleta'],
  ['/pt/rotas-bicicleta-lisboa', 'Rotas de bicicleta em Lisboa'],
  ['/ca/rutes-bicicleta-andorra', 'Rutes en bicicleta a Andorra'],
]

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
  const { t } = useT()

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
          <nav className="hidden items-center gap-1 md:flex" aria-label={t('nav.main')}>
            <NavLink to="/route-planner" className={navClass}>
              {t('nav.createRoute')}
            </NavLink>
            <NavLink to="/explorar" className={navClass}>
              {t('nav.explore')}
            </NavLink>
            <NavLink to="/my-routes" className={navClass}>
              {t('nav.myRoutes')}
            </NavLink>
            <NavLink to="/actividades" className={navClass}>
              {t('nav.rides')}
            </NavLink>
            <NavLink to="/premium" className={navClass}>
              {t('nav.premium')}
            </NavLink>
            <a
              href="https://fuel.pedalmap.es/"
              target="_blank"
              rel="noopener noreferrer"
              className={navClass({ isActive: false })}
            >
              {t('nav.nutrition')}
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            {native ? (
              user && !user.isAnonymous ? null : (
                <Link to="/login">
                  <Button variant="secondary" size="sm" className="!min-h-10">
                    {t('auth.signIn')}
                  </Button>
                </Link>
              )
            ) : user && !user.isAnonymous ? (
              <>
                <Link
                  to="/perfil"
                  className="hidden max-w-[9rem] truncate text-sm font-medium text-[var(--color-forest)] sm:inline"
                >
                  {profile?.displayName || t('nav.profile')}
                </Link>
                <Button variant="ghost" size="sm" className="!min-h-10" onClick={() => void logout()}>
                  {t('auth.signOut')}
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button variant="secondary" size="sm" className="!min-h-10">
                  {t('auth.signIn')}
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
          <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2" aria-label={t('footer.legal')}>
            <Link to="/privacidad">{t('footer.privacy')}</Link>
            <Link to="/terminos">{t('footer.terms')}</Link>
            <Link to="/eliminar-cuenta">{t('footer.deleteAccount')}</Link>
            <button type="button" onClick={() => window.dispatchEvent(new Event('pedalmap:open-cookie-settings'))}>
              {t('footer.analyticsPrivacy')}
            </button>
            <a href={`mailto:${BRAND_EMAILS.hello}`}>{t('footer.contact')}</a>
            <a href={TELEGRAM_CHANNEL_URL} target="_blank" rel="noreferrer">
              Telegram
            </a>
          </nav>
          <div className="mt-4 flex justify-center">
            <LanguageSelect />
          </div>
        </footer>
      ) : null}

      {!native && !isPlanner && !isNav && !isReadyRoute && (
        <footer className="border-t border-[var(--color-fog)] bg-[color-mix(in_oklab,var(--color-mist)_70%,white)] px-4 py-8 pb-24 md:pb-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-[var(--color-stone)] md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-lg font-bold text-[var(--color-forest)]">
                Pedal<span className="text-[var(--color-trail)]">Map</span>
              </p>
              <p className="mt-0.5 text-xs">{t('footer.tagline')}</p>
              <LanguageSelect className="mt-3 inline-block" />
            </div>
            <nav className="flex flex-wrap gap-4" aria-label={t('footer.nav')}>
              <Link className="hover:text-[var(--color-forest)]" to="/que-es-pedalmap">
                {t('footer.whatIs')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/explorar">
                {t('nav.explore')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/blog">
                {t('footer.blog')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/crear-ruta-bicicleta">
                {t('footer.createRoute')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/crear-ruta-gpx">
                {t('footer.gpx')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/planificador-rutas-bici">
                {t('footer.planner')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/planificador-rutas-gravel">
                {t('footer.gravel')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/calcular-desnivel-ruta-bici">
                {t('footer.elevation')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/ruta-circular-bicicleta">
                {t('footer.loop')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/alternativa-komoot">
                {t('footer.vsKomoot')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/avituallamiento">
                {t('footer.supply')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/puertos">
                {t('footer.climbs')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/rutas-bici">
                {t('footer.routeCollections')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/rutas-bicicleta-madrid">
                Madrid
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/rutas-bicicleta-barcelona">
                Barcelona
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/premium">
                {t('nav.premium')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/privacidad">
                {t('footer.privacy')}
              </Link>
              <Link className="hover:text-[var(--color-forest)]" to="/cookies">
                {t('footer.cookies')}
              </Link>
              <button
                type="button"
                className="text-left hover:text-[var(--color-forest)]"
                onClick={() => window.dispatchEvent(new Event('pedalmap:open-cookie-settings'))}
              >
                {t('footer.cookieSettings')}
              </button>
              <Link className="hover:text-[var(--color-forest)]" to="/terminos">
                {t('footer.terms')}
              </Link>
              <a
                className="hover:text-[var(--color-forest)]"
                href={`mailto:${BRAND_EMAILS.hello}`}
              >
                {t('footer.contact')}
              </a>
              <a className="hover:text-[var(--color-forest)]" href={TELEGRAM_CHANNEL_URL} target="_blank" rel="noreferrer">
                Telegram
              </a>
            </nav>
          </div>
          <nav
            className="mx-auto mt-6 flex max-w-7xl flex-wrap gap-x-4 gap-y-2 border-t border-[var(--color-fog)] pt-4 text-xs text-[var(--color-stone)]"
            aria-label="Guides"
          >
            {FOOTER_GUIDE_LINKS.map(([to, label]) => (
              <Link key={to} className="hover:text-[var(--color-forest)]" to={to}>
                {label}
              </Link>
            ))}
          </nav>
        </footer>
      )}

      <CookieBanner showFloatingSettings={hideTabbar} />

      {native && !hideTabbar ? <NativeTabBar /> : null}

      {!native && !hideTabbar && (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid h-[var(--tabbar-h)] grid-cols-7 border-t border-[var(--color-fog)] bg-white/95 px-0.5 safe-pb md:hidden"
          aria-label={t('nav.mobile')}
        >
          {[
            { to: '/', label: t('nav.home'), external: false },
            { to: '/route-planner', label: t('nav.create'), external: false },
            { to: '/explorar', label: t('nav.explore'), external: false },
            { to: '/my-routes', label: t('nav.myRoutes'), external: false },
            { to: '/actividades', label: t('nav.rides'), external: false },
            { to: 'https://fuel.pedalmap.es/', label: t('nav.nutrition'), external: true },
            { to: '/perfil', label: t('nav.profile'), external: false },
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
