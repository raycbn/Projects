import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { ACCOUNT_DELETE_CONFIRMATION, deleteAccount } from '@/services/AccountService'

type Props = { onDeleted: () => Promise<void> }

export function DeleteAccountSection({ onDeleted }: Props) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(confirm.trim())
      await onDeleted().catch(() => undefined)
      navigate('/?cuenta=eliminada', { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo eliminar la cuenta.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="space-y-3 rounded-3xl bg-white/80 p-5 ring-1 ring-red-200"
      data-testid="delete-account-section"
    >
      <h2 className="font-display text-xl font-bold text-red-800">Eliminar cuenta</h2>
      <p className="text-sm text-[var(--color-stone)]">
        Borra tu cuenta y todos tus datos: rutas, actividades, favoritos, perfil y conexiones. Si
        tienes Premium, se cancela y no se te volverá a cobrar. No se puede deshacer.
      </p>
      {!open ? (
        <Button variant="ghost" onClick={() => setOpen(true)} data-testid="delete-account-open">
          Eliminar mi cuenta
        </Button>
      ) : (
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[var(--color-forest)]" htmlFor="delete-confirm">
            Escribe {ACCOUNT_DELETE_CONFIRMATION} para confirmar
          </label>
          <input
            id="delete-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="off"
            className="w-full rounded-xl border border-[var(--color-fog)] px-3 py-2 text-sm"
            data-testid="delete-account-input"
          />
          {error ? (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button
              onClick={() => void submit()}
              disabled={busy || confirm.trim() !== ACCOUNT_DELETE_CONFIRMATION}
              data-testid="delete-account-confirm"
            >
              {busy ? 'Eliminando…' : 'Eliminar definitivamente'}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
