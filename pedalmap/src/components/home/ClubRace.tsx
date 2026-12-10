import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '@/i18n/i18n'
import type { Activity } from '@/domain/types'
import { monthKm, rankClub, type ClubRider } from '@/domain/clubRace'
import { communityService } from '@/services/CommunityService'
import { activityRepository } from '@/services/ActivityRepository'
import { APP_LOCALE } from '@/lib/locale'

const grot = { fontFamily: "'Space Grotesk', 'DM Sans', sans-serif" }
const MAX_RIVALS = 8

/** «Tu pelotón»: tú contra quienes sigues este mes (solo salidas públicas de los demás, nunca Strava). */
export function ClubRace({ uid, myActivities, now }: { uid: string; myActivities: Activity[]; now: Date }) {
  const { t } = useT()
  const [rivals, setRivals] = useState<ClubRider[] | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const profiles = await communityService.listFollowingProfiles(uid, MAX_RIVALS)
        const rows = await Promise.all(
          profiles.map(async (p) => {
            const acts = await activityRepository.listPublicForUser(p.uid, 40).catch(() => [] as Activity[])
            return { uid: p.uid, name: (p.displayName || '·').split(' ')[0], km: monthKm(acts, now, true), me: false }
          }),
        )
        if (!cancelled) setRivals(rows)
      } catch {
        if (!cancelled) setRivals([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [uid, now])

  const race = useMemo(() => {
    if (!rivals) return null
    return rankClub([...rivals, { uid, name: t('home.you'), km: monthKm(myActivities, now, false), me: true }])
  }, [rivals, myActivities, now, uid, t])

  const month = now.toLocaleString(APP_LOCALE, { month: 'long' })
  if (!race) return null

  return (
    <section
      aria-label={t('home.club', { month })}
      className="mx-4 mt-3 rounded-3xl border border-[var(--k-line)] bg-[var(--k-card)] px-3.5 py-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[15px] font-bold" style={grot}>
          {t('home.club', { month })}
        </span>
        <span className="flex-none text-xs text-[var(--k-mut)]">
          {race.riders.length < 2
            ? null
            : race.position === 1
              ? t('home.clubLeader')
              : t('home.clubGap', { pos: race.position, km: race.gapKm })}
        </span>
      </div>
      {race.riders.length < 2 ? (
        <p className="mt-2 text-xs text-[var(--k-mut)]">
          {t('home.clubEmpty')}{' '}
          <Link to="/explorar" className="font-semibold text-[var(--k-acc)] underline">
            {t('home.clubFind')}
          </Link>
        </p>
      ) : (
        <>
          <div className="relative mx-1 mb-5 mt-[22px] h-2">
            <div className="absolute inset-0 rounded-full bg-[var(--k-line)]" />
            <div
              className="absolute inset-y-0 left-0 rounded-full"
              style={{
                width: `${Math.round(((race.riders.find((r) => r.me)?.km ?? 0) / race.leaderKm) * 100)}%`,
                background: 'linear-gradient(90deg, #2f9b6a, #c8e27c)',
              }}
            />
            {race.riders.map((r) => {
              const pct = (r.km / race.leaderKm) * 100
              const size = r.me ? 30 : 24
              return (
                <span
                  key={r.uid}
                  title={`${r.name} · ${r.km} km`}
                  className={`absolute flex items-center justify-center rounded-full text-[11px] font-bold shadow-[0_0_0_3px_var(--k-card)] ${
                    r.me
                      ? 'z-10 bg-[#c8e27c] text-[#0e1714]'
                      : 'border-[1.5px] border-[var(--k-line2)] bg-[var(--k-bg2)] text-[var(--k-text)]'
                  }`}
                  style={{
                    width: size,
                    height: size,
                    top: 4 - size / 2,
                    left: pct >= 99 ? `calc(100% - ${size - 4}px)` : `calc(${pct}% - ${size / 2}px)`,
                  }}
                >
                  {r.me ? t('home.youShort') : r.name.slice(0, 1).toUpperCase()}
                </span>
              )
            })}
          </div>
          <p className="text-[11px] text-[var(--k-mut)]">{t('home.clubNote')}</p>
        </>
      )}
    </section>
  )
}
