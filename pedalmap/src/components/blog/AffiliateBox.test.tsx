import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AffiliateBox } from './AffiliateBox'
import {
  AFFILIATE_OFFERS,
  getActiveAffiliateOffers,
  isAffiliateOfferActive,
  type AffiliateOffer,
} from '@/content/affiliateOffers'

const base: AffiliateOffer = {
  id: 't1',
  provider: 'decathlon',
  network: 'awin',
  label: 'Prueba',
  topics: ['equipamiento'],
  enabled: true,
  url: 'https://www.awin1.com/cread.php?awinmid=1&awinaffid=2',
}

describe('affiliateOffers', () => {
  it('las ofertas de Awin siguen desactivadas hasta tener enlace aprobado', () => {
    expect(AFFILIATE_OFFERS.length).toBeGreaterThan(0)
    for (const o of AFFILIATE_OFFERS.filter((x) => x.provider !== 'amazon' && x.provider !== 'hsn')) {
      expect(o.enabled).toBe(false)
      expect(isAffiliateOfferActive(o)).toBe(false)
    }
  })

  it('las ofertas activas de Amazon llevan el tag pedalmap-21 y https', () => {
    const amazon = AFFILIATE_OFFERS.filter((x) => x.provider === 'amazon' && x.enabled)
    expect(amazon.length).toBeGreaterThan(0)
    for (const o of amazon) {
      expect(isAffiliateOfferActive(o)).toBe(true)
      expect(new URL(o.url!).searchParams.get('tag')).toBe('pedalmap-21')
    }
  })

  it('las ofertas de HSN son recuadros de www.hsnstore.com con el código PEDALMAP', () => {
    const hsn = AFFILIATE_OFFERS.filter((x) => x.provider === 'hsn' && x.enabled)
    expect(hsn.length).toBeGreaterThan(0)
    for (const o of hsn) {
      expect(isAffiliateOfferActive(o)).toBe(true)
      const embed = new URL(o.embedSrc!)
      expect(embed.hostname).toBe('www.hsnstore.com')
      expect(atob(embed.searchParams.get('linkid')!)).toContain('||PEDALMAP||')
    }
    expect(isAffiliateOfferActive({ ...hsn[0], embedSrc: 'https://evil.example.com/x' })).toBe(false)
    expect(isAffiliateOfferActive({ ...hsn[0], embedSrc: 'http://www.hsnstore.com/x' })).toBe(false)
  })

  it('exige enabled y url https', () => {
    expect(isAffiliateOfferActive(base)).toBe(true)
    expect(isAffiliateOfferActive({ ...base, enabled: false })).toBe(false)
    expect(isAffiliateOfferActive({ ...base, url: undefined })).toBe(false)
    expect(isAffiliateOfferActive({ ...base, url: 'http://x.test' })).toBe(false)
    expect(isAffiliateOfferActive({ ...base, url: 'javascript:alert(1)' })).toBe(false)
  })

  it('filtra por tema', () => {
    expect(getActiveAffiliateOffers(['equipamiento'], [base])).toHaveLength(1)
    expect(getActiveAffiliateOffers(['gravel'], [base])).toHaveLength(0)
    expect(getActiveAffiliateOffers(undefined, [base])).toHaveLength(0)
  })
})

describe('AffiliateBox', () => {
  it('no renderiza nada sin tema, y con el catálogo actual solo muestra Amazon con su frase', () => {
    const { container, unmount } = render(<AffiliateBox slug="x" />)
    expect(container).toBeEmptyDOMElement()
    unmount()
    render(<AffiliateBox topics={['equipamiento', 'hidratacion']} slug="x" />)
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    for (const a of links) expect(a.getAttribute('href')).toContain('tag=pedalmap-21')
    expect(screen.getByText(/Como afiliado de Amazon, obtengo ingresos/)).toBeTruthy()
  })

  it('con una oferta activa muestra enlace sponsored, target blank y aviso', () => {
    render(<AffiliateBox topics={['equipamiento']} slug="guia" catalog={[base]} />)
    const link = screen.getByRole('link', { name: 'Prueba' })
    expect(link).toHaveAttribute('href', base.url)
    expect(link).toHaveAttribute('rel', expect.stringContaining('sponsored'))
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.getByText(/enlaces de afiliado/i)).toBeInTheDocument()
  })

  it('con HSN muestra los recuadros incrustados y el aviso de comisión', () => {
    const { container } = render(<AffiliateBox topics={['hidratacion']} slug="guia" />)
    const frames = container.querySelectorAll('iframe[src^="https://www.hsnstore.com/affiliate/iframe/product"]')
    expect(frames.length).toBe(2)
    expect(screen.getByText(/enlaces de afiliado/i)).toBeInTheDocument()
  })

  it('no muestra nada si el tema no coincide', () => {
    const { container } = render(<AffiliateBox topics={['gravel']} slug="guia" catalog={[base]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('muestra la frase obligatoria de Amazon solo con ofertas de Amazon', () => {
    const amazon: AffiliateOffer = {
      ...base,
      id: 'a1',
      provider: 'amazon',
      network: 'amazon',
      url: 'https://www.amazon.es/s?k=x&tag=pedalmap-21',
    }
    const { unmount } = render(<AffiliateBox topics={['equipamiento']} slug="x" catalog={[amazon]} />)
    expect(screen.getByText(/Como afiliado de Amazon, obtengo ingresos/)).toBeTruthy()
    unmount()
    render(<AffiliateBox topics={['equipamiento']} slug="x" catalog={[base]} />)
    expect(screen.queryByText(/Como afiliado de Amazon/)).toBeNull()
  })
})
