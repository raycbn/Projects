import manifest from '../../android/app/src/main/AndroidManifest.xml?raw'
import assetLinksRaw from '../../public/.well-known/assetlinks.json?raw'
import shortcutsXml from '../../android/app/src/main/res/xml/shortcuts.xml?raw'
import { describe, expect, it } from 'vitest'
import { APP_LINK_HOSTS, APP_LINK_PATHS, APP_LINK_PATH_PREFIXES, isRepeatableDeepLink, resolveDeepLink } from './deepLinks'

const assetLinks = JSON.parse(assetLinksRaw) as Array<{
  relation: string[]
  target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] }
}>

function autoVerifyFilter(): string {
  const match = manifest.match(/<intent-filter android:autoVerify="true">([\s\S]*?)<\/intent-filter>/)
  expect(match, 'falta el intent-filter autoVerify').toBeTruthy()
  return match![1]
}

function dataAttr(filter: string, attr: string): string[] {
  return [...filter.matchAll(new RegExp(`android:${attr}="([^"]+)"`, 'g'))].map((m) => m[1])
}

describe('AndroidManifest · App Links (A01)', () => {
  it('declara un único filtro verificado, solo https y con VIEW/BROWSABLE', () => {
    expect(manifest.match(/android:autoVerify="true"/g)).toHaveLength(1)
    const filter = autoVerifyFilter()
    expect(filter).toContain('android.intent.action.VIEW')
    expect(filter).toContain('android.intent.category.DEFAULT')
    expect(filter).toContain('android.intent.category.BROWSABLE')
    expect(dataAttr(filter, 'scheme')).toEqual(['https'])
  })

  it('cubre los hosts y rutas que la app sabe abrir', () => {
    const filter = autoVerifyFilter()
    expect(dataAttr(filter, 'host').sort()).toEqual([...APP_LINK_HOSTS].sort())
    expect(dataAttr(filter, 'pathPrefix').sort()).toEqual([...APP_LINK_PATH_PREFIXES].sort())
    expect(dataAttr(filter, 'path').sort()).toEqual([...APP_LINK_PATHS].sort())
    // Patrones sueltos abrirían en la app páginas que no sabe manejar.
    expect(dataAttr(filter, 'pathPattern')).toEqual([])
  })

  it('no captura /actividades a secas (vuelta de OAuth de Strava en el navegador)', () => {
    const filter = autoVerifyFilter()
    expect(dataAttr(filter, 'path')).not.toContain('/actividades')
    expect(resolveDeepLink('https://pedalmap.es/actividades?strava=connected')).toBeNull()
  })
})

describe('assetlinks.json', () => {
  it('delega todos los enlaces a com.pedalmap.app con huellas SHA-256 válidas', () => {
    expect(assetLinks).toHaveLength(1)
    const [entry] = assetLinks
    expect(entry.relation).toEqual(['delegate_permission/common.handle_all_urls'])
    expect(entry.target.namespace).toBe('android_app')
    expect(entry.target.package_name).toBe('com.pedalmap.app')
    const prints = entry.target.sha256_cert_fingerprints
    // Firma de apps de Play (actual y anteriores) + clave de subida.
    expect(prints.length).toBeGreaterThanOrEqual(2)
    expect(new Set(prints).size).toBe(prints.length)
    for (const fp of prints) expect(fp).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/)
  })
})

describe('resolveDeepLink', () => {
  it.each([
    ['https://pedalmap.es/route/abc123', '/route/abc123'],
    ['https://www.pedalmap.es/ruta/abc123/', '/route/abc123'],
    ['https://pedalmap.es/route/abc?utm_source=wa', '/route/abc?utm_source=wa'],
    ['https://pedalmap.es/ciclista/uid42', '/ciclista/uid42'],
    ['https://pedalmap.es/actividades/act9', '/actividades/act9'],
    ['https://pedalmap.es/regalo', '/regalo'],
    ['https://pedalmap.es/premium?codigo=PM-AAAA-BBBB-CCCC#canjear', '/premium?codigo=PM-AAAA-BBBB-CCCC#canjear'],
    ['https://pedalmap.es/premium/', '/premium'],
  ])('%s → %s', (url, target) => {
    expect(resolveDeepLink(url)).toEqual({ source: 'applink', target })
  })

  it.each([
    ['pedalmap://shortcut/create_route', '/route-planner'],
    ['pedalmap://shortcut/my_routes', '/my-routes'],
    ['pedalmap://shortcut/import_gpx', '/gpx-import'],
    ['pedalmap://shortcut/daily_route', '/ruta'],
    ['pedalmap://shortcut/record', '/actividad'],
    ['pedalmap://shortcut/record_finish', '/actividad?finalizar=1'],
  ])('atajo %s → %s', (url, target) => {
    expect(resolveDeepLink(url)).toEqual({ source: 'shortcut', target })
  })

  it.each([
    'no es una url',
    'http://pedalmap.es/route/abc',
    'https://evil.example/route/abc',
    'https://pedalmap.es/route/',
    'https://pedalmap.es/ciclista/',
    'https://pedalmap.es/blog/algo',
    'https://pedalmap.es/regalos',
    'pedalmap://shortcut/desconocido',
    'pedalmap://otra/create_route',
  ])('ignora %s', (url) => {
    expect(resolveDeepLink(url)).toBeNull()
  })
})

describe('notificación de grabación (A04)', () => {
  it('solo los botones de la grabación se pueden repetir', () => {
    expect(isRepeatableDeepLink('pedalmap://shortcut/record')).toBe(true)
    expect(isRepeatableDeepLink('pedalmap://shortcut/record_finish')).toBe(true)
    expect(isRepeatableDeepLink('pedalmap://shortcut/create_route')).toBe(false)
    expect(isRepeatableDeepLink('https://pedalmap.es/route/abc')).toBe(false)
  })
})

describe('atajos de la app (A06)', () => {
  const shortcutUrls = [...shortcutsXml.matchAll(/android:data="([^"]+)"/g)].map((m) => m[1])

  it('incluye «Crear ruta» y «Grabar salida» primero', () => {
    const ids = [...shortcutsXml.matchAll(/android:shortcutId="([^"]+)"/g)].map((m) => m[1])
    expect(ids.slice(0, 2)).toEqual(['create_route', 'record_ride'])
  })

  it('cada atajo abre una pantalla conocida', () => {
    expect(shortcutUrls.length).toBeGreaterThanOrEqual(4)
    for (const url of shortcutUrls) {
      expect(resolveDeepLink(url), url).not.toBeNull()
    }
    expect(resolveDeepLink('pedalmap://shortcut/record')?.target).toBe('/actividad')
  })

  it('la app acepta abrir archivos TCX además de GPX', () => {
    expect(manifest).toContain('android:mimeType="application/vnd.garmin.tcx+xml"')
  })
})
