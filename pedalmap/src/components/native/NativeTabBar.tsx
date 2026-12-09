import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import type { ReactNode } from 'react'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

/**
 * Barra inferior al estilo Android (Material 3): 5 destinos con icono + texto,
 * indicador en «píldora» y objetivos táctiles de 48 dp. Solo en la app nativa.
 */
type Item = { to: string; label: MessageKey; icon: ReactNode; end?: boolean }

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const ITEMS: Item[] = [
  {
    to: '/',
    label: 'nav.home',
    end: true,
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    to: '/route-planner',
    label: 'nav.create',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="18" cy="6" r="2.5" />
        <path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" />
      </svg>
    ),
  },
  {
    to: '/my-routes',
    label: 'nav.myRoutes',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z" />
        <path d="M9 4v13.5M15 6.5V20" />
      </svg>
    ),
  },
  {
    to: '/fuel',
    label: 'nav.fuel',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M8 3h8l-1 4H9z" />
        <path d="M9 7v1.5a5 5 0 0 0-2 4V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-6.5a5 5 0 0 0-2-4V7" />
        <path d="M10 14h4" />
      </svg>
    ),
  },
  {
    to: '/perfil',
    label: 'nav.profile',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    ),
  },
]

export function NativeTabBar() {
  const { t } = useT()
  return (
    <nav
      className="native-tabbar fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--color-fog)] bg-white safe-pb"
      aria-label={t('nav.mainNavigation')}
      data-testid="native-tabbar"
    >
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className="group flex min-h-14 flex-col items-center justify-center gap-0.5 pt-1.5 text-[11px] font-semibold"
        >
          {({ isActive }) => (
            <>
              <span
                className={clsx(
                  'flex h-8 w-14 items-center justify-center rounded-full transition-colors [&>svg]:h-6 [&>svg]:w-6',
                  isActive
                    ? 'bg-[var(--color-signal)] text-[var(--color-ink)]'
                    : 'text-[var(--color-stone)]',
                )}
              >
                {item.icon}
              </span>
              <span className={isActive ? 'text-[var(--color-forest)]' : 'text-[var(--color-stone)]'}>
                {t(item.label)}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
