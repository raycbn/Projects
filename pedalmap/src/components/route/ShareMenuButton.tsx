import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useT } from '@/i18n/i18n'

type Props = {
  busy: boolean
  onShareLink: () => void
  onShareStory: () => void
  className?: string
}

/** «Compartir» con dos opciones: enlace de la ruta (WhatsApp, etc.) o Story de Instagram. */
export function ShareMenuButton({ busy, onShareLink, onShareStory, className }: Props) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('touchstart', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('touchstart', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  function pick(action: () => void) {
    setOpen(false)
    action()
  }

  return (
    <div ref={ref} className={`relative ${className ?? ''}`}>
      <Button
        variant="secondary"
        className="w-full"
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {busy ? '…' : t('share.button')}
      </Button>
      {open ? (
        <div
          role="menu"
          className="absolute bottom-full left-0 z-30 mb-2 w-64 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-[var(--color-fog)]"
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full flex-col items-start px-4 py-3 text-left hover:bg-[var(--color-mist)]"
            onClick={() => pick(onShareLink)}
          >
            <span className="text-sm font-semibold text-[var(--color-forest)]">{t('share.sendRoute')}</span>
            <span className="text-xs text-[var(--color-stone)]">{t('share.sendRouteHint')}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full flex-col items-start border-t border-[var(--color-fog)] px-4 py-3 text-left hover:bg-[var(--color-mist)]"
            onClick={() => pick(onShareStory)}
          >
            <span className="text-sm font-semibold text-[var(--color-forest)]">{t('share.story')}</span>
            <span className="text-xs text-[var(--color-stone)]">{t('share.storyHint')}</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
