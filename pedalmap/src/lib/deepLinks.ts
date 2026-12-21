/**
 * Traduce un enlace que abre la app Android (App Link verificado de pedalmap.es o
 * atajo `pedalmap://shortcut/...`) a la ruta interna del SPA. Devuelve `null` si
 * el enlace no es nuestro o no está soportado.
 *
 * Las rutas https aquí soportadas deben coincidir con el `intent-filter`
 * `autoVerify` de `android/app/src/main/AndroidManifest.xml` (lo comprueba
 * `deepLinks.test.ts`).
 */
export type DeepLinkSource = 'shortcut' | 'applink'

export interface DeepLinkTarget {
  source: DeepLinkSource
  target: string
}

export const APP_LINK_HOSTS = ['pedalmap.es', 'www.pedalmap.es'] as const

/** Prefijos con identificador detrás (`/route/<slug>`...). */
export const APP_LINK_PATH_PREFIXES = ['/route/', '/ruta/', '/ciclista/', '/actividades/'] as const

/** Rutas exactas. */
export const APP_LINK_PATHS = ['/regalo', '/premium'] as const

const SHORTCUTS: Record<string, string> = {
  '/create_route': '/route-planner',
  '/my_routes': '/my-routes',
  '/import_gpx': '/gpx-import',
  '/daily_route': '/ruta',
  // Notificación de la grabación en segundo plano (A04): abrir y «Terminar».
  '/record': '/actividad',
  '/record_finish': '/actividad?finalizar=1',
}

/** Enlaces que se pueden abrir varias veces en la misma sesión (botones de la notificación). */
export function isRepeatableDeepLink(url: string): boolean {
  return /^pedalmap:\/\/shortcut\/record(_finish)?$/.test(url)
}

function cleanSegment(value: string): string | null {
  const segment = value.split('/').filter(Boolean)[0]
  return segment ? segment : null
}

export function resolveDeepLink(url: string): DeepLinkTarget | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }

  if (u.protocol === 'pedalmap:') {
    if (u.hostname !== 'shortcut') return null
    const target = SHORTCUTS[u.pathname]
    return target ? { source: 'shortcut', target } : null
  }

  if (u.protocol !== 'https:') return null
  if (!(APP_LINK_HOSTS as readonly string[]).includes(u.hostname)) return null

  const path = u.pathname.replace(/\/+$/, '') || '/'
  const keep = `${u.search}${u.hash}`

  if (path.startsWith('/route/') || path.startsWith('/ruta/')) {
    const slug = cleanSegment(path.slice(path.indexOf('/', 1)))
    return slug ? { source: 'applink', target: `/route/${slug}${keep}` } : null
  }
  if (path.startsWith('/ciclista/')) {
    const uid = cleanSegment(path.slice('/ciclista/'.length))
    return uid ? { source: 'applink', target: `/ciclista/${uid}${keep}` } : null
  }
  if (path.startsWith('/actividades/')) {
    const id = cleanSegment(path.slice('/actividades/'.length))
    return id ? { source: 'applink', target: `/actividades/${id}${keep}` } : null
  }
  if ((APP_LINK_PATHS as readonly string[]).includes(path)) {
    return { source: 'applink', target: `${path}${keep}` }
  }
  return null
}
