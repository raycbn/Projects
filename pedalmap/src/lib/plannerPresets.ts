/** Arranques rápidos del inicio → ajustes del planificador (`/route-planner?preset=`). */
import type { BikeType, RoutePreference, RouteType } from '@/domain/types'

export type PlannerPreset = 'una-hora' | 'sin-trafico' | 'llano' | 'gravel'
export const PLANNER_PRESETS: PlannerPreset[] = ['una-hora', 'sin-trafico', 'llano', 'gravel']

/** Km que se suelen hacer en una hora según la bici. */
const KM_PER_HOUR: Record<BikeType, number> = { road: 25, gravel: 18, mtb: 14, urban: 12, ebike: 22 }

export interface PresetSetters {
  bikeType: BikeType
  setRouteType: (t: RouteType) => void
  setCircularDistanceMeters: (m: number) => void
  setPreferences: (p: RoutePreference[]) => void
  setBikeType: (b: BikeType) => void
}

export function isPlannerPreset(v: string | null): v is PlannerPreset {
  return !!v && (PLANNER_PRESETS as string[]).includes(v)
}

export function applyPlannerPreset(preset: PlannerPreset, s: PresetSetters) {
  switch (preset) {
    case 'una-hora':
      s.setRouteType('circular')
      s.setCircularDistanceMeters(KM_PER_HOUR[s.bikeType] * 1000)
      break
    case 'sin-trafico':
      s.setPreferences(['avoid_traffic', 'prefer_secondary_roads'])
      break
    case 'llano':
      s.setPreferences(['prefer_less_elevation'])
      break
    case 'gravel':
      s.setBikeType('gravel')
      s.setRouteType('circular')
      s.setCircularDistanceMeters(30000)
      break
  }
}
