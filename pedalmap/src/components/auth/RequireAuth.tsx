import { t } from '@/i18n/i18n'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'

/** Requires a durable Firebase identity. Anonymous Firebase sessions are not accounts. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-10">
        <p className="text-sm text-[var(--color-stone)]">{t('common.checkingSession')}</p>
      </main>
    )
  }

  if (!user || user.isAnonymous) {
    const returnPath = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to={`/login?return=${encodeURIComponent(returnPath)}`} replace />
  }

  return <>{children}</>
}
