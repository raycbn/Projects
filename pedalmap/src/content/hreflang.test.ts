import { describe, expect, it } from 'vitest'
import { HREFLANG_GROUPS, findHreflangGroup, hreflangLinks, languageSwitchLinks } from './hreflang'
import { seoPages } from './seoPages'
import { blogPosts } from './blogPosts'

const knownPaths = new Set<string>([
  ...seoPages.map((p) => p.path),
  ...blogPosts.map((p) => `/blog/${p.slug}`),
])

describe('hreflang', () => {
  it('todas las páginas de los grupos existen', () => {
    for (const group of HREFLANG_GROUPS) {
      for (const entry of group) {
        expect(knownPaths.has(entry.path), `no existe ${entry.path}`).toBe(true)
      }
    }
  })

  it('el idioma declarado coincide con el de la página (o es español)', () => {
    for (const group of HREFLANG_GROUPS) {
      for (const entry of group) {
        const page = seoPages.find((p) => p.path === entry.path)
        if (!page) continue
        expect(page.lang ?? 'es', entry.path).toBe(entry.lang)
      }
    }
  })

  it('no repite idioma ni ruta dentro de un grupo, ni una ruta en dos grupos', () => {
    const seen = new Set<string>()
    for (const group of HREFLANG_GROUPS) {
      const langs = group.map((e) => e.lang)
      expect(new Set(langs).size).toBe(langs.length)
      for (const entry of group) {
        expect(seen.has(entry.path), `duplicada ${entry.path}`).toBe(false)
        seen.add(entry.path)
      }
    }
  })

  it('cada página del grupo recibe el mismo conjunto de etiquetas (reciprocidad)', () => {
    const group = HREFLANG_GROUPS[0]
    const reference = JSON.stringify(hreflangLinks(group[0].path))
    for (const entry of group) {
      expect(JSON.stringify(hreflangLinks(entry.path))).toBe(reference)
    }
  })

  it('incluye x-default y la propia página', () => {
    const links = hreflangLinks('/en/cycling-route-planner')
    expect(links.find((l) => l.hreflang === 'x-default')?.href).toBe('https://pedalmap.es/planificador-rutas-bici')
    expect(links.find((l) => l.hreflang === 'en')?.href).toBe('https://pedalmap.es/en/cycling-route-planner')
  })

  it('x-default cae en inglés si el grupo no tiene español', () => {
    const links = hreflangLinks('/fr/itineraires-velo-espagne')
    expect(links.find((l) => l.hreflang === 'x-default')?.href).toBe('https://pedalmap.es/en/cycling-routes-spain')
  })

  it('una página sin grupo no tiene etiquetas ni enlaces de idioma', () => {
    expect(findHreflangGroup('/rutas-bicicleta-sevilla')).toBeUndefined()
    expect(hreflangLinks('/rutas-bicicleta-sevilla')).toEqual([])
    expect(languageSwitchLinks('/rutas-bicicleta-sevilla')).toEqual([])
  })

  it('los enlaces de idioma excluyen la propia página', () => {
    const links = languageSwitchLinks('/planificador-rutas-bici')
    expect(links.map((l) => l.lang)).toEqual(['en', 'fr', 'pt'])
  })
})
