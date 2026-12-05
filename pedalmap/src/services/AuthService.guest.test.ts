import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  configured: true,
  currentUser: null as null | {
    uid: string
    isAnonymous: boolean
    getIdToken: (forceRefresh?: boolean) => Promise<string>
  },
}))

vi.mock('@/lib/firebase', () => ({
  isFirebaseConfigured: () => state.configured,
  getFirebaseAuth: () => ({ currentUser: state.currentUser }),
}))

vi.mock('firebase/auth', () => ({
  signInAnonymously: vi.fn(),
}))

describe('routingAuthHeaders registered-account requirement', () => {
  beforeEach(() => {
    state.configured = true
    state.currentUser = null
    vi.resetModules()
  })

  it('does not create an anonymous session when signed out', async () => {
    const { routingAuthHeaders } = await import('@/lib/routingAuth')
    const { signInAnonymously } = await import('firebase/auth')

    await expect(routingAuthHeaders()).rejects.toMatchObject({
      code: 'registration_required',
    })
    expect(signInAnonymously).not.toHaveBeenCalled()
  })

  it('rejects legacy anonymous Firebase sessions', async () => {
    state.currentUser = {
      uid: 'legacy-guest',
      isAnonymous: true,
      getIdToken: vi.fn().mockResolvedValue('guest-token'),
    }
    const { routingAuthHeaders } = await import('@/lib/routingAuth')

    await expect(routingAuthHeaders()).rejects.toMatchObject({
      code: 'registration_required',
    })
  })

  it('sends a fresh token for a registered user', async () => {
    const getIdToken = vi.fn().mockResolvedValue('registered-token')
    state.currentUser = {
      uid: 'member-1',
      isAnonymous: false,
      getIdToken,
    }
    const { routingAuthHeaders } = await import('@/lib/routingAuth')

    await expect(routingAuthHeaders({ 'X-Test': 'yes' })).resolves.toMatchObject({
      Authorization: 'Bearer registered-token',
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Test': 'yes',
    })
    expect(getIdToken).toHaveBeenCalledWith(true)
  })

  it('keeps the isolated, unconfigured local E2E harness token-free', async () => {
    state.configured = false
    const { routingAuthHeaders } = await import('@/lib/routingAuth')

    await expect(routingAuthHeaders()).resolves.not.toHaveProperty('Authorization')
  })
})
