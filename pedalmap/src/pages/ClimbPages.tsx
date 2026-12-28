import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { ClimbAnalysisPanel } from '@/components/route/ClimbAnalysisPanel'
import { ElevationChart } from '@/components/route/ElevationChart'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useJsonLd } from '@/hooks/useJsonLd'
import { buildFuelUrl, isFuelEmbeddedApp } from '@/lib/fuel'
import {
  CLIMB_ATTRIBUTION,
  OSM_VERIFIED_TOPS,
  averageGrade,
  climbBySlug,
  climbFuelContext,
  climbIndexMeta,
  climbMeta,
  climbPath,
  climbProfileUrl,
  climbProvince,
  climbsByGain,
  fmtNumber,
  nearbyClimbs,
  profileToElevationPoints,
  type Climb,
  type ClimbProfileFile,
} from '@/content/climbs'
import type { ElevationPoint } from '@/domain/types'
import { TELEGRAM_CHANNEL_URL } from '@/lib/socialLinks'

function Brand() {
  return (
    <p className="font-display text-sm font-bold tracking-wide text-[var(--color-trail)]">
      Pedal<span className="text-[var(--color-forest)]">Map</span>
    </p>
  )
}

function Attribution() {
  return (
    <p className="mt-10 border-t border-[var(--color-fog)] pt-4 text-xs leading-relaxed text-[var(--color-stone)]">
      {CLIMB_ATTRIBUTION}{' '}
      <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap
      </a>
    </p>
  )
}

function TelegramNote() {
  return (
    <p className="mt-10 rounded-2xl border border-[var(--color-fog)] bg-white p-4 text-sm text-[var(--color-stone)]">
      Cada viernes publicamos una ruta con su GPX en nuestro canal de Telegram, gratis.{' '}
      <a className="font-semibold underline" href={TELEGRAM_CHANNEL_URL} target="_blank" rel="noreferrer">
        Ver el canal
      </a>
    </p>
  )
}

function osmUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`
}

export function ClimbIndexPage() {
  const meta = useMemo(() => climbIndexMeta(), [])
  usePageMeta({ title: meta.title, description: meta.description, path: meta.path })
  useJsonLd('seo-puertos', meta.jsonLd)
  const climbs = useMemo(() => climbsByGain(), [])
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <Brand />
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">{meta.heading}</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
        {meta.intro.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>
      <ul className="mt-8 divide-y divide-[var(--color-fog)]">
        {climbs.map((climb) => (
          <li key={climb.slug} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
            <span>
              <Link
                to={climbPath(climb.slug)}
                className="font-semibold text-[var(--color-trail)] underline-offset-4 hover:underline"
              >
                {climb.name}
              </Link>
              <span className="text-sm text-[var(--color-stone)]">
                {' '}
                · desde {climb.start.name} · {climbProvince(climb)?.name}
              </span>
            </span>
            <span className="text-xs text-[var(--color-stone)]">
              {fmtNumber(climb.lengthKm, 1)} km · +{fmtNumber(climb.gainM)} m · {fmtNumber(averageGrade(climb), 1)} %
            </span>
          </li>
        ))}
      </ul>
      <TelegramNote />
      <Attribution />
    </main>
  )
}

function useClimbProfile(climb: Climb | undefined): { profile: ElevationPoint[] | null; done: boolean } {
  const [state, setState] = useState<{ slug: string; profile: ElevationPoint[] | null } | null>(null)
  useEffect(() => {
    if (!climb) return
    let cancelled = false
    fetch(climbProfileUrl(climb.slug))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ClimbProfileFile | null) => {
        const ok = d && d.slug === climb.slug && Array.isArray(d.profile) && d.profile.length > 5
        if (!cancelled) setState({ slug: climb.slug, profile: ok ? profileToElevationPoints(d) : null })
      })
      // La web reescribe rutas desconocidas a index.html: un perfil ausente llega como HTML.
      .catch(() => {
        if (!cancelled) setState({ slug: climb.slug, profile: null })
      })
    return () => {
      cancelled = true
    }
  }, [climb])
  const done = Boolean(climb && state?.slug === climb.slug)
  return { profile: done ? (state?.profile ?? null) : null, done }
}

export function ClimbPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const climb = climbBySlug(slug)
  const meta = useMemo(() => (climb ? climbMeta(climb) : null), [climb])
  const { profile, done } = useClimbProfile(climb)

  usePageMeta({
    title: meta?.title ?? 'Puertos | PedalMap',
    description: meta?.description ?? '',
    path: meta?.path ?? '/puertos',
  })
  useJsonLd(`seo-puerto-${climb?.slug ?? 'x'}`, meta?.jsonLd ?? [])

  if (!climb || !meta) return <Navigate to="/puertos" replace />
  const province = climbProvince(climb)
  const fuel = climbFuelContext(climb)
  const nearby = nearbyClimbs(climb)

  const openFuel = () => {
    if (isFuelEmbeddedApp()) {
      navigate('/fuel/planner', { state: fuel })
      return
    }
    window.open(buildFuelUrl(fuel), '_blank', 'noopener')
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 md:px-6">
      <Brand />
      <nav className="mt-2 text-xs text-[var(--color-stone)]" aria-label="Migas de pan">
        <Link to="/puertos" className="underline-offset-4 hover:underline">
          Puertos
        </Link>{' '}
        › {climb.name}
      </nav>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[var(--color-forest)]">{meta.heading}</h1>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Longitud', `${fmtNumber(climb.lengthKm, 1)} km`],
          ['Desnivel', `${fmtNumber(climb.gainM)} m`],
          ['Pendiente media', `${fmtNumber(averageGrade(climb), 1)} %`],
          ['Cima', `${fmtNumber(climb.topM)} m`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[var(--color-fog)] bg-white p-3">
            <dt className="text-xs text-[var(--color-stone)]">{k}</dt>
            <dd className="font-display text-xl font-bold text-[var(--color-forest)]">≈ {v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 space-y-4 leading-relaxed text-[var(--color-stone)]">
        <p>{meta.intro[0]}</p>
        <p>{meta.intro[1]}</p>
      </div>
      <p
        role="note"
        className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900"
      >
        {meta.intro[2]}
      </p>

      <section className="mt-10" aria-labelledby="sec-perfil">
        <h2 id="sec-perfil" className="font-display text-xl font-bold text-[var(--color-forest)]">
          Perfil por kilómetros
        </h2>
        {!done && <p className="mt-2 text-sm text-[var(--color-stone)]">Cargando perfil…</p>}
        {done && !profile && (
          <p className="mt-2 text-sm text-[var(--color-stone)]">
            El perfil detallado de este puerto no está disponible ahora mismo; arriba tienes las cifras de referencia.
          </p>
        )}
        {profile && (
          <div className="mt-3 space-y-4">
            <ElevationChart profile={profile} />
            <ClimbAnalysisPanel profile={profile} />
          </div>
        )}
      </section>

      <section className="mt-10 rounded-2xl border border-[var(--color-fog)] bg-white p-4" aria-labelledby="sec-fuel">
        <h2 id="sec-fuel" className="font-display text-lg font-bold text-[var(--color-forest)]">
          ¿Qué comer y beber en la subida?
        </h2>
        <p className="mt-1 text-sm text-[var(--color-stone)]">
          Fuel calcula hidratos, líquidos y sales para unos {fmtNumber(climb.lengthKm, 1)} km y +{fmtNumber(climb.gainM)} m
          (≈ {fuel.durationMinutes} min de subida a ritmo de aficionado, una estimación).
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={openFuel}>Plan de comida en Fuel</Button>
          <Link to="/route-planner">
            <Button variant="secondary">Planificar una ruta con {climb.name}</Button>
          </Link>
        </div>
      </section>

      <p className="mt-6 text-sm text-[var(--color-stone)]">
        Salida en {climb.start.name}
        {province ? ` (${province.name})` : ''}:{' '}
        <a className="underline" href={osmUrl(climb.start.lat, climb.start.lng)} target="_blank" rel="noreferrer">
          ver en el mapa
        </a>
        {(OSM_VERIFIED_TOPS.has(climb.slug) || profile) && (
          <>
            {' · '}Cima:{' '}
            <a className="underline" href={osmUrl(climb.top.lat, climb.top.lng)} target="_blank" rel="noreferrer">
              ver en el mapa
            </a>
          </>
        )}
        {province && (
          <>
            {' · '}
            <Link className="underline" to={`/avituallamiento/${province.slug}`}>
              Fuentes y cafés en {province.name}
            </Link>
          </>
        )}
      </p>

      {nearby.length > 0 && (
        <nav className="mt-12 border-t border-[var(--color-fog)] pt-6" aria-label="Más puertos">
          <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">Más puertos cerca</h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {nearby.map((x) => (
              <li key={x.slug}>
                <Link
                  to={climbPath(x.slug)}
                  className="font-medium text-[var(--color-trail)] underline-offset-4 hover:underline"
                >
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <TelegramNote />
      <Attribution />
    </main>
  )
}
