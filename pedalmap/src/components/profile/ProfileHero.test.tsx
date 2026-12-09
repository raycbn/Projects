import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProfileHero } from '@/components/profile/ProfileHero'

describe('ProfileHero', () => {
  it('opens follower and following lists from the counters', async () => {
    const onOpenList = vi.fn()
    render(
      <ProfileHero
        name="Ray Vega"
        photo={null}
        banner={null}
        coverPoints={[]}
        counts={{ followers: 3, following: 11, routes: 7 }}
        onOpenList={onOpenList}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Ray Vega' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /3\s*Seguidores/ }))
    await userEvent.click(screen.getByRole('button', { name: /11\s*Siguiendo/ }))
    expect(onOpenList.mock.calls.map((c) => c[0])).toEqual(['followers', 'following'])
  })

  it('shows camera buttons only when editable', () => {
    const { rerender } = render(
      <ProfileHero name="A" photo={null} banner={null} coverPoints={[]} counts={{ followers: 0, following: 0, routes: 0 }} />,
    )
    expect(screen.queryByRole('button', { name: /foto de perfil/i })).toBeNull()
    rerender(
      <ProfileHero
        name="A"
        photo={null}
        banner="data:image/webp;base64,AA"
        coverPoints={[]}
        counts={{ followers: 0, following: 0, routes: 0 }}
        editable
        onPickAvatar={() => undefined}
        onPickBanner={() => undefined}
      />,
    )
    expect(screen.getByRole('button', { name: 'Poner foto de perfil' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Cambiar portada/ })).toBeInTheDocument()
  })
})
