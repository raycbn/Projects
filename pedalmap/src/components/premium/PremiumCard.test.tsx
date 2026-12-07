import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PremiumCard } from './PremiumCard'

vi.mock('@/lib/analytics', () => ({ track: vi.fn() }))
vi.mock('@/app/AuthContext', () => ({ useAuth: () => ({ signInGoogle: vi.fn() }) }))

const route = { distanceMeters: 84_300, elevationGainMeters: 1250 }

describe('PremiumCard (S11)', () => {
  it('habla del valor concreto de la ruta, del ahorro anual y de Fuel', () => {
    render(
      <MemoryRouter>
        <PremiumCard reason="gpx_export" route={route} />
      </MemoryRouter>,
    )
    expect(screen.getByTestId('paywall-route-value')).toHaveTextContent(
      'Tu ruta de 84,3 km y 1.250 m de desnivel está lista',
    )
    expect(screen.getByTestId('paywall-price')).toHaveTextContent(
      '39,99 €/año (ahorra 33 %) o 4,99 €/mes · Premium incluye Fuel',
    )
    expect(screen.getByText(/Fuel incluido/)).toBeInTheDocument()
  })

  it('sin ruta no inventa valor', () => {
    render(
      <MemoryRouter>
        <PremiumCard reason="gpx_export" />
      </MemoryRouter>,
    )
    expect(screen.queryByTestId('paywall-route-value')).toBeNull()
  })

  it('en el muro de crear cuenta no enseña precios', () => {
    render(
      <MemoryRouter>
        <PremiumCard reason="anonymous_limit_reached" route={route} />
      </MemoryRouter>,
    )
    expect(screen.queryByTestId('paywall-route-value')).toBeNull()
    expect(screen.queryByTestId('paywall-price')).toBeNull()
  })
})
