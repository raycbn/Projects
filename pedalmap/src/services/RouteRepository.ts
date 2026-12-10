import { downsampleElevation, ELEVATION_MAX_POINTS, ELEVATION_OPTION_MAX_POINTS } from '@/lib/elevationSampling'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocsFromCache,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import type { RouteAlternative, RouteDraft, RouteDraftSegment, SavedRoute } from '@/domain/types'
import { FREE_LIMITS } from '@/domain/types'
import { getDb, isFirebaseConfigured } from '@/lib/firebase'
import { createShareSlug } from '@/lib/share'
import { routingAuthHeaders } from '@/lib/routingAuth'
import { t } from '@/i18n/i18n'

function monthKey(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function toIso(value: Timestamp | string | undefined): string {
  if (!value) return new Date().toISOString()
  if (typeof value === 'string') return value
  return value.toDate().toISOString()
}

/** Firestore rejects `undefined` field values — strip recursively before writes. */
export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (nested === undefined) continue
      if (typeof nested === 'number' && !Number.isFinite(nested)) continue
      out[key] = stripUndefinedDeep(nested)
    }
    return out as T
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return 0 as T
  }
  return value
}

function downsampleCoords(
  coords: [number, number][],
  maxPoints: number,
): [number, number][] {
  if (coords.length <= maxPoints) return coords
  const out: [number, number][] = []
  const step = (coords.length - 1) / (maxPoints - 1)
  for (let i = 0; i < maxPoints; i += 1) {
    const idx = Math.min(coords.length - 1, Math.round(i * step))
    out.push(coords[idx]!)
  }
  return out
}

/** Firestore forbids nested arrays — store LineString coords as objects. */
export type StoredLngLat = { lng: number; lat: number }

export function coordsToStored(coords: [number, number][]): StoredLngLat[] {
  return coords
    .map(([lng, lat]) => ({ lng: Number(lng), lat: Number(lat) }))
    .filter((c) => Number.isFinite(c.lng) && Number.isFinite(c.lat))
}

export function coordsFromStored(raw: unknown): [number, number][] {
  if (!Array.isArray(raw)) return []
  const out: [number, number][] = []
  for (const item of raw) {
    if (Array.isArray(item) && item.length >= 2) {
      const lng = Number(item[0])
      const lat = Number(item[1])
      if (Number.isFinite(lng) && Number.isFinite(lat)) out.push([lng, lat])
      continue
    }
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>
      const lng = Number(rec.lng ?? rec[0])
      const lat = Number(rec.lat ?? rec[1])
      if (Number.isFinite(lng) && Number.isFinite(lat)) out.push([lng, lat])
    }
  }
  return out
}

export function geometryToStored(
  geometry: { type?: string; coordinates?: [number, number][] } | undefined,
  maxPoints: number,
): { type: 'LineString'; coordinates: StoredLngLat[] } {
  const coords = downsampleCoords(
    (geometry?.coordinates ?? []) as [number, number][],
    maxPoints,
  )
  return { type: 'LineString', coordinates: coordsToStored(coords) }
}

export function geometryFromStored(raw: unknown): SavedRoute['geometry'] {
  const data = (raw && typeof raw === 'object' ? raw : {}) as {
    type?: string
    coordinates?: unknown
  }
  return {
    type: 'LineString',
    coordinates: coordsFromStored(data.coordinates),
  }
}

export function hydrateRouteSegments(raw: unknown): RouteDraftSegment[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const segments = raw.flatMap((value): RouteDraftSegment[] => {
    if (!value || typeof value !== 'object') return []
    const segment = value as Record<string, unknown>
    const id = typeof segment.id === 'string' ? segment.id.slice(0, 120) : ''
    const fromWaypointId =
      typeof segment.fromWaypointId === 'string' ? segment.fromWaypointId.slice(0, 120) : ''
    const toWaypointId =
      typeof segment.toWaypointId === 'string' ? segment.toWaypointId.slice(0, 120) : ''
    const mode = segment.mode
    if (!id || !fromWaypointId || !toWaypointId || (mode !== 'automatic' && mode !== 'manual')) {
      return []
    }
    const geometry = geometryFromStored(segment.geometry)
    if (geometry.coordinates.length < 2) return []
    return [{
      id,
      fromWaypointId,
      toWaypointId,
      mode,
      geometry,
    }]
  })
  return segments.length ? segments.slice(0, 8) : undefined
}

