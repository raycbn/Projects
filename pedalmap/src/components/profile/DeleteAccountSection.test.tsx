import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const deleteAccount = vi.fn(async (_confirm: string) => undefined)
vi.mock('@/services/AccountService', () => ({
  ACCOUNT_DELETE_CONFIRMATION: 'ELIMINAR',
  deleteAccount: (confirm: string) => deleteAccount(confirm),
}))

import { DeleteAccountSection } from './DeleteAccountSection'

describe('DeleteAccountSection', () => {
  it('solo borra tras escribir ELIMINAR y luego cierra sesión', async () => {
    const onDeleted = vi.fn(async () => undefined)
    render(
      <MemoryRouter>
        <DeleteAccountSection onDeleted={onDeleted} />
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByTestId('delete-account-open'))
    const confirm = screen.getByTestId('delete-account-confirm')
    expect(confirm).toBeDisabled()
    await userEvent.type(screen.getByTestId('delete-account-input'), 'ELIMINAR')
    expect(confirm).toBeEnabled()
    await userEvent.click(confirm)
    expect(deleteAccount).toHaveBeenCalledWith('ELIMINAR')
    expect(onDeleted).toHaveBeenCalled()
  })
})
