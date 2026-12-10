/**
 * Carrera del mes entre tú y los ciclistas que sigues.
 * De los demás solo cuentan salidas públicas y nunca las importadas de Strava
 * (Strava solo permite mostrar sus datos a su dueño). Tus propios km cuentan todos.
 */
import type { Activity } from '@/domain/types'

export interface ClubRider {
  uid: string
  name: string
  km: number
  me: boolean
}

export function monthKm(activities: Activity[], now: Date, onlyShareable: boolean): number {
  let m = 0
  for (const a of activities) {
    if (a.status === 'recording' || a.status === 'paused') continue
    if (onlyShareable && (a.isPublic !== true || a.source === 'strava')) continue
    const d = new Date(a.startedAt)
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d <= now) {
      m += (a.stats?.distanceMeters ?? 0) / 1000
    }
  }
  return Math.round(m)
}

export function rankClub(riders: ClubRider[]) {
  const sorted = [...riders].sort((a, b) => b.km - a.km || Number(b.me) - Number(a.me))
  const leaderKm = Math.max(sorted[0]?.km ?? 0, 1)
  const myIndex = sorted.findIndex((r) => r.me)
  return {
    riders: sorted,
    leaderKm,
    position: myIndex + 1,
    gapKm: myIndex > 0 ? sorted[0].km - sorted[myIndex].km : 0,
  }
}