/**
 * Persist only what the shared/saved route page needs.
 * Keep slim routeOptions (2–3) so Abrir from Mis rutas still offers variantes.
 */
export function toPersistedDraft(draft: RouteDraft): Record<string, unknown> {
  const title = String(draft.title || 'Ruta').slice(0, 120)
  const surfaceEdges = (draft.surfaceEdges ?? [])
    .slice(0, 400)
    .map((e) => ({
      length: e.length,
      surface: e.surface,
      road_class: e.road_class,
      use: e.use,
      cycle_lane: e.cycle_lane,
    }))
  const routeSegments = (draft.routeSegments ?? [])
    .slice(0, 8)
    .map((segment) =>
      stripUndefinedDeep({
        id: segment.id.slice(0, 120),
        fromWaypointId: segment.fromWaypointId.slice(0, 120),
        toWaypointId: segment.toWaypointId.slice(0, 120),
        mode: segment.mode,
        geometry: geometryToStored(segment.geometry, 1000),
        elevationProfile: segment.elevationProfile
          ? downsampleElevation(segment.elevationProfile, ELEVATION_OPTION_MAX_POINTS)
          : undefined,
        stats: segment.stats,
        instructions: segment.instructions?.slice(0, 30),
        maneuvers: segment.maneuvers?.slice(0, 40),
        surfaceEdges: segment.surfaceEdges?.slice(0, 100),
      }),
    )
  const slimOptions = (draft.routeOptions ?? [])
    .slice(0, 3)
    .map((opt) =>
      stripUndefinedDeep({
        id: opt.id,
        label: opt.label,
        rank: opt.rank,
        stats: opt.stats,
        geometry: geometryToStored(opt.geometry, 700),
        elevationProfile: downsampleElevation(opt.elevationProfile ?? [], ELEVATION_OPTION_MAX_POINTS),
        instructions: (opt.instructions ?? []).slice(0, 20),
        maneuvers: opt.maneuvers?.slice(0, 80),
      }),
    )
  const slimAlts =
    slimOptions.length > 1
      ? undefined
      : (draft.alternatives ?? []).slice(0, 2).map((opt) =>
          stripUndefinedDeep({
            id: opt.id,
            label: opt.label,
            rank: opt.rank,
            stats: opt.stats,
            geometry: geometryToStored(opt.geometry, 700),
            elevationProfile: downsampleElevation(opt.elevationProfile ?? [], ELEVATION_OPTION_MAX_POINTS),
            instructions: (opt.instructions ?? []).slice(0, 20),
            maneuvers: opt.maneuvers?.slice(0, 80),
          }),
        )
  return stripUndefinedDeep({
    title,
    description: draft.description,
    type: draft.type,
    bikeType: draft.bikeType,
    preferences: draft.preferences ?? [],
    waypoints: draft.waypoints ?? [],
    geometry: geometryToStored(draft.geometry, 3500),
    elevationProfile: downsampleElevation(draft.elevationProfile ?? [], ELEVATION_MAX_POINTS),
    stats: draft.stats,
    circularDistanceMeters: draft.circularDistanceMeters,
    targetElevationGainMeters: draft.targetElevationGainMeters,
    circularSeed: draft.circularSeed,
    // Keep turn-by-turn for navigation after Abrir (cap size).
    instructions: (draft.instructions ?? []).slice(0, 120),
    maneuvers: draft.maneuvers?.slice(0, 120),
    // Lean surface attrs so Abrir guardada keeps the paint overlay.
    surfaceEdges: surfaceEdges.length ? surfaceEdges : undefined,
    routeSegments: routeSegments.length ? routeSegments : undefined,
    selectedOptionId: draft.selectedOptionId,
    routeOptions: slimOptions.length > 1 ? slimOptions : undefined,
    alternatives: slimAlts?.length ? slimAlts : undefined,
    bestWindWindow: draft.bestWindWindow,
  })
}

