import { DECK_TYPES, locationSections } from '../location'
import { parseBlocks } from '../render/richText'
import type { Card, DeckList } from '../types'
import { drawDescriptionBack } from './firstEditionBack'
import {
  BLACK, BOX_MAX_GROWTH, INNER, WHITE, WINDOW,
  drawFooter, drawTextBox, drawTitle, drawTop, drawWindow, fillBox, fillFitted, fitSections, printed, trimGaps,
  type Box, type BoxStyle, type Ctx, type Palette, type Section,
} from './firstEditionParts'
import type { CardDrawing } from './template'

export const LOCATION_COLORS: Palette = { main: '#ab9577', title: '#d0c2b1', panel: '#d0c2b1', titleText: WHITE, headerText: WHITE, titleOutline: '#635442', titleBottom: 36.1 }

const ART_BOTTOM = 153.3
const BOX: BoxStyle = { pad: 1.35, spread: true }
const BOX_TOP = 156
const BOX_BOTTOM = 239
const BOX_ART_GAP = 3.3
const DECK: [number, number] = [109.3, 165.5]
const DECK_SPLIT = 141.5
const DECK_ROW = 7
const DECK_GAP = 7.8

const artAreaOf = (extra: number): Box => [WINDOW[0], WINDOW[1], WINDOW[2], ART_BOTTOM + extra]

function sectionsOf(card: Card): Section[] {
  return locationSections(card.type, '1e').map(({ key, heading }) => ({ title: printed(heading), blocks: trimGaps(parseBlocks(card[key])) }))
}

function drawDeckList(ctx: Ctx, deck: DeckList, bottom: number) {
  const [left, right] = DECK
  const top = bottom - DECK_ROW * (DECK_TYPES.length + 1)
  fillBox(ctx, [left - 0.5, top - 0.5, right + 0.5, bottom + 0.5], LOCATION_COLORS.main)
  ctx.fillStyle = WHITE
  fillFitted(ctx, printed('Deck list'), (left + right) / 2, top + 5.8, right - left - 4, 6)
  DECK_TYPES.forEach((type, i) => {
    const y = top + DECK_ROW * (i + 1)
    fillBox(ctx, [left, y, DECK_SPLIT - 0.25, y + DECK_ROW - 0.5], WHITE)
    fillBox(ctx, [DECK_SPLIT + 0.25, y, right, y + DECK_ROW - 0.5], WHITE)
    ctx.fillStyle = LOCATION_COLORS.titleOutline!
    fillFitted(ctx, printed(type), (left + DECK_SPLIT) / 2, y + 5.5, DECK_SPLIT - left - 3, 6, { weight: 400 })
    fillFitted(ctx, deck[type][0].trim() || '0', (DECK_SPLIT + right) / 2, y + 5.5, right - DECK_SPLIT - 3, 6, { weight: 400 })
  })
}

export function drawLocationFront(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const bottom = BOX_BOTTOM + extra
  const boxHeight = BOX_BOTTOM - BOX_TOP
  const { laid, font, height, overflow } = fitSections(ctx, sectionsOf(card), boxHeight + BOX_MAX_GROWTH, BOX)
  const boxTop = bottom - Math.max(boxHeight, height)
  const artArea = artAreaOf(extra)
  drawWindow(ctx, card, art, artArea, boxTop - BOX_ART_GAP, { border: colors.panel })
  drawTop(ctx, drawing, colors, { artArea })
  drawTitle(ctx, card.name, colors)
  drawDeckList(ctx, card.deck, boxTop - DECK_GAP)
  drawTextBox(ctx, laid, font, boxTop, bottom, BOX)
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4)
  return overflow
}

export function drawLocationBack(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const sections = sectionsOf(drawing.card).filter((s) => s.blocks.length)
  return drawDescriptionBack(ctx, drawing, colors, extra, { label: 'Location', sections, box: BOX, panelTop: 158, artArea: artAreaOf(extra), footerColor: BLACK })
}
