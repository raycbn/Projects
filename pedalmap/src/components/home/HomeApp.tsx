import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'
import type { Activity, SavedRoute } from '@/domain/types'
import { computeRideStats } from '@/domain/rideStats'
import { activityRepository } from '@/services/ActivityRepository'
import { routeRepository } from '@/services/RouteRepository'
import { weatherService, type RouteWeatherForecast } from '@/services/WeatherService'
import { stashReadyRoute } from '@/lib/readyRouteHandoff'
import { PLANNER_PRESETS } from '@/lib/plannerPresets'
import { hasSurfaceData, scoreSurfaceSuitability } from '@/lib/bikeSurfaceProfile'
import { APP_LOCALE } from '@/lib/locale'
import { ClubRace } from '@/components/home/ClubRace'
import { LanguageSelect } from '@/components/ui/LanguageSelect'
import { REFRESH_EVENT } from '@/components/native/PullToRefresh'

const MapView = lazy(() => import('@/components/map/MapView').then((m) => ({ default: m.MapView })))

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" }
const grot = { fontFamily: "'Space Grotesk', 'DM Sans', sans-serif" }

function Ring({ pct, size = 58 }: { pct: number; size?: number }) {
  const r = size / 2 - 7
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--k-line)" strokeWidth="8" fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="var(--k-ring)"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${(c * pct).toFixed(1)} ${c.toFixed(1)}`}
      />
    </svg>
  )
}

function greetingKey(d: Date): MessageKey {
  const h = d.getHours()
  return h < 13 ? 'home.morning' : h < 21 ? 'home.afternoon' : 'home.evening'
}

/** «2026-12-10T13:00» o «13:00» → «13:00». */
function hhmm(s: string) {
  const m = /(\d{1,2}):(\d{2})/.exec(s)
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : s
}

function fmtInt(n: number) {
  return Math.round(n).toLocaleString(APP_LOCALE)
}

function fmtDuration(s: number) {
  const h = Math.floor(s / 3600)
  const m = Math.round((s % 3600) / 60)
  return `${h}h ${String(m).padStart(2, '0')}`
}

/** Hora local de inicio de la mejor ventana de hoy que aún no ha pasado. */
function bestWindowToday(f: RouteWeatherForecast | null, now: Date) {
  if (!f) return null
  const hh = now.getHours() * 60 + now.getMinutes()
  const toMin = (s: string) => {
    const m = /(\d{1,2}):(\d{2})/.exec(s)
    return m ? Number(m[1]) * 60 + Number(m[2]) : -1
  }
  const today = f.windows.filter((w) => w.label !== 'evitar' && toMin(w.endHour) > hh)
  if (!today.length) return null
  return today.reduce((a, b) => (b.score > a.score ? b : a))
}

