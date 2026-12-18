import { cardBottomLine } from '../bottomLine'
import { getTypeDef } from '../cardTypes'
import { drawAdjustedIcon, drawArt } from '../render/images'
import { drawLayout, fitBlocks, parseBlocks } from '../render/richText'
import type { CardDrawing, DrawResult } from './template'

export interface TrackerStyle {
  family: string
  weight: number
  boldWeight: number
  border: string
  main: string
  dark: string
  pale: string
  paper: string
}

const BORDER = 1.6
const RADIUS = 2.2
const BAR = 6
const HEADER = 3.6
const MIN_ROWS = 6
const GAINED_WIDTH = 8.5
const BOX = 2.1
const ART_SHARE = 0.46
const BAND_PAD = 1.2
const CHECKED = /^\[x\]\s*/i
const UNCHECKED = /^\[ \]\s*/

type Ctx = CanvasRenderingContext2D

function fitted(ctx: Ctx, text: string, x: number, baseline: number, maxWidth: number, size: number, font: (size: number) => string, align: CanvasTextAlign = 'left') {
  ctx.font = font(size)
  const width = ctx.measureText(text).width
  const scale = width > maxWidth ? maxWidth / width : 1
  ctx.font = font(size * scale)
  ctx.textAlign = align
  ctx.fillText(text, x, baseline)
  return width * scale
}

export function trackerEntries(list: string): { name: string; checked: boolean }[] {
  return list
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({ name: line.replace(CHECKED, '').replace(UNCHECKED, ''), checked: CHECKED.test(line) }))
}

