import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBlockedUsers } from '@/hooks/useBlockedUsers'
import { moderationService } from '@/services/ModerationService'
import { communityService } from '@/services/CommunityService'
import { profilePhoto } from '@/services/ProfileMediaService'

type Row = { uid: string; name: string; photoURL?: string | null }

/** Lista de ciclistas bloqueados con opción de desbloquear. */
export function BlockedUsersSettings({ uid, onMessage }: { uid: string; onMessage: (m: string) => void }) {
  const blocked = useBlockedUsers(uid)
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const ids = [...blocked]
    if (!ids.length) {
      setRows([])
      return
    }
    void Promise.all(
      ids.map(async (id) => {
        const pub = await communityService.getPublicProfile(id).catch(() => null)
        return { uid: id, name: pub?.displayName || 'Ciclista', photoURL: profilePhoto(pub) }
      }),
    ).then((r) => {
      if (!cancelled) setRows(r)
    })
    return () => {
      cancelled = true
    }
  }, [blocked])

  async function unblock(row: Row) {
    setBusy(row.uid)
    try {
      await moderationService.unblock(uid, row.uid)
      onMessage(`Has desbloqueado a ${row.name}.`)
    } catch {
      onMessage('No se pudo desbloquear. Inténtalo de nuevo.')
    } finally {
      setBusy(null)
    }
  }

  if (!rows.length) {
    return (
      <p className="px-4 py-3 text-sm text-[var(--color-stone)]">
        No has bloqueado a nadie. Puedes bloquear desde el perfil o las rutas de otro ciclista.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-[var(--color-fog)]">
      {rows.map((row) => (
        <li key={row.uid} className="flex min-h-14 items-center gap-3 px-4 py-2">
          {row.photoURL ? (
            <img src={row.photoURL} alt="" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-mist)] font-bold text-[var(--color-forest)]">
              {row.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <Link to={`/ciclista/${row.uid}`} className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--color-forest)]">
            {row.name}
          </Link>
          <button
            type="button"
            disabled={busy === row.uid}
            onClick={() => void unblock(row)}
            className="min-h-9 shrink-0 rounded-xl px-3 text-xs font-semibold text-[var(--color-trail)] ring-1 ring-[var(--color-fog)] hover:bg-[var(--color-mist)] disabled:opacity-50"
          >
            {busy === row.uid ? 'Desbloqueando…' : 'Desbloquear'}
          </button>
        </li>
      ))}
    </ul>
  )
}
