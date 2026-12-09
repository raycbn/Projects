import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { useT } from '@/i18n/i18n'

/** Grupo de ajustes estilo iOS/Android: título pequeño + tarjeta con filas separadas. */
export function SettingsGroup({
  title,
  description,
  children,
  id,
}: {
  title: string
  description?: string
  children: ReactNode
  id?: string
}) {
  return (
    <section id={id} className="scroll-mt-24" aria-labelledby={id ? `${id}-title` : undefined}>
      <h2
        id={id ? `${id}-title` : undefined}
        className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-stone)]"
      >
        {title}
      </h2>
      {description ? (
        <p className="mt-1 px-1 text-xs leading-relaxed text-[var(--color-stone)]">{description}</p>
      ) : null}
      <div className="mt-2 divide-y divide-[var(--color-fog)] overflow-hidden rounded-2xl bg-white ring-1 ring-[var(--color-fog)]">
        {children}
      </div>
    </section>
  )
}

/** Interruptor accesible (role=switch) con etiqueta y ayuda. */
export function ToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
  icon,
  testId,
}: {
  label: string
  hint?: ReactNode
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
  icon?: string
  testId?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--color-mist)]/60 disabled:cursor-not-allowed disabled:opacity-55"
    >
      {icon ? (
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-mist)] text-lg">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[var(--color-forest)]">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs leading-snug text-[var(--color-stone)]">{hint}</span> : null}
      </span>
      <span
        aria-hidden
        className={clsx(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors',
          checked ? 'bg-[var(--color-trail)]' : 'bg-[var(--color-fog)]',
        )}
      >
        <span
          className={clsx(
            'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  )
}

/** Fila de navegación: interna (to), externa (href) o acción (onClick). */
export function LinkRow({
  label,
  hint,
  icon,
  to,
  href,
  onClick,
  trailing,
  tone = 'default',
}: {
  label: string
  hint?: ReactNode
  icon?: string
  to?: string
  href?: string
  onClick?: () => void
  trailing?: ReactNode
  tone?: 'default' | 'danger'
}) {
  const body = (
    <>
      {icon ? (
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-mist)] text-lg">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span
          className={clsx(
            'block text-sm font-semibold',
            tone === 'danger' ? 'text-[var(--color-danger)]' : 'text-[var(--color-forest)]',
          )}
        >
          {label}
        </span>
        {hint ? <span className="mt-0.5 block text-xs leading-snug text-[var(--color-stone)]">{hint}</span> : null}
      </span>
      {trailing ?? (
        <span aria-hidden className="shrink-0 text-lg text-[var(--color-stone)]">
          ›
        </span>
      )}
    </>
  )
  const cls =
    'flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--color-mist)]/60'
  if (to) {
    return (
      <Link to={to} className={cls}>
        {body}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {body}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  )
}

/** Aviso flotante para confirmar guardados desde cualquier sección. */
export function Toast({ message, onClose }: { message: string | null; onClose: () => void }) {
  const { t } = useT()
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
    >
      {message ? (
        <div className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-[var(--color-ink)] px-4 py-3 text-sm text-white shadow-lg">
          <span className="min-w-0 flex-1">{message}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('settings.closeToast')}
            className="shrink-0 rounded-lg px-1.5 text-white/70 hover:text-white"
          >
            ✕
          </button>
        </div>
      ) : null}
    </div>
  )
}
