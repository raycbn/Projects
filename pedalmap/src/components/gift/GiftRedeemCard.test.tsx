import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

const redeem = vi.hoisted(() => vi.fn())
const syncServerPlan = vi.hoisted(() => vi.fn(async () => null))
vi.mock('@/lib/analytics', () => ({ track: vi.fn() }))
vi.mock('@/lib/planSync', () => ({ syncServerPlan }))
vi.mock('@/services/GiftService', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/services/GiftService')>()
  return { ...real, giftService: { ...real.giftService, redeem } }
})

import { GiftRedeemCard } from './GiftRedeemCard'
import { formatGiftCodeInput, isCompleteGiftCode } from '@/services/GiftService'

function renderCard(props: Partial<React.ComponentProps<typeof GiftRedeemCard>> = {}) {
  return render(
    <MemoryRouter>
      <GiftRedeemCard signedIn {...props} />
    </MemoryRouter>,
  )
}

describe('formato del código', () => {
  it('normaliza lo que se escribe a PM-XXXX-XXXX-XXXX', () => {
    expect(formatGiftCodeInput('pm aaaa bbbb cccc')).toBe('PM-AAAA-BBBB-CCCC')
    expect(formatGiftCodeInput('AAAABB')).toBe('PM-AAAA-BB')
    expect(formatGiftCodeInput('')).toBe('')
    expect(isCompleteGiftCode('PM-AAAA-BBBB-CCCC')).toBe(true)
    expect(isCompleteGiftCode('PM-AAAA-BB')).toBe(false)
  })
})

describe('GiftRedeemCard (S09)', () => {
  afterEach(() => vi.clearAllMocks())

  it('canjea y muestra la fecha fin de Premium', async () => {
    redeem.mockResolvedValue({ premiumUntil: '2027-12-06T10:00:00.000Z', alreadyRedeemed: false })
    const onRedeemed = vi.fn()
    renderCard({ initialCode: 'pmaaaabbbbcccc', onRedeemed })
    expect(screen.getByLabelText('Código de la tarjeta regalo')).toHaveValue('PM-AAAA-BBBB-CCCC')
    fireEvent.click(screen.getByRole('button', { name: 'Canjear' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Tienes Premium hasta el 6 de diciembre de 2027')
    expect(redeem).toHaveBeenCalledWith('PM-AAAA-BBBB-CCCC')
    expect(syncServerPlan).toHaveBeenCalled()
    expect(onRedeemed).toHaveBeenCalledWith('2027-12-06T10:00:00.000Z')
  })

  it('no llama al servidor con un código incompleto', async () => {
    renderCard({ initialCode: 'AAAA' })
    fireEvent.click(screen.getByRole('button', { name: 'Canjear' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('PM-XXXX-XXXX-XXXX')
    expect(redeem).not.toHaveBeenCalled()
  })

  it('muestra el error del servidor', async () => {
    redeem.mockRejectedValue(new Error('Ese código ya se ha usado.'))
    renderCard({ initialCode: 'PM-AAAA-BBBB-CCCC' })
    fireEvent.click(screen.getByRole('button', { name: 'Canjear' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ese código ya se ha usado.')
  })

  it('sin cuenta lleva al registro y vuelve con el código', () => {
    renderCard({ signedIn: false, initialCode: 'PM-AAAA-BBBB-CCCC' })
    const link = screen.getByRole('link', { name: 'Crear cuenta y canjear' })
    expect(link.getAttribute('href')).toBe(
      `/register?return=${encodeURIComponent('/premium?codigo=PM-AAAA-BBBB-CCCC#canjear')}`,
    )
  })
})
