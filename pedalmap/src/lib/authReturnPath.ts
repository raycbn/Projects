/** Accept only same-origin application paths; never allow protocol-relative or auth-loop destinations. */
export function safeAuthReturnPath(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null

  try {
    const base = new URL('https://pedalmap.invalid')
    const target = new URL(raw, base)
    if (target.origin !== base.origin) return null
    if (['/login', '/register', '/forgot-password', '/auth/bridge'].includes(target.pathname)) return null
    return `${target.pathname}${target.search}${target.hash}`
  } catch {
    return null
  }
}