export function drawTracker({ ctx, card, settings, pxPerMm, bleedMm, art, setIcon }: CardDrawing, style: TrackerStyle): DrawResult {
  const font = (size: number, weight = style.boldWeight) => `${weight} ${size}px "${style.family}"`
  const long = settings.cardHeightMm
  const short = settings.cardWidthMm
  ctx.save()
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.scale(pxPerMm, pxPerMm)
  ctx.fillStyle = style.border
  ctx.fillRect(0, 0, ctx.canvas.width / pxPerMm, ctx.canvas.height / pxPerMm)
  ctx.translate(bleedMm, bleedMm)
  ctx.transform(0, -1, 1, 0, 0, long)
  ctx.textBaseline = 'alphabetic'

  const left = BORDER
  const right = long - BORDER
  const top = BORDER
  const bottom = short - BORDER
  const barTop = bottom - BAR
  const artBottom = top + (bottom - top) * ART_SHARE

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(left, top, right - left, bottom - top, RADIUS)
  ctx.clip()
  ctx.fillStyle = style.paper
  ctx.fillRect(left, top, right - left, bottom - top)

  ctx.save()
  ctx.beginPath()
  ctx.rect(left, top, right - left, artBottom - top)
  ctx.clip()
  ctx.fillStyle = style.pale
  ctx.fillRect(left, top, right - left, artBottom - top)
  if (art) drawArt(ctx, card, art, left, top, right - left, artBottom - top)
  ctx.restore()

  let overflow = false
  const blocks = parseBlocks(card.powers)
  if (blocks.length) {
    const width = right - left - 4
    const { layout, font: textFont } = fitBlocks(ctx, blocks, style.family, 2.4, 1.4, width, (artBottom - top) * 0.6, { weight: style.weight, boldWeight: style.boldWeight })
    overflow = layout.overflow
    const bandTop = artBottom - layout.height - 2 * BAND_PAD
    ctx.fillStyle = 'rgba(20, 18, 16, 0.82)'
    ctx.fillRect(left, bandTop, right - left, artBottom - bandTop)
    drawLayout(ctx, layout, textFont, left + 2, bandTop + BAND_PAD, width, '#ffffff', '#ffffff')
  }

  const entries = trackerEntries(card.list)
  const perColumn = Math.max(MIN_ROWS, Math.ceil(entries.length / 2))
  const tableTop = artBottom
  const rowHeight = (barTop - tableTop - HEADER) / perColumn
  const half = (right - left) / 2
  const heading = (card.subtype.trim() || 'Name').toUpperCase()
  for (let column = 0; column < 2; column++) {
    const x = left + column * half
    ctx.fillStyle = style.dark
    ctx.fillRect(x, tableTop, half, HEADER)
    ctx.fillStyle = '#ffffff'
    fitted(ctx, 'GAINED', x + GAINED_WIDTH / 2, tableTop + HEADER - 0.95, GAINED_WIDTH - 1, 2.3, (s) => font(s), 'center')
    fitted(ctx, heading, x + GAINED_WIDTH + 1.2, tableTop + HEADER - 0.95, half - GAINED_WIDTH - 2.4, 2.3, (s) => font(s))
    for (let row = 0; row < perColumn; row++) {
      const y = tableTop + HEADER + row * rowHeight
      ctx.fillStyle = row % 2 ? style.pale : '#ffffff'
      ctx.fillRect(x, y, half, rowHeight)
      const entry = entries[column * perColumn + row]
      const middle = y + rowHeight / 2
      ctx.strokeStyle = '#555555'
      ctx.lineWidth = 0.18
      ctx.strokeRect(x + (GAINED_WIDTH - BOX) / 2, middle - BOX / 2, BOX, BOX)
      if (entry?.checked) {
        ctx.beginPath()
        ctx.moveTo(x + (GAINED_WIDTH - BOX) / 2 + 0.4, middle - BOX / 2 + 0.4)
        ctx.lineTo(x + (GAINED_WIDTH + BOX) / 2 - 0.4, middle + BOX / 2 - 0.4)
        ctx.moveTo(x + (GAINED_WIDTH + BOX) / 2 - 0.4, middle - BOX / 2 + 0.4)
        ctx.lineTo(x + (GAINED_WIDTH - BOX) / 2 + 0.4, middle + BOX / 2 - 0.4)
        ctx.lineWidth = 0.3
        ctx.stroke()
      }
      if (entry) {
        ctx.fillStyle = '#141414'
        fitted(ctx, entry.name, x + GAINED_WIDTH + 1.2, middle + 0.8, half - GAINED_WIDTH - 2.4, Math.min(2.4, rowHeight * 0.62), (s) => font(s, style.weight))
      }
    }
    ctx.fillStyle = style.dark
    ctx.fillRect(x + GAINED_WIDTH, tableTop + HEADER, 0.15, barTop - tableTop - HEADER)
  }
  ctx.fillStyle = style.dark
  ctx.fillRect(left + half - 0.1, tableTop, 0.2, barTop - tableTop)

  ctx.fillStyle = style.main
  ctx.fillRect(left, barTop, right - left, bottom - barTop)
  ctx.restore()

  const circle = { x: left + 4.2, y: barTop + BAR / 2, r: 3.4 }
  ctx.beginPath()
  ctx.arc(circle.x, circle.y, circle.r, 0, Math.PI * 2)
  ctx.fillStyle = style.pale
  ctx.fill()
  if (setIcon) {
    ctx.save()
    ctx.clip()
    drawAdjustedIcon(ctx, setIcon, circle.x - 2.6, circle.y - 2.6, 5.2, 5.2, settings)
    ctx.restore()
  } else if (card.set.trim()) {
    ctx.fillStyle = '#141414'
    fitted(ctx, card.set.trim().toUpperCase(), circle.x, circle.y + 0.55, circle.r * 1.6, 1.6, (s) => font(s), 'center')
  }
  ctx.strokeStyle = style.border
  ctx.lineWidth = 0.4
  ctx.stroke()

  const typeText = [getTypeDef(card.type).label, card.level.trim()].filter(Boolean).join(' ').toUpperCase()
  ctx.fillStyle = '#ffffff'
  const typeWidth = fitted(ctx, typeText, right - 1.6, barTop + BAR / 2 + 1.1, 24, 3.2, (s) => font(s), 'right')
  const nameWidth = fitted(ctx, card.name.toUpperCase(), circle.x + circle.r + 1.4, barTop + BAR / 2 + 1.1, 30, 3.2, (s) => font(s))
  const line = cardBottomLine(card, settings)
  if (line) {
    const from = circle.x + circle.r + 1.4 + nameWidth + 2
    const to = right - 1.6 - typeWidth - 2
    if (to > from) fitted(ctx, line, (from + to) / 2, barTop + BAR / 2 + 0.5, to - from, 1.3, (s) => font(s, style.weight), 'center')
  }
  ctx.restore()
  return { overflow, missing: null }
}

