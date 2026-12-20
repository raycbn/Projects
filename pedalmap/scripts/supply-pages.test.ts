import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PROVINCES, provinceBySlug } from '@/content/provinces'
import { SUPPLY_COUNTS, SUPPLY_SNAPSHOT_AT } from '@/content/supplyIndex.generated'
import {
  SUPPLY_ATTRIBUTION,
  SUPPLY_DISCLAIMER,
  SUPPLY_LIST_MAX,
  SUPPLY_SUBTYPE_LABEL,
  fmt,
  itemLine,
  provincesByCommunity,
  sameCommunity,
  supplyIndexMeta,
  supplyProvinceMeta,
  supplyTotals,
  type SupplyDetail,
} from '@/content/supplyPages'

const dataDir = resolve(__dirname, '../public/data/avituallamiento')

describe('S14 · provincias', () => {
  it('son las 50 provincias y 2 ciudades autónomas, con slug y código INE únicos', () => {
    expect(PROVINCES).toHaveLength(52)
    expect(new Set(PROVINCES.map((p) => p.slug)).size).toBe(52)
    expect(new Set(PROVINCES.map((p) => p.ine)).size).toBe(52)
    for (const p of PROVINCES) expect(p.slug).toMatch(/^[a-z0-9-]+$/)
    expect(provinceBySlug('madrid')?.ine).toBe('28')
    expect(provinceBySlug('nope')).toBeUndefined()
  })

  it('cada provincia tiene recuentos y su fichero de datos coherente', () => {
    expect(SUPPLY_SNAPSHOT_AT).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    for (const p of PROVINCES) {
      const counts = SUPPLY_COUNTS[p.slug]
      expect(counts, p.slug).toBeDefined()
      const file = join(dataDir, `${p.slug}.json`)
      expect(existsSync(file), file).toBe(true)
      const detail = JSON.parse(readFileSync(file, 'utf8')) as SupplyDetail
      expect(detail.slug).toBe(p.slug)
      expect(detail.counts).toEqual(counts)
      for (const list of Object.values(detail.lists)) {
        expect(list.length).toBeLessThanOrEqual(SUPPLY_LIST_MAX)
        for (const it of list) {
          expect(it.osmUrl).toMatch(/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/)
          expect(SUPPLY_SUBTYPE_LABEL[it.subtype]).toBeDefined()
        }
      }
    }
    // Una provincia grande tiene de todo.
    const madrid = supplyTotals(SUPPLY_COUNTS.madrid)
    expect(madrid.water).toBeGreaterThan(100)
    expect(madrid.food).toBeGreaterThan(100)
    expect(madrid.bike_service).toBeGreaterThan(10)
  })

  it('agrupa por comunidad y enlaza provincias hermanas', () => {
    const groups = provincesByCommunity()
    expect(groups.reduce((n, g) => n + g.provinces.length, 0)).toBe(52)
    expect(sameCommunity(provinceBySlug('huesca')!).map((p) => p.slug).sort()).toEqual(['teruel', 'zaragoza'])
    expect(sameCommunity(provinceBySlug('madrid')!)).toEqual([])
  })
})

describe('S14 · textos', () => {
  const madrid = provinceBySlug('madrid')!
  const meta = supplyProvinceMeta(madrid, SUPPLY_COUNTS.madrid, SUPPLY_SNAPSHOT_AT)

  it('llevan aviso de no certificar apertura ni potabilidad y la atribución ODbL', () => {
    expect(meta.intro).toContain(SUPPLY_DISCLAIMER)
    expect(meta.intro.join(' ')).toContain(SUPPLY_ATTRIBUTION)
    expect(SUPPLY_DISCLAIMER).toMatch(/no comprueba si un sitio sigue abierto/)
    expect(SUPPLY_DISCLAIMER).toMatch(/apta para beber/)
    expect(SUPPLY_ATTRIBUTION).toMatch(/OpenStreetMap/)
    expect(SUPPLY_ATTRIBUTION).toMatch(/ODbL/)
    expect(supplyIndexMeta().intro).toContain(SUPPLY_DISCLAIMER)
  })

  it('nunca prometen agua potable por su cuenta', () => {
    const text = [meta.title, meta.description, meta.heading, meta.intro[0], meta.intro[1]].join(' ')
    expect(text).not.toMatch(/potable/i)
    for (const label of Object.values(SUPPLY_SUBTYPE_LABEL)) {
      if (/potable/i.test(label)) expect(label).toMatch(/en OSM/)
    }
  })

  it('título, ruta y JSON-LD de la provincia', () => {
    expect(meta.path).toBe('/avituallamiento/madrid')
    expect(meta.title).toContain('Madrid')
    expect(meta.description.length).toBeLessThan(260)
    expect(JSON.stringify(meta.jsonLd)).toContain('BreadcrumbList')
  })

  it('formatea números y líneas de listado', () => {
    expect(fmt(1234567)).toBe('1.234.567')
    expect(fmt(4666)).toBe('4.666')
    expect(fmt(12)).toBe('12')
    expect(
      itemLine({ name: null, subtype: 'fountain', lat: 0, lon: 0, osmUrl: 'x', municipality: 'Soria' }),
    ).toBe('Fuente · Soria')
    expect(
      itemLine({ name: 'Café X', subtype: 'cafe', lat: 0, lon: 0, osmUrl: 'x', municipality: null }),
    ).toBe('Café X · Cafetería')
  })
})
