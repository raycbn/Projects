import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { shareUrl } from '@/lib/share'
import { track } from '@/lib/analytics'
import { useT } from '@/i18n/i18n'

interface ShareDialogProps {
  url: string
  title: string
  onClose: () => void
}

export function ShareDialog({ url, title, onClose }: ShareDialogProps) {
  const { t } = useT()
  const [status, setStatus] = useState<string | null>(null)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
    >
      <div className="w-full max-w-md animate-rise rounded-t-3xl bg-white p-6 shadow-xl safe-pb sm:rounded-3xl">
        <h2 id="share-title" className="font-display text-2xl font-extrabold text-[var(--color-forest)]">
          {t('share.title')}
        </h2>
        <p className="mt-2 break-all rounded-xl bg-[var(--color-mist)] px-3 py-2 text-sm">{url}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              void shareUrl(url, title).then((result) => {
                track('route_shared', { method: result })
                setStatus(
                  result === 'shared'
                    ? t('share.shared')
                    : result === 'copied'
                      ? t('share.copied')
                      : t('share.failed'),
                )
              })
            }}
          >
            {t('share.copyShare')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.close')}
          </Button>
        </div>
        {status && <p className="mt-3 text-sm text-[var(--color-trail)]">{status}</p>}
      </div>
    </div>
  )
}
