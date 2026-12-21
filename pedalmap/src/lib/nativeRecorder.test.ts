import { describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
  registerPlugin: () => ({}),
}))

import type { ActivityTrackPoint } from '@/domain/types'
import { appendNativePoints, nativeRecorder, toTrackPoint } from './nativeRecorder'

describe('grabación nativa en segundo plano (A04)', () => {
  it('convierte los puntos del servicio al track de la actividad', () => {
    expect(toTrackPoint({ t: 1_700_000_000_000, lat: 40.4, lng: -3.7, alt: 650.5, acc: 4 })).toEqual({
      position: { lat: 40.4, lng: -3.7 },
      elevationMeters: 650.5,
      accuracyMeters: 4,
      recordedAt: '2023-11-14T22:13:20.000Z',
    })
    const bare = toTrackPoint({ t: 0, lat: 1, lng: 2 })
    expect(bare).toEqual({ position: { lat: 1, lng: 2 }, recordedAt: '1970-01-01T00:00:00.000Z' })
    expect(toTrackPoint({ t: 0, lat: Number.NaN, lng: 2 })).toBeNull()
  })

  it('aplica el mismo filtro de ruido que la web y no copia si no entra nada', () => {
    // Filtro de ejemplo: acepta si se mueve en latitud y la precisión es buena.
    const accept = (track: ActivityTrackPoint[], s: { position: { lat: number }; accuracyMeters?: number }) =>
      (s.accuracyMeters ?? 0) <= 50 &&
      (track.length === 0 || track[track.length - 1].position.lat !== s.position.lat)
    const prev: ActivityTrackPoint[] = [{ position: { lat: 1, lng: 1 }, recordedAt: 'x' }]
    const next = appendNativePoints(
      prev,
      [
        { t: 1, lat: 1, lng: 1 }, // repetido
        { t: 2, lat: 2, lng: 1, acc: 200 }, // impreciso
        { t: 3, lat: 2, lng: 1, acc: 5 },
        { t: 4, lat: 3, lng: 1 },
      ],
      accept,
    )
    expect(next.map((p) => p.position.lat)).toEqual([1, 2, 3])
    expect(prev).toHaveLength(1)
    expect(appendNativePoints(prev, [{ t: 5, lat: 1, lng: 1 }], accept)).toBe(prev)
  })

  it('en la web no hay servicio nativo (se graba como siempre)', async () => {
    await expect(nativeRecorder.available()).resolves.toBe(false)
  })
})
