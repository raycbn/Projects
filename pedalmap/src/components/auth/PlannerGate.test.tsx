import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PlannerGate } from './PlannerGate'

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

function renderPlanner(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/route-planner" element={<PlannerGate><div>Planner real</div></PlannerGate>} />
        <Route path="/planificador-demo" element={<Probe label="Demo" />} />
        <Route path="/login" element={<Probe label="Login screen" />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PlannerGate (S05)', () => {
  beforeEach(() => {
    authState.user = null
    authState.loading = false
  })

  it('sin cuenta abre la demostración en vez del login', () => {
    renderPlanner('/route-planner')
    expect(screen.getByText(/Demo/)).toBeInTheDocument()
  })

  it('la sesión anónima también va a la demostración', () => {
    authState.user = { uid: 'anon', isAnonymous: true }
    renderPlanner('/route-planner')
    expect(screen.getByText(/Demo/)).toBeInTheDocument()
  })

  it('con parámetros (editar una ruta) sigue pidiendo cuenta', () => {
    renderPlanner('/route-planner?routeId=abc&edit=1')
    expect(screen.getByText(/Login screen/)).toBeInTheDocument()
  })

  it('deja pasar a una cuenta registrada', () => {
    authState.user = { uid: 'member', isAnonymous: false }
    renderPlanner('/route-planner')
    expect(screen.getByText('Planner real')).toBeInTheDocument()
  })

  it('mientras comprueba la sesión no redirige', () => {
    authState.loading = true
    renderPlanner('/route-planner')
    expect(screen.getByText(/Comprobando sesión/)).toBeInTheDocument()
  })
})
