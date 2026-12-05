import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { SignupCta } from './SignupCta'

vi.mock('@/lib/analytics', () => ({ track: vi.fn() }))

describe('SignupCta (S04)', () => {
  it('ofrece registro e inicio de sesión volviendo a la página actual', () => {
    render(
      <MemoryRouter initialEntries={['/route/costa-brava?utm=ig']}>
        <SignupCta source="route_share" action="guardar esta ruta" />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Crea tu cuenta gratis para guardar esta ruta/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear cuenta gratis' })).toHaveAttribute(
      'href',
      '/register?return=%2Froute%2Fcosta-brava%3Futm%3Dig',
    )
    expect(screen.getByRole('link', { name: 'Ya tengo cuenta' })).toHaveAttribute(
      'href',
      '/login?return=%2Froute%2Fcosta-brava%3Futm%3Dig',
    )
  })

  it('respeta una ruta de vuelta explícita', () => {
    render(
      <MemoryRouter initialEntries={['/explorar']}>
        <SignupCta source="premium" action="pasarte a Premium" returnPath="/premium" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Crear cuenta gratis' })).toHaveAttribute(
      'href',
      '/register?return=%2Fpremium',
    )
  })
})
