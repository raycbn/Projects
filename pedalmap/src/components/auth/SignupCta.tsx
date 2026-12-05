import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { track } from '@/lib/analytics'
import { authHref } from '@/lib/publicAccess'

interface Props {
  /** Qué quiere hacer el visitante, en infinitivo: «guardar esta ruta», «seguir a este ciclista»… */
  action: string
  /** Pantalla de origen para analítica (route_share, explore, cyclist, premium…). */
  source: string
  /** Adónde volver tras registrarse. Por defecto, la página actual. */
  returnPath?: string
  className?: string
  /** Si se pasa, muestra un botón para cerrar el aviso. */
  onClose?: () => void
}

/** CTA contextual de registro para visitantes sin cuenta (S04). */
export function SignupCta({ action, source, returnPath, className, onClose }: Props) {
  const location = useLocation()
  const back = returnPath ?? `${location.pathname}${location.search}`

  useEffect(() => {
    track('auth_prompt_shown', { source, action })
  }, [source, action])

  return (
    <div
      role="note"
      className={`rounded-2xl border border-[var(--color-fog)] bg-white p-4 ${className ?? ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--color-forest)]">
          Crea tu cuenta gratis para {action}.
        </p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-1 -mt-1 rounded-lg px-2 text-lg leading-none text-[var(--color-stone)] hover:bg-[var(--color-fog)]"
          >
            ×
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-[var(--color-stone)]">
        Mirar es libre. Para calcular, guardar, exportar GPX o navegar necesitas una cuenta (es gratis).
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          to={authHref('register', back)}
          onClick={() => track('signup_started', { source, action })}
          className="inline-flex min-h-10 items-center rounded-xl bg-[var(--color-signal)] px-4 text-sm font-semibold text-[var(--color-ink)] shadow-sm hover:brightness-105"
        >
          Crear cuenta gratis
        </Link>
        <Link
          to={authHref('login', back)}
          onClick={() => track('login_existing_clicked', { source })}
          className="inline-flex min-h-10 items-center rounded-xl border border-[var(--color-fog)] px-4 text-sm font-semibold text-[var(--color-forest)] hover:bg-[var(--color-fog)]"
        >
          Ya tengo cuenta
        </Link>
      </div>
    </div>
  )
}
