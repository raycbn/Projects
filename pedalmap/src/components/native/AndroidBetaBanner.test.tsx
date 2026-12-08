import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AndroidBetaBanner } from './AndroidBetaBanner'
import { AndroidBetaPage } from '@/pages/AndroidBetaPage'
import { isAndroidWebBrowser } from '@/lib/androidBeta'

function setUA(ua: string) {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(ua)
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('beta Android', () => {
  it('detecta Android en el navegador', () => {
    expect(isAndroidWebBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe(true)
    expect(isAndroidWebBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)')).toBe(false)
  })

  it('el aviso solo sale en Android y se puede cerrar', async () => {
    setUA('Mozilla/5.0 (Linux; Android 14; Pixel 8)')
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <AndroidBetaBanner />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Quiero probarla' })).toHaveAttribute('href', '/android-beta')
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }))
    expect(screen.queryByText('Quiero probarla')).toBeNull()
    unmount()

    localStorage.clear()
    setUA('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
    render(
      <MemoryRouter initialEntries={['/']}>
        <AndroidBetaBanner />
      </MemoryRouter>,
    )
    expect(screen.queryByText('Quiero probarla')).toBeNull()
  })

  it('la página explica los tres pasos con sus enlaces', () => {
    render(
      <MemoryRouter>
        <AndroidBetaPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Unirme al grupo' })).toHaveAttribute(
      'href',
      'https://groups.google.com/g/pedalmap-probadores',
    )
    expect(screen.getByRole('link', { name: 'Ser tester' })).toHaveAttribute(
      'href',
      'https://play.google.com/apps/testing/com.pedalmap.app',
    )
    expect(screen.getByRole('link', { name: 'Abrir en Google Play' })).toBeInTheDocument()
  })
})
