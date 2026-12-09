import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

const authState = vi.hoisted(() => ({ user: null as null | { isAnonymous: boolean } }))
const gift = vi.hoisted(() => ({
  getConfig: vi.fn(),
  startCheckout: vi.fn(),
  getCode: vi.fn(),
}))
const trackMock = vi.hoisted(() => vi.fn())

vi.mock('@/app/AuthContext', () => ({ useAuth: () => ({ user: authState.user }) }))
vi.mock('@/lib/analytics', () => ({ track: trackMock }))
vi.mock('@/services/GiftService', () => ({ giftService: gift }))

import { RegaloPage } from './RegaloPage'

function Probe() {
  const location = useLocation()
  return <div>Registro {location.search}</div>
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/regalo" element={<RegaloPage />} />
        <Route path="/register" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  )
}

const ON = { enabled: true, amountCents: 3999, currency: 'eur', durationDays: 365 }

describe('RegaloPage (S09)', () => {
  afterEach(() => {
    vi.clearAllMocks()
    authState.user = null
  })

  it('se ve sin cuenta y regalar pasa por el registro y vuelve a /regalo', async () => {
    gift.getConfig.mockResolvedValue(ON)
    renderAt('/regalo')
    expect(screen.getByText('Regala un año de PedalMap Premium')).toBeInTheDocument()
    const buy = await screen.findByRole('button', { name: /Crear cuenta y regalar · 39,99\s€/ })
    fireEvent.click(buy)
    expect(await screen.findByText(/Registro/)).toHaveTextContent('return=%2Fregalo')
    expect(gift.startCheckout).not.toHaveBeenCalled()
    expect(trackMock).toHaveBeenCalledWith('gift_page_viewed', { checkout: 'none' })
  })

  it('con el flag apagado no deja comprar', async () => {
    gift.getConfig.mockResolvedValue({ ...ON, enabled: false })
    renderAt('/regalo')
    expect(await screen.findByText('La tarjeta regalo estará disponible muy pronto.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /regalar/i })).not.toBeInTheDocument()
  })

  it('con cuenta abre Stripe Checkout', async () => {
    authState.user = { isAnonymous: false }
    gift.getConfig.mockResolvedValue(ON)
    gift.startCheckout.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/cs_live_x' })
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    renderAt('/regalo')
    fireEvent.click(await screen.findByRole('button', { name: /^Regalar por 39,99\s€$/ }))
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_live_x'))
    vi.unstubAllGlobals()
  })

  it('tras pagar muestra el código', async () => {
    authState.user = { isAnonymous: false }
    gift.getConfig.mockResolvedValue(ON)
    gift.getCode.mockResolvedValue({ status: 'ready', code: 'PM-AAAA-BBBB-CCCC', durationDays: 365 })
    renderAt('/regalo?checkout=success&session_id=cs_live_abcdefghijkl')
    expect(await screen.findByTestId('gift-code')).toHaveTextContent('PM-AAAA-BBBB-CCCC')
    expect(gift.getCode).toHaveBeenCalledWith('cs_live_abcdefghijkl')
    expect(trackMock).toHaveBeenCalledWith('gift_code_shown', { source: 'checkout_success' })
  })
})
