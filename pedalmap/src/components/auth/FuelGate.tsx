import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { authHref, fuelPathAccess } from '@/lib/publicAccess'

/**
 * S04 · la portada de /fuel se ve sin cuenta; el resto de Fuel (planificador,
 * calculadoras, planes, premium) sigue pidiendo registro.
 */
export function FuelGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { user, loading } = useAuth()
  const access = fuelPathAccess(pathname)
  const signedIn = Boolean(user && !user.isAnonymous)

  if (access === 'public') return <>{children}</>
  if (!loading && !signedIn && (access === 'login' || access === 'register')) {
    return <Navigate to={authHref(access, '/fuel')} replace />
  }
  return <RequireAuth>{children}</RequireAuth>
}
