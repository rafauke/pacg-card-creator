import { describe, expect, it } from 'vitest'
import { cellOrigin, gridLayout, innerCorners, trimLines } from '../src/export/grid'
import { DEFAULT_SETTINGS } from '../src/types'

describe('gridLayout', () => {
  it('centers a 3x3 of poker cards on A4 with exact trim size', () => {
    const g = gridLayout({ ...DEFAULT_SETTINGS, paper: 'a4', gridBleed: false, gridGapMm: 0 })
    expect(g.cellW).toBe(63.5)
    expect(g.cellH).toBe(88.9)
    expect(g.originX).toBeCloseTo((210 - 190.5) / 2)
    expect(g.originY).toBeCloseTo((297 - 266.7) / 2)
    expect(g.fits).toBe(true)
    expect(cellOrigin(g, 2, 2).x).toBeCloseTo(g.originX + 127)
  })

  it('fits on Letter without bleed', () => {
    expect(gridLayout({ ...DEFAULT_SETTINGS, paper: 'letter' }).fits).toBe(true)
  })

  it('rejects 3mm bleed on Letter', () => {
    expect(gridLayout({ ...DEFAULT_SETTINGS, paper: 'letter', gridBleed: true, bleedMm: 3 }).fits).toBe(false)
  })

  it('places trim lines inside the bleed', () => {
    const g = gridLayout({ ...DEFAULT_SETTINGS, paper: 'a4', gridBleed: true, bleedMm: 3 })
    const { xs, ys } = trimLines(g)
    expect(xs).toHaveLength(6)
    expect(ys).toHaveLength(6)
    expect(xs[1] - xs[0]).toBeCloseTo(63.5)
    expect(ys[1] - ys[0]).toBeCloseTo(88.9)
  })

  it('dedupes shared trim lines when there is no bleed or gap', () => {
    const g = gridLayout({ ...DEFAULT_SETTINGS, paper: 'a4', gridBleed: false, gridGapMm: 0 })
    expect(trimLines(g).xs).toHaveLength(4)
  })

  it('puts a corner cross where four cards meet', () => {
    const g = gridLayout({ ...DEFAULT_SETTINGS, paper: 'a4', gridBleed: false, gridGapMm: 0 })
    const corners = innerCorners(g)
    expect(corners).toHaveLength(4)
    expect(corners[0].x).toBeCloseTo(g.originX + 63.5)
    expect(corners[0].y).toBeCloseTo(g.originY + 88.9)
  })

  it('puts a cross at every inner card corner with bleed', () => {
    const g = gridLayout({ ...DEFAULT_SETTINGS, paper: 'a4', gridBleed: true, bleedMm: 3 })
    expect(innerCorners(g)).toHaveLength(16)
  })
})
