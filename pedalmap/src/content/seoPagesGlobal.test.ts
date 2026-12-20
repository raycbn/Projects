import { describe, expect, it } from 'vitest'
import { seoPages } from './seoPages'
import { seoPagesGlobal } from './seoPagesGlobal'
import { seoPagesGlobalFrPt } from './seoPagesGlobalFrPt'
import { seoPagesGlobalBatch3 } from './seoPagesGlobalBatch3'
import { seoPagesGlobalBatch4 } from './seoPagesGlobalBatch4'
import { seoPagesGlobalBatch5 } from './seoPagesGlobalBatch5'
import { seoPagesGlobalBatch6 } from './seoPagesGlobalBatch6'
import { blogPosts } from './blogPosts'

const known = new Set<string>([
  '/', '/route-planner', '/blog',
  ...seoPages.map((p) => p.path),
  ...blogPosts.map((p) => `/blog/${p.slug}`),
])

describe('seoPagesGlobal', () => {
  it('no repite rutas con el resto de páginas', () => {
    const counts = new Map<string, number>()
    for (const p of seoPages) counts.set(p.path, (counts.get(p.path) ?? 0) + 1)
    for (const p of [...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6]) expect(counts.get(p.path), p.path).toBe(1)
  })

  it('el prefijo de la ruta coincide con el idioma declarado', () => {
    for (const p of [...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6]) {
      expect(p.lang, p.path).toBeDefined()
      expect(p.path.startsWith(`/${p.lang}/`), p.path).toBe(true)
    }
  })

  it('todos los enlaces relacionados existen', () => {
    for (const p of [...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6]) {
      for (const r of p.related ?? []) expect(known.has(r.to), `${p.path} → ${r.to}`).toBe(true)
    }
  })

  it('título y descripción tienen una longitud razonable para buscadores', () => {
    for (const p of [...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6]) {
      expect(p.title.length, p.path).toBeLessThanOrEqual(90)
      expect(p.description.length, p.path).toBeGreaterThanOrEqual(80)
      expect(p.description.length, p.path).toBeLessThanOrEqual(190)
    }
  })

  it('tiene contenido real: al menos 3 párrafos y sin enlaces markdown en el cuerpo', () => {
    for (const p of [...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6]) {
      expect(p.body.length, p.path).toBeGreaterThanOrEqual(3)
      for (const para of p.body) expect(/\]\(/.test(para), p.path).toBe(false)
    }
  })

  it('no promete nada de afiliados ni precios concretos', () => {
    const all = JSON.stringify([...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6])
    expect(/€|\$|£/.test(all)).toBe(false)
  })
})
