import { useEffect, useRef } from 'react'
import { useAuth } from '@/app/AuthContext'
import { syncServerPlan } from '@/lib/planSync'
import { isPlayBillingAvailable, restorePlayPurchases } from '@/services/PlayBillingService'

/** Al abrir la app con sesión, reenvía las suscripciones de Play (renovaciones). */
export function PlayBillingSync() {
  const { user } = useAuth()
  const done = useRef<string | null>(null)
  useEffect(() => {
    if (!isPlayBillingAvailable() || !user || user.isAnonymous || done.current === user.uid) return
    done.current = user.uid
    void restorePlayPurchases()
      .then((r) => (r.restored > 0 ? syncServerPlan() : null))
      .catch(() => null)
  }, [user])
  return null
}
