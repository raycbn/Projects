import type { SavedRoute } from '@/domain/types'
import { RouteCard } from '@/components/route/RouteCard'
import { useT } from '@/i18n/i18n'

interface RouteListProps {
  routes: SavedRoute[]
  onShare?: (route: SavedRoute) => void
  onTogglePublic?: (route: SavedRoute) => void
  onDuplicate?: (route: SavedRoute) => void
  onDelete?: (route: SavedRoute) => void
  onExport?: (route: SavedRoute) => void
  showWindAlertToggle?: boolean
  onToggleWindAlert?: (route: SavedRoute) => void
  windAlertBusyId?: string | null
  visibilityBusyId?: string | null
}

export function RouteList({
  routes,
  showWindAlertToggle,
  onToggleWindAlert,
  windAlertBusyId,
  visibilityBusyId,
  ...actions
}: RouteListProps) {
  const { t } = useT()
  if (!routes.length) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--color-fog)] bg-white/50 p-8 text-center">
        <p className="font-display text-xl text-[var(--color-forest)]">{t('routeList.empty')}</p>
        <p className="mt-2 text-sm text-[var(--color-stone)]">
          {t('routeList.emptyBody')}
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {routes.map((route) => (
        <RouteCard
          key={route.id}
          route={route}
          {...actions}
          showWindAlertToggle={showWindAlertToggle}
          onToggleWindAlert={onToggleWindAlert}
          windAlertBusy={windAlertBusyId === route.id}
          visibilityBusy={visibilityBusyId === route.id}
        />
      ))}
    </div>
  )
}
