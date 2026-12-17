import { drawLayout, layoutBlocks, parseBlocks, type FontSpec, type Layout } from '../render/richText'
import type { Card } from '../types'
import { FIRST_EDITION_FONT } from './firstEditionFonts'
import {
  BLACK, BODY_MIN_SIZE, BODY_PARAGRAPH_GAP, BODY_SIZE, BODY_STEP, BOX_MAX_GROWTH, INNER, PAPER,
  drawFooter, drawTextBox, drawTitle, drawTop, drawWindow, layOutSections, roundedPath, trimGaps,
  type Box, type BoxStyle, type Ctx, type Palette, type Section,
} from './firstEditionParts'
import type { CardDrawing } from './template'

const BOX_BOTTOM = 239
const PANEL: [number, number] = [7.4, 171.7]
const PANEL_BOTTOM = 237.6
const PANEL_RADIUS = 10
const PANEL_GAP = 4
const PANEL_PAD = [6.1, 3.4]
const PANEL_ART_GAP = 4.7
const DESCRIPTION_SCALE = 7.5 / 7
const DESCRIPTION_LINE_HEIGHT = 1.2

export interface DescriptionBack {
  label: string
  sections: Section[]
  box: BoxStyle
  panelTop: number
  artArea: Box
  footerColor: string
}

export interface Description {
  font: FontSpec
  text: Layout
}

export function layOutDescription(ctx: Ctx, card: Card, size: number, width: number): Description {
  const font: FontSpec = { family: FIRST_EDITION_FONT, sizePx: size * DESCRIPTION_SCALE, weight: 400, boldWeight: 700 }
  return { font, text: layoutBlocks(ctx, trimGaps(parseBlocks(card.flavor)), font, width, Infinity, DESCRIPTION_LINE_HEIGHT, BODY_PARAGRAPH_GAP) }
}

function fitBack(ctx: Ctx, card: Card, { sections, box: style, panelTop: defaultTop }: DescriptionBack) {
  const textWidth = PANEL[1] - PANEL[0] - 2 * PANEL_PAD[0]
  for (let size = BODY_SIZE; ; size -= BODY_STEP) {
    const box = layOutSections(ctx, sections, size, style)
    const { font, text } = layOutDescription(ctx, card, size, textWidth)
    const panelBottom = sections.length ? BOX_BOTTOM - box.height - PANEL_GAP : PANEL_BOTTOM
    const panelTop = Math.min(defaultTop, panelBottom - text.height - 2 * PANEL_PAD[1])
    const fits = !box.tooWide && !text.overflow && panelTop >= defaultTop - BOX_MAX_GROWTH
    if (fits || size - BODY_STEP < BODY_MIN_SIZE) return { box, font, text, textWidth, panelTop, panelBottom, overflow: !fits }
  }
}

export function drawDescriptionBack(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number, back: DescriptionBack): boolean {
  const { card, art } = drawing
  const { box, font, text, textWidth, panelTop, panelBottom, overflow } = fitBack(ctx, card, back)
  const top = panelTop + extra
  const bottom = panelBottom + extra
  drawWindow(ctx, card, art, back.artArea, top - PANEL_ART_GAP, { sepia: true, border: colors.panel, top: back.artArea[1] })
  drawTop(ctx, drawing, colors, { label: back.label, artArea: back.artArea })
  drawTitle(ctx, card.name, colors)
  roundedPath(ctx, [PANEL[0], top, PANEL[1], bottom], PANEL_RADIUS)
  ctx.fillStyle = PAPER
  ctx.fill()
  drawLayout(ctx, text, font, PANEL[0] + PANEL_PAD[0], (top + bottom - text.height) / 2, textWidth, BLACK, BLACK, 'justify')
  if (box.laid.length) drawTextBox(ctx, box.laid, box.font, BOX_BOTTOM + extra - box.height, BOX_BOTTOM + extra, back.box)
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4, back.footerColor)
  return overflow
}
