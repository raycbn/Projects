import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { RequireAuth } from '@/components/auth/RequireAuth'

export const PLANNER_DEMO_PATH = '/planificador-demo'

/**
 * S05 · Sin cuenta, el planificador abre la demostración (ruta precalculada) en vez del login.
 * Con parámetros (editar una ruta guardada, etc.) sigue pidiendo cuenta como antes.
 */
export function PlannerGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const signedOut = !loading && (!user || user.isAnonymous)
  if (signedOut && !location.search && !location.hash) {
    return <Navigate to={PLANNER_DEMO_PATH} replace />
  }
  return <RequireAuth>{children}</RequireAuth>
}
