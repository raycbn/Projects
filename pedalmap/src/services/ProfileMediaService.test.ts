import { describe, expect, it } from 'vitest'
import { coverCrop, profilePhoto } from '@/services/ProfileMediaService'

describe('coverCrop', () => {
  it('crops a wide photo to a centered square', () => {
    expect(coverCrop(4000, 3000, 160, 160)).toEqual({ sx: 500, sy: 0, sw: 3000, sh: 3000 })
  })
  it('crops a tall photo to a 3:1 banner from the middle', () => {
    expect(coverCrop(3000, 4000, 1200, 400)).toEqual({ sx: 0, sy: 1500, sw: 3000, sh: 1000 })
  })
})

describe('profilePhoto', () => {
  it('prefers the uploaded avatar over the account photo', () => {
    expect(profilePhoto({ avatar: 'data:image/webp;base64,AA', photoURL: 'https://g/p.jpg' })).toBe('data:image/webp;base64,AA')
    expect(profilePhoto({ avatar: null, photoURL: 'https://g/p.jpg' })).toBe('https://g/p.jpg')
    expect(profilePhoto(null)).toBeNull()
  })
})
