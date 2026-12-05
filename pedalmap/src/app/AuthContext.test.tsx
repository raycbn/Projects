import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  consumeCustomTokenFromUrl: vi.fn(),
  completeCustomToken: vi.fn(),
  completeGoogleRedirect: vi.fn(),
  ensureProfile: vi.fn(),
  watchProfile: vi.fn(),
  logout: vi.fn(),
  watch: vi.fn(),
}))

vi.mock('@/services/AuthService', () => ({
  authService: {
    watch: mocks.watch,
    ensureProfile: mocks.ensureProfile,
    watchProfile: mocks.watchProfile,
    logout: mocks.logout,
    completeCustomToken: mocks.completeCustomToken,
    completeGoogleRedirect: mocks.completeGoogleRedirect,
  },
  authErrorMessage: (_error: unknown, fallback: string) => fallback,
}))

vi.mock('@/lib/authBridge', () => ({
  consumeCustomTokenFromUrl: mocks.consumeCustomTokenFromUrl,
}))

vi.mock('@/lib/firebase', () => ({
  isFirebaseConfigured: () => true,
}))

vi.mock('@/lib/planSync', () => ({
  syncServerPlan: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
}))

import { AuthProvider, useAuth } from '@/app/AuthContext'

function AuthErrorProbe() {
  const { authError } = useAuth()
  return <div role="alert">{authError}</div>
}

function AuthStateProbe() {
  const { user, profile, logout } = useAuth()
  return (
    <>
      <div data-testid="auth-user">{user?.uid ?? 'signed-out'}</div>
      <div data-testid="auth-profile">{profile?.displayName ?? 'no-profile'}</div>
      <button type="button" onClick={() => void logout()}>Logout</button>
    </>
  )
}

