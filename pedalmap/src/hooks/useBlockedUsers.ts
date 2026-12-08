import { useEffect, useState } from 'react'
import { moderationService } from '@/services/ModerationService'

/** Ids de usuarios bloqueados por `uid` (vacío sin sesión). Se refresca al bloquear/desbloquear. */
export function useBlockedUsers(uid: string | null | undefined): Set<string> {
  const [blocked, setBlocked] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!uid || !moderationService.isConfigured()) {
      setBlocked(new Set())
      return
    }
    let cancelled = false
    const load = () =>
      moderationService
        .listBlockedIds(uid)
        .then((ids) => {
          if (!cancelled) setBlocked(ids)
        })
        .catch(() => {
          if (!cancelled) setBlocked(new Set())
        })
    void load()
    const unsubscribe = moderationService.subscribe(() => void load())
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [uid])

  return blocked
}
