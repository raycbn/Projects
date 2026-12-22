import { describe, expect, it } from 'vitest'
import { CATALOG, RANKINGS } from './rankingCatalog'
import { seoPagesRankings } from './seoPagesRankings'
import { blogPosts } from './blogPosts'
import { hreflangLinks } from './hreflang'

const LANGS = ['es', 'en', 'fr', 'pt', 'ca'] as const
const FORBIDDEN = /[€$£]|descuento|oferta|barat|mejor marca|discount|cheap|best brand|pas cher|promo|desconto|barato|descompte/i

describe('rankings en todos los idiomas', () => {
  it('cada ranking existe en los 4 idiomas localizados y en el blog', () => {
    expect(seoPagesRankings).toHaveLength(RANKINGS.length * 4)
    for (const r of RANKINGS) {
      expect(blogPosts.some((p) => p.slug === r.slugs.es), r.id).toBe(true)
    }
  })

  it('todos los productos existen y tienen texto en los cinco idiomas', () => {
    for (const r of RANKINGS) {
      for (const key of r.items) {
        const it = CATALOG[key]
        expect(it, key).toBeDefined()
        for (const l of LANGS) {
          expect(it[l][0].length, `${key} ${l}`).toBeGreaterThan(2)
          expect(it[l][1].length, `${key} ${l}`).toBeGreaterThan(15)
        }
      }
    }
  })

  it('sin precios, descuentos ni superlativos de marca', () => {
    for (const it of Object.values(CATALOG)) {
      for (const l of LANGS) expect(it[l].join(' ')).not.toMatch(FORBIDDEN)
    }
    for (const r of RANKINGS) {
      for (const l of LANGS) {
        const m = r.meta[l]
        if (!m.title) continue
        expect([m.title, m.description, ...m.intro, ...m.closing].join(' ')).not.toMatch(FORBIDDEN)
      }
    }
  })

  it('tienen hreflang recíproco con 5 idiomas + x-default', () => {
    for (const page of seoPagesRankings) {
      const links = hreflangLinks(page.path)
      expect(links).toHaveLength(6)
    }
  })

  it('las páginas localizadas llevan ranking y cierre', () => {
    for (const p of seoPagesRankings) {
      expect(p.ranking && p.ranking.length).toBeGreaterThanOrEqual(5)
      expect(p.closing && p.closing.length).toBeGreaterThan(0)
      expect(p.title.length).toBeLessThan(110)
    }
  })
})
