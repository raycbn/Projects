import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  doc: vi.fn(),
  getDb: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  serverTimestamp: vi.fn(),
  setDoc: vi.fn(),
}))

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  getDocsFromServer: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  serverTimestamp: mocks.serverTimestamp,
  setDoc: mocks.setDoc,
  where: vi.fn(),
  writeBatch: vi.fn(),
}))

vi.mock('@/lib/firebase', () => ({
  getDb: mocks.getDb,
  isFirebaseConfigured: vi.fn(() => true),
}))

vi.mock('@/services/RouteRepository', () => ({
  routeRepository: {},
}))

import { CommunityService } from '@/services/CommunityService'

describe('CommunityService public profiles', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.doc.mockReturnValue({ path: 'publicProfiles/qa-user' })
    mocks.getDb.mockReturnValue({})
    mocks.getDoc.mockResolvedValue({ data: () => undefined, exists: () => false })
    mocks.getDocs.mockResolvedValue({ size: 0, docs: [] })
    mocks.serverTimestamp.mockReturnValue('server-timestamp')
  })

  it('omits photoURL when it is undefined so Firestore merge writes remain valid', async () => {
    const service = new CommunityService()

    await service.upsertPublicProfile({
      uid: 'qa-user',
      displayName: 'QA cyclist',
      photoURL: undefined,
      email: 'qa@example.com',
    })

    expect(mocks.setDoc).toHaveBeenCalledOnce()
    const payload = mocks.setDoc.mock.calls[0]?.[1] as Record<string, unknown>
    expect(payload).not.toHaveProperty('photoURL')
    expect(payload).toMatchObject({
      displayName: 'QA cyclist',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
    })
  })

  it('derives followingCount from actual follow edges rather than the stored profile counter', async () => {
    mocks.doc.mockReturnValue({ path: 'publicProfiles/qa-user' })
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      id: 'qa-user',
      data: () => ({
        displayName: 'QA cyclist',
        isPublic: true,
        followersCount: 4,
        followingCount: 999,
        routesPublicCount: 2,
      }),
    })
    mocks.getDocs.mockResolvedValue({ size: 3, docs: [] })

    const service = new CommunityService()
    const profile = await service.getPublicProfile('qa-user')

    expect(profile?.followersCount).toBe(4)
    expect(profile?.followingCount).toBe(3)
    expect(mocks.getDocs).toHaveBeenCalledOnce()
  })
})

describe('CommunityService public profile names', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.doc.mockReturnValue({ path: 'publicProfiles/qa-user' })
    mocks.getDb.mockReturnValue({})
    mocks.serverTimestamp.mockReturnValue('server-timestamp')
  })

  it('keeps an edited public name instead of the account name', async () => {
    mocks.getDoc.mockResolvedValue({ data: () => ({ displayName: 'Ray Vega MTB' }), exists: () => true })
    await new CommunityService().upsertPublicProfile({ uid: 'qa-user', displayName: 'Ray Vega', email: 'r@x.es' })
    expect((mocks.setDoc.mock.calls[0]?.[1] as Record<string, unknown>).displayName).toBe('Ray Vega MTB')
  })

  it('applies the name chosen in «Editar perfil»', async () => {
    mocks.getDoc.mockResolvedValue({ data: () => ({ displayName: 'Ray Vega' }), exists: () => true })
    await new CommunityService().upsertPublicProfile({
      uid: 'qa-user',
      displayName: 'Ray Vega',
      displayNameOverride: '  Ray · PedalMap  ',
      avatar: 'data:image/webp;base64,AA',
    })
    const payload = mocks.setDoc.mock.calls[0]?.[1] as Record<string, unknown>
    expect(payload.displayName).toBe('Ray · PedalMap')
    expect(payload.avatar).toBe('data:image/webp;base64,AA')
  })
})
