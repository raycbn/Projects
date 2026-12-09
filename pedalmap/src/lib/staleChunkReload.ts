/**
 * After a deploy, a tab that still runs the previous build asks for chunk files
 * that no longer exist (the host answers with index.html → «Failed to fetch
 * dynamically imported module» → blank page). Reload once to pick up the new
 * build; the session guard avoids a reload loop if the chunk is truly broken.
 */
const KEY = 'pm_stale_chunk_reload_at'
const MIN_INTERVAL_MS = 60_000

export function shouldReloadForStaleChunk(now: number, last: number | null): boolean {
  return last === null || !Number.isFinite(last) || now - last > MIN_INTERVAL_MS
}

export function installStaleChunkReload(win: Window = window): void {
  win.addEventListener('vite:preloadError', (event) => {
    let last: number | null = null
    try {
      const raw = win.sessionStorage.getItem(KEY)
      last = raw ? Number(raw) : null
    } catch {
      last = null
    }
    const now = Date.now()
    if (!shouldReloadForStaleChunk(now, last)) return
    try {
      win.sessionStorage.setItem(KEY, String(now))
    } catch {
      /* private mode: reload anyway, once per event */
    }
    event.preventDefault()
    win.location.reload()
  })
}
