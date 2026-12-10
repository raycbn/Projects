import { useCallback, useEffect, useRef, useState } from 'react'
import type { LatLng } from '@/domain/types'
import { nativeRideTrackingAvailable, rideTracking, type NativeRidePoint } from '@/lib/rideTracking'

export interface GeolocationSample {
  position: LatLng
  elevationMeters?: number
  accuracyMeters?: number
  recordedAt: string
}

function fromNative(p: NativeRidePoint): GeolocationSample {
  return {
    position: { lat: p.lat, lng: p.lng },
    elevationMeters: typeof p.alt === 'number' && Number.isFinite(p.alt) ? p.alt : undefined,
    accuracyMeters: typeof p.acc === 'number' && Number.isFinite(p.acc) ? p.acc : undefined,
    recordedAt: new Date(p.time).toISOString(),
  }
}

export interface GeolocationBatch {
  id: number
  samples: GeolocationSample[]
}

/**
 * GPS en vivo. `sample` es la última posición; `batch` trae TODAS las nuevas desde la
 * anterior (en Android, con `background: true`, se graba en segundo plano mediante un
 * servicio nativo y al volver a la app llegan juntas las posiciones acumuladas).
 */
export function useGeolocation(enabled: boolean, opts?: { background?: boolean; title?: string }) {
  const [sample, setSample] = useState<GeolocationSample | null>(null)
  const [batch, setBatch] = useState<GeolocationBatch | null>(null)
  const batchId = useRef(0)
  const background = opts?.background === true && nativeRideTrackingAvailable()
  const title = opts?.title ?? 'PedalMap'
  const [error, setError] = useState<string | null>(null)
  const [supported] = useState(() => typeof navigator !== 'undefined' && 'geolocation' in navigator)
  const watchId = useRef<number | null>(null)

  const stop = useCallback(() => {
    if (watchId.current !== null && supported) {
      navigator.geolocation.clearWatch(watchId.current)
      watchId.current = null
    }
  }, [supported])

  // Android: servicio en primer plano + recogida periódica de puntos.
  useEffect(() => {
    if (!enabled || !background) return
    let cancelled = false
    let timer: number | undefined
    const pull = async () => {
      try {
        const { points } = await rideTracking.drain()
        if (cancelled || !points.length) return
        const samples = points.map(fromNative)
        setError(null)
        batchId.current += 1
        setBatch({ id: batchId.current, samples })
        setSample(samples[samples.length - 1])
      } catch {
        /* siguiente intento */
      }
    }
    void rideTracking
      .start(title)
      .then(() => {
        timer = window.setInterval(() => void pull(), 1000)
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg.includes('permission') ? 'Activa el permiso de ubicación precisa para grabar' : msg)
      })
    const onVisible = () => {
      if (document.visibilityState === 'visible') void pull()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      if (timer) window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      void pull().finally(() => void rideTracking.stop().catch(() => undefined))
    }
  }, [enabled, background, title])

  useEffect(() => {
    if (!enabled || !supported || background) {
      stop()
      return
    }

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setError(null)
        const s: GeolocationSample = {
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          elevationMeters:
            typeof pos.coords.altitude === 'number' && Number.isFinite(pos.coords.altitude)
              ? pos.coords.altitude
              : undefined,
          accuracyMeters: pos.coords.accuracy,
          recordedAt: new Date(pos.timestamp).toISOString(),
        }
        setSample(s)
        batchId.current += 1
        setBatch({ id: batchId.current, samples: [s] })
      },
      (err) => {
        setError(err.message || 'No se pudo obtener la ubicación')
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 15000,
      },
    )

    return () => stop()
  }, [enabled, supported, stop, background])

  return { sample, batch, error, supported, stop }
}
