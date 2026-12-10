import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import type { ReactNode } from 'react'
import { haptic } from '@/lib/haptics'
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
        <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    to: '/my-routes',
    label: 'nav.routes',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M4 19c4-8 8 0 16-12" />
        <circle cx="4" cy="19" r="2" />
        <circle cx="20" cy="7" r="2" />
      </svg>
    ),
  },
  {
    to: '/actividades',
    label: 'nav.rides',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    ),
  },
  {
    to: '/perfil',
    label: 'nav.profile',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1-5 15-5 16 0" />
      </svg>
    ),
  },
]

function Tab({ item }: { item: Item }) {
  const { t } = useT()
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={() => haptic('tap')}
      className="pm-press flex min-h-12 flex-col items-center justify-center gap-[3px] text-[11px]"
    >
      {({ isActive }) => (
        <>
          <span className={clsx('[&>svg]:h-[22px] [&>svg]:w-[22px]', isActive ? 'text-[var(--k-text)]' : 'text-[var(--k-mut)]')}>
            {item.icon}
          </span>
          <span className={isActive ? 'font-bold text-[var(--k-text)]' : 'font-medium text-[var(--k-mut)]'}>
            {t(item.label)}
          </span>
        </>
      )}
    </NavLink>
  )
}

/** Barra inferior K: flotante, con REC (grabar salida) en el centro. Solo en la app nativa. */
export function NativeTabBar() {
  const { t } = useT()
  return (
    <nav
      className="pmk native-tabbar fixed inset-x-4 bottom-3 z-40 grid h-[66px] grid-cols-5 items-center rounded-3xl border border-[var(--k-line)] bg-[var(--k-nav)] backdrop-blur-md safe-mb"
      aria-label={t('nav.mainNavigation')}
      data-testid="native-tabbar"
    >
      <Tab item={ITEMS[0]} />
      <Tab item={ITEMS[1]} />
      <NavLink
        to="/actividad"
        aria-label={t('nav.record')}
        onClick={() => haptic('confirm')}
        className="pm-press -mt-[22px] flex size-[54px] items-center justify-center justify-self-center rounded-[18px] bg-[var(--k-fab)] shadow-[0_6px_18px_var(--k-fabShadow)]"
      >
        <span className="size-4 rounded-full bg-[var(--k-fabDot)] shadow-[0_0_0_4px_var(--k-fabRing)]" />
      </NavLink>
      <Tab item={ITEMS[2]} />
      <Tab item={ITEMS[3]} />
    </nav>
  )
}
