import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TelegramInviteCard } from '@/components/route/TelegramInviteCard'
import { canShowTelegramInvite } from '@/lib/telegramInvite'

const DAY = 24 * 60 * 60 * 1000

describe('TelegramInviteCard', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('enlaza al canal y no vuelve a salir tras pulsar «Unirme»', () => {
    render(<TelegramInviteCard source="route_saved" />)
    const link = screen.getByRole('link', { name: 'Unirme' })
    expect(link.getAttribute('href')).toBe('https://t.me/pedalmap')
    fireEvent.click(link)
    expect(screen.queryByTestId('telegram-invite')).toBeNull()
    expect(canShowTelegramInvite(Date.now() + 365 * DAY)).toBe(false)
  })

  it('con «Ahora no» se oculta 30 días y después puede volver', () => {
    render(<TelegramInviteCard source="gpx_export" />)
    fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }))
    expect(screen.queryByTestId('telegram-invite')).toBeNull()
    expect(canShowTelegramInvite(Date.now() + 29 * DAY)).toBe(false)
    expect(canShowTelegramInvite(Date.now() + 31 * DAY)).toBe(true)
    cleanup()
    render(<TelegramInviteCard source="route_saved" />)
    expect(screen.queryByTestId('telegram-invite')).toBeNull()
  })
})