/** Slim payload for Worker Admin publish (WhatsApp share). */
export function toSharePublishPayload(
  draft: RouteDraft,
  options?: { routeId?: string | null },
): Record<string, unknown> {
  const persisted = toPersistedDraft(draft)
  return stripUndefinedDeep({
    ...persisted,
    // Even slimmer for the API body.
    elevationProfile: downsampleElevation(
      (persisted.elevationProfile as unknown[]) ?? [],
      1200,
    ),
    geometry: geometryToStored(draft.geometry, 2500),
    routeId: options?.routeId || undefined,
  })
}

function firestoreErrorMessage(error: unknown): string {
  if (!error) return 'unknown'
  if (typeof error === 'string' && error.trim()) return error
  if (typeof error === 'object') {
    const e = error as { code?: string; message?: string; name?: string }
    const parts = [e.code, e.message || e.name].filter((p) => typeof p === 'string' && p.trim())
    if (parts.length) return parts.join(' · ')
  }
  if (error instanceof Error && error.message) return error.message
  try {
    return JSON.stringify(error).slice(0, 200)
  } catch {
    return 'unknown'
  }
}

function apiBase(): string | undefined {
  const proxy =
    import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL
  if (typeof proxy !== 'string' || !proxy.trim()) return undefined
  return proxy.trim().replace(/\/+$/, '')
}

export class RouteRepository {
  isConfigured(): boolean {
    return isFirebaseConfigured()
  }

  /** Lo guardado en el móvil (caché de Firestore en la app), al instante; null si no hay nada. */
  async listByUserCached(userId: string): Promise<SavedRoute[] | null> {
    try {
      const q = query(collection(getDb(), 'routes'), where('userId', '==', userId))
      const snap = await getDocsFromCache(q)
      if (snap.empty) return null
      return snap.docs
        .map((d) => this.mapDoc(d.id, d.data()))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    } catch {
      return null
    }
  }

  async listByUser(userId: string): Promise<SavedRoute[]> {
    const q = query(collection(getDb(), 'routes'), where('userId', '==', userId))
    const snap = await getDocs(q)
    return snap.docs
      .map((d) => this.mapDoc(d.id, d.data()))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

async listPublicByUserIds(userIds: string[], max = 40): Promise<SavedRoute[]> {
    // Must include isPublic==true in the query: non-owners cannot list another
    // user's private routes, so a bare userId query is denied by security rules.
    // Composite index: isPublic + userId (firestore.indexes.json).
    const ids = [...new Set(userIds.filter(Boolean))].slice(0, 20)
    if (!ids.length) return []
    const rows: SavedRoute[] = []
    await Promise.all(
      ids.map(async (userId) => {
        try {
          const q = query(
            collection(getDb(), 'routes'),
            where('userId', '==', userId),
            where('isPublic', '==', true),
          )
          const snap = await getDocs(q)
          for (const d of snap.docs) {
            rows.push(this.mapDoc(d.id, d.data()))
          }
        } catch (err) {
          console.warn('[routes] listPublicByUserIds composite failed', userId, err)
          try {
            const all = await this.listPublic(Math.max(max * 2, 40))
            for (const route of all) {
              if (route.userId === userId) rows.push(route)
            }
          } catch (fallbackErr) {
            console.warn('[routes] listPublicByUserIds fallback', userId, fallbackErr)
          }
        }
      }),
    )
    const byId = new Map(rows.map((r) => [r.id, r]))
    return [...byId.values()]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, max)
  }

