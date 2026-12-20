import { getTypeDef } from '../cardTypes'
import { drawAdjustedIcon, drawArt } from '../render/images'
import { PARAGRAPH_GAP_LINES, drawLayout, fillTextWithSymbols, layoutBlocks, measureTextWithSymbols, parseBlocks, type Block, type FontSpec, type Layout } from '../render/richText'
import type { Card, Settings } from '../types'
import { cardBottomLine } from '../bottomLine'
import { frameWord, type FrameWords } from '../frameWords'
import { FIRST_EDITION_FONT } from './firstEditionFonts'
import type { CardDrawing } from './template'

export type Ctx = CanvasRenderingContext2D
export type Box = [left: number, top: number, right: number, bottom: number]

export interface Palette {
  main: string
  title: string
  panel: string
  titleText: string
  headerText: string
  titleOutline?: string
  titleBottom?: number
  bareTitle?: boolean
}

export const BLACK = '#000000'
export const WHITE = '#ffffff'
export const PAPER = '#f3ecdb'

export const PAGE_WIDTH = 178.17
export const PAGE_HEIGHT = 248.88
export const INNER: Box = [4.2, 4, 174, 244.8]
export const INNER_RADIUS = 9
export const WINDOW: Box = [7.3, 6.5, 171.1, 147.4]
export const WINDOW_RADIUS = 12
export const TITLE_BAND = [20.1, 38.4]
export const TITLE_BASELINE = 34.9
export const LEVEL_RIGHT = 169.2
export const TEXT_BOX: [number, number] = [7.5, 170.8]
export const TEXT_INSET = 4
export const BAR_HEIGHT = 9
export const BOX_BOTTOM = 238.5
export const BOX_MAX_GROWTH = 40
export const BODY_SIZE = 7
export const BODY_MIN_SIZE = 4.5
export const BODY_STEP = 0.2
export const BODY_LINE_HEIGHT = 8 / 7
export const BODY_PARAGRAPH_GAP = 0.75
export const DARK_ART = 110
const BOTTOM_DROP = 159.1
const LOGO_BOX: Box = [20.5, 5.6, 100, 15.4]

let frameWords: FrameWords = {}

export function usePrintedWords(words: FrameWords | undefined) {
  frameWords = words ?? {}
}

export const printedAsIs = (word: string): string => frameWord(frameWords, word)

export const printed = (word: string): string => printedAsIs(word).toUpperCase()

export const fontOf = (size: number, weight = 700): string => `${weight} ${size}px "${FIRST_EDITION_FONT}"`

export interface Section {
  title: string
  blocks: Block[]
}

export interface LaidSection {
  title: string
  layout: Layout
}

export interface BoxStyle {
  pad: number
  spread: boolean
}

export const CARD_BOX: BoxStyle = { pad: 2, spread: false }

export function trimGaps(blocks: Block[]): Block[] {
  const textAt = blocks.flatMap((b, i) => (b.kind === 'gap' ? [] : [i]))
  return textAt.length ? blocks.slice(textAt[0], textAt[textAt.length - 1] + 1) : []
}

export function textSections(card: Pick<Card, 'powers' | 'flavor'>, title = printed('Powers')): Section[] {
  const sections: Section[] = [{ title, blocks: [] }]
  for (const block of parseBlocks(card.powers)) {
    if (block.kind === 'para' && block.heading) sections.push({ title: block.runs.map((r) => r.text).join(''), blocks: [] })
    else sections.at(-1)!.blocks.push(block)
  }
  if (sections.length > 1 && !trimGaps(sections[0].blocks).length) sections.shift()
  const flavor = parseBlocks(card.flavor, true)
  if (flavor.length) {
    const [first] = sections
    first.blocks = [...trimGaps(first.blocks), ...(first.blocks.length ? [{ kind: 'gap', lines: PARAGRAPH_GAP_LINES } as Block] : []), ...flavor]
  }
  return sections.map((s) => ({ title: s.title, blocks: trimGaps(s.blocks) }))
}

