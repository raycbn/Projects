import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FuelGate } from './FuelGate'

const authState = vi.hoisted(() => ({
  user: null as null | { uid: string; isAnonymous: boolean },
  loading: false,
}))

vi.mock('@/app/AuthContext', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading }),
}))

function Probe({ label }: { label: string }) {
  const location = useLocation()
  return <div>{label} {location.search}</div>
}

function renderFuel(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/fuel/*" element={<FuelGate><div>Fuel content</div></FuelGate>} />
        <Route path="/login" element={<Probe label="Login screen" />} />
        <Route path="/register" element={<Probe label="Register screen" />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('FuelGate (S04)', () => {
  beforeEach(() => {
    authState.user = null
    authState.loading = false
  })

  it('muestra la portada de Fuel sin cuenta', () => {
    renderFuel('/fuel')
    expect(screen.getByText('Fuel content')).toBeInTheDocument()
  })

  it('sigue pidiendo cuenta para el planificador de Fuel', () => {
    renderFuel('/fuel/planner')
    expect(screen.getByText(/Login screen/)).toBeInTheDocument()
    expect(screen.getByText(/return=%2Ffuel%2Fplanner/)).toBeInTheDocument()
  })

  it('trata la sesión anónima como sin cuenta', () => {
    authState.user = { uid: 'anon', isAnonymous: true }
    renderFuel('/fuel/calculators')
    expect(screen.getByText(/Login screen/)).toBeInTheDocument()
  })

  it('lleva el registro de Fuel al registro de PedalMap volviendo a /fuel', () => {
    renderFuel('/fuel/register')
    expect(screen.getByText(/Register screen/)).toBeInTheDocument()
    expect(screen.getByText(/return=%2Ffuel/)).toBeInTheDocument()
  })

  it('deja pasar a una cuenta registrada', () => {
    authState.user = { uid: 'member', isAnonymous: false }
    renderFuel('/fuel/planner')
    expect(screen.getByText('Fuel content')).toBeInTheDocument()
  })
})
