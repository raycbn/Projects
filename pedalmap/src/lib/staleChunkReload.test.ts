import { describe, expect, it } from 'vitest'
import { shouldReloadForStaleChunk } from '@/lib/staleChunkReload'

describe('recarga tras despliegue', () => {
  it('recarga la primera vez y no en bucle', () => {
    expect(shouldReloadForStaleChunk(100_000, null)).toBe(true)
    expect(shouldReloadForStaleChunk(100_000, 90_000)).toBe(false)
    expect(shouldReloadForStaleChunk(200_000, 90_000)).toBe(true)
  })
})
