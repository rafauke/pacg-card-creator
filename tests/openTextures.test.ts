import { describe, expect, it } from 'vitest'
import { shadeChannel } from '../src/templates/openTextures'

describe('open template textures', () => {
  it('keeps the tint where the texture is middle gray', () => {
    expect(shadeChannel(120, 127.5, 0.5)).toBe(120)
  })

  it('darkens and lightens the tint without reaching black or white', () => {
    expect(shadeChannel(120, 0, 0.5)).toBeCloseTo(82.8)
    expect(shadeChannel(120, 255, 0.5)).toBeCloseTo(153.75)
    expect(shadeChannel(120, 0, 1)).toBeGreaterThan(0)
    expect(shadeChannel(120, 255, 1)).toBeLessThan(255)
  })
})
