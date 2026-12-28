import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useJsonLd } from '@/hooks/useJsonLd'
import { PROVINCES, provinceBySlug } from '@/content/provinces'
import { publicRoutePath } from '@/lib/publicRouteSeo'
import {
  BIKE_COLLECTION_TITLE,
  ROUTE_COLLECTIONS_DATA_URL,
  ROUTE_COLLECTIONS_INDEX_PATH,
  ROUTE_COLLECTION_MIN,
  bikeFromCollectionSlug,
  parseRouteCollectionsData,
  routeCollectionMeta,
  routeCollectionPath,
  routeCollectionsIndexMeta,
  routeItemFacts,
  type RouteCollection,
} from '@/content/routeCollections'

type LoadState = { status: 'loading' } | { status: 'ready'; collections: RouteCollection[] } | { status: 'error' }

function useRouteCollections(): LoadState {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  useEffect(() => {
    let cancelled = false
    fetch(ROUTE_COLLECTIONS_DATA_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((raw) => {
        if (!cancelled) setState({ status: 'ready', collections: parseRouteCollectionsData(raw).collections })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [])
  return state
}

function Brand() {
  return (
    <p className="font-display text-sm font-bold tracking-wide text-[var(--color-trail)]">
      Pedal<span className="text-[var(--color-forest)]">Map</span>
    </p>
  )
}

const provinceName = (slug: string) => provinceBySlug(slug)?.name ?? slug

export function RouteCollectionsIndexPage() {
  const state = useRouteCollections()
  const collections = state.status === 'ready' ? state.collections : []
  const meta = useMemo(() => routeCollectionsIndexMeta(collections), [collections])
  usePageMeta({ title: meta.title, description: meta.description, path: meta.path })
  useJsonLd('seo-rutas-bici', meta.jsonLd)

  const byProvince = useMemo(() => {
    const map = new Map<string, RouteCollection[]>()
    for (const c of collections) {
      const list = map.get(c.provinceSlug)
      if (list) list.push(c)
      else map.set(c.provinceSlug, [c])
    }
    return PROVINCES.filter((p) => map.has(p.slug)).map((p) => ({ province: p, items: map.get(p.slug)! }))
  }, [collections])

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <Brand />
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">{meta.heading}</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
        {state.status === 'ready' ? meta.intro.map((p) => <p key={p.slice(0, 40)}>{p}</p>) : <p>{meta.intro[1]}</p>}
      </div>
      {state.status === 'loading' && <p className="mt-8 text-sm text-[var(--color-stone)]">Cargando rutas…</p>}
      {state.status === 'error' && (
        <p className="mt-8 text-sm text-[var(--color-stone)]">No se ha podido cargar el listado. Prueba a recargar.</p>
      )}
      {byProvince.length > 0 && (
        <ul className="mt-8 space-y-4">
          {byProvince.map(({ province, items }) => (
            <li key={province.slug}>
              <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">{province.name}</h2>
              <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {items.map((c) => (
                  <li key={c.bikeType}>
                    <Link
                      to={routeCollectionPath(c.provinceSlug, c.bikeType)}
                      className="font-semibold text-[var(--color-trail)] underline-offset-4 hover:underline"
                    >
                      {BIKE_COLLECTION_TITLE[c.bikeType]}
                    </Link>{' '}
                    <span className="text-xs text-[var(--color-stone)]">({c.total} rutas)</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-10 flex flex-wrap gap-3">
        <Link to="/route-planner">
          <Button>Crear y compartir mi ruta</Button>
        </Link>
        <Link to="/explorar">
          <Button variant="secondary">Explorar la comunidad</Button>
        </Link>
      </div>
    </main>
  )
}

export function RouteCollectionPage() {
  const { provincia, bici } = useParams()
  const province = provinceBySlug(provincia)
  const bike = bikeFromCollectionSlug(bici)
  const state = useRouteCollections()
  const collection =
    state.status === 'ready' && province && bike
      ? (state.collections.find((c) => c.provinceSlug === province.slug && c.bikeType === bike) ?? null)
      : null
  const meta = useMemo(
    () => (collection && province ? routeCollectionMeta(collection, province) : null),
    [collection, province],
  )
  const fallbackTitle =
    province && bike ? `Rutas en ${BIKE_COLLECTION_TITLE[bike]} por ${province.name} | PedalMap` : 'Rutas en bici | PedalMap'
  usePageMeta({
    title: meta?.title ?? fallbackTitle,
    description: meta?.description ?? '',
    path: meta?.path ?? ROUTE_COLLECTIONS_INDEX_PATH,
    noindex: state.status === 'ready' && !meta,
  })
  useJsonLd(`seo-rutas-bici-${province?.slug ?? 'x'}-${bici ?? 'x'}`, meta?.jsonLd ?? [])

  const siblings =
    state.status === 'ready' && province
      ? state.collections.filter((c) => c.provinceSlug === province.slug && c.bikeType !== bike)
      : []
  const sameBike =
    state.status === 'ready' && bike
      ? state.collections.filter((c) => c.bikeType === bike && c.provinceSlug !== province?.slug).slice(0, 12)
      : []

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <Brand />
      <nav className="mt-2 text-xs text-[var(--color-stone)]" aria-label="Migas de pan">
        <Link to={ROUTE_COLLECTIONS_INDEX_PATH} className="underline-offset-4 hover:underline">
          Rutas en bici
        </Link>
        {province && <> › {province.name}</>}
      </nav>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">
        {meta?.heading ??
          (province && bike ? `Rutas en ${BIKE_COLLECTION_TITLE[bike]} por ${province.name}` : 'Rutas en bici')}
      </h1>

      {state.status === 'loading' && <p className="mt-8 text-sm text-[var(--color-stone)]">Cargando rutas…</p>}
      {state.status === 'error' && (
        <p className="mt-8 text-sm text-[var(--color-stone)]">No se ha podido cargar el listado. Prueba a recargar.</p>
      )}
      {state.status === 'ready' && !meta && (
        <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
          <p>
            Todavía no hay {ROUTE_COLLECTION_MIN} rutas públicas de este tipo
            {province ? ` con salida en ${province.name}` : ''}. Comparte la tuya para abrir esta página.
          </p>
          <Link to={ROUTE_COLLECTIONS_INDEX_PATH} className="font-semibold text-[var(--color-trail)] underline">
            Ver todas las provincias con rutas
          </Link>
        </div>
      )}
      {meta && collection && province && (
        <>
          <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
            <p>{meta.intro[0]}</p>
          </div>
          <p
            role="note"
            className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
          >
            {meta.intro[1]}
          </p>
          <ul className="mt-8 divide-y divide-[var(--color-fog)]">
            {collection.routes.map((r) => (
              <li key={r.slug} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                <Link
                  to={publicRoutePath(r.slug)}
                  className="font-semibold text-[var(--color-forest)] underline-offset-4 hover:underline"
                >
                  {r.title}
                </Link>
                <span className="text-sm text-[var(--color-stone)]">{routeItemFacts(r)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/route-planner">
              <Button>Planificar mi ruta por {province.name}</Button>
            </Link>
            <Link to={`/avituallamiento/${province.slug}`}>
              <Button variant="secondary">Avituallamiento en {province.name}</Button>
            </Link>
          </div>
        </>
      )}
      {(siblings.length > 0 || sameBike.length > 0) && (
        <nav className="mt-12 border-t border-[var(--color-fog)] pt-6" aria-label="Más rutas">
          <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">Más rutas</h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {[...siblings, ...sameBike].map((c) => (
              <li key={`${c.provinceSlug}-${c.bikeType}`}>
                <Link
                  to={routeCollectionPath(c.provinceSlug, c.bikeType)}
                  className="font-medium text-[var(--color-trail)] underline-offset-4 hover:underline"
                >
                  {BIKE_COLLECTION_TITLE[c.bikeType]} en {provinceName(c.provinceSlug)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </main>
  )
}