describe('AuthProvider custom-token initialization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.removeItem('pm_dev_auth')
    let tokenAvailable = true
    mocks.consumeCustomTokenFromUrl.mockImplementation(() => {
      if (!tokenAvailable) return null
      tokenAvailable = false
      return 'mock-custom-token'
    })
    mocks.watch.mockReturnValue(vi.fn())
    mocks.ensureProfile.mockResolvedValue({
      uid: 'qa-user',
      email: 'qa@example.test',
      displayName: 'QA user',
    })
    mocks.watchProfile.mockReturnValue(vi.fn())
    mocks.logout.mockResolvedValue(undefined)
    mocks.completeGoogleRedirect.mockResolvedValue(null)
  })

  it('does not start Google redirect completion while StrictMode custom-token handoff is pending', async () => {
    let resolveCompletion!: () => void
    mocks.completeCustomToken.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveCompletion = resolve
      }),
    )

    render(
      <StrictMode>
        <AuthProvider>
          <div>auth test</div>
        </AuthProvider>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(mocks.consumeCustomTokenFromUrl).toHaveBeenCalledTimes(2)
      expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
    })

    expect(mocks.completeCustomToken).toHaveBeenCalledWith('mock-custom-token')
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()

    await act(async () => {
      resolveCompletion()
    })
  })

  it('shares the in-flight custom-token handoff across simultaneous providers', async () => {
    let resolveCompletion!: () => void
    mocks.completeCustomToken.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveCompletion = resolve
      }),
    )

    render(
      <>
        <AuthProvider>
          <div>provider one</div>
        </AuthProvider>
        <AuthProvider>
          <div>provider two</div>
        </AuthProvider>
      </>,
    )

    await waitFor(() => {
      expect(mocks.consumeCustomTokenFromUrl).toHaveBeenCalledTimes(2)
      expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
    })

    expect(mocks.completeCustomToken).toHaveBeenCalledWith('mock-custom-token')
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()

    await act(async () => {
      resolveCompletion()
    })

    expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()
  })

  it('releases the custom-token handoff after its provider unmounts while pending', async () => {
    let resolveCompletion!: () => void
    mocks.completeCustomToken.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveCompletion = resolve
      }),
    )

    const firstMount = render(
      <AuthProvider>
        <div>first auth mount</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(mocks.consumeCustomTokenFromUrl).toHaveBeenCalledOnce()
      expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
    })
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()

    firstMount.unmount()
    const secondMount = render(
      <AuthProvider>
        <div>auth mount during handoff</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(mocks.consumeCustomTokenFromUrl).toHaveBeenCalledTimes(2)
    })
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()

    await act(async () => {
      resolveCompletion()
    })
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()
    secondMount.unmount()

    render(
      <AuthProvider>
        <div>auth mount after handoff</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
    })
    expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
  })

  it('handles a handoff rejection after the original provider unmounts', async () => {
    let rejectCompletion!: (error: Error) => void
    mocks.completeCustomToken.mockReturnValue(
      new Promise<void>((_resolve, reject) => {
        rejectCompletion = reject
      }),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const firstMount = render(
        <AuthProvider>
          <div>first auth mount</div>
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
      })
      firstMount.unmount()

      const secondMount = render(
        <AuthProvider>
          <AuthErrorProbe />
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(mocks.consumeCustomTokenFromUrl).toHaveBeenCalledTimes(2)
      })
      expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()

      await act(async () => {
        rejectCompletion(new Error('sensitive rejected token detail'))
      })

      await waitFor(() => {
        expect(screen.getByRole('alert').textContent)
          .toBe('No se pudo iniciar sesión con Google.')
      })
      expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('sensitive rejected token detail')

      secondMount.unmount()
      render(
        <AuthProvider>
          <div>auth mount after rejected handoff</div>
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
      })
      expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('releases a rejected handoff when its provider is unmounted and no waiter remains', async () => {
    let rejectCompletion!: (error: Error) => void
    mocks.completeCustomToken.mockReturnValue(
      new Promise<void>((_resolve, reject) => {
        rejectCompletion = reject
      }),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const firstMount = render(
        <AuthProvider>
          <div>original auth mount</div>
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
      })
      firstMount.unmount()

      await act(async () => {
        rejectCompletion(new Error('sensitive detached handoff detail'))
      })

      expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('sensitive detached handoff detail')

      render(
        <AuthProvider>
          <div>auth mount after detached rejection</div>
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
      })
      expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('releases the custom-token handoff after success for a later initialization', async () => {
    let resolveCompletion!: () => void
    mocks.completeCustomToken.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveCompletion = resolve
      }),
    )

    const firstMount = render(
      <StrictMode>
        <AuthProvider>
          <div>first auth test</div>
        </AuthProvider>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
      expect(mocks.consumeCustomTokenFromUrl).toHaveBeenCalledTimes(2)
    })
    expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()

    await act(async () => {
      resolveCompletion()
    })
    firstMount.unmount()
    mocks.completeGoogleRedirect.mockClear()

    render(
      <AuthProvider>
        <div>subsequent auth test</div>
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
    })
    expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
  })

  it('reports a safe error and releases the custom-token handoff after failure', async () => {
    mocks.completeCustomToken.mockRejectedValue(
      new Error('sensitive token value should not be logged'),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const firstMount = render(
        <StrictMode>
          <AuthProvider>
            <AuthErrorProbe />
          </AuthProvider>
        </StrictMode>,
      )

      await waitFor(() => {
        expect(screen.getByRole('alert').textContent)
          .toBe('No se pudo iniciar sesión con Google.')
        expect(mocks.completeCustomToken).toHaveBeenCalledOnce()
      })

      expect(mocks.completeGoogleRedirect).not.toHaveBeenCalled()
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('sensitive token value should not be logged')

      firstMount.unmount()
      mocks.completeGoogleRedirect.mockClear()

      render(
        <AuthProvider>
          <AuthErrorProbe />
        </AuthProvider>,
      )

      await waitFor(() => {
        expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
      })
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('ignores profile initialization that resolves after logout', async () => {
    mocks.consumeCustomTokenFromUrl.mockReturnValue(null)
    mocks.ensureProfile.mockReset()
    let resolveFirstEnsureProfile!: (profile: unknown) => void
    mocks.ensureProfile
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveFirstEnsureProfile = resolve
      }))
      .mockResolvedValue({
        uid: 'user-a',
        email: 'qa@example.test',
        displayName: 'Stale profile',
      })

    render(
      <AuthProvider>
        <AuthStateProbe />
      </AuthProvider>,
    )

    await waitFor(() => expect(mocks.watch).toHaveBeenCalledOnce())
    const emitAuthState = mocks.watch.mock.calls[0]?.[0] as
      (next: unknown) => void | Promise<void>
    const userA = {
      uid: 'user-a',
      email: 'qa@example.test',
      isAnonymous: false,
    }

    act(() => {
      void emitAuthState(userA)
    })
    await waitFor(() => expect(mocks.ensureProfile).toHaveBeenCalledOnce())
    expect(screen.getByTestId('auth-user')).toHaveTextContent('user-a')

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
    await waitFor(() => expect(mocks.logout).toHaveBeenCalledOnce())
    await act(async () => {
      await emitAuthState(null)
    })
    expect(screen.getByTestId('auth-user')).toHaveTextContent('signed-out')
    expect(screen.getByTestId('auth-profile')).toHaveTextContent('no-profile')

    await act(async () => {
      resolveFirstEnsureProfile({
        uid: 'user-a',
        email: 'qa@example.test',
        displayName: 'Stale profile',
      })
    })

    expect(screen.getByTestId('auth-user')).toHaveTextContent('signed-out')
    expect(screen.getByTestId('auth-profile')).toHaveTextContent('no-profile')
    expect(mocks.ensureProfile).toHaveBeenCalledOnce()
    expect(mocks.watchProfile).not.toHaveBeenCalled()
  })
})
