/** Cuándo se puede enseñar la tarjeta del canal de Telegram (por navegador). */
const JOINED_KEY = 'pm_telegram_joined'
const SNOOZE_KEY = 'pm_telegram_snooze_until'
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000

/** Falso si ya pulsó «Unirme», si dijo «Ahora no» hace menos de 30 días o si no hay almacenamiento. */
export function canShowTelegramInvite(now = Date.now()): boolean {
  try {
    if (localStorage.getItem(JOINED_KEY)) return false
    return now >= Number(localStorage.getItem(SNOOZE_KEY) ?? 0)
  } catch {
    return false
  }
}

export function markTelegramJoined(): void {
  try {
    localStorage.setItem(JOINED_KEY, '1')
  } catch {
    /* sin almacenamiento la tarjeta no se enseña */
  }
}

export function snoozeTelegramInvite(now = Date.now()): void {
  try {
    localStorage.setItem(SNOOZE_KEY, String(now + SNOOZE_MS))
  } catch {
    /* sin almacenamiento la tarjeta no se enseña */
  }
}
