import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useT } from '@/i18n/i18n'
import { track } from '@/lib/analytics'
import { TELEGRAM_CHANNEL_URL } from '@/lib/socialLinks'
import {
  canShowTelegramInvite,
  markTelegramJoined,
  snoozeTelegramInvite,
} from '@/lib/telegramInvite'

/** Invitación al canal tras guardar una ruta o exportar su GPX. No tapa ni interrumpe nada. */
export function TelegramInviteCard({ source }: { source: 'route_saved' | 'gpx_export' }) {
  const { t } = useT()
  const [visible, setVisible] = useState(() => canShowTelegramInvite())

  useEffect(() => {
    if (visible) track('telegram_invite_shown', { source })
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!visible) return null

  return (
    <div
      className="rounded-2xl border border-[var(--color-fog)] bg-white px-3 py-3 text-sm text-[var(--color-forest)]"
      data-testid="telegram-invite"
    >
      <p className="font-semibold">{t('telegramInvite.title')}</p>
      <p className="mt-1 text-[var(--color-stone)]">{t('telegramInvite.body')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          className="inline-flex min-h-9 items-center justify-center rounded-xl bg-[var(--color-forest)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--color-trail)]"
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            track('telegram_opened', { source })
            markTelegramJoined()
            setVisible(false)
          }}
        >
          {t('telegramInvite.join')}
        </a>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            track('telegram_invite_dismissed', { source })
            snoozeTelegramInvite()
            setVisible(false)
          }}
        >
          {t('common.notNow')}
        </Button>
      </div>
    </div>
  )
}
