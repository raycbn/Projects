import clsx from 'clsx'
import type { RoutePreference, UserProfile } from '@/domain/types'
import { ORS_SUPPORTED_PREFERENCES } from '@/adapters/routing/OpenRouteServiceProvider'
import {
  applyPreferenceToggle,
  isFreeRoutingToggle,
  maxActivePreferences,
} from '@/services/EntitlementService'
import { FREE_LIMITS } from '@/domain/types'
import { useT } from '@/i18n/i18n'
import type { MessageKey } from '@/i18n/messages/es'

const OPTIONS: Array<{ id: RoutePreference; label: MessageKey; hint?: MessageKey }> = [
  { id: 'prefer_shorter', label: 'pref.preferShorter', hint: 'pref.preferShorterHint' },
  { id: 'prefer_faster', label: 'pref.preferFaster', hint: 'pref.preferFasterHint' },
  { id: 'prefer_less_elevation', label: 'pref.preferLessElevation', hint: 'pref.preferLessElevationHint' },
  { id: 'avoid_unpaved', label: 'pref.avoidUnpaved', hint: 'pref.avoidUnpavedHint' },
  { id: 'prefer_unpaved', label: 'pref.preferUnpaved', hint: 'pref.preferUnpavedHint' },
  { id: 'prefer_bike_lanes', label: 'pref.preferBikeLanes', hint: 'pref.preferBikeLanesHint' },
  { id: 'prefer_secondary_roads', label: 'pref.preferSecondaryRoads', hint: 'pref.preferSecondaryRoadsHint' },
  { id: 'avoid_primary_roads', label: 'pref.avoidPrimaryRoads', hint: 'pref.avoidPrimaryRoadsHint' },
  { id: 'avoid_traffic', label: 'pref.avoidTraffic', hint: 'pref.avoidTrafficHint' },
]

interface RoutePreferencesProps {
  value: RoutePreference[]
  onChange: (value: RoutePreference[]) => void
  profile?: UserProfile | null
  onLimitReached?: (reason: string) => void
}

export function RoutePreferencesPanel({
  value,
  onChange,
  profile = null,
  onLimitReached,
}: RoutePreferencesProps) {
  const { t } = useT()
  const limit = maxActivePreferences(profile)
  const unlimited = !Number.isFinite(limit)
  const countedCount = value.filter((id) => !isFreeRoutingToggle(id)).length
  const activeCount = value.length

  function toggle(id: RoutePreference) {
    if (!ORS_SUPPORTED_PREFERENCES.includes(id)) return
    const result = applyPreferenceToggle(value, id, profile)
    if (!result.ok) {
      onLimitReached?.(result.reason)
      return
    }
    onChange(result.next)
  }

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-[var(--color-forest)] hover:bg-white/70">
        <span className="flex items-center gap-2">
          {t('pref.title')}
          {activeCount > 0 && (
            <span className="rounded-full bg-[var(--color-signal)]/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-forest)]">
              {t(activeCount === 1 ? 'pref.activeOne' : 'pref.activeMany', { n: activeCount })}
            </span>
          )}
        </span>
        <span className="text-[var(--color-stone)] transition-transform group-open:rotate-180">▼</span>
      </summary>
      <div className="mt-2 space-y-1">
        <p className="mb-2 text-[11px] text-[var(--color-stone)]">
          {t('pref.combine')}
          {unlimited
            ? t('pref.premiumUnlimited')
            : t('pref.freeLimit', { max: FREE_LIMITS.maxActivePreferences, used: countedCount, limit })}
          {' '}
          <span title={t('pref.freeAlwaysTitle')}>
            {t('pref.freeAlways')}
          </span>
        </p>
        <div className="flex flex-col gap-1.5">
          {OPTIONS.map((opt) => {
            const checked = value.includes(opt.id)
            const free = isFreeRoutingToggle(opt.id)
            const atLimit = !checked && !unlimited && !free && countedCount >= limit
            return (
              <label
                key={opt.id}
                className={clsx(
                  'flex items-start gap-2 rounded-xl px-2 py-1.5 text-sm',
                  atLimit ? 'cursor-pointer opacity-70' : 'cursor-pointer',
                  checked ? 'bg-[var(--color-mist)]' : 'hover:bg-white/70',
                )}
                title={atLimit ? t('pref.limitReached') : opt.hint ? t(opt.hint) : undefined}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--color-trail)]"
                  checked={checked}
                  onChange={() => toggle(opt.id)}
                />
                <span>
                  {t(opt.label)}
                  {free && (
                    <span className="ml-1.5 rounded-full bg-[var(--color-signal)]/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-forest)]">
                      {t('common.free')}
                    </span>
                  )}
                  {opt.hint && (
                    <span className="mt-0.5 block text-[11px] text-[var(--color-stone)]">{t(opt.hint)}</span>
                  )}
                </span>
              </label>
            )
          })}
        </div>
      </div>
    </details>
  )
}
