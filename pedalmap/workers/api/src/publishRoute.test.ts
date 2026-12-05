import { afterEach, describe, expect, it, vi } from 'vitest'
import * as firestore from './firestore'
import { handlePublishRoute } from './publishRoute'
import type { FirebaseIdentity } from './firebaseAuth'
import type { Env } from './types'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('handlePublishRoute maneuver sanitization', () => {
  it('accepts only valid positioned maneuvers and caps untrusted fields', async () => {
    const publish = vi.spyOn(firestore, 'publishPublicRouteShare').mockResolvedValue({
      routeId: 'route-1',
      shareSlug: 'route-slug',
    })
    const identity = {
      uid: 'maneuver-test-user',
      email: undefined,
      emailVerified: false,
      isAnonymous: false,
    } satisfies FirebaseIdentity
    const request = new Request('https://api.test/routes/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Route',
        type: 'a_to_b',
        bikeType: 'road',
        waypoints: [{ lat: 40.4, lng: -3.7 }, { lat: 40.41, lng: -3.69 }],
        geometry: { type: 'LineString', coordinates: [[-3.7, 40.4], [-3.69, 40.41]] },
        stats: { distanceMeters: 1000 },
        maneuvers: [
          {
            instruction: ' Turn right ',
            position: { lat: 40.405, lng: -3.695 },
            distanceMeters: 325.4,
            type: 9,
            streetNames: ['Calle Mayor', 42],
            roundaboutExitCount: 2,
            timeSeconds: 15.5,
            unexpected: 'discard-me',
          },
          {
            instruction: 'Invalid position',
            position: { lat: 200, lng: -3.69 },
            distanceMeters: 450,
          },
          {
            instruction: 'String coordinates are not accepted',
            position: { lat: '40.406', lng: -3.694 },
            distanceMeters: 500,
          },
        ],
      }),
    })

    const response = await handlePublishRoute(request, {} as Env, identity)
    expect(response.status).toBe(200)
    expect(publish).toHaveBeenCalledWith(
      {},
      'maneuver-test-user',
      expect.objectContaining({
        maneuvers: [
          {
            instruction: 'Turn right',
            position: { lat: 40.405, lng: -3.695 },
            distanceMeters: 325,
            type: 9,
            streetNames: ['Calle Mayor'],
            roundaboutExitCount: 2,
            timeSeconds: 15.5,
          },
        ],
      }),
    )
  })

  it('keeps only bounded, valid hybrid route segments on share publish', async () => {
    const publish = vi.spyOn(firestore, 'publishPublicRouteShare').mockResolvedValue({
      routeId: 'route-hybrid',
      shareSlug: 'route-hybrid',
    })
    const identity = {
      uid: 'hybrid-test-user',
      email: undefined,
      emailVerified: false,
      isAnonymous: false,
    } satisfies FirebaseIdentity
    const request = new Request('https://api.test/routes/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Hybrid route',
        type: 'a_to_b',
        bikeType: 'gravel',
        waypoints: [{ id: 'start' }, { id: 'end' }],
        geometry: { type: 'LineString', coordinates: [[-3.7, 40.4], [-3.69, 40.41]] },
        stats: { distanceMeters: 1000 },
        routeSegments: [
          {
            id: 'leg:start:end',
            fromWaypointId: 'start',
            toWaypointId: 'end',
            mode: 'manual',
            geometry: {
              type: 'LineString',
              coordinates: [
                { lng: -3.7, lat: 40.4 },
                { lng: -3.695, lat: 40.405 },
                { lng: -3.69, lat: 40.41 },
                { lng: 190, lat: 40.41 },
              ],
            },
            unexpected: 'discard-me',
          },
          {
            id: 'bad-mode',
            fromWaypointId: 'start',
            toWaypointId: 'end',
            mode: 'unvalidated-provider',
            geometry: { type: 'LineString', coordinates: [[-3.7, 40.4], [-3.69, 40.41]] },
          },
        ],
      }),
    })

    const response = await handlePublishRoute(request, {} as Env, identity)
    expect(response.status).toBe(200)
    expect(publish).toHaveBeenCalledWith(
      {},
      'hybrid-test-user',
      expect.objectContaining({
        routeSegments: [{
          id: 'leg:start:end',
          fromWaypointId: 'start',
          toWaypointId: 'end',
          mode: 'manual',
          geometry: {
            type: 'LineString',
            coordinates: [
              { lng: -3.7, lat: 40.4 },
              { lng: -3.695, lat: 40.405 },
              { lng: -3.69, lat: 40.41 },
            ],
          },
        }],
      }),
    )
  })
})

describe('handlePublishRoute error sanitization', () => {
  it('does not expose internal persistence details in the response or logs', async () => {
    const sensitiveDetail = 'Firestore write failed: token=do-not-disclose'
    vi.spyOn(firestore, 'publishPublicRouteShare').mockRejectedValue(new Error(sensitiveDetail))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const identity = {
      uid: 'publish-route-test-user',
      email: undefined,
      emailVerified: false,
      isAnonymous: false,
    } satisfies FirebaseIdentity
    const request = new Request('https://api.test/routes/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Test route',
        type: 'a_to_b',
        bikeType: 'road',
        waypoints: [{ lat: 40.4, lng: -3.7 }, { lat: 40.41, lng: -3.69 }],
        geometry: { type: 'LineString', coordinates: [[-3.7, 40.4], [-3.69, 40.41]] },
        stats: { distanceMeters: 1000 },
      }),
    })

    const response = await handlePublishRoute(request, {} as Env, identity)
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body).toEqual({
      error: 'No se pudo publicar la ruta en este momento.',
      code: 'publish_failed',
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
    expect(consoleError).toHaveBeenCalledWith('[publish-route] failed', { errorName: 'Error' })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveDetail)
  })
})
