/**
 * Extras del perfil público: redes, bici, logros y ruta destacada.
 * Los enlaces se construyen aquí a partir de un id/usuario validado: nunca se
 * guarda ni se pinta una URL libre (evita enlaces engañosos en perfiles ajenos).
 */

export type ProfileLinks = { strava?: string; instagram?: string }
export type ProfileBike = { model?: string }

/** «https://www.strava.com/athletes/123?x» | «123» → «123». */
export function parseStravaId(input: string): string | null {
  const t = input.trim()
  if (!t) return null
  const m = t.match(/strava\.com\/athletes\/(\d{1,12})/i) ?? t.match(/^(\d{1,12})$/)
  return m ? m[1] : null
}

/** «@ray.vega» | «instagram.com/ray.vega/» → «ray.vega». */
export function parseInstagramHandle(input: string): string | null {
  const t = input.trim()
  if (!t) return null
  const fromUrl = t.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i)
  const handle = fromUrl ? fromUrl[1] : t.replace(/^@/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? handle : null
}

export function stravaUrl(id: string): string {
  return `https://www.strava.com/athletes/${encodeURIComponent(id)}`
}

export function instagramUrl(handle: string): string {
  return `https://www.instagram.com/${encodeURIComponent(handle)}/`
}

export const MILESTONE_ICONS: Record<string, { icon: string; label: string }> = {
  first_ride: { icon: '🚴', label: 'Primera salida' },
  rides_10: { icon: '🔟', label: '10 salidas' },
  km_100: { icon: '💯', label: '100 km' },
  km_500: { icon: '🏔️', label: '500 km' },
  public_route: { icon: '🗺️', label: 'Ruta pública' },
  followers_5: { icon: '👥', label: '5 seguidores' },
  gps_connected: { icon: '⌚', label: 'GPS conectado' },
}

/** Ids de logros válidos para publicar (límite de reglas: 12 × 30 caracteres). */
export function publishableMilestones(ids: string[]): string[] {
  return [...new Set(ids)].filter((id) => id in MILESTONE_ICONS).slice(0, 12)
}

export function sameList(a: readonly string[] | undefined, b: readonly string[] | undefined): boolean {
  const x = [...(a ?? [])].sort()
  const y = [...(b ?? [])].sort()
  return x.length === y.length && x.every((v, i) => v === y[i])
}
