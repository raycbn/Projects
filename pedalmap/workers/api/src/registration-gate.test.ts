import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Env } from './types'
import type { FirebaseIdentity } from './firebaseAuth'
import { verifyFirebaseIdToken } from './firebaseAuth'
import { requireFirebaseUser, requireRegisteredAccount } from './index'

vi.mock('./firebaseAuth', () => ({
  verifyFirebaseIdToken: vi.fn(),
}))

const verifyToken = vi.mocked(verifyFirebaseIdToken)

function identity(isAnonymous: boolean): FirebaseIdentity {
  return {
    uid: isAnonymous ? 'guest-uid' : 'registered-uid',
    email: isAnonymous ? undefined : 'rider@example.com',
    emailVerified: !isAnonymous,
    isAnonymous,
  }
}

function authRequest() {
  return new Request('https://pedalmap-api.test/valhalla/bike-route', {
    method: 'POST',
    headers: { Authorization: 'Bearer synthetic-test-token' },
  })
}

describe('registered-account feature gate', () => {
  beforeEach(() => vi.resetAllMocks())

  it('rejects requests without a Firebase token', async () => {
    verifyToken.mockRejectedValue(new Error('missing token'))

    const response = await requireFirebaseUser(
      { FIREBASE_PROJECT_ID: 'pedalmap-qa' } as Env,
      authRequest(),
    )

    expect(response).toBeInstanceOf(Response)
    expect((response as Response).status).toBe(401)
    await expect((response as Response).json()).resolves.toMatchObject({
      code: 'auth_required',
    })
  })

  it('rejects a valid Firebase anonymous token from feature APIs', async () => {
    verifyToken.mockResolvedValue(identity(true))

    const response = await requireFirebaseUser(
      { FIREBASE_PROJECT_ID: 'pedalmap-qa' } as Env,
      authRequest(),
    )

    expect(response).toBeInstanceOf(Response)
    expect((response as Response).status).toBe(403)
    await expect((response as Response).json()).resolves.toMatchObject({
      code: 'registration_required',
    })
  })

  it('allows registered Free and Premium accounts through the feature gate', async () => {
    const registered = identity(false)
    verifyToken.mockResolvedValue(registered)

    await expect(
      requireFirebaseUser(
        { FIREBASE_PROJECT_ID: 'pedalmap-qa' } as Env,
        authRequest(),
      ),
    ).resolves.toEqual(registered)
  })

  it('keeps the explicit registered-account helper fail-closed for guests', async () => {
    const response = requireRegisteredAccount(identity(true))

    expect(response).not.toBeNull()
    expect(response?.status).toBe(403)
    await expect(response?.json()).resolves.toMatchObject({
      code: 'registration_required',
    })
  })

  it('allows a registered account through the explicit account gate', () => {
    expect(requireRegisteredAccount(identity(false))).toBeNull()
  })
})
