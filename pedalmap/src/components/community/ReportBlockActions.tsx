import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { authHref } from '@/lib/publicAccess'
import { useBlockedUsers } from '@/hooks/useBlockedUsers'
import { communityService } from '@/services/CommunityService'
import {
  REPORT_REASONS,
  moderationService,
  type ReportReason,
  type ReportTargetType,
} from '@/services/ModerationService'

type Props = {
  targetType: ReportTargetType
  targetId: string
  /** Autor del contenido (o el propio usuario si se denuncia un perfil). */
  ownerId: string
  ownerName?: string
  /** Ruta a la que volver tras iniciar sesión. */
  returnTo: string
  /** Se llama tras bloquear, para salir de la página o refrescar. */
  onBlocked?: () => void
  className?: string
}

const TARGET_LABEL: Record<ReportTargetType, string> = {
  user: 'este perfil',
  route: 'esta ruta',
  activity: 'esta actividad',
}

/** Enlaces «Denunciar» y «Bloquear» para contenido de otros usuarios. */
export function ReportBlockActions({ targetType, targetId, ownerId, ownerName, returnTo, onBlocked, className }: Props) {
  const { user } = useAuth()
  const signedIn = Boolean(user && !user.isAnonymous)
  const blocked = useBlockedUsers(signedIn ? user?.uid : null)
  const [dialog, setDialog] = useState<'report' | 'block' | 'login' | null>(null)
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (user && user.uid === ownerId) return null
  const isBlocked = blocked.has(ownerId)
  const who = ownerName?.trim() || 'este usuario'

  function open(kind: 'report' | 'block') {
    setError(null)
    setStatus(null)
    setDialog(signedIn ? kind : 'login')
  }

  function close() {
    setDialog(null)
    setReason(null)
    setDetails('')
    setError(null)
  }

  async function sendReport() {
    if (!user || !reason) return
    setBusy(true)
    setError(null)
    try {
      await moderationService.report({
        reporterId: user.uid,
        targetType,
        targetId,
        targetOwnerId: ownerId,
        reason,
        details,
      })
      close()
      setStatus('Gracias. Revisaremos la denuncia en un plazo máximo de 48 horas.')
    } catch {
      setError('No se pudo enviar la denuncia. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleBlock() {
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      if (isBlocked) {
        await moderationService.unblock(user.uid, ownerId)
        close()
        setStatus(`Has desbloqueado a ${who}.`)
      } else {
        await moderationService.block(user.uid, ownerId)
        try {
          if (await communityService.isFollowing(user.uid, ownerId)) await communityService.unfollow(user.uid, ownerId)
        } catch {
          // El bloqueo ya oculta su contenido; dejar de seguir es secundario.
        }
        close()
        setStatus(`Has bloqueado a ${who}. Ya no verás su contenido.`)
        onBlocked?.()
      }
    } catch {
      setError('No se pudo completar. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[var(--color-stone)]">
        <button type="button" className="underline-offset-2 hover:underline" onClick={() => open('report')}>
          Denunciar {TARGET_LABEL[targetType]}
        </button>
        <button type="button" className="underline-offset-2 hover:underline" onClick={() => open('block')}>
          {isBlocked ? `Desbloquear a ${who}` : `Bloquear a ${who}`}
        </button>
      </div>
      {status ? (
        <p role="status" className="mt-2 text-xs text-[var(--color-trail)]">
          {status}
        </p>
      ) : null}

      {dialog ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="moderation-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) close()
          }}
        >
          <div className="w-full max-w-md animate-rise rounded-t-3xl bg-white p-6 shadow-xl safe-pb sm:rounded-3xl">
            {dialog === 'login' ? (
              <>
                <h2 id="moderation-title" className="font-display text-xl font-extrabold text-[var(--color-forest)]">
                  Inicia sesión para continuar
                </h2>
                <p className="mt-2 text-sm text-[var(--color-stone)]">
                  Necesitas una cuenta para denunciar contenido o bloquear usuarios.
                </p>
                <div className="mt-4 flex gap-2">
                  <Link
                    to={authHref('login', returnTo)}
                    className="inline-flex min-h-10 items-center rounded-xl bg-[var(--color-signal)] px-4 text-sm font-semibold text-[var(--color-ink)]"
                  >
                    Entrar
                  </Link>
                  <Button variant="ghost" onClick={close}>
                    Cancelar
                  </Button>
                </div>
              </>
            ) : dialog === 'report' ? (
              <>
                <h2 id="moderation-title" className="font-display text-xl font-extrabold text-[var(--color-forest)]">
                  Denunciar {TARGET_LABEL[targetType]}
                </h2>
                <p className="mt-1 text-sm text-[var(--color-stone)]">¿Qué ocurre? Lo revisamos en 48 horas como máximo.</p>
                <fieldset className="mt-4 space-y-2">
                  <legend className="sr-only">Motivo</legend>
                  {REPORT_REASONS.map((r) => (
                    <label
                      key={r.id}
                      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 ring-1 ring-[var(--color-fog)] has-[:checked]:ring-2 has-[:checked]:ring-[var(--color-trail)]"
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={r.id}
                        checked={reason === r.id}
                        onChange={() => setReason(r.id)}
                      />
                      <span className="text-sm text-[var(--color-ink)]">{r.label}</span>
                    </label>
                  ))}
                </fieldset>
                <label className="mt-3 block text-sm font-semibold text-[var(--color-forest)]">
                  Detalles (opcional)
                  <textarea
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    className="mt-1 w-full rounded-xl border border-[var(--color-fog)] p-2 text-sm font-normal"
                  />
                </label>
                {error ? <p className="mt-2 text-sm text-[var(--color-danger)]">{error}</p> : null}
                <div className="mt-4 flex gap-2">
                  <Button variant="danger" disabled={!reason || busy} onClick={() => void sendReport()}>
                    {busy ? 'Enviando…' : 'Enviar denuncia'}
                  </Button>
                  <Button variant="ghost" disabled={busy} onClick={close}>
                    Cancelar
                  </Button>
                </div>
              </>
            ) : (
              <>
                <h2 id="moderation-title" className="font-display text-xl font-extrabold text-[var(--color-forest)]">
                  {isBlocked ? `¿Desbloquear a ${who}?` : `¿Bloquear a ${who}?`}
                </h2>
                <p className="mt-2 text-sm text-[var(--color-stone)]">
                  {isBlocked
                    ? 'Volverás a ver sus rutas, actividades y perfil.'
                    : 'Dejarás de ver sus rutas, actividades y perfil en Explorar, y dejarás de seguirle. No se le avisa.'}
                </p>
                {error ? <p className="mt-2 text-sm text-[var(--color-danger)]">{error}</p> : null}
                <div className="mt-4 flex gap-2">
                  <Button variant={isBlocked ? 'secondary' : 'danger'} disabled={busy} onClick={() => void toggleBlock()}>
                    {busy ? '…' : isBlocked ? 'Desbloquear' : 'Bloquear'}
                  </Button>
                  <Button variant="ghost" disabled={busy} onClick={close}>
                    Cancelar
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