export function layOutSections(ctx: Ctx, sections: Section[], size: number, style: BoxStyle = CARD_BOX) {
  const font: FontSpec = { family: FIRST_EDITION_FONT, sizePx: size, weight: 400, boldWeight: 700 }
  const width = TEXT_BOX[1] - TEXT_BOX[0] - 2 * TEXT_INSET
  const laid: LaidSection[] = sections.map(({ title, blocks }) => ({ title, layout: layoutBlocks(ctx, blocks, font, width, Infinity, BODY_LINE_HEIGHT, BODY_PARAGRAPH_GAP) }))
  const height = laid.reduce((sum, s) => sum + BAR_HEIGHT + s.layout.height + 2 * style.pad, 0)
  return { laid, font, height, tooWide: laid.some((s) => s.layout.overflow) }
}

export function fitSections(ctx: Ctx, sections: Section[], available: number, style: BoxStyle = CARD_BOX) {
  let size = BODY_SIZE
  for (;;) {
    const fitted = layOutSections(ctx, sections, size, style)
    const fits = !fitted.tooWide && fitted.height <= available
    if (fits || size - BODY_STEP < BODY_MIN_SIZE) return { ...fitted, overflow: !fits }
    size -= BODY_STEP
  }
}

export function fillBox(ctx: Ctx, [left, top, right, bottom]: Box, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(left, top, right - left, bottom - top)
}

export function roundedPath(ctx: Ctx, [left, top, right, bottom]: Box, radius: number | number[]) {
  ctx.beginPath()
  ctx.roundRect(left, top, right - left, bottom - top, radius)
}

export function fillFitted(ctx: Ctx, text: string, x: number, baseline: number, maxWidth: number, size: number, opts: { weight?: number; align?: 'left' | 'center' | 'right'; outline?: string; outlineWidth?: number } = {}) {
  const { weight = 700, align = 'center' } = opts
  const width = measureTextWithSymbols(ctx, text, fontOf(size, weight))
  const fitted = width > maxWidth ? (size * maxWidth) / width : size
  const drawn = Math.min(width, maxWidth)
  const left = align === 'center' ? x - drawn / 2 : align === 'right' ? x - drawn : x
  const y = baseline - (size - fitted) * 0.35
  if (opts.outline) {
    ctx.font = fontOf(fitted, weight)
    ctx.lineJoin = 'round'
    ctx.lineWidth = opts.outlineWidth ?? 1.6
    ctx.strokeStyle = opts.outline
    ctx.strokeText(text, left, y)
  }
  fillTextWithSymbols(ctx, text, left, y, fontOf(fitted, weight))
  return drawn
}

export function strokedText(ctx: Ctx, text: string, x: number, baseline: number, font: string, fill: string, outline: string, width: number) {
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  ctx.lineWidth = width
  ctx.strokeStyle = outline
  ctx.strokeText(text, x, baseline)
  ctx.fillStyle = fill
  ctx.fillText(text, x, baseline)
  ctx.textAlign = 'left'
}

export function isDarkUnder(card: Card, art: HTMLImageElement | null, area: Box, region: Box): boolean {
  if (!art) return false
  const probe = document.createElement('canvas')
  probe.width = 16
  probe.height = 16
  const ctx = probe.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, 16, 16)
  ctx.scale(16 / (region[2] - region[0]), 16 / (region[3] - region[1]))
  ctx.translate(-region[0], -region[1])
  drawArt(ctx, card, art, area[0], area[1], area[2] - area[0], area[3] - area[1])
  const { data } = ctx.getImageData(0, 0, 16, 16)
  let sum = 0
  for (let i = 0; i < data.length; i += 4) sum += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
  return sum / (data.length / 4) < DARK_ART
}

export function drawSetCircle(ctx: Ctx, { settings, setIcon }: CardDrawing, colors: Palette, atBottom: boolean) {
  const middle = 10.65 + (atBottom ? BOTTOM_DROP - 1.2 : 0)
  ctx.beginPath()
  ctx.arc(10.6, middle, 6.96, 0, 2 * Math.PI)
  ctx.fillStyle = colors.panel
  ctx.fill()
  if (setIcon) {
    ctx.save()
    ctx.clip()
    drawAdjustedIcon(ctx, setIcon, 5.1, middle - 5.5, 11, 11, settings)
    ctx.restore()
  }
  ctx.strokeStyle = colors.main
  ctx.lineWidth = 1.5
  ctx.stroke()
}

