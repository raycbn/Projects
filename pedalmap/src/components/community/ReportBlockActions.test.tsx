import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const authState: { user: { uid: string; isAnonymous: boolean } | null } = {
  user: { uid: 'me', isAnonymous: false },
}
vi.mock('@/app/AuthContext', () => ({ useAuth: () => authState }))

const report = vi.fn(async (_input: unknown) => undefined)
const block = vi.fn(async (_uid: string, _other: string) => undefined)
vi.mock('@/services/ModerationService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/ModerationService')>()
  return {
    ...actual,
    moderationService: {
      isConfigured: () => true,
      report: (input: unknown) => report(input),
      block: (uid: string, other: string) => block(uid, other),
      unblock: vi.fn(),
      listBlockedIds: async () => new Set<string>(),
      subscribe: () => () => undefined,
    },
  }
})
vi.mock('@/services/CommunityService', () => ({
  communityService: { isFollowing: async () => false, unfollow: vi.fn() },
}))

import { ReportBlockActions } from './ReportBlockActions'
import { withoutBlocked } from '@/services/ModerationService'

function renderActions(ownerId = 'other') {
  const onBlocked = vi.fn()
  render(
    <MemoryRouter>
      <ReportBlockActions
        targetType="route"
        targetId="route-1"
        ownerId={ownerId}
        ownerName="Ana"
        returnTo="/route/x"
        onBlocked={onBlocked}
      />
    </MemoryRouter>,
  )
  return { onBlocked }
}

describe('ReportBlockActions', () => {
  beforeEach(() => {
    authState.user = { uid: 'me', isAnonymous: false }
    report.mockClear()
    block.mockClear()
  })

  it('envía una denuncia solo tras elegir motivo', async () => {
    renderActions()
    await userEvent.click(screen.getByRole('button', { name: 'Denunciar esta ruta' }))
    const send = screen.getByRole('button', { name: 'Enviar denuncia' })
    expect(send).toBeDisabled()
    await userEvent.click(screen.getByLabelText('Spam o publicidad'))
    await userEvent.click(send)
    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({ reporterId: 'me', targetType: 'route', targetId: 'route-1', targetOwnerId: 'other', reason: 'spam' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent('48 horas')
  })

  it('bloquea al autor tras confirmar', async () => {
    const { onBlocked } = renderActions()
    await userEvent.click(screen.getByRole('button', { name: 'Bloquear a Ana' }))
    await userEvent.click(screen.getByRole('button', { name: 'Bloquear' }))
    expect(block).toHaveBeenCalledWith('me', 'other')
    expect(onBlocked).toHaveBeenCalled()
  })

  it('pide iniciar sesión sin cuenta', async () => {
    authState.user = null
    renderActions()
    await userEvent.click(screen.getByRole('button', { name: 'Denunciar esta ruta' }))
    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument()
    expect(report).not.toHaveBeenCalled()
  })

  it('no se muestra en el contenido propio', () => {
    renderActions('me')
    expect(screen.queryByText(/Denunciar/)).toBeNull()
  })
})

describe('withoutBlocked', () => {
  it('quita los elementos de autores bloqueados', () => {
    const rows = [{ userId: 'a' }, { userId: 'b' }, { userId: undefined }]
    expect(withoutBlocked(rows, new Set(['b']), (r) => r.userId)).toEqual([{ userId: 'a' }, { userId: undefined }])
  })
})
