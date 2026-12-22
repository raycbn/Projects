import { describe, expect, it } from 'vitest'
import { blogPosts } from '@/content/blogPosts'
import { amazonSearchUrl } from '@/content/affiliateOffers'

describe('rankings con productos', () => {
  const rankings = blogPosts.flatMap((p) => p.blocks.filter((b) => b.type === 'ranking').map((b) => ({ p, b })))

  it('hay al menos 4 guías con ranking', () => {
    expect(new Set(rankings.map((r) => r.p.slug)).size).toBeGreaterThanOrEqual(4)
  })

  it('no incluyen precios, descuentos ni superlativos de marca', () => {
    for (const { b } of rankings) {
      if (b.type !== 'ranking') continue
      for (const it of b.items) {
        const text = `${it.name} ${it.why}`
        expect(text).not.toMatch(/[€$£]|descuento|oferta|barat|mejor marca|el mejor del mercado/i)
        expect(it.query.length).toBeGreaterThan(3)
      }
    }
  })

  it('los enlaces llevan el tag de afiliado', () => {
    const u = new URL(amazonSearchUrl('luces bicicleta'))
    expect(u.hostname).toBe('www.amazon.es')
    expect(u.searchParams.get('tag')).toBe('pedalmap-21')
  })
})
