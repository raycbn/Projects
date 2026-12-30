import { lazy, Suspense, useEffect, useRef } from 'react'
import { isRepeatableDeepLink, resolveDeepLink } from '@/lib/deepLinks'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { App as CapacitorApp } from '@capacitor/app'
import { parseGpx, importedGpxToDraft } from '@/lib/gpx'
import { usePlanner } from '@/app/PlannerContext'

/**
 * Fuel is embedded lazily so it never enters PedalMap's initial bundle.
 * `@fuel` resolves (via Vite alias) to the pinned fuel/src submodule — Fuel is consumed as
 * source, not copied. `react` and `react-router-dom` are hoisted from the host,
 * so there is no duplicate dependency. The `/fuel/*` route mounts
 * `<FuelEmbed />`, which passes the host `AuthProvider` session through
 * `useHostFuelAuth()` instead of booting a second Firebase Auth instance.
 * Fuel still owns the embedded chunk's `FuelAuthProvider`-free rendering and its
 * own `fuel-embed.css`, kept isolated from the host.
 */
import { AuthProvider } from '@/app/AuthContext'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { FuelGate } from '@/components/auth/FuelGate'
import { PlannerGate } from '@/components/auth/PlannerGate'
import { PlannerProvider } from '@/app/PlannerContext'
import { AppShell } from '@/components/layout/AppShell'
import { NativeChrome } from '@/components/native/NativeChrome'
import { PlayBillingSync } from '@/components/native/PlayBillingSync'
import { AndroidBetaReward } from '@/components/native/AndroidBetaReward'
import { NativePushSync } from '@/components/native/NativePushSync'
import { NativeTabBar } from '@/components/native/NativeTabBar'
import { isNativeApp } from '@/lib/platform'
import { AnalyticsListener } from '@/components/AnalyticsListener'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage, RegisterPage, ForgotPasswordPage } from '@/pages/AuthPages'
import { PrivacyPage, CookiesPage, TermsPage, DeleteAccountInfoPage } from '@/pages/LegalPages'
import { SeoContentPage } from '@/pages/SeoContentPage'
import { seoPages } from '@/content/seoPages'

