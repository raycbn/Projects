import { afterEach, describe, expect, it, vi } from 'vitest'
import { FallbackGeocodingProvider } from './FallbackGeocodingProvider'
import type { GeocodingProvider } from './GeocodingProvider'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FallbackGeocodingProvider error logging', () => {
  it('does not log upstream exception details while falling back', async () => {
    const sensitiveDetail = 'geocoder response token=do-not-disclose'
    const first = {
      name: 'primary-geocoder',
      isConfigured: () => true,
      search: vi.fn().mockRejectedValue(new Error(sensitiveDetail)),
    } satisfies GeocodingProvider
    const fallback = {
      name: 'fallback-geocoder',
      isConfigured: () => true,
      search: vi.fn().mockResolvedValue([{ label: 'Madrid', lat: 40.4168, lng: -3.7038 }] as any),
    } satisfies GeocodingProvider
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const result = await new FallbackGeocodingProvider([first, fallback]).search('Madrid')

    expect(result).toHaveLength(1)
    expect(consoleWarn).toHaveBeenCalledWith('[geocode] primary-geocoder failed, trying next')
    expect(JSON.stringify(consoleWarn.mock.calls)).not.toContain(sensitiveDetail)
  })

  it('returns an empty result when every configured geocoder has no matches', async () => {
    const first = {
      name: 'primary-geocoder',
      isConfigured: () => true,
      search: vi.fn().mockResolvedValue([]),
    } satisfies GeocodingProvider
    const fallback = {
      name: 'fallback-geocoder',
      isConfigured: () => true,
      search: vi.fn().mockResolvedValue([]),
    } satisfies GeocodingProvider

    const result = await new FallbackGeocodingProvider([first, fallback]).search('place-that-does-not-exist')

    expect(result).toEqual([])
    expect(first.search).toHaveBeenCalledOnce()
    expect(fallback.search).toHaveBeenCalledOnce()
  })
})
