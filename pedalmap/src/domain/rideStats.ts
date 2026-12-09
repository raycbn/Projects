/**
 * Estadísticas del inicio (semana, racha, nivel y reto del mes) a partir de las
 * salidas del propio usuario. Solo se muestran al dueño de los datos.
 */
import type { Activity } from '@/domain/types'

export const DEFAULT_WEEKLY_GOAL_KM = 100
export const DEFAULT_MONTHLY_CLIMB_GOAL_M = 5000
/** Km totales para empezar cada nivel (nivel 1 = índice 0). */
export const LEVEL_THRESHOLDS_KM = [0, 100, 300, 700, 1500, 3000, 5000, 8000, 12000, 18000]

export interface RideStats {
  weekKm: number
  weekGoalKm: number
  weekPct: number
  /** Km de las últimas 7 semanas, de la más antigua a la actual. */
  weeksKm: number[]
  streakWeeks: number
  totalKm: number
  level: number
  levelPct: number
  monthGainM: number
  monthGoalM: number
  monthPct: number
  daysLeftInMonth: number
  hasRides: boolean
}

/** Lunes 00:00 (hora local) de la semana de `d`. */
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - dow)
  return x
}

function counts(a: Activity): boolean {
  return a.status !== 'recording' && a.status !== 'paused' && (a.stats?.distanceMeters ?? 0) > 0
}

export function computeRideStats(
  activities: Activity[],
  now: Date,
  opts?: { weeklyGoalKm?: number; monthlyClimbGoalM?: number },
): RideStats {
  const rides = activities.filter(counts)
  const weekGoalKm = opts?.weeklyGoalKm && opts.weeklyGoalKm > 0 ? opts.weeklyGoalKm : DEFAULT_WEEKLY_GOAL_KM
  const monthGoalM =
    opts?.monthlyClimbGoalM && opts.monthlyClimbGoalM > 0 ? opts.monthlyClimbGoalM : DEFAULT_MONTHLY_CLIMB_GOAL_M
  const thisWeek = weekStart(now).getTime()
  const WEEK = 7 * 24 * 3600 * 1000
  const weekIndex = (t: number) => Math.floor((thisWeek - weekStart(new Date(t)).getTime() + WEEK / 2) / WEEK)

  const byWeek = new Map<number, number>()
  let totalKm = 0
  let monthGainM = 0
  for (const a of rides) {
    const t = Date.parse(a.startedAt)
    if (!Number.isFinite(t) || t > now.getTime()) continue
    const km = (a.stats.distanceMeters ?? 0) / 1000
    totalKm += km
    const wi = weekIndex(t)
    byWeek.set(wi, (byWeek.get(wi) ?? 0) + km)
    const d = new Date(t)
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
      monthGainM += a.stats.elevationGainMeters ?? 0
    }
  }

  const weekKm = byWeek.get(0) ?? 0
  const weeksKm = [6, 5, 4, 3, 2, 1, 0].map((i) => Math.round((byWeek.get(i) ?? 0) * 10) / 10)
  // La racha cuenta semanas seguidas con salida; la actual no la rompe si aún no has salido.
  let streakWeeks = 0
  for (let i = byWeek.has(0) ? 0 : 1; byWeek.has(i); i++) streakWeeks++

  let level = 1
  for (let i = 0; i < LEVEL_THRESHOLDS_KM.length; i++) if (totalKm >= LEVEL_THRESHOLDS_KM[i]) level = i + 1
  const lo = LEVEL_THRESHOLDS_KM[level - 1]
  const hi = LEVEL_THRESHOLDS_KM[level]
  const levelPct = hi === undefined ? 1 : Math.min(1, (totalKm - lo) / (hi - lo))

  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  const daysLeftInMonth = endOfMonth.getDate() - now.getDate()

  return {
    weekKm: Math.round(weekKm * 10) / 10,
    weekGoalKm,
    weekPct: Math.min(1, weekKm / weekGoalKm),
    weeksKm,
    streakWeeks,
    totalKm: Math.round(totalKm),
    level,
    levelPct,
    monthGainM: Math.round(monthGainM),
    monthGoalM,
    monthPct: Math.min(1, monthGainM / monthGoalM),
    daysLeftInMonth,
    hasRides: rides.length > 0,
  }
}
