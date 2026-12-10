/** Grabación en segundo plano en Android (servicio nativo RideTracking). */
import { Capacitor, registerPlugin } from '@capacitor/core'

export interface NativeRidePoint {
  lat: number
  lng: number
  alt?: number
  acc?: number
  time: number
}

interface RideTrackingPlugin {
  start(opts: { title: string }): Promise<void>
  stop(): Promise<void>
  drain(): Promise<{ points: NativeRidePoint[]; running: boolean }>
}

const RideTracking = registerPlugin<RideTrackingPlugin>('RideTracking')

interface NotifPlugin {
  requestPermissions(): Promise<unknown>
}
const Notif = registerPlugin<NotifPlugin>('LocalNotification')

/** Fuerza el diálogo de ubicación de Android (el GPS del navegador lo pide al usarse). */
function askLocationPermission(): Promise<void> {
  return new Promise((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        () => resolve(),
        () => resolve(),
        { enableHighAccuracy: true, timeout: 20000 },
      )
    } catch {
      resolve()
    }
  })
}

async function startWithPermissions(title: string) {
  try {
    await Notif.requestPermissions()
  } catch {
    /* sin permiso de avisos la grabación sigue, solo sin notificación visible */
  }
  try {
    await RideTracking.start({ title })
  } catch (err) {
    if (!String((err as Error)?.message ?? err).includes('permission')) throw err
    await askLocationPermission()
    await RideTracking.start({ title })
  }
}

export function nativeRideTrackingAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('RideTracking')
  } catch {
    return false
  }
}

export const rideTracking = {
  start: (title: string) => startWithPermissions(title),
  stop: () => RideTracking.stop(),
  drain: () => RideTracking.drain(),
}
