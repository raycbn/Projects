import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useJsonLd } from '@/hooks/useJsonLd'
import { provinceBySlug } from '@/content/provinces'
import { SUPPLY_COUNTS, SUPPLY_SNAPSHOT_AT } from '@/content/supplyIndex.generated'
import {
  ODBL_URL,
  OSM_COPYRIGHT_URL,
  SUPPLY_CATEGORY_TITLE,
  SUPPLY_SUBTYPE_LABEL,
  fmt,
  provincesByCommunity,
  sameCommunity,
  supplyDataUrl,
  supplyIndexMeta,
  supplyPath,
  supplyProvinceMeta,
  supplyTotals,
  type SupplyCategory,
  type SupplyDetail,
} from '@/content/supplyPages'

const CATEGORIES: SupplyCategory[] = ['water', 'food', 'bike_service']

function Attribution() {
  return (
    <p className="mt-10 border-t border-[var(--color-fog)] pt-4 text-xs leading-relaxed text-[var(--color-stone)]">
      Puntos: ©{' '}
      <a className="underline" href={OSM_COPYRIGHT_URL} target="_blank" rel="noreferrer">
        colaboradores de OpenStreetMap
      </a>
      , base de datos bajo licencia{' '}
      <a className="underline" href={ODBL_URL} target="_blank" rel="noreferrer">
        ODbL 1.0
      </a>
      . Límites provinciales: © Instituto Geográfico Nacional (CC BY 4.0).
    </p>
  )
}

function Brand() {
  return (
    <p className="font-display text-sm font-bold tracking-wide text-[var(--color-trail)]">
      Pedal<span className="text-[var(--color-forest)]">Map</span>
    </p>
  )
}

export function SupplyIndexPage() {
  const meta = useMemo(() => supplyIndexMeta(), [])
  usePageMeta({ title: meta.title, description: meta.description, path: meta.path })
  useJsonLd('seo-avituallamiento', meta.jsonLd)
  const groups = useMemo(() => provincesByCommunity(), [])
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <Brand />
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">{meta.heading}</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
        {meta.intro.slice(0, 2).map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>
      <div className="mt-8 space-y-6">
        {groups.map((g) => (
          <section key={g.community}>
            <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">{g.community}</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {g.provinces.map((p) => {
                const t = supplyTotals(SUPPLY_COUNTS[p.slug])
                return (
                  <li key={p.slug}>
                    <Link
                      to={supplyPath(p.slug)}
                      className="font-semibold text-[var(--color-trail)] underline-offset-4 hover:underline"
                    >
                      {p.name}
                    </Link>
                    <span className="ml-2 text-xs text-[var(--color-stone)]">
                      {fmt(t.water)} agua · {fmt(t.food)} comida · {fmt(t.bike_service)} bici
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
      <Attribution />
    </main>
  )
}

export function SupplyProvincePage() {
  const { provincia } = useParams()
  const province = provinceBySlug(provincia)
  const counts = province ? SUPPLY_COUNTS[province.slug] : undefined
  const meta = useMemo(
    () => (province && counts ? supplyProvinceMeta(province, counts, SUPPLY_SNAPSHOT_AT) : null),
    [province, counts],
  )
  const [detail, setDetail] = useState<SupplyDetail | null>(null)
  const [failed, setFailed] = useState(false)

  usePageMeta({
    title: meta?.title ?? 'Avituallamiento | PedalMap',
    description: meta?.description ?? '',
    path: meta?.path ?? '/avituallamiento',
  })
  useJsonLd(`seo-avituallamiento-${province?.slug ?? 'x'}`, meta?.jsonLd ?? [])

  useEffect(() => {
    if (!province) return
    let cancelled = false
    setDetail(null)
    setFailed(false)
    fetch(supplyDataUrl(province.slug))
      .then((r) => (r.ok ? (r.json() as Promise<SupplyDetail>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (!cancelled) setDetail(d)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [province])

  if (!province || !meta) return <Navigate to="/avituallamiento" replace />
  const [summary, howTo, disclaimer] = meta.intro

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <Brand />
      <nav className="mt-2 text-xs text-[var(--color-stone)]" aria-label="Migas de pan">
        <Link to="/avituallamiento" className="underline-offset-4 hover:underline">
          Avituallamiento
        </Link>{' '}
        › {province.name}
      </nav>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">{meta.heading}</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
        <p>{summary}</p>
        <p>{howTo}</p>
      </div>
      <p
        role="note"
        className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
      >
        {disclaimer}
      </p>
      <div className="mt-6">
        <Link to="/route-planner">
          <Button>Planificar una ruta por {province.name}</Button>
        </Link>
      </div>

      {failed && (
        <p className="mt-8 text-sm text-[var(--color-stone)]">No se ha podido cargar el listado. Prueba a recargar.</p>
      )}
      {!detail && !failed && <p className="mt-8 text-sm text-[var(--color-stone)]">Cargando puntos…</p>}
      {detail &&
        CATEGORIES.map((cat) => (
          <section key={cat} className="mt-10" aria-labelledby={`sec-${cat}`}>
            <h2 id={`sec-${cat}`} className="font-display text-xl font-bold text-[var(--color-forest)]">
              {SUPPLY_CATEGORY_TITLE[cat]}
            </h2>
            {detail.lists[cat].length === 0 ? (
              <p className="mt-2 text-sm text-[var(--color-stone)]">
                No hay puntos de este tipo para listar en {province.name}.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--color-fog)]">
                {detail.lists[cat].map((item) => (
                  <li key={item.osmUrl} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
                    <span>
                      <span className="font-semibold text-[var(--color-forest)]">
                        {item.name ?? SUPPLY_SUBTYPE_LABEL[item.subtype] ?? item.subtype}
                      </span>
                      {item.name && (
                        <span className="text-[var(--color-stone)]"> · {SUPPLY_SUBTYPE_LABEL[item.subtype]}</span>
                      )}
                      {item.municipality && (
                        <span className="text-[var(--color-stone)]"> · {item.municipality}</span>
                      )}
                    </span>
                    <a
                      href={item.osmUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-[var(--color-trail)] underline-offset-4 hover:underline"
                    >
                      Ver en OpenStreetMap
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

      {sameCommunity(province).length > 0 && (
        <nav className="mt-12 border-t border-[var(--color-fog)] pt-6" aria-label="Otras provincias">
          <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">
            Más provincias de {province.community}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {sameCommunity(province).map((p) => (
              <li key={p.slug}>
                <Link
                  to={supplyPath(p.slug)}
                  className="font-medium text-[var(--color-trail)] underline-offset-4 hover:underline"
                >
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Attribution />
    </main>
  )
}
