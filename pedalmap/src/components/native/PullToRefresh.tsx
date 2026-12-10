import { useEffect, useRef, useState } from 'react'
import { haptic } from '@/lib/haptics'

export const REFRESH_EVENT = 'pedalmap:refresh'
const THRESHOLD = 86

/**
 * Tirar hacia abajo para recargar (solo app). Emite `pedalmap:refresh`; si ninguna
 * pantalla lo atiende (event.preventDefault()), recarga la vista.
 */
export function PullToRefresh({ disabled }: { disabled: boolean }) {
  const [pull, setPull] = useState(0)
  const [busy, setBusy] = useState(false)
  const start = useRef<number | null>(null)
  const pullRef = useRef(0)

  useEffect(() => {
    if (disabled) return
    const onStart = (e: TouchEvent) => {
      if (window.scrollY > 0 || busy) return
      const target = e.target as HTMLElement | null
      if (target?.closest('.maplibregl-map, [data-no-pull]')) return
      start.current = e.touches[0].clientY
    }
    const onMove = (e: TouchEvent) => {
      if (start.current == null) return
      const dy = e.touches[0].clientY - start.current
      if (dy <= 0 || window.scrollY > 0) {
        pullRef.current = 0
        setPull(0)
        return
      }
      const v = Math.min(140, dy * 0.55)
      if (pullRef.current < THRESHOLD && v >= THRESHOLD) haptic('tap')
      pullRef.current = v
      setPull(v)
    }
    const onEnd = () => {
      if (start.current == null) return
      start.current = null
      const fire = pullRef.current >= THRESHOLD
      pullRef.current = 0
      setPull(0)
      if (!fire) return
      setBusy(true)
      const ev = new CustomEvent(REFRESH_EVENT, { cancelable: true })
      const handled = !window.dispatchEvent(ev)
      if (!handled) window.location.reload()
      window.setTimeout(() => setBusy(false), 900)
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', onEnd)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
    }
  }, [disabled, busy])

  if (!pull && !busy) return null
  const pct = Math.min(1, pull / THRESHOLD)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-1/2 z-[80] flex size-10 -translate-x-1/2 items-center justify-center rounded-full bg-[var(--k-card)] shadow-lg ring-1 ring-[var(--k-line)]"
      style={{ top: `calc(env(safe-area-inset-top, 0px) + ${busy ? 18 : 8 + pull * 0.5}px)` }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--k-acc)"
        strokeWidth="2.4"
        strokeLinecap="round"
        className={busy ? 'animate-spin' : ''}
        style={busy ? undefined : { transform: `rotate(${pct * 300}deg)`, opacity: 0.4 + pct * 0.6 }}
      >
        <path d="M21 12a9 9 0 1 1-3-6.7" />
        <path d="M21 4v5h-5" />
      </svg>
    </div>
  )
}