  async listPublic(max = 40): Promise<SavedRoute[]> {
    const q = query(
      collection(getDb(), 'routes'),
      where('isPublic', '==', true),
    )
    const snap = await getDocs(q)
    return snap.docs
      .map((d) => this.mapDoc(d.id, d.data()))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, max)
  }

  async getById(routeId: string): Promise<SavedRoute | null> {
    const snap = await getDoc(doc(getDb(), 'routes', routeId))
    if (!snap.exists()) return null
    return this.mapDoc(snap.id, snap.data())
  }

  async getByShareSlug(shareSlug: string): Promise<SavedRoute | null> {
    // Prefer routeShares lookup — no composite index required; public-readable.
    try {
      const shareSnap = await getDoc(doc(getDb(), 'routeShares', shareSlug))
      if (shareSnap.exists()) {
        const data = shareSnap.data() as Record<string, unknown>
        const routeId = String(data.routeId || '')
        if (routeId) {
          const route = await this.getById(routeId)
          if (route?.isPublic) return route
        }
        // Embedded snapshot (Worker publish) — enough to render /route/:slug.
        if (data.geometry && data.stats && data.waypoints) {
          return this.mapDoc(routeId || shareSlug, {
            ...data,
            userId: String(data.userId || 'public'),
            isPublic: true,
            shareSlug,
          })
        }
      }
    } catch (err) {
      console.warn('[routes] routeShares lookup', err)
    }

    // Fallback for older shares / missing routeShares doc.
    try {
      const q = query(
        collection(getDb(), 'routes'),
        where('shareSlug', '==', shareSlug),
        where('isPublic', '==', true),
      )
      const snap = await getDocs(q)
      const first = snap.docs[0]
      if (!first) return null
      return this.mapDoc(first.id, first.data())
    } catch (err) {
      console.warn('[routes] shareSlug query', err)
      return null
    }
  }

  /**
   * Publish a public share link via Worker Admin (bypasses client rule quirks).
   * Falls back to direct Firestore if the Worker is unavailable.
   */
  async publishForShare(
    userId: string,
    draft: RouteDraft,
    options?: { routeId?: string | null },
  ): Promise<{ shareSlug: string; routeId: string }> {
    let wasPublic = false
    if (options?.routeId) {
      const existing = await this.getById(options.routeId)
      wasPublic = Boolean(existing?.isPublic)
    }

    const payload = toSharePublishPayload(draft, { routeId: options?.routeId })
    const base = apiBase()
    let result: { shareSlug: string; routeId: string } | null = null

    if (base) {
      try {
        const res = await fetch(`${base}/routes/publish`, {
          method: 'POST',
          headers: await routingAuthHeaders(),
          body: JSON.stringify(payload),
        })
        const body = (await res.json().catch(() => ({}))) as {
          ok?: boolean
          shareSlug?: string
          routeId?: string
          error?: string
          code?: string
        }
        if (res.ok && body.shareSlug && body.routeId) {
          result = { shareSlug: body.shareSlug, routeId: body.routeId }
        } else {
          const detail = body.error || body.code || `http_${res.status}`
          console.warn('[routes] worker publish failed', detail)
          if (res.status === 401 || res.status === 400) {
            throw new Error(`save_failed:${detail}`)
          }
          throw new Error(`worker_publish:${detail}`)
        }
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('save_failed:')) throw error
        if (result) {
          /* already have result */
        } else {
          console.warn('[routes] worker publish error, falling back to client', error)
        }
      }
    }

    if (!result) {
      // Client fallback (older deploys / Worker down).
      if (options?.routeId) {
        const shareSlug = await this.makePublic(options.routeId, userId)
        return { shareSlug, routeId: options.routeId }
      }
      const saved = await this.save(userId, draft, { isPublic: true })
      if (!saved.shareSlug) throw new Error('missing_slug')
      return { shareSlug: saved.shareSlug, routeId: saved.id }
    }

    // Worker publish path: makePublic already bumps when used as fallback.
    if (!wasPublic) {
      await this.bumpRoutesPublicCount(userId, 1)
    }
    return result
  }

  /**
   * Transactional save: enforce Free save cap + bump usage.routesSaved atomically.
   * Firestore rules also reject creates over the Free limit.
   */
  async save(userId: string, draft: RouteDraft, options?: { isPublic?: boolean }): Promise<SavedRoute> {
    const shareSlug = createShareSlug(draft.title)
    const db = getDb()
    const userRef = doc(db, 'users', userId)
    const routeRef = doc(collection(db, 'routes'))
    const isPublic = options?.isPublic ?? false
    const nowIso = new Date().toISOString()
    const payload = toPersistedDraft(draft)

    try {
      await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef)
        const usage = (userSnap.data()?.usage as
          | { routesCreatedThisMonth?: number; routesSaved?: number; monthKey?: string }
          | undefined) ?? {
          routesCreatedThisMonth: 0,
          routesSaved: 0,
          monthKey: monthKey(),
        }
        const plan = (userSnap.data()?.plan as 'free' | 'premium' | undefined) ?? 'free'
        const saved = usage.routesSaved ?? 0
        if (plan !== 'premium' && saved >= FREE_LIMITS.maxRoutesSaved) {
          throw new Error('save_limit')
        }

        tx.set(routeRef, {
          ...payload,
          userId,
          isPublic,
          shareSlug,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        tx.set(
          userRef,
          {
            usage: {
              routesCreatedThisMonth: usage.routesCreatedThisMonth ?? 0,
              routesSaved: saved + 1,
              monthKey: usage.monthKey ?? monthKey(),
              lastRouteMutationRouteId: routeRef.id,
            },
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        )
      })
    } catch (error) {
      if (error instanceof Error && error.message === 'save_limit') throw error
      console.error('[routes] save failed', firestoreErrorMessage(error), error)
      throw new Error(`save_failed:${firestoreErrorMessage(error)}`)
    }

    if (isPublic) {
      try {
        await setDoc(doc(db, 'routeShares', shareSlug), {
          routeId: routeRef.id,
          userId,
          createdAt: serverTimestamp(),
        })
      } catch (error) {
        console.error('[routes] routeShares write failed', firestoreErrorMessage(error), error)
        throw new Error(`save_failed:${firestoreErrorMessage(error)}`)
      }
      await this.bumpRoutesPublicCount(userId, 1)
    }

    return {
      ...draft,
      title: String(payload.title || draft.title),
      id: routeRef.id,
      userId,
      isPublic,
      shareSlug,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
  }

  async update(routeId: string, userId: string, draft: Partial<RouteDraft> | RouteDraft): Promise<void> {
    const ref = doc(getDb(), 'routes', routeId)
    const existing = await getDoc(ref)
    if (!existing.exists() || existing.data().userId !== userId) {
      throw new Error(t('perm.editRoute'))
    }
    const payload =
      'geometry' in draft && draft.geometry
        ? toPersistedDraft(draft as RouteDraft)
        : stripUndefinedDeep(draft)
    await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() })
  }

  async setWindAlertEnabled(routeId: string, userId: string, enabled: boolean): Promise<void> {
    const ref = doc(getDb(), 'routes', routeId)
    const existing = await getDoc(ref)
    if (!existing.exists() || existing.data().userId !== userId) {
      throw new Error(t('perm.editRoute'))
    }

    const base = apiBase()
    if (!base) throw new Error('wind_alert_service_unavailable')

    const response = await fetch(`${base}/routes/wind-alert`, {
      method: 'POST',
      headers: await routingAuthHeaders(),
      body: JSON.stringify({ routeId, enabled }),
    })
    const result = (await response.json().catch(() => ({}))) as {
      ok?: boolean
      code?: string
      error?: string
    }
    if (!response.ok || result.ok !== true) {
      throw new Error(result.code || result.error || `wind_alert_http_${response.status}`)
    }
  }

  async duplicate(userId: string, route: SavedRoute): Promise<SavedRoute> {
    const draft: RouteDraft = {
      title: `${route.title} (copia)`,
      description: route.description,
      type: route.type,
      bikeType: route.bikeType,
      preferences: route.preferences,
      waypoints: route.waypoints,
      geometry: route.geometry,
      elevationProfile: route.elevationProfile,
      stats: route.stats,
      circularDistanceMeters: route.circularDistanceMeters,
      instructions: route.instructions,
      maneuvers: route.maneuvers,
      surfaceEdges: route.surfaceEdges,
      routeSegments: route.routeSegments,
    }
    return this.save(userId, draft)
  }

  /** Delete route + decrement usage.routesSaved in one transaction. */
  async remove(routeId: string, userId: string): Promise<void> {
    const db = getDb()
    const routeRef = doc(db, 'routes', routeId)
    const userRef = doc(db, 'users', userId)
    let slug: string | undefined
    let wasPublic = false

    await runTransaction(db, async (tx) => {
      const existing = await tx.get(routeRef)
      if (!existing.exists() || existing.data().userId !== userId) {
        throw new Error(t('perm.deleteRoute'))
      }
      slug = existing.data().shareSlug as string | undefined
      wasPublic = Boolean(existing.data().isPublic)
      const userSnap = await tx.get(userRef)
      const usage = (userSnap.data()?.usage as
        | { routesCreatedThisMonth?: number; routesSaved?: number; monthKey?: string }
        | undefined) ?? {
        routesCreatedThisMonth: 0,
        routesSaved: 0,
        monthKey: monthKey(),
      }
      tx.delete(routeRef)
      tx.set(
        userRef,
        {
          usage: {
            routesCreatedThisMonth: usage.routesCreatedThisMonth ?? 0,
            routesSaved: Math.max(0, (usage.routesSaved ?? 0) - 1),
            monthKey: usage.monthKey ?? monthKey(),
            lastRouteMutationRouteId: routeId,
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      )
    })

    if (slug) {
      await deleteDoc(doc(db, 'routeShares', slug)).catch(() => undefined)
    }
    if (wasPublic) {
      await this.bumpRoutesPublicCount(userId, -1)
    }
  }

  async makePublic(routeId: string, userId: string): Promise<string> {
    const ref = doc(getDb(), 'routes', routeId)
    const existing = await getDoc(ref)
    if (!existing.exists() || existing.data().userId !== userId) {
      throw new Error(t('perm.shareRoute'))
    }
    const wasPublic = Boolean(existing.data().isPublic)
    const shareSlug = (existing.data().shareSlug as string) || createShareSlug(existing.data().title)
    try {
      await updateDoc(ref, { isPublic: true, shareSlug, updatedAt: serverTimestamp() })
      await setDoc(doc(getDb(), 'routeShares', shareSlug), {
        routeId,
        userId,
        createdAt: serverTimestamp(),
      })
      if (!wasPublic) {
        await this.bumpRoutesPublicCount(userId, 1)
      }
    } catch (error) {
      console.error('[routes] makePublic failed', firestoreErrorMessage(error), error)
      throw new Error(`save_failed:${firestoreErrorMessage(error)}`)
    }
    return shareSlug
  }

  /** Hide from Explorar / perfil público. Keeps the doc; share links stop resolving. */
  async makePrivate(routeId: string, userId: string): Promise<void> {
    const ref = doc(getDb(), 'routes', routeId)
    const existing = await getDoc(ref)
    if (!existing.exists() || existing.data().userId !== userId) {
      throw new Error(t('perm.editRoute'))
    }
    const wasPublic = Boolean(existing.data().isPublic)
    const slug = existing.data().shareSlug ? String(existing.data().shareSlug) : null
    try {
      await updateDoc(ref, { isPublic: false, updatedAt: serverTimestamp() })
      if (slug) {
        await deleteDoc(doc(getDb(), 'routeShares', slug)).catch(() => undefined)
      }
      if (wasPublic) {
        await this.bumpRoutesPublicCount(userId, -1)
      }
    } catch (error) {
      console.error('[routes] makePrivate failed', firestoreErrorMessage(error), error)
      throw new Error(`save_failed:${firestoreErrorMessage(error)}`)
    }
  }

  /** Keep publicProfiles.routesPublicCount in sync for perfil / Explorar ciclistas. */
  async bumpRoutesPublicCount(userId: string, delta: number): Promise<void> {
    if (!delta) return
    const ref = doc(getDb(), 'publicProfiles', userId)
    try {
      await runTransaction(getDb(), async (tx) => {
        const snap = await tx.get(ref)
        const current = Number(snap.data()?.routesPublicCount ?? 0) || 0
        tx.set(
          ref,
          {
            routesPublicCount: Math.max(0, current + delta),
            updatedAt: serverTimestamp(),
            ...(snap.exists() ? {} : { isPublic: true, followersCount: 0, followingCount: 0 }),
          },
          { merge: true },
        )
      })
    } catch (error) {
      console.warn('[routes] bumpRoutesPublicCount', firestoreErrorMessage(error), error)
    }
  }

  currentMonthKey(): string {
    return monthKey()
  }

  private mapDoc(id: string, data: Record<string, unknown>): SavedRoute {
    const hydrateOpt = (raw: unknown): RouteAlternative | null => {
      if (!raw || typeof raw !== 'object') return null
      const opt = raw as Partial<RouteAlternative> & { geometry?: unknown }
      if (!opt.id || !opt.stats || !opt.geometry) return null
      return {
        id: String(opt.id),
        label: String(opt.label ?? 'Opción'),
        rank: typeof opt.rank === 'number' ? opt.rank : undefined,
        geometry: geometryFromStored(opt.geometry),
        elevationProfile: opt.elevationProfile ?? [],
        stats: opt.stats,
        instructions: opt.instructions,
        maneuvers: opt.maneuvers,
        surfaceEdges: opt.surfaceEdges,
      }
    }
    const routeOptions = Array.isArray(data.routeOptions)
      ? data.routeOptions.map(hydrateOpt).filter((o): o is RouteAlternative => Boolean(o))
      : undefined
    const alternatives = Array.isArray(data.alternatives)
      ? data.alternatives.map(hydrateOpt).filter((o): o is RouteAlternative => Boolean(o))
      : undefined
    const routeSegments = hydrateRouteSegments(data.routeSegments)
    return {
      id,
      userId: String(data.userId),
      title: String(data.title ?? 'Ruta'),
      description: data.description ? String(data.description) : undefined,
      type: (data.type as SavedRoute['type']) ?? 'a_to_b',
      bikeType: (data.bikeType as SavedRoute['bikeType']) ?? 'road',
      preferences: (data.preferences as SavedRoute['preferences']) ?? [],
      waypoints: (data.waypoints as SavedRoute['waypoints']) ?? [],
      geometry: geometryFromStored(data.geometry),
      elevationProfile: (data.elevationProfile as SavedRoute['elevationProfile']) ?? [],
      stats: data.stats as SavedRoute['stats'],
      circularDistanceMeters: data.circularDistanceMeters as number | undefined,
      targetElevationGainMeters: data.targetElevationGainMeters as number | undefined,
      instructions: data.instructions as SavedRoute['instructions'] | undefined,
      maneuvers: data.maneuvers as SavedRoute['maneuvers'] | undefined,
      surfaceEdges: data.surfaceEdges as SavedRoute['surfaceEdges'] | undefined,
      routeSegments,
      routeOptions: routeOptions && routeOptions.length > 1 ? routeOptions : undefined,
      alternatives: alternatives?.length ? alternatives : undefined,
      selectedOptionId: data.selectedOptionId ? String(data.selectedOptionId) : undefined,
      bestWindWindow: data.bestWindWindow as SavedRoute['bestWindWindow'] | undefined,
      windAlertEnabled: Boolean(data.windAlertEnabled),
      isPublic: Boolean(data.isPublic),
      shareSlug: data.shareSlug ? String(data.shareSlug) : undefined,
      createdAt: toIso(data.createdAt as Timestamp | string | undefined),
      updatedAt: toIso(data.updatedAt as Timestamp | string | undefined),
    }
  }
}

export const routeRepository = new RouteRepository()