export function drawTop(ctx: Ctx, { card, art, setLogo, settings }: CardDrawing, colors: Palette, opts: { label?: string; artArea?: Box; shiftX?: number; atBottom?: boolean } = {}) {
  const { shiftX = 0, atBottom = false } = opts
  const drop = atBottom ? BOTTOM_DROP : 0
  const label = printed(opts.label ?? getTypeDef(card.type).label)
  const level = label ? card.level.trim() : ''
  const levelRight = LEVEL_RIGHT + shiftX
  ctx.font = fontOf(10, 900)
  const levelWidth = level ? ctx.measureText(level).width : 0
  const labelRight = level ? levelRight - Math.max(5.6, levelWidth) - 3 : levelRight
  ctx.font = fontOf(7)
  const tabLeft = labelRight - ctx.measureText(label).width - 4.5
  if (atBottom) roundedPath(ctx, [tabLeft, 162.8, 200 + shiftX, 200], [6, 0, 0, 0])
  else roundedPath(ctx, [tabLeft, -20, 200 + shiftX, 14.4], [0, 0, 0, 6])
  ctx.fillStyle = colors.main
  if (label) ctx.fill()
  ctx.fillStyle = WHITE
  fillFitted(ctx, label, labelRight, 12.4 + drop, 60, 7, { align: 'right' })
  if (level) strokedText(ctx, level, levelRight - Math.max(5.6, levelWidth) / 2, 12.9 + drop, fontOf(10, 900), WHITE, BLACK, 2)
  if (setLogo) {
    drawLogo(ctx, setLogo, [LOGO_BOX[0], LOGO_BOX[1] + drop, LOGO_BOX[2], LOGO_BOX[3] + drop], settings)
  } else if (card.set.trim()) {
    const name = card.set.trim().toUpperCase()
    const dark = !!opts.artArea && isDarkUnder(card, art, opts.artArea, [20.5, 7, tabLeft - 4, 15])
    ctx.fillStyle = dark ? WHITE : BLACK
    fillFitted(ctx, name, 20.5, 13.6 + drop, tabLeft - 24, 8.5, { align: 'left', weight: 900, outline: dark ? BLACK : WHITE, outlineWidth: 2 })
  }
}

function drawLogo(ctx: Ctx, logo: HTMLImageElement, [left, top, right, bottom]: Box, settings: Settings) {
  const width = right - left
  const height = bottom - top
  const fit = Math.min(width / logo.naturalWidth, height / logo.naturalHeight) * (settings.setLogoScale > 0 ? settings.setLogoScale : 100) / 100
  const dw = logo.naturalWidth * fit
  const dh = logo.naturalHeight * fit
  ctx.save()
  ctx.translate(left + dw / 2 + (width * (settings.setLogoX || 0)) / 100, top + height / 2 + (height * (settings.setLogoY || 0)) / 100)
  ctx.rotate(((settings.setLogoRotation || 0) * Math.PI) / 180)
  ctx.drawImage(logo, -dw / 2, -dh / 2, dw, dh)
  ctx.restore()
}

function drawTitleBand(ctx: Ctx, bottom: number, colors: Palette) {
  fillBox(ctx, [0, TITLE_BAND[0], PAGE_WIDTH, bottom], colors.title)
  ctx.strokeStyle = colors.titleText === WHITE && !colors.titleOutline ? WHITE : colors.main
  ctx.lineWidth = 1
  ctx.strokeRect(-10, TITLE_BAND[0], PAGE_WIDTH + 20, bottom - TITLE_BAND[0])
}

export function drawTitle(ctx: Ctx, name: string, colors: Palette) {
  const bottom = colors.titleBottom ?? TITLE_BAND[1]
  if (!colors.bareTitle) drawTitleBand(ctx, bottom, colors)
  ctx.fillStyle = colors.titleText
  fillFitted(ctx, name.toUpperCase(), PAGE_WIDTH / 2, TITLE_BASELINE - (TITLE_BAND[1] - bottom) / 2, 160, 16, { outline: colors.titleOutline, outlineWidth: colors.bareTitle ? 3 : undefined })
}

