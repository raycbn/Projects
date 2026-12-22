import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RankingList } from '@/components/blog/RankingList'

describe('RankingList', () => {
  it('numera, enlaza con tag sponsored y muestra la frase de Amazon', () => {
    render(<RankingList slug="x" items={[{ name: 'Luces', why: 'Te hacen visible', query: 'luces bicicleta' }, { name: 'Bidón', why: 'Beber', query: 'bidon bicicleta' }]} />)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[0].getAttribute('href')).toContain('tag=pedalmap-21')
    expect(links[0].getAttribute('rel')).toContain('sponsored')
    expect(screen.getByText(/Como afiliado de Amazon, obtengo ingresos por las compras adscritas/)).toBeInTheDocument()
  })
})

describe('RankingList iconos', () => {
  it('pinta un icono SVG decorativo cuando el puesto lo tiene', () => {
    const { container } = render(<RankingList slug="x" items={[{ name: 'Luces', why: 'a', query: 'luces', icon: 'light' }]} />)
    expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBe(1)
  })
})
