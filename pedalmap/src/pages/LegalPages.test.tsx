import { describe, expect, it, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PrivacyPage, DeleteAccountInfoPage, TermsPage } from '@/pages/LegalPages'
import { setLocale, loadLocaleMessages, __resetLocaleForTests } from '@/i18n/i18n'
import { LEGAL } from '@/content/legal/legalContent'

afterEach(() => __resetLocaleForTests('es'))

describe('páginas legales traducidas', () => {
  it('en español no muestra aviso de traducción', () => {
    render(<MemoryRouter><PrivacyPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Privacidad')
    expect(screen.queryByText(/prevalece/)).toBeNull()
  })

  it('en francés traduce la página y avisa de que prevalece el español', async () => {
    setLocale('fr')
    await loadLocaleMessages('fr')
    render(<MemoryRouter><TermsPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Conditions d’utilisation')
    expect(screen.getByText(/la version espagnole prévaut/)).toBeTruthy()
    expect(screen.getByRole('link', { name: '/privacidad' }).getAttribute('href')).toBe('/privacidad')
  })

  it('la palabra de confirmación del borrado es ELIMINAR en todos los idiomas', async () => {
    for (const loc of Object.keys(LEGAL) as Array<keyof typeof LEGAL>) {
      expect(JSON.stringify(LEGAL[loc].deleteAccount)).toContain('ELIMINAR')
    }
    setLocale('en')
    await loadLocaleMessages('en')
    render(<MemoryRouter><DeleteAccountInfoPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('href')).toBe('/perfil')
  })
})
