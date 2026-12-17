import type { Settings } from '../types'
import { PAPER_MM } from '../types'

export interface GridLayout {
  pageW: number
  pageH: number
  cellW: number
  cellH: number
  bleed: number
  originX: number
  originY: number
  gap: number
  cols: number
  rows: number
  fits: boolean
}

export function gridLayout(settings: Settings, cols = 3, rows = 3): GridLayout {
  const paper = PAPER_MM[settings.paper]
  const bleed = settings.gridBleed ? settings.bleedMm : 0
  const cellW = settings.cardWidthMm + bleed * 2
  const cellH = settings.cardHeightMm + bleed * 2
  const gap = settings.gridGapMm
  const totalW = cols * cellW + (cols - 1) * gap
  const totalH = rows * cellH + (rows - 1) * gap
  return {
    pageW: paper.w,
    pageH: paper.h,
    cellW,
    cellH,
    bleed,
    gap,
    cols,
    rows,
    originX: (paper.w - totalW) / 2,
    originY: (paper.h - totalH) / 2,
    fits: totalW <= paper.w - 6 && totalH <= paper.h - 6,
  }
}

export function cellOrigin(g: GridLayout, col: number, row: number) {
  return { x: g.originX + col * (g.cellW + g.gap), y: g.originY + row * (g.cellH + g.gap) }
}

export function trimLines(g: GridLayout) {
  const xs = new Set<number>()
  const ys = new Set<number>()
  for (let c = 0; c < g.cols; c++) {
    const { x } = cellOrigin(g, c, 0)
    xs.add(+(x + g.bleed).toFixed(3))
    xs.add(+(x + g.cellW - g.bleed).toFixed(3))
  }
  for (let r = 0; r < g.rows; r++) {
    const { y } = cellOrigin(g, 0, r)
    ys.add(+(y + g.bleed).toFixed(3))
    ys.add(+(y + g.cellH - g.bleed).toFixed(3))
  }
  return { xs: [...xs].sort((a, b) => a - b), ys: [...ys].sort((a, b) => a - b) }
}

export function innerCorners(g: GridLayout) {
  const { xs, ys } = trimLines(g)
  const innerXs = xs.slice(1, -1)
  const innerYs = ys.slice(1, -1)
  return innerXs.flatMap((x) => innerYs.map((y) => ({ x, y })))
}
