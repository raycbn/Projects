import { Capacitor, registerPlugin } from '@capacitor/core'
import type { ActivityTrackPoint } from '@/domain/types'

/**
 * Grabación en segundo plano de la app Android (A04). Un servicio en primer plano con
 * notificación fija graba el GPS con la pantalla apagada y escribe cada punto en disco;
 * la web lee los puntos cada pocos segundos. Si la AAB no trae el servicio (variable
 * `PEDALMAP_RECORDING_SERVICE` apagada) o estamos en la web, `available()` da false y
 * ActivityPage graba como siempre, con la pantalla encendida.
 */

export type NativeRecorderStatus = 'idle' | 'recording' | 'paused' | 'stopped'

export interface NativePoint {
  t: number
  lat: number
  lng: number
  alt?: number
  acc?: number
}

interface ActivityRecorderPlugin {
  isAvailable(): Promise<{ available: boolean; location: boolean }>
  requestRecordingPermissions(): Promise<{ location: boolean; notifications: boolean }>
  start(opts: { activityId: string }): Promise<void>
  pause(): Promise<void>
  resume(): Promise<void>
  stop(): Promise<void>
  getState(): Promise<{ status: NativeRecorderStatus; activityId?: string; count: number; startedAt: number }>
  getPoints(opts: { from: number }): Promise<{ points: NativePoint[]; next: number }>
  clear(): Promise<void>
}

const ActivityRecorder = registerPlugin<ActivityRecorderPlugin>('ActivityRecorder')

/** Clave de localStorage: el usuario ya leyó la explicación de permisos. */
export const RATIONALE_KEY = 'pedalmap.recording.rationale.v1'

export function toTrackPoint(p: NativePoint): ActivityTrackPoint | null {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng) || !Number.isFinite(p.t)) return null
  const point: ActivityTrackPoint = {
    position: { lat: p.lat, lng: p.lng },
    recordedAt: new Date(p.t).toISOString(),
  }
  if (typeof p.alt === 'number' && Number.isFinite(p.alt)) point.elevationMeters = p.alt
  if (typeof p.acc === 'number' && Number.isFinite(p.acc)) point.accuracyMeters = p.acc
  return point
}

/**
 * Añade al track los puntos nuevos del servicio pasando el mismo filtro de ruido GPS
 * que la grabación web (`accept`). Devuelve el mismo array si no entra ninguno.
 */
export function appendNativePoints(
  prev: ActivityTrackPoint[],
  points: NativePoint[],
  accept: (track: ActivityTrackPoint[], sample: { position: { lat: number; lng: number }; accuracyMeters?: number }) => boolean,
): ActivityTrackPoint[] {
  let next = prev
  for (const raw of points) {
    const point = toTrackPoint(raw)
    if (!point || !accept(next, point)) continue
    if (next === prev) next = [...prev]
    next.push(point)
  }
  return next
}

function isAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

export const nativeRecorder = {
  async available(): Promise<boolean> {
    if (!isAndroidApp()) return false
    try {
      return (await ActivityRecorder.isAvailable()).available
    } catch {
      return false
    }
  },
  requestPermissions: () => ActivityRecorder.requestRecordingPermissions(),
  start: (activityId: string) => ActivityRecorder.start({ activityId }),
  pause: () => ActivityRecorder.pause(),
  resume: () => ActivityRecorder.resume(),
  stop: () => ActivityRecorder.stop(),
  getState: () => ActivityRecorder.getState(),
  /** Lee todos los puntos desde `from` (en tandas de 5.000). */
  async readFrom(from: number): Promise<{ points: NativePoint[]; next: number }> {
    const all: NativePoint[] = []
    let cursor = from
    for (let i = 0; i < 100; i++) {
      const page = await ActivityRecorder.getPoints({ from: cursor })
      all.push(...page.points)
      const read = page.next - cursor
      cursor = Math.max(cursor, page.next)
      if (read < 5000) break
    }
    return { points: all, next: cursor }
  },
  clear: () => ActivityRecorder.clear(),
}
