import { isNativeApp } from '@/lib/platform'

/** Toque háptico corto (solo app Android; en la web no hace nada). */
export function haptic(kind: 'tap' | 'confirm' | 'heavy' = 'tap') {
  if (!isNativeApp()) return
  try {
    navigator.vibrate?.(kind === 'tap' ? 8 : kind === 'confirm' ? [10, 40, 18] : 28)
  } catch {
    /* sin vibración */
  }
}
