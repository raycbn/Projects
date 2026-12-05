import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { RouteSummary } from '@/components/route/RouteSummary'
import { ElevationChart } from '@/components/route/ElevationChart'
import { SignupCta } from '@/components/auth/SignupCta'
import { Button } from '@/components/ui/Button'
import type { LatLng, RouteDraft } from '@/domain/types'
import { usePageMeta } from '@/hooks/usePageMeta'
import { track } from '@/lib/analytics'
import { authHref } from '@/lib/publicAccess'
import { DEMO_END, DEMO_START, loadDemoRoute } from '@/lib/demoRoute'

const MapView = lazy(() =>
  import('@/components/map/MapView').then((m) => ({ default: m.MapView })),
)

/** Adónde vuelve el visitante tras registrarse: al planificador de verdad. */
export const DEMO_RETURN_PATH = '/route-planner'

/**
 * S05 · Planner de demostración sin cuenta. Muestra una ruta de ejemplo precalculada
 * (fichero estático, 0 € de routing) con mapa, desnivel y tiempo estimado. Pulsar
 * «Calcular» lleva al registro y, después, al planificador real.
 */
export function PlannerDemoPage() {
  const navigate = useNavigate()
  const [route, setRoute] = useState<RouteDraft | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [hoverPoint, setHoverPoint] = useState<LatLng | null>(null)

  usePageMeta({
    title: 'Prueba el planificador de rutas en bici sin cuenta | PedalMap',
    description:
      'Mira cómo PedalMap calcula una ruta en bici: mapa, desnivel, perfil de elevación y tiempo estimado. Crea tu cuenta gratis para calcular la tuya.',
    path: '/planificador-demo',
  })

  useEffect(() => {
    track('demo_planner_viewed', {})
    let cancelled = false
    void loadDemoRoute().then((draft) => {
      if (cancelled) return
      setRoute(draft)
      setLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const onCalculate = () => {
    track('demo_calculate_clicked', { source: 'planner_demo' })
    track('signup_started', { source: 'planner_demo', action: 'calcular tu ruta' })
    navigate(authHref('register', DEMO_RETURN_PATH))
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 pb-24">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
        Planificador · demostración sin cuenta
      </p>
      <h1 className="route-title mt-2">Prueba el planificador de PedalMap</h1>
      <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
        Esta es una ruta de ejemplo ya calculada. Mira el mapa, el desnivel y el tiempo estimado;
        cuando quieras calcular la tuya, crea tu cuenta gratis.
      </p>

      <section
        aria-label="Datos de la ruta de ejemplo"
        className="mt-6 grid gap-3 rounded-3xl bg-white p-4 ring-1 ring-[var(--color-fog)] md:grid-cols-[1fr_1fr_auto_auto] md:items-end"
      >
        <label className="block text-sm">
          <span className="label-caps">Origen</span>
          <input
            readOnly
            value={DEMO_START.name}
            className="mt-1 w-full rounded-xl border border-[var(--color-fog)] bg-[var(--color-mist)]/40 px-3 py-2 text-[var(--color-forest)]"
          />
        </label>
        <label className="block text-sm">
          <span className="label-caps">Destino</span>
          <input
            readOnly
            value={DEMO_END.name}
            className="mt-1 w-full rounded-xl border border-[var(--color-fog)] bg-[var(--color-mist)]/40 px-3 py-2 text-[var(--color-forest)]"
          />
        </label>
        <p className="text-sm">
          <span className="label-caps block">Bici</span>
          <span className="mt-1 inline-flex min-h-10 items-center rounded-xl bg-[var(--color-fog)] px-3 font-semibold text-[var(--color-forest)]">
            Carretera
          </span>
        </p>
        <Button onClick={onCalculate}>Calcular mi ruta</Button>
      </section>

      <div className="mt-6 h-[45vh] overflow-hidden rounded-3xl ring-1 ring-[var(--color-fog)]">
        {route ? (
          <Suspense fallback={<div className="flex h-full items-center justify-center">Cargando mapa…</div>}>
            <MapView
              waypoints={route.waypoints}
              geometry={route.geometry}
              hoverPoint={hoverPoint}
              interactive={false}
              fitKey="planner-demo"
            />
          </Suspense>
        ) : (
          <div className="flex h-full items-center justify-center bg-[var(--color-mist)]/40 px-4 text-center text-sm text-[var(--color-stone)]">
            {loaded
              ? 'El mapa de ejemplo no está disponible ahora mismo. Crea tu cuenta y calcula tu propia ruta.'
              : 'Cargando la ruta de ejemplo…'}
          </div>
        )}
      </div>

      {route ? (
        <div className="mt-6 space-y-4">
          <h2 className="font-display text-xl font-extrabold text-[var(--color-forest)]">{route.title}</h2>
          <RouteSummary stats={route.stats} />
          <ElevationChart profile={route.elevationProfile} onHover={(p) => setHoverPoint(p)} />
          <p className="text-xs text-[var(--color-stone)]">
            Ruta de ejemplo precalculada con datos © OpenStreetMap. Desnivel y tiempo son
            estimaciones; consulta el estado de la carretera antes de salir.
          </p>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button onClick={onCalculate}>Calcular mi ruta gratis</Button>
        <Link to="/explorar">
          <Button variant="ghost">Ver rutas de la comunidad</Button>
        </Link>
      </div>

      <SignupCta
        className="mt-6"
        source="planner_demo"
        action="calcular tu propia ruta"
        returnPath={DEMO_RETURN_PATH}
      />
    </main>
  )
}