export function drawTextBox(ctx: Ctx, sections: LaidSection[], font: FontSpec, top: number, bottom: number, style: BoxStyle = CARD_BOX) {
  const [left, right] = TEXT_BOX
  const used = sections.reduce((sum, s) => sum + BAR_HEIGHT + s.layout.height + 2 * style.pad, 0)
  const spare = Math.max(0, bottom - top - used)
  fillBox(ctx, [left, top, right, bottom], WHITE)
  let y = top
  sections.forEach(({ title, layout }, i) => {
    fillBox(ctx, [left, y, right, y + BAR_HEIGHT], BLACK)
    ctx.fillStyle = WHITE
    fillFitted(ctx, title, left + TEXT_INSET, y + 6.9, right - left - 2 * TEXT_INSET, 7, { align: 'left' })
    y += BAR_HEIGHT
    const room = layout.height + 2 * style.pad + (style.spread ? spare / sections.length : i === 0 ? spare : 0)
    drawLayout(ctx, layout, font, left + TEXT_INSET, y + (room - layout.height) / 2, right - left - 2 * TEXT_INSET, BLACK, BLACK)
    y += room
  })
  ctx.strokeStyle = BLACK
  ctx.lineWidth = 0.5
  ctx.strokeRect(left, top, right - left, bottom - top)
}

export function drawTraits(ctx: Ctx, card: Card, art: HTMLImageElement | null, area: Box | null, opts: { x?: number; top?: number; align?: 'left' | 'right' } = {}) {
  if (!card.traits.length) return
  const { x = 11.5, top = 48.2, align = 'left' } = opts
  ctx.font = fontOf(7)
  const lines = card.traits.map((t) => t.toUpperCase())
  const widths = lines.map((line) => ctx.measureText(line).width)
  const width = Math.max(...widths)
  const left = align === 'right' ? x - width : x
  const dark = !!area && isDarkUnder(card, art, area, [left, top - 6.2, left + width, top - 6.2 + lines.length * 8])
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1
  ctx.strokeStyle = dark ? 'rgb(0 0 0 / 0.45)' : 'rgb(255 255 255 / 0.45)'
  ctx.fillStyle = dark ? WHITE : BLACK
  lines.forEach((line, i) => {
    const lineLeft = align === 'right' ? x - widths[i] : x
    ctx.strokeText(line, lineLeft, top + i * 8)
    ctx.fillText(line, lineLeft, top + i * 8)
  })
}

export function drawFooter(ctx: Ctx, { card, settings }: CardDrawing, baseline: number, color = BLACK, opts: { left?: number; right?: number; align?: 'left' | 'right' } = {}) {
  const { left = 10, right = 168, align = 'left' } = opts
  const number = settings.showCardNumbers ? card.number.trim() : ''
  ctx.fillStyle = color
  const numberWidth = number ? fillFitted(ctx, number, right, baseline, 40, 4, { align: 'right' }) : 0
  const line = cardBottomLine(card, settings)
  if (!line) return
  const reserved = numberWidth ? numberWidth + 4 : 0
  fillFitted(ctx, line, align === 'left' ? left : right - reserved, baseline, right - left - reserved, 4, { weight: 400, align })
}

const SEPIA = '#ffe5d3'
const SEPIA_LIFT = '#131313'

function tintSepia(ctx: Ctx, box: Box) {
  ctx.globalCompositeOperation = 'saturation'
  fillBox(ctx, box, '#808080')
  ctx.globalCompositeOperation = 'multiply'
  fillBox(ctx, box, SEPIA)
  ctx.globalCompositeOperation = 'color-dodge'
  fillBox(ctx, box, SEPIA_LIFT)
  ctx.globalCompositeOperation = 'source-over'
}

export function drawWindow(ctx: Ctx, card: Card, art: HTMLImageElement | null, area: Box, bottom: number, opts: { sepia?: boolean; border?: string; top?: number } = {}) {
  const frame: Box = [WINDOW[0], opts.top ?? WINDOW[1], WINDOW[2], bottom]
  ctx.save()
  roundedPath(ctx, frame, WINDOW_RADIUS)
  ctx.fillStyle = PAPER
  ctx.fill()
  ctx.clip()
  ctx.save()
  ctx.beginPath()
  ctx.rect(WINDOW[0], area[1], WINDOW[2] - WINDOW[0], bottom)
  ctx.clip()
  if (art) drawArt(ctx, card, art, area[0], area[1], area[2] - area[0], area[3] - area[1])
  ctx.restore()
  if (art && opts.sepia) tintSepia(ctx, frame)
  ctx.restore()
  if (!opts.border) return
  roundedPath(ctx, frame, WINDOW_RADIUS)
  ctx.strokeStyle = opts.border
  ctx.lineWidth = 1
  ctx.stroke()
}