export function HomeApp() {
  const { t } = useT()
  const navigate = useNavigate()
  const { user, profile, updateBikePreferences } = useAuth()
  const [activities, setActivities] = useState<Activity[]>([])
  const [routes, setRoutes] = useState<SavedRoute[]>([])
  const [routeIdx, setRouteIdx] = useState(0)
  const [forecast, setForecast] = useState<RouteWeatherForecast | null>(null)
  const [editGoal, setEditGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState('')
  const now = useMemo(() => new Date(), [])
  const uid = user && !user.isAnonymous ? user.uid : null
  const [reloadKey, setReloadKey] = useState(0)

  // Tirar para recargar: el inicio vuelve a pedir rutas, salidas y tiempo sin recargar la app.
  useEffect(() => {
    const onRefresh = (e: Event) => {
      e.preventDefault()
      setReloadKey((k) => k + 1)
    }
    window.addEventListener(REFRESH_EVENT, onRefresh)
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh)
  }, [])

  useEffect(() => {
    if (!uid) return
    let cancelled = false
    let freshActs = false
    let freshRoutes = false
    const sortRoutes = (r: SavedRoute[]) =>
      [...r].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    // Primero lo guardado en el móvil (al instante) y después lo del servidor.
    void activityRepository.listForUserCached(uid).then((a) => {
      if (a && !cancelled && !freshActs) setActivities(a)
    })
    void routeRepository.listByUserCached(uid).then((r) => {
      if (r && !cancelled && !freshRoutes) setRoutes(sortRoutes(r))
    })
    void activityRepository
      .listForUser(uid)
      .then((a) => {
        freshActs = true
        if (!cancelled) setActivities(a)
      })
      .catch(() => undefined)
    void routeRepository
      .listByUser(uid)
      .then((r) => {
        freshRoutes = true
        if (cancelled) return
        setRoutes(sortRoutes(r))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [uid, reloadKey])

  const route = routes.length ? routes[routeIdx % routes.length] : null

  useEffect(() => {
    setForecast(null)
    if (!route?.geometry?.coordinates?.length) return
    const ctrl = new AbortController()
    void weatherService
      .forecastForRoute(route.geometry, { forecastDays: 1, signal: ctrl.signal })
      .then(setForecast)
      .catch(() => undefined)
    return () => ctrl.abort()
  }, [route?.id, route?.geometry, reloadKey])

  const stats = useMemo(
    () =>
      computeRideStats(activities, now, {
        weeklyGoalKm: profile?.bikePreferences?.weeklyGoalKm,
        monthlyClimbGoalM: profile?.bikePreferences?.monthlyClimbGoalM,
      }),
    [activities, now, profile?.bikePreferences?.weeklyGoalKm, profile?.bikePreferences?.monthlyClimbGoalM],
  )

  const best = bestWindowToday(forecast, now)
  const nowHour = forecast?.hours.find((h) => h.time.slice(11, 13) === String(now.getHours()).padStart(2, '0'))
  const suitability =
    route && hasSurfaceData(route.stats.surfaceStats)
      ? scoreSurfaceSuitability(route.bikeType, route.stats.surfaceStats).score
      : null
  const firstName = (profile?.displayName || user?.displayName || '').split(' ')[0]
  const monthName = now.toLocaleString(APP_LOCALE, { month: 'long' })

  function openRoute(r: SavedRoute) {
    stashReadyRoute({ draft: r, savedRouteId: r.id, shareSlug: r.shareSlug, isPublic: r.isPublic === true, source: 'saved' })
    navigate(`/ruta?routeId=${r.id}`)
  }

  async function saveGoal() {
    const n = Math.round(Number(goalDraft))
    if (!profile || !Number.isFinite(n) || n < 1 || n > 5000) return
    await updateBikePreferences({ ...profile.bikePreferences, weeklyGoalKm: n })
    setEditGoal(false)
  }

  return (
    <div className="pmk -mt-px bg-[var(--k-bg)] pb-28 text-[var(--k-text)]">
      {/* Cabecera: mapa real en 3D a sangre */}
      <section aria-label={t('home.todayRoute')} className="relative h-[474px] overflow-hidden rounded-b-[34px] text-[#e3ebe6]">
        <Suspense fallback={<div className="absolute inset-0 bg-[var(--k-hero)]" />}>
          <MapView
            className="pm-hero-map absolute inset-0"
            waypoints={[]}
            geometry={route?.geometry ?? null}
            interactive={false}
            showTerrainToggle={false}
            terrain3d
            hideControls
            forceStyle="pm-dark"
            fitKey={route?.id ?? 'home'}
          />
        </Suspense>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(180deg, var(--k-heroT) 0%, transparent 26%, transparent 42%, var(--k-heroB) 86%)' }}
        />
        <header className="absolute left-4 right-4 flex items-center gap-2.5" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 14px)' }}>
          <span
            className="flex size-[42px] rounded-full p-[2px]"
            style={{ background: `conic-gradient(#c8e27c 0 ${Math.round(stats.levelPct * 100)}%, rgba(255,255,255,.14) 0 100%)` }}
            title={t('home.levelProgress')}
          >
            <span className="flex flex-1 items-center justify-center rounded-full bg-[var(--k-hero)] font-bold" style={grot}>
              {(firstName || 'P').slice(0, 1).toUpperCase()}
            </span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs text-[#a9bcb1]">{t(greetingKey(now))}</span>
            <span className="truncate text-[17px] font-bold" style={grot}>
              {uid
                ? `${firstName ? `${firstName} · ` : ''}${t('home.level', { n: stats.level })} · ${t(`home.levelName.${stats.level}` as MessageKey)}`
                : 'PedalMap'}
            </span>
          </div>
          {stats.streakWeeks > 0 ? (
            <span
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[13px] font-bold"
              aria-label={t('home.streakAria', { n: stats.streakWeeks })}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#e9a66f" aria-hidden="true">
                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 0-9z" />
              </svg>
              {stats.streakWeeks}
            </span>
          ) : null}
          <Link
            to="/perfil"
            aria-label={t('home.alerts')}
            className="flex size-9 items-center justify-center rounded-full bg-white/10"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#e3ebe6" strokeWidth="2" aria-hidden="true">
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
              <path d="M10 20a2 2 0 0 0 4 0" />
            </svg>
          </Link>
        </header>
        {nowHour ? (
          <span
            className="absolute left-4 flex h-7 items-center gap-1.5 rounded-full bg-[rgba(14,23,20,.55)] px-2.5 text-[11px]"
            style={{ ...mono, top: 'calc(env(safe-area-inset-top, 0px) + 70px)' }}
          >
            <span className="size-[7px] animate-pulse rounded-full bg-[#c8e27c]" />
            {t('home.liveWeather', {
              temp: Math.round(nowHour.temperatureC),
              wind: Math.round(nowHour.windSpeedKmh),
            })}
          </span>
        ) : null}

        <div className="absolute bottom-5 left-[18px] right-[18px] flex flex-col gap-3">
          {route ? (
            <>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] uppercase tracking-[.08em] text-[#c8e27c]" style={mono}>
                  {t('home.todayRoute')}
                  {best ? ` · ${t('home.leaveAt', { time: hhmm(best.startHour) })}` : ''}
                </span>
                <span className="line-clamp-2 text-[31px] font-bold leading-[1.02] tracking-[-0.025em]" style={grot}>
                  {route.title}
                </span>
              </div>
              <div className="flex text-xs text-[#a9bcb1]" style={mono}>
                <span className="pr-3">
                  <b className="text-lg text-[#e3ebe6]" style={grot}>
                    {(route.stats.distanceMeters / 1000).toLocaleString(APP_LOCALE, { maximumFractionDigits: 1 })}
                  </b>{' '}
                  km
                </span>
                <span className="border-l border-white/15 px-3">
                  <b className="text-lg text-[#e3ebe6]" style={grot}>
                    {fmtInt(route.stats.elevationGainMeters)}
                  </b>{' '}
                  m+
                </span>
                <span className="border-l border-white/15 px-3">
                  <b className="text-lg text-[#e3ebe6]" style={grot}>
                    {fmtDuration(route.stats.estimatedDurationSeconds)}
                  </b>
                </span>
                {suitability != null ? (
                  <span className="border-l border-white/15 pl-3">
                    <b className="text-lg text-[#e3ebe6]" style={grot}>
                      {Math.round(suitability)}
                    </b>
                    %
                  </span>
                ) : null}
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => openRoute(route)}
                  className="flex h-[54px] flex-1 items-center justify-center gap-2 rounded-[18px] bg-[#c8e27c] text-base font-bold text-[#0e1714]"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#0e1714" aria-hidden="true">
                    <path d="M7 4l13 8-13 8z" />
                  </svg>
                  {t('home.start')}
                </button>
                <Link
                  to="/route-planner"
                  aria-label={t('home.newRoute')}
                  title={t('home.newRoute')}
                  className="flex size-[54px] items-center justify-center rounded-[18px] bg-white/10"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#e3ebe6" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </Link>
                {routes.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setRouteIdx((i) => i + 1)}
                    aria-label={t('home.another')}
                    title={t('home.another')}
                    className="flex size-[54px] items-center justify-center rounded-[18px] bg-white/10"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e3ebe6" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <span className="text-[31px] font-bold leading-[1.02] tracking-[-0.025em]" style={grot}>
                {t('home.firstTitle')}
              </span>
              <span className="text-sm text-[#c3d1c8]">{t('home.firstBody')}</span>
              <div className="flex gap-2.5">
                <Link
                  to="/route-planner"
                  className="flex h-[54px] flex-1 items-center justify-center rounded-[18px] bg-[#c8e27c] text-base font-bold text-[#0e1714]"
                >
                  {t('home.firstCta')}
                </Link>
                {!uid ? (
                  <Link
                    to="/login"
                    className="flex h-[54px] items-center justify-center rounded-[18px] bg-white/10 px-5 text-sm font-semibold"
                  >
                    {t('home.signIn')}
                  </Link>
                ) : null}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Arranques rápidos */}
      <div className="mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {PLANNER_PRESETS.map((p) => (
          <Link
            key={p}
            to={`/route-planner?preset=${p}`}
            className="flex h-[38px] flex-none items-center gap-1.5 rounded-full border border-[var(--k-line2)] bg-[var(--k-card)] px-3.5 text-[13px] font-semibold"
          >
            {p === 'una-hora' ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--k-acc)" strokeWidth="2" aria-hidden="true">
                <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
              </svg>
            ) : null}
            {t(`home.quick.${p}` as MessageKey)}
          </Link>
        ))}
      </div>

      {/* Tu semana */}
      <section
        aria-label={t('home.week')}
        className="mx-4 mt-3 grid min-h-[104px] grid-cols-[1.25fr_1fr_1fr] items-center rounded-3xl border border-[var(--k-line)] bg-[var(--k-card)]"
      >
        <button
          type="button"
          onClick={() => {
            setGoalDraft(String(stats.weekGoalKm))
            setEditGoal(true)
          }}
          disabled={!uid}
          className="flex items-center gap-2.5 py-3 pl-3.5 text-left"
          title={t('home.editGoal')}
        >
          <span className="relative size-[58px]">
            <Ring pct={stats.weekPct} />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={mono}>
              {Math.round(stats.weekPct * 100)}%
            </span>
          </span>
          <span className="flex flex-col">
            <span className="text-[19px] font-bold" style={grot}>
              {fmtInt(stats.weekKm)}
            </span>
            <span className="text-[11px] text-[var(--k-mut)]">{t('home.weekOf', { goal: stats.weekGoalKm })}</span>
          </span>
        </button>
        <div className="flex h-16 flex-col justify-between border-l border-[var(--k-line)] pl-3">
          <span className="text-[11px] text-[var(--k-mut)]">{t('home.streak')}</span>
          <div className="flex h-[22px] items-end gap-[3px]" aria-hidden="true">
            {stats.weeksKm.map((km, i) => {
              const max = Math.max(...stats.weeksKm, 1)
              return (
                <span
                  key={i}
                  className="w-[7px] rounded-[2px]"
                  style={{
                    height: `${Math.max(4, (km / max) * 22)}px`,
                    background: km > 0 ? 'var(--k-ring)' : 'var(--k-line2)',
                    opacity: km > 0 ? 0.5 + i * 0.08 : 1,
                  }}
                />
              )
            })}
          </div>
          <span className="text-sm font-bold" style={grot}>
            {t(stats.streakWeeks === 1 ? 'home.streakOne' : 'home.streakWeeks', { n: stats.streakWeeks })}
          </span>
        </div>
        <div className="flex h-16 flex-col justify-between border-l border-[var(--k-line)] pl-3 pr-3.5">
          <span className="truncate text-[11px] text-[var(--k-mut)]">{t('home.challenge', { month: monthName })}</span>
          <span className="text-[19px] font-bold" style={grot}>
            {Math.round(stats.monthPct * 100)}%
          </span>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--k-line)]">
            <div className="h-full bg-[var(--k-acc2)]" style={{ width: `${Math.round(stats.monthPct * 100)}%` }} />
          </div>
        </div>
      </section>
      <p className="mx-5 mt-1.5 text-[11px] text-[var(--k-mut)]" style={mono}>
        {stats.hasRides
          ? t('home.challengeOf', {
              done: fmtInt(stats.monthGainM),
              goal: fmtInt(stats.monthGoalM),
              days: stats.daysLeftInMonth,
            })
          : uid
            ? t('home.noRides')
            : t('home.signInStats')}
      </p>

      {uid ? <ClubRace uid={uid} myActivities={activities} now={now} /> : null}

      <Link
        to="/fuel"
        className="mx-4 mt-3 flex items-center gap-3 rounded-3xl border border-[var(--k-line)] bg-[var(--k-card)] px-4 py-3"
      >
        <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-[var(--k-bg2)]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--k-acc)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M8 3h8l-1 4H9z" />
            <path d="M9 7v1.5a5 5 0 0 0-2 4V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-6.5a5 5 0 0 0-2-4V7" />
          </svg>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-bold" style={grot}>{t('home.fuelTitle')}</span>
          <span className="truncate text-xs text-[var(--k-mut)]">{t('home.fuelBody')}</span>
        </span>
        <span aria-hidden="true" className="text-[var(--k-mut)]">›</span>
      </Link>

      {!uid ? (
        <div className="mt-5 flex justify-center">
          <LanguageSelect />
        </div>
      ) : null}

      {editGoal ? (
        <form
          className="mx-4 mt-2 flex items-end gap-2 rounded-2xl border border-[var(--k-line)] bg-[var(--k-card)] p-3"
          onSubmit={(e) => {
            e.preventDefault()
            void saveGoal()
          }}
        >
          <label className="flex flex-1 flex-col gap-1 text-xs text-[var(--k-mut)]">
            {t('home.goalLabel')}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={5000}
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              className="h-11 rounded-xl border border-[var(--k-line2)] bg-transparent px-3 text-base text-[var(--k-text)]"
            />
          </label>
          <button type="submit" className="h-11 rounded-xl bg-[var(--k-btn)] px-4 text-sm font-bold text-[var(--k-btnText)]">
            {t('ready.save')}
          </button>
          <button type="button" onClick={() => setEditGoal(false)} className="h-11 px-2 text-sm text-[var(--k-mut)]">
            {t('common.cancel')}
          </button>
        </form>
      ) : null}

    </div>
  )
}
