import { Capacitor, registerPlugin } from '@capacitor/core'
import type { Activity, ActivityTrackPoint } from '@/domain/types'

/**
 * Health Connect (solo app Android): importa salidas en bici con recorrido que otras apps
 * del móvil guardan en Health Connect. Android solo deja leer recorridos de otras apps con
 * la app abierta, así que la sincronización se lanza al abrir Actividades.
 */

type Availability = { status: 'available' | 'update_required' | 'unavailable'; declared: boolean; granted: boolean }
type Session = { id: string; title: string; startTime: string; endTime: string; sourceApp: string }
type RoutePoint = { lat: number; lng: number; ele?: number; time: string }

interface HealthConnectPlugin {
  isAvailable(): Promise<Availability>
  requestHealthPermissions(): Promise<{ granted: boolean }>
  listCyclingSessions(opts: { sinceDays: number }): Promise<{ sessions: Session[] }>
  readSessionRoute(opts: { id: string }): Promise<{ status: 'ok' | 'consent_required' | 'no_route'; points?: RoutePoint[] }>
  openSettings(): Promise<void>
}

const HealthConnect = registerPlugin<HealthConnectPlugin>('HealthConnect')

/** Nombre legible de la app que grabó la salida. */
export function sourceAppLabel(pkg: string): string {
  const known: Record<string, string> = {
    'com.sec.android.app.shealth': 'Samsung Health',
    'com.google.android.apps.fitness': 'Google Fit',
    'com.fitbit.FitbitMobile': 'Fitbit',
    'com.garmin.android.apps.connectmobile': 'Garmin Connect',
    'com.coros.coros': 'COROS',
    'com.huawei.health': 'Huawei Salud',
    'com.xiaomi.wearable': 'Mi Fitness',
    'com.withings.wiscale2': 'Withings',
  }
  return known[pkg] ?? 'Health Connect'
}

export function toTrack(points: RoutePoint[]): ActivityTrackPoint[] {
  return points
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    .map((p) => ({
      position: { lat: p.lat, lng: p.lng },
      elevationMeters: Number.isFinite(p.ele) ? p.ele : undefined,
      recordedAt: p.time,
    }))
}

export class HealthConnectService {
  isNative(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
  }

  async availability(): Promise<Availability | null> {
    if (!this.isNative()) return null
    try {
      return await HealthConnect.isAvailable()
    } catch {
      return null
    }
  }

  async connect(): Promise<boolean> {
    const { granted } = await HealthConnect.requestHealthPermissions()
    return granted
  }

  openSettings(): Promise<void> {
    return HealthConnect.openSettings()
  }

  /** Importa las salidas de los últimos 30 días que aún no estén en PedalMap. */
  async syncRecent(
    importFinished: (input: Omit<Activity, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<{ created: boolean }>,
    knownExternalIds: Set<string>,
  ): Promise<{ imported: number; skipped: number; consentRequired: number }> {
    const { sessions } = await HealthConnect.listCyclingSessions({ sinceDays: 30 })
    let imported = 0
    let skipped = 0
    let consentRequired = 0
    for (const s of sessions) {
      const externalId = `hc:${s.id}`
      if (knownExternalIds.has(externalId)) {
        skipped += 1
        continue
      }
      // Las salidas grabadas por la propia PedalMap ya están en Actividades.
      if (s.sourceApp === 'com.pedalmap.app') {
        skipped += 1
        continue
      }
      const route = await HealthConnect.readSessionRoute({ id: s.id })
      if (route.status === 'consent_required') {
        consentRequired += 1
        continue
      }
      const track = toTrack(route.points ?? [])
      if (route.status !== 'ok' || track.length < 2) {
        skipped += 1
        continue
      }
      const { created } = await importFinished({
        title: s.title || `Salida · ${sourceAppLabel(s.sourceApp)}`,
        status: 'finished',
        bikeType: 'road',
        source: 'health_connect',
        externalId,
        startedAt: s.startTime,
        finishedAt: s.endTime,
        track,
        stats: { distanceMeters: 0, durationSeconds: 0, elevationGainMeters: 0 },
      })
      if (created) imported += 1
      else skipped += 1
    }
    return { imported, skipped, consentRequired }
  }
}

export const healthConnectService = new HealthConnectService()