// Load application features only when their route is opened. This keeps the
// logged-out landing page and the initial app shell independent of the map,
// activities, social feed and Fuel modules.
const FuelEmbed = lazy(() => import('@/components/FuelEmbed').then((m) => ({ default: m.FuelEmbed })))
const RoutePlannerPage = lazy(() => import('@/pages/RoutePlannerPage').then((m) => ({ default: m.RoutePlannerPage })))
const PlannerDemoPage = lazy(() => import('@/pages/PlannerDemoPage').then((m) => ({ default: m.PlannerDemoPage })))
const ReadyRoutePage = lazy(() => import('@/pages/ReadyRoutePage').then((m) => ({ default: m.ReadyRoutePage })))
const MyRoutesPage = lazy(() => import('@/pages/MyRoutesPage').then((m) => ({ default: m.MyRoutesPage })))
const SorteoPage = lazy(() => import('@/pages/SorteoPage').then((m) => ({ default: m.SorteoPage })))
const AuthBridgePage = lazy(() => import('@/pages/AuthBridgePage').then((m) => ({ default: m.AuthBridgePage })))
const AndroidBetaPage = lazy(() => import('@/pages/AndroidBetaPage').then((m) => ({ default: m.AndroidBetaPage })))
const SupplyIndexPage = lazy(() => import('@/pages/SupplyPages').then((m) => ({ default: m.SupplyIndexPage })))
const SupplyProvincePage = lazy(() => import('@/pages/SupplyPages').then((m) => ({ default: m.SupplyProvincePage })))
const ClimbIndexPage = lazy(() => import('@/pages/ClimbPages').then((m) => ({ default: m.ClimbIndexPage })))
const ClimbPage = lazy(() => import('@/pages/ClimbPages').then((m) => ({ default: m.ClimbPage })))
const RouteCollectionsIndexPage = lazy(() =>
  import('@/pages/RouteCollectionPages').then((m) => ({ default: m.RouteCollectionsIndexPage })),
)
const RouteCollectionPage = lazy(() =>
  import('@/pages/RouteCollectionPages').then((m) => ({ default: m.RouteCollectionPage })),
)
const RegaloPage = lazy(() => import('@/pages/RegaloPage').then((m) => ({ default: m.RegaloPage })))
const PremiumPage = lazy(() => import('@/pages/PremiumPage').then((m) => ({ default: m.PremiumPage })))
const SharedRoutePage = lazy(() => import('@/pages/SharedRoutePage').then((m) => ({ default: m.SharedRoutePage })))
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const PublicCyclistPage = lazy(() => import('@/pages/PublicCyclistPage').then((m) => ({ default: m.PublicCyclistPage })))
const ExplorePage = lazy(() => import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage })))
const ActivityPage = lazy(() => import('@/pages/ActivityPage').then((m) => ({ default: m.ActivityPage })))
const MyActivitiesPage = lazy(() => import('@/pages/MyActivitiesPage').then((m) => ({ default: m.MyActivitiesPage })))
const ActivityDetailPage = lazy(() => import('@/pages/ActivityDetailPage').then((m) => ({ default: m.ActivityDetailPage })))
const ConnectGpsPage = lazy(() => import('@/pages/ConnectGpsPage').then((m) => ({ default: m.ConnectGpsPage })))
const NavigationPage = lazy(() => import('@/pages/NavigationPage').then((m) => ({ default: m.NavigationPage })))
const BlogIndexPage = lazy(() => import('@/pages/BlogIndexPage').then((m) => ({ default: m.BlogIndexPage })))
const BlogPostPage = lazy(() => import('@/pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage })))
const GpxImportPage = lazy(() => import('@/pages/GpxImportPage').then((m) => ({ default: m.GpxImportPage })))

// DEV-ONLY: the dev fixture is only ever wired up under `import.meta.env.DEV`
// (see the conditional route below). Guarding the lazy factory itself with DEV
// lets Vite dead-code-eliminate the dynamic `import()` in production, so the
// DevPresetPage chunk / devSeed content never ships in the production build.
const LazyDevPreset = import.meta.env.DEV
  ? lazy(() => import('@/pages/DevPresetPage'))
  : null

/**
 * Listens for `capacitor-deep-link` events dispatched from MainActivity's
 * `onNewIntent` (Android only) and turns them into React Router navigations
 * pushed onto the SPA history so Android Back returns to the previous page.
 * Web never emits this event, so this is a no-op in the browser.
 *
 * NEW: Also uses Capacitor App API (getLaunchUrl, appUrlOpen) for official
 * deep link handling including custom scheme (pedalmap://shortcut/...)
 * and verified App Links (https://pedalmap.es/route/..., /ciclista/..., /actividades/...,
 * /regalo, /premium). The URL → route mapping lives in `@/lib/deepLinks`.
 */
function DeepLinkHandler() {
  const navigate = useNavigate()
  const handledUrls = useRef(new Set<string>())
  const listenerRef = useRef<{ remove: () => void } | null>(null)

  useEffect(() => {
    let mounted = true

    const handleLaunchUrl = (url: string) => {
      if (!mounted) return
      if (!url) return

      // Deduplicate
      if (handledUrls.current.has(url) && !isRepeatableDeepLink(url)) {
        console.log('[deep-link] duplicate ignored=', url)
        return
      }

      const resolved = resolveDeepLink(url)
      const source = resolved?.source ?? 'unknown'
      const target = resolved?.target ?? null

      if (!target) {
        console.log('[deep-link] invalid or unsupported url=', url)
        return
      }

      handledUrls.current.add(url)
      console.log('[deep-link] handle url=', url)
      console.log('[deep-link] source=', source)
      console.log('[deep-link] navigate target=', target)
      navigate(target)
    }

    // 1. Register listener FIRST for warm start events
    const initListener = async () => {
      const listener = await CapacitorApp.addListener('appUrlOpen', ({ url }) => {
        console.log('[deep-link] appUrlOpen=', url)
        handleLaunchUrl(url)
      })
      listenerRef.current = listener

      // 2. Get launch URL for cold start
      const launch = await CapacitorApp.getLaunchUrl()
      console.log('[deep-link] getLaunchUrl=', launch?.url ?? null)
      if (launch?.url && mounted) {
        handleLaunchUrl(launch.url)
      }
    }

    initListener()

    return () => {
      mounted = false
      if (listenerRef.current) {
        listenerRef.current.remove()
      }
    }
  }, [navigate])

  return null
}

/**
 * Listens for `pedalmap-gpx-import` events dispatched from MainActivity
 * when a GPX file is opened via "Open With" or "Share" from another app.
 * Imports the GPX content into the planner and navigates to the route planner.
 */
function GpxImportHandler() {
  const navigate = useNavigate()
  const { setDraftFromImport } = usePlanner()
  const handledUris = useRef(new Set<string>())

  useEffect(() => {
    const onGpxImport = (e: Event) => {
      const detail = (e as CustomEvent<{ uri?: string; type?: string; content?: string }>).detail
      if (!detail?.content) return
      const uri = detail.uri ?? ''
      if (handledUris.current.has(uri)) {
        console.log('[gpx-import] duplicate ignored uri=' + uri)
        return
      }
      handledUris.current.add(uri)
      console.log('[gpx-import] received uri=' + uri)
      try {
        const imported = parseGpx(detail.content)
        const draft = importedGpxToDraft(imported)
        setDraftFromImport(draft)
        console.log('[gpx-import] navigate to /route-planner')
        navigate('/route-planner')
      } catch (error) {
        console.error('[gpx-import] parse error', error)
        alert('No se pudo importar el archivo. Comprueba que sea un GPX o TCX válido.')
      }
    }
    window.addEventListener('pedalmap-gpx-import', onGpxImport)
    return () => window.removeEventListener('pedalmap-gpx-import', onGpxImport)
  }, [navigate, setDraftFromImport])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <PlannerProvider>
        <BrowserRouter>
          <DeepLinkHandler />
          <NativeChrome />
          <PlayBillingSync />
          <AndroidBetaReward />
          <NativePushSync />
          <GpxImportHandler />
          <AnalyticsListener />
          <Suspense fallback={<div role="status" className="px-4 py-12 text-center text-sm text-[var(--color-stone)]">Cargando PedalMap…</div>}>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<LandingPage />} />
                            {/* DEV-ONLY: test harness route, never built into production. */}
              {LazyDevPreset ? (
                <Route
                  path="dev/demo"
                  element={
                    <LazyDevPreset />
                  }
                />
              ) : null}
              <Route path="route-planner" element={<PlannerGate><RoutePlannerPage /></PlannerGate>} />
              <Route path="planificador-demo" element={<PlannerDemoPage />} />
              <Route path="ruta" element={<RequireAuth><ReadyRoutePage /></RequireAuth>} />
              <Route path="my-routes" element={<RequireAuth><MyRoutesPage /></RequireAuth>} />
              <Route path="gpx-import" element={<RequireAuth><GpxImportPage /></RequireAuth>} />
              <Route path="actividades" element={<RequireAuth><MyActivitiesPage /></RequireAuth>} />
              <Route path="actividades/:activityId" element={<RequireAuth><ActivityDetailPage /></RequireAuth>} />
              <Route path="actividades/conectar" element={<RequireAuth><ConnectGpsPage /></RequireAuth>} />
              <Route path="actividad" element={<RequireAuth><ActivityPage /></RequireAuth>} />
              <Route path="navegacion" element={<RequireAuth><NavigationPage /></RequireAuth>} />
              <Route path="explorar" element={<ExplorePage />} />
              <Route path="blog" element={<BlogIndexPage />} />
              <Route path="blog/:slug" element={<BlogPostPage />} />
              <Route path="premium" element={<PremiumPage />} />
              <Route path="regalo" element={<RegaloPage />} />
              <Route path="avituallamiento" element={<SupplyIndexPage />} />
              <Route path="avituallamiento/:provincia" element={<SupplyProvincePage />} />
              <Route path="puertos" element={<ClimbIndexPage />} />
              <Route path="puertos/:slug" element={<ClimbPage />} />
              <Route path="rutas-bici" element={<RouteCollectionsIndexPage />} />
              <Route path="rutas-bici/:provincia/:bici" element={<RouteCollectionPage />} />
              <Route path="android-beta" element={<AndroidBetaPage />} />
              <Route path="perfil" element={<RequireAuth><ProfilePage /></RequireAuth>} />
              <Route path="ciclista/:uid" element={<PublicCyclistPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="auth/bridge" element={<AuthBridgePage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="sorteo" element={<RequireAuth><SorteoPage /></RequireAuth>} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="route/:shareSlug" element={<SharedRoutePage />} />
              <Route path="privacidad" element={<PrivacyPage />} />
              <Route path="eliminar-cuenta" element={<DeleteAccountInfoPage />} />
              <Route path="cookies" element={<CookiesPage />} />
              <Route path="terminos" element={<TermsPage />} />
              {seoPages.map((content) => (
                <Route
                  key={content.path}
                  path={content.path.slice(1)}
                  element={<SeoContentPage content={content} />}
                />
              ))}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
            <Route
              path="fuel/*"
              element={
                isNativeApp() ? (
                  <div className="min-h-dvh bg-[#16241f] pt-[env(safe-area-inset-top,0px)]">
                    <FuelGate><FuelEmbed /></FuelGate>
                    <div aria-hidden className="h-[var(--native-tabbar-h)]" />
                    <NativeTabBar />
                  </div>
                ) : (
                  <FuelGate><FuelEmbed /></FuelGate>
                )
              }
            />
          </Routes>
          </Suspense>
        </BrowserRouter>
      </PlannerProvider>
    </AuthProvider>
  )
}