/**
 * Fecha a partir de lo que guarda Firestore: ISO string, milisegundos,
 * Timestamp ({ seconds } o toDate()) o Date. Devuelve null si no es válida.
 */
export function toDateOrNull(value: unknown): Date | null {
  if (value == null) return null
  let date: Date | null = null
  if (value instanceof Date) date = value
  else if (typeof value === 'string' || typeof value === 'number') date = new Date(value)
  else if (typeof value === 'object') {
    const v = value as { toDate?: () => Date; seconds?: number; _seconds?: number }
    if (typeof v.toDate === 'function') date = v.toDate()
    else if (typeof v.seconds === 'number') date = new Date(v.seconds * 1000)
    else if (typeof v._seconds === 'number') date = new Date(v._seconds * 1000)
  }
  return date && !Number.isNaN(date.getTime()) ? date : null
}
