import { describe, expect, it } from 'vitest'
import {
  instagramUrl,
  parseInstagramHandle,
  parseStravaId,
  publishableMilestones,
  sameList,
  stravaUrl,
} from '@/lib/profileExtras'

describe('profile extras', () => {
  it('parses Strava profile links or ids', () => {
    expect(parseStravaId('https://www.strava.com/athletes/123456?utm=x')).toBe('123456')
    expect(parseStravaId('123456')).toBe('123456')
    expect(parseStravaId('https://evil.example/athletes/1')).toBeNull()
    expect(parseStravaId('')).toBeNull()
    expect(stravaUrl('123456')).toBe('https://www.strava.com/athletes/123456')
    expect(parseStravaId('Check out Ray Vega on Strava\nhttps://strava.app.link/JYMjnMtOI8b')).toBe('app:JYMjnMtOI8b')
    expect(parseStravaId('strava.app.link/JYMjnMtOI8b')).toBe('app:JYMjnMtOI8b')
    expect(parseStravaId('https://strava.app.link/ab')).toBeNull()
    expect(parseStravaId('https://evil.app.link/JYMjnMtOI8b')).toBeNull()
    expect(stravaUrl('app:JYMjnMtOI8b')).toBe('https://strava.app.link/JYMjnMtOI8b')
  })

  it('parses Instagram handles and rejects anything else', () => {
    expect(parseInstagramHandle('@ray.vega')).toBe('ray.vega')
    expect(parseInstagramHandle('https://instagram.com/pedalmap.es/')).toBe('pedalmap.es')
    expect(parseInstagramHandle('javascript:alert(1)')).toBeNull()
    expect(parseInstagramHandle('a b')).toBeNull()
    expect(instagramUrl('pedalmap.es')).toBe('https://www.instagram.com/pedalmap.es/')
  })

  it('keeps only known milestones and compares lists', () => {
    expect(publishableMilestones(['km_100', 'x', 'km_100', 'first_ride'])).toEqual(['km_100', 'first_ride'])
    expect(sameList(['a', 'b'], ['b', 'a'])).toBe(true)
    expect(sameList(['a'], undefined)).toBe(false)
  })
})
