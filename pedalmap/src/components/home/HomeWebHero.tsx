import { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'
import { BRAND_CLAIMS } from '@/content/growthContent'
import { HERO_SAMPLE_ROUTE } from '@/content/heroSampleRoute'
import { PLANNER_PRESETS } from '@/lib/plannerPresets'
import { APP_LOCALE } from '@/lib/locale'
import type { RouteGeometry } from '@/domain/types'

const MapView = lazy(() => import('@/components/map/MapView').then((m) => ({ default: m.MapView })))

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" }
const grot = { fontFamily: "'Space Grotesk', 'DM Sans', sans-serif" }
const SAMPLE_GEOMETRY: RouteGeometry = { type: 'LineString', coordinates: HERO_SAMPLE_ROUTE.coordinates }

/** Portada web K: mapa real en 3D a sangre con una ruta real de ejemplo. Mantiene textos, claims y botones de siempre. */
export function HomeWebHero({ isPremium }: { isPremium: boolean }) {
  const { t } = useT()
  const r = HERO_SAMPLE_ROUTE
  return (
    <section className="relative min-h-[88vh] overflow-hidden rounded-b-[40px] bg-[#0e1714] text-[#e3ebe6] md:rounded-b-[48px]">
      <Suspense fallback={null}>
        <MapView
          className="pm-hero-map absolute inset-0"
          waypoints={[]}
          geometry={SAMPLE_GEOMETRY}
          interactive={false}
          showTerrainToggle={false}
          terrain3d
          hideControls
          forceStyle="pm-dark"
          fitKey="hero-sample"
        />
      </Suspense>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,23,20,.55) 0%, rgba(14,23,20,0) 22%), linear-gradient(90deg, rgba(14,23,20,.96) 0%, rgba(14,23,20,.78) 42%, rgba(14,23,20,.15) 75%), linear-gradient(0deg, rgba(14,23,20,.9) 0%, rgba(14,23,20,0) 40%)',
        }}
      />
      <div className="relative mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-end gap-6 px-4 pb-14 pt-24 md:justify-center md:px-6">
        <span
          className="inline-flex h-[30px] items-center gap-2 self-start rounded-full bg-[rgba(200,226,124,.1)] px-3 text-xs text-[#c8e27c]"
          style={mono}
        >
          <span className="size-[7px] animate-pulse rounded-full bg-[#c8e27c]" />
          PEDALMAP
        </span>
        <h1
          className="max-w-2xl text-balance text-[clamp(2.4rem,8vw,4.6rem)] font-bold leading-[.98] tracking-[-0.035em]"
          style={grot}
        >
          {t('landing.h1')}
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-[#b3c4ba]">{t('landing.lead')}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] uppercase tracking-[.1em] text-[#93a69b]" style={mono}>
          {BRAND_CLAIMS.map((_, i) => (
            <span key={i}>{t(`landing.claim${i}` as MessageKey)}</span>
          ))}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/route-planner"
            className="flex h-14 items-center rounded-[18px] bg-[#c8e27c] px-7 text-base font-bold text-[#0e1714]"
          >
            {t('landing.create')}
          </Link>
          {!isPremium ? (
            <Link
              to="/premium"
              className="flex h-14 items-center rounded-[18px] border border-[#2c3b34] bg-[rgba(21,33,28,.7)] px-6 text-base font-semibold"
            >
              {t('myRoutes.seePremium')}
            </Link>
          ) : null}
          <Link
            to="/explorar"
            className="flex h-14 items-center rounded-[18px] border border-[#2c3b34] bg-[rgba(21,33,28,.7)] px-6 text-base font-semibold"
          >
            {t('landing.explore')}
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {PLANNER_PRESETS.map((p) => (
            <Link
              key={p}
              to={`/route-planner?preset=${p}`}
              className="flex h-[34px] items-center rounded-full border border-[#2c3b34] px-3.5 text-[13px] text-[#b3c4ba] hover:border-[#c8e27c] hover:text-[#e3ebe6]"
            >
              {t(`home.quick.${p}` as MessageKey)}
            </Link>
          ))}
        </div>
      </div>
      <div className="absolute bottom-10 right-6 hidden w-[380px] flex-col gap-3 rounded-[26px] border border-[#2c3b34] bg-[rgba(21,33,28,.9)] p-5 backdrop-blur-md lg:flex">
        <span className="text-[11px] uppercase tracking-[.08em] text-[#c8e27c]" style={mono}>
          {t('home.sample')}
        </span>
        <span className="text-2xl font-bold leading-tight" style={grot}>
          {r.title}
        </span>
        <div className="flex text-xs text-[#93a69b]" style={mono}>
          <span className="pr-3">
            <b className="text-xl text-[#e3ebe6]" style={grot}>
              {r.distanceKm.toLocaleString(APP_LOCALE)}
            </b>{' '}
            km
          </span>
          <span className="border-l border-[#2c3b34] px-3">
            <b className="text-xl text-[#e3ebe6]" style={grot}>
              {r.elevationGainM.toLocaleString(APP_LOCALE)}
            </b>{' '}
            m+
          </span>
          <span className="border-l border-[#2c3b34] pl-3">
            <b className="text-xl text-[#e3ebe6]" style={grot}>
              {r.topM.toLocaleString(APP_LOCALE)}
            </b>{' '}
            {t('home.top')}
          </span>
        </div>
      </div>
    </section>
  )
}
