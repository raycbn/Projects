import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  completeGoogleRedirect: vi.fn(),
  signInGoogleDirect: vi.fn(),
  attachCustomTokenHash: vi.fn(),
  isAllowedAuthReturnUrl: vi.fn(),
  mintCustomTokenFromIdToken: vi.fn(),
  getFirebaseAuth: vi.fn(),
}))

vi.mock('@/services/AuthService', () => ({
  authService: {
    completeGoogleRedirect: mocks.completeGoogleRedirect,
    signInGoogleDirect: mocks.signInGoogleDirect,
  },
  authErrorMessage: (_error: unknown, fallback: string) => fallback,
}))

vi.mock('@/lib/authBridge', () => ({
  attachCustomTokenHash: mocks.attachCustomTokenHash,
  isAllowedAuthReturnUrl: mocks.isAllowedAuthReturnUrl,
  mintCustomTokenFromIdToken: mocks.mintCustomTokenFromIdToken,
}))

vi.mock('@/lib/firebase', () => ({
  getFirebaseAuth: mocks.getFirebaseAuth,
}))

import { AuthBridgePage } from '@/pages/AuthBridgePage'

describe('AuthBridgePage authentication errors', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.completeGoogleRedirect.mockRejectedValue(
      new Error('sensitive bridge token response'),
    )
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({ currentUser: null })
    mocks.isAllowedAuthReturnUrl.mockReturnValue(null)
  })

  afterEach(() => {
    cleanup()
  })

  it('handles redirect completion rejection after unmount safely', async () => {
    let rejectRedirect!: (error: Error) => void
    mocks.completeGoogleRedirect.mockReturnValue(
      new Promise<null>((_resolve, reject) => {
        rejectRedirect = reject
      }),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
      })
      view.unmount()

      await act(async () => {
        rejectRedirect(new Error('private redirect failure details'))
      })

      expect(mocks.getFirebaseAuth).not.toHaveBeenCalled()
      expect(mocks.signInGoogleDirect).not.toHaveBeenCalled()
      expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('private redirect failure details')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('does not continue the auth flow if redirect completion resolves after unmount', async () => {
    let resolveRedirect!: (user: null) => void
    mocks.completeGoogleRedirect.mockReturnValue(
      new Promise<null>((resolve) => {
        resolveRedirect = resolve
      }),
    )
    mocks.getFirebaseAuth.mockReturnValue({
      currentUser: {
        isAnonymous: false,
        getIdToken: vi.fn().mockResolvedValue('mock-id-token'),
      },
    })

    const view = render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(mocks.completeGoogleRedirect).toHaveBeenCalledOnce()
    })
    view.unmount()

    await act(async () => {
      resolveRedirect(null)
    })

    expect(mocks.getFirebaseAuth).not.toHaveBeenCalled()
    expect(mocks.signInGoogleDirect).not.toHaveBeenCalled()
    expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
    expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
  })

  it('does not resume user lookup if the direct Google fallback resolves after unmount', async () => {
    let resolveSignIn!: (user: null) => void
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({ currentUser: null })
    mocks.signInGoogleDirect.mockReturnValue(
      new Promise<null>((resolve) => {
        resolveSignIn = resolve
      }),
    )

    const view = render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
      expect(mocks.getFirebaseAuth).toHaveBeenCalledOnce()
    })

    view.unmount()

    await act(async () => {
      resolveSignIn(null)
    })

    expect(mocks.getFirebaseAuth).toHaveBeenCalledOnce()
    expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
    expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
  })

  it('handles direct Google fallback rejection after unmount without exposing details', async () => {
    let rejectSignIn!: (error: Error) => void
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({ currentUser: null })
    mocks.signInGoogleDirect.mockReturnValue(
      new Promise<null>((_resolve, reject) => {
        rejectSignIn = reject
      }),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
        expect(mocks.getFirebaseAuth).toHaveBeenCalledOnce()
      })
      view.unmount()

      await act(async () => {
        rejectSignIn(new Error('private direct sign-in failure details'))
      })

      expect(mocks.getFirebaseAuth).toHaveBeenCalledOnce()
      expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('private direct sign-in failure details')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('handles Firebase auth lookup failure after the direct Google fallback safely', async () => {
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth
      .mockReturnValueOnce({ currentUser: null })
      .mockImplementationOnce(() => {
        throw new Error('private Firebase auth lookup failure detail')
      })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
        expect(screen.getByRole('alert').textContent)
          .toBe('No se pudo completar el inicio con Google.')
      })

      expect(mocks.getFirebaseAuth).toHaveBeenCalledTimes(2)
      expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('private Firebase auth lookup failure detail')
      expect(screen.getByRole('link', { name: 'Volver a entrar' }))
        .toHaveAttribute('href', 'https://pedalmap.es/login')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('does not perform fallback auth lookup if Google resolves after unmount', async () => {
    let resolveSignIn!: (user: null) => void
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockReturnValue(
      new Promise<null>((resolve) => {
        resolveSignIn = resolve
      }),
    )
    mocks.getFirebaseAuth.mockImplementation(() => {
      if (mocks.getFirebaseAuth.mock.calls.length > 1) {
        throw new Error('private post-unmount Firebase lookup detail')
      }
      return { currentUser: null }
    })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
        expect(mocks.getFirebaseAuth).toHaveBeenCalledOnce()
      })

      view.unmount()
      await act(async () => {
        resolveSignIn(null)
      })

      expect(mocks.getFirebaseAuth).toHaveBeenCalledOnce()
      expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(mocks.isAllowedAuthReturnUrl).not.toHaveBeenCalled()
      expect(errorSpy).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('offers recovery if both redirect completion and the fallback return without a user', async () => {
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({ currentUser: null })

    render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
    })

    expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent)
        .toBe('No se pudo completar el inicio con Google.')
      expect(screen.getByRole('link', { name: 'Volver a entrar' }))
        .toHaveAttribute('href', 'https://pedalmap.es/login')
    })
  })

  it('does not mint a custom token if getIdToken resolves after unmount', async () => {
    let resolveIdToken!: (token: string) => void
    const getIdToken = vi.fn().mockReturnValue(
      new Promise<string>((resolve) => {
        resolveIdToken = resolve
      }),
    )
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({
      currentUser: { isAnonymous: false, getIdToken },
    })

    const view = render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(getIdToken).toHaveBeenCalledOnce()
    })

    view.unmount()
    await act(async () => {
      resolveIdToken('mock-id-token')
    })

    expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
    expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
  })

  it('does not mint or redirect if fallback user token lookup resolves after unmount', async () => {
    let resolveIdToken!: (token: string) => void
    const getIdToken = vi.fn().mockReturnValue(
      new Promise<string>((resolve) => {
        resolveIdToken = resolve
      }),
    )
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth
      .mockReturnValueOnce({ currentUser: null })
      .mockReturnValueOnce({
        currentUser: { isAnonymous: false, getIdToken },
      })

    const view = render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
      expect(getIdToken).toHaveBeenCalledOnce()
    })

    expect(mocks.getFirebaseAuth).toHaveBeenCalledTimes(2)
    view.unmount()

    await act(async () => {
      resolveIdToken('mock-id-token')
    })

    expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
    expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
  })

  it('handles fallback getIdToken rejection after unmount without exposing details', async () => {
    let rejectIdToken!: (error: Error) => void
    const getIdToken = vi.fn().mockReturnValue(
      new Promise<string>((_resolve, reject) => {
        rejectIdToken = reject
      }),
    )
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth
      .mockReturnValueOnce({ currentUser: null })
      .mockReturnValueOnce({
        currentUser: { isAnonymous: false, getIdToken },
      })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
        expect(getIdToken).toHaveBeenCalledOnce()
      })
      expect(mocks.getFirebaseAuth).toHaveBeenCalledTimes(2)
      view.unmount()

      await act(async () => {
        rejectIdToken(new Error('private fallback id-token rejection detail'))
      })

      expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('private fallback id-token rejection detail')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('handles getIdToken rejection after unmount without exposing the error', async () => {
    let rejectIdToken!: (error: Error) => void
    const getIdToken = vi.fn().mockReturnValue(
      new Promise<string>((_resolve, reject) => {
        rejectIdToken = reject
      }),
    )
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({
      currentUser: { isAnonymous: false, getIdToken },
    })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(getIdToken).toHaveBeenCalledOnce()
      })
      view.unmount()

      await act(async () => {
        rejectIdToken(new Error('sensitive id-token rejection detail'))
      })

      expect(mocks.mintCustomTokenFromIdToken).not.toHaveBeenCalled()
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(mocks.signInGoogleDirect).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('sensitive id-token rejection detail')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('does not start fallback return redirect if custom-token minting resolves after unmount', async () => {
    let resolveMint!: (token: string) => void
    const getIdToken = vi.fn().mockResolvedValue('mock-id-token')
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth
      .mockReturnValueOnce({ currentUser: null })
      .mockReturnValueOnce({
        currentUser: { isAnonymous: false, getIdToken },
      })
    mocks.mintCustomTokenFromIdToken.mockReturnValue(
      new Promise<string>((resolve) => {
        resolveMint = resolve
      }),
    )

    const view = render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
      expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledOnce()
    })
    expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledWith('mock-id-token')
    expect(mocks.getFirebaseAuth).toHaveBeenCalledTimes(2)

    view.unmount()
    await act(async () => {
      resolveMint('mock-custom-token')
    })

    expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
    expect(mocks.isAllowedAuthReturnUrl).not.toHaveBeenCalled()
  })

  it('does not start the return redirect if custom-token minting resolves after unmount', async () => {
    let resolveMint!: (token: string) => void
    const getIdToken = vi.fn().mockResolvedValue('mock-id-token')
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({
      currentUser: { isAnonymous: false, getIdToken },
    })
    mocks.mintCustomTokenFromIdToken.mockReturnValue(
      new Promise<string>((resolve) => {
        resolveMint = resolve
      }),
    )

    const view = render(
      <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
        <AuthBridgePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledOnce()
    })

    view.unmount()
    await act(async () => {
      resolveMint('mock-custom-token')
    })

    expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
  })

  it('handles fallback custom-token mint rejection after unmount safely', async () => {
    let rejectMint!: (error: Error) => void
    const getIdToken = vi.fn().mockResolvedValue('mock-id-token')
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.signInGoogleDirect.mockResolvedValue(null)
    mocks.getFirebaseAuth
      .mockReturnValueOnce({ currentUser: null })
      .mockReturnValueOnce({
        currentUser: { isAnonymous: false, getIdToken },
      })
    mocks.mintCustomTokenFromIdToken.mockReturnValue(
      new Promise<string>((_resolve, reject) => {
        rejectMint = reject
      }),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.signInGoogleDirect).toHaveBeenCalledOnce()
        expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledOnce()
      })
      expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledWith('mock-id-token')
      expect(mocks.getFirebaseAuth).toHaveBeenCalledTimes(2)
      view.unmount()

      await act(async () => {
        rejectMint(new Error('private fallback custom-token mint details'))
      })

      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(mocks.isAllowedAuthReturnUrl).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('private fallback custom-token mint details')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('handles mint failure after the page unmounts', async () => {
    let rejectMint!: (error: Error) => void
    const getIdToken = vi.fn().mockResolvedValue('mock-id-token')
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({
      currentUser: { isAnonymous: false, getIdToken },
    })
    mocks.mintCustomTokenFromIdToken.mockReturnValue(
      new Promise<string>((_resolve, reject) => {
        rejectMint = reject
      }),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const view = render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledOnce()
      })
      view.unmount()

      await act(async () => {
        rejectMint(new Error('private error details'))
      })

      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(mocks.signInGoogleDirect).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('private error details')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('shows a safe recovery path and avoids redirect when custom-token minting fails', async () => {
    const getIdToken = vi.fn().mockResolvedValue('mock-id-token')
    mocks.completeGoogleRedirect.mockResolvedValue(null)
    mocks.getFirebaseAuth.mockReturnValue({
      currentUser: { isAnonymous: false, getIdToken },
    })
    mocks.mintCustomTokenFromIdToken.mockRejectedValue(
      new Error('sensitive custom token mint response'),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(screen.getByRole('alert').textContent)
          .toBe('No se pudo completar el inicio con Google.')
      })

      expect(getIdToken).toHaveBeenCalledOnce()
      expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledOnce()
      expect(mocks.mintCustomTokenFromIdToken).toHaveBeenCalledWith('mock-id-token')
      expect(mocks.attachCustomTokenHash).not.toHaveBeenCalled()
      expect(mocks.signInGoogleDirect).not.toHaveBeenCalled()
      expect(screen.getByRole('link', { name: 'Volver a entrar' }))
        .toHaveAttribute('href', 'https://pedalmap.es/login')
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('sensitive custom token mint response')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('shows a safe error and a working recovery destination when redirect completion fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      render(
        <MemoryRouter initialEntries={['/auth/bridge?return=https%3A%2F%2Fpedalmap.es%2Fready']}>
          <AuthBridgePage />
        </MemoryRouter>,
      )

      await waitFor(() => {
        expect(screen.getByRole('alert').textContent)
          .toBe('No se pudo completar el inicio con Google.')
      })

      expect(screen.getByRole('link', { name: 'Volver a entrar' }))
        .toHaveAttribute('href', 'https://pedalmap.es/login')
      expect(mocks.signInGoogleDirect).not.toHaveBeenCalled()
      expect(errorSpy).toHaveBeenCalledWith(
        '[auth-bridge] Google auth bridge completion failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls))
        .not.toContain('sensitive bridge token response')
    } finally {
      errorSpy.mockRestore()
    }
  })
})
