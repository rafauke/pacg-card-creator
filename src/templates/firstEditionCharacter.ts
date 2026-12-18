import { CHARACTER_DECK_TYPES, deckCounts, parseHandSize, parseSkills, ATTRIBUTES } from '../character'
import { drawArt } from '../render/images'
import { drawFeatSquare, drawLayout, layoutBlocks, measureTextWithSymbols, parseBlocks, type Block, type FontSpec, type Layout } from '../render/richText'
import type { Card } from '../types'
import { layOutDescription } from './firstEditionBack'
import { FIRST_EDITION_FONT } from './firstEditionFonts'
import {
  BLACK, BODY_MIN_SIZE, BODY_SIZE, BODY_STEP, INNER, PAGE_HEIGHT, PAGE_WIDTH, PAPER, TITLE_BAND, TITLE_BASELINE, WHITE, WINDOW, WINDOW_RADIUS,
  drawFooter, drawTop, drawTraits, fillBox, fillFitted, fontOf, printed, roundedPath,
  type Box, type Ctx, type Palette,
} from './firstEditionParts'
import type { CardDrawing } from './template'

const character = (title: string): Palette => ({ main: '#54781e', title, panel: '#87b96e', titleText: WHITE, headerText: WHITE })

export const CHARACTER_COLORS = character('#87b96e')
export const ROLE_COLORS = character('#d4e5cb')
export const TOKEN_COLORS: Palette = { main: '#9ec025', title: '#cddd86', panel: '#cddd86', titleText: WHITE, headerText: WHITE, titleOutline: '#5f7416' }

const LEFT = 7
const RIGHT_INSET = 6.9
const TEXT_LEFT = 9.4
const TEXT_RIGHT_INSET = 9.4
const WINDOW_TOP = 7.8
const WINDOW_BOTTOM = 146.3
const ROLE_WINDOW_BOTTOM = 170.2
const FOOTER_BASELINE = 172.4
const NAME_SIZE = 16
const SMALL = 6
const LINE_HEIGHT = 1.175
const BAR = 7.5
const ROW = 9
const ROW_PAD = 1.2
const MIN_SCALE = 0.65
const SCALE_STEP = 0.025
const OPAQUE_ALPHA = 250

function isCutOut(art: HTMLImageElement | null): boolean {
  if (!art) return false
  const size = 24
  const probe = document.createElement('canvas')
  probe.width = size
  probe.height = size
  const ctx = probe.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(art, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)
  return data.some((value, i) => i % 4 === 3 && value < OPAQUE_ALPHA)
}

function cutOutBox(card: Card, art: HTMLImageElement, [left, top, right, bottom]: Box): Box {
  if (card.imageFit === 'contain') return [left, top, right, bottom]
  const center = (left + right) / 2
  const half = ((bottom - top) * art.naturalWidth) / art.naturalHeight / 2
  return [center - half, top, center + half, bottom]
}

function drawArtIn(ctx: Ctx, card: Card, art: HTMLImageElement, [left, top, right, bottom]: Box) {
  drawArt(ctx, card, art, left, top, right - left, bottom - top)
}

function drawPaperWindow(ctx: Ctx, box: Box, border: string, inside?: () => void) {
  ctx.save()
  roundedPath(ctx, box, WINDOW_RADIUS)
  ctx.fillStyle = PAPER
  ctx.fill()
  ctx.clip()
  inside?.()
  ctx.restore()
  roundedPath(ctx, box, WINDOW_RADIUS)
  ctx.strokeStyle = border
  ctx.lineWidth = 1
  ctx.stroke()
}

function drawBand(ctx: Ctx, [left, top, right, bottom]: Box, colors: Palette) {
  fillBox(ctx, [left, top, right, bottom], colors.title)
  ctx.strokeStyle = colors.main
  ctx.lineWidth = 1
  ctx.strokeRect(left, top, right - left, bottom - top)
}

interface ArtAreas {
  window: Box
  picture: Box
  cutOut: Box
}

function drawFrame(ctx: Ctx, { card, art }: CardDrawing, colors: Palette, areas: ArtAreas, band: Box, border: string, cutOutBottom = Infinity) {
  const cutOut = isCutOut(art)
  drawPaperWindow(ctx, areas.window, border, () => {
    if (!art || cutOut) return
    const [left, top, right, bottom] = areas.picture
    ctx.beginPath()
    ctx.rect(left, top, right - left, bottom - top)
    ctx.clip()
    drawArtIn(ctx, card, art, areas.picture)
  })
  drawBand(ctx, band, colors)
  if (!art || !cutOut) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(-50, -50, 500, Math.min(500, cutOutBottom + 50))
  ctx.clip()
  drawArtIn(ctx, card, art, cutOutBox(card, art, areas.cutOut))
  ctx.restore()
}

const traitArea = (art: HTMLImageElement | null, area: Box): Box | null => (isCutOut(art) ? null : area)

function smallFont(scale: number): FontSpec {
  return { family: FIRST_EDITION_FONT, sizePx: SMALL * scale, weight: 400, boldWeight: 700 }
}

interface Row {
  height: number
  draw: (ctx: Ctx, top: number, height: number) => void
}

export function powerRows(text: string): Block[][] {
  const rows: Block[][] = []
  for (const block of parseBlocks(text)) {
    if (block.kind !== 'para') continue
    if (block.bullet && rows.length) rows[rows.length - 1].push(block)
    else rows.push([block])
  }
  return rows
}

export interface Proficiency {
  name: string
  checked: boolean
}

export function proficiencyList(text: string): Proficiency[] {
  return text
    .split(/[,;]/)
    .map((item) => ({ name: item.replace(/\[ ?\]/g, '').trim(), checked: !/\[ ?\]/.test(item) }))
    .filter((item) => item.name)
}

function drawCheck(ctx: Ctx, left: number, bottom: number, side: number) {
  ctx.beginPath()
  ctx.moveTo(left - side * 0.08, bottom - side * 0.5)
  ctx.lineTo(left + side * 0.36, bottom - side * 0.12)
  ctx.lineTo(left + side * 1.32, bottom - side * 1.05)
  ctx.strokeStyle = BLACK
  ctx.lineWidth = side * 0.24
  ctx.lineJoin = 'miter'
  ctx.stroke()
}

const VALUE_CENTER = 81.1
const FEAT_LEFT = 104.6
const FEAT_PITCH = 31.2
const PROFICIENCY_LEFT = [76, 135.2]
const PROFICIENCY_WIDTH = 57
const BOX_SIDE = 4.65

function handSizeRow(card: Card, scale: number, right: number): Row[] {
  const { count, feats } = parseHandSize(card.handSize)
  if (!count && !feats.length) return []
  const size = SMALL * scale
  const side = BOX_SIDE * scale
  const pitch = Math.min(FEAT_PITCH, (right - FEAT_LEFT) / Math.max(1, feats.length))
  return [{
    height: ROW * scale,
    draw(ctx, top, height) {
      const baseline = top + height / 2 + size * 0.35
      ctx.fillStyle = BLACK
      fillFitted(ctx, printed('Hand size'), TEXT_LEFT, baseline, 60, size, { align: 'left' })
      fillFitted(ctx, count, VALUE_CENTER, baseline, 30, size, { weight: 400 })
      feats.forEach((feat, i) => {
        const left = FEAT_LEFT + i * pitch
        drawFeatSquare(ctx, left, baseline + 0.2, side)
        ctx.fillStyle = BLACK
        fillFitted(ctx, feat, left + side + 1.5, baseline, pitch - side - 2.5, size, { weight: 400, align: 'left' })
      })
    },
  }]
}

function proficiencyRows(card: Card, scale: number, right: number): Row[] {
  const items = proficiencyList(card.proficiencies)
  const size = SMALL * scale
  const side = BOX_SIDE * scale
  const lines = Array.from({ length: Math.ceil(items.length / 3) }, (_, i) => items.slice(i * 3, i * 3 + 3))
  return lines.map((line, r) => ({
    height: ROW * scale,
    draw(ctx, top, height) {
      const baseline = top + height / 2 + size * 0.35
      ctx.fillStyle = BLACK
      if (r === 0) fillFitted(ctx, printed('Proficient with'), TEXT_LEFT, baseline, 62, size, { align: 'left' })
      line.forEach(({ name, checked }, i) => {
        const room = PROFICIENCY_WIDTH - side - 2.5
        const width = Math.min(room, measureTextWithSymbols(ctx, name, fontOf(size, 400)))
        const left = PROFICIENCY_LEFT[i] ?? right - width - side - 1.6
        drawFeatSquare(ctx, left, baseline + 0.2, side)
        if (checked) drawCheck(ctx, left, baseline + 0.2, side)
        ctx.fillStyle = BLACK
        fillFitted(ctx, name, left + side + 1.6, baseline, room, size, { weight: 400, align: 'left' })
      })
    },
  }))
}

function textRows(ctx: Ctx, card: Card, scale: number, right: number): { rows: Row[]; tooWide: boolean } {
  const font = smallFont(scale)
  const width = right - TEXT_LEFT
  const layouts: Layout[] = powerRows(card.powers).map((blocks) => layoutBlocks(ctx, blocks, font, width, Infinity, LINE_HEIGHT))
  return {
    tooWide: layouts.some((layout) => layout.overflow),
    rows: layouts.map((layout) => ({
      height: Math.max(ROW * scale, layout.height + ROW_PAD),
      draw: (target, top, height) => drawLayout(target, layout, font, TEXT_LEFT, top + (height - layout.height) / 2 + 0.4, width, BLACK, BLACK),
    })),
  }
}

interface PowersTable {
  height: number
  overflow: boolean
  draw: (ctx: Ctx, top: number, height: number) => void
}

function powersTable(ctx: Ctx, card: Card, scale: number, pageWidth: number, colors: Palette): PowersTable {
  const right = pageWidth - RIGHT_INSET
  const textRight = pageWidth - TEXT_RIGHT_INSET
  const fixed = [...handSizeRow(card, scale, textRight), ...proficiencyRows(card, scale, textRight)]
  const { rows, tooWide } = textRows(ctx, card, scale, textRight)
  const height = BAR + [...fixed, ...rows].reduce((sum, row) => sum + row.height, 0)
  return {
    height,
    overflow: tooWide,
    draw(target, top, total) {
      const spare = rows.length ? Math.max(0, total - height) / rows.length : 0
      fillBox(target, [LEFT, top, right, top + total], WHITE)
      fillBox(target, [LEFT, top, right, top + BAR], colors.main)
      target.fillStyle = WHITE
      fillFitted(target, printed('Powers'), TEXT_LEFT, top + 6.3, 100, 7, { align: 'left' })
      let y = top + BAR
      const drawRow = (row: Row, rowHeight: number, last: boolean) => {
        row.draw(target, y, rowHeight)
        y += rowHeight
        if (!last) fillBox(target, [LEFT, y - 0.2, right, y + 0.2], colors.main)
      }
      fixed.forEach((row, i) => drawRow(row, row.height, !rows.length && i === fixed.length - 1))
      rows.forEach((row, i) => drawRow(row, row.height + spare, i === rows.length - 1))
      target.strokeStyle = colors.main
      target.lineWidth = 0.5
      target.strokeRect(LEFT, top, right - LEFT, total)
    },
  }
}

function firstFitting<T>(build: (scale: number) => T, fits: (value: T) => boolean): { value: T; overflow: boolean } {
  for (let scale = 1; ; scale -= SCALE_STEP) {
    const value = build(scale)
    if (fits(value)) return { value, overflow: false }
    if (scale - SCALE_STEP < MIN_SCALE) return { value, overflow: true }
  }
}

const SKILLS_TOP = 39.9
const SKILLS_RIGHT = 138.9
const SKILLS_BAR = 8
const SKILL_ROW = 7
const SKILL_INDENT = 15.4
const DIE_LEFT = 60.2
const SKILL_FEAT_LEFT = 76.8
const SKILL_FEAT_PITCH = 16.3

interface SkillsTable {
  height: number
  draw: (ctx: Ctx) => void
}

function skillsTable(card: Card, scale: number, colors: Palette): SkillsTable {
  const groups = parseSkills(card.skills)
  const size = SMALL * scale
  const side = BOX_SIDE * scale
  const rowHeight = SKILL_ROW * scale
  const lines = groups.reduce((sum, g) => sum + 1 + g.skills.length, 0)
  const height = SKILLS_BAR + lines * rowHeight
  return {
    height,
    draw(ctx) {
      fillBox(ctx, [LEFT, SKILLS_TOP, SKILLS_RIGHT, SKILLS_TOP + height], WHITE)
      fillBox(ctx, [LEFT, SKILLS_TOP, SKILLS_RIGHT, SKILLS_TOP + SKILLS_BAR], colors.main)
      ctx.fillStyle = WHITE
      fillFitted(ctx, printed('Skills'), TEXT_LEFT, SKILLS_TOP + 6.6, 80, 7, { align: 'left' })
      let y = SKILLS_TOP + SKILLS_BAR
      groups.forEach((group, i) => {
        if (i) fillBox(ctx, [LEFT, y - 0.25, SKILLS_RIGHT, y + 0.25], colors.main)
        const baseline = y + rowHeight / 2 + size * 0.36
        ctx.fillStyle = BLACK
        fillFitted(ctx, printed(ATTRIBUTES[i]), TEXT_LEFT, baseline, 48, size, { align: 'left' })
        fillFitted(ctx, group.die, DIE_LEFT, baseline, 15, size, { weight: 400, align: 'left' })
        const pitch = Math.min(SKILL_FEAT_PITCH, (SKILLS_RIGHT - SKILL_FEAT_LEFT) / Math.max(1, group.feats.length))
        group.feats.forEach((feat, k) => {
          const left = SKILL_FEAT_LEFT + k * pitch
          drawFeatSquare(ctx, left, baseline + 0.1, side)
          ctx.fillStyle = BLACK
          fillFitted(ctx, feat, left + side + 0.6, baseline, pitch - side - 1, size, { weight: 400, align: 'left' })
        })
        y += rowHeight
        for (const skill of group.skills) {
          ctx.fillStyle = BLACK
          fillFitted(ctx, skill.toUpperCase(), SKILL_INDENT, y + rowHeight / 2 + size * 0.3, SKILLS_RIGHT - SKILL_INDENT - 2, size, { weight: 400, align: 'left' })
          y += rowHeight
        }
      })
      ctx.strokeStyle = colors.main
      ctx.lineWidth = 0.5
      ctx.strokeRect(LEFT, SKILLS_TOP, SKILLS_RIGHT - LEFT, height)
    },
  }
}

const SKILLS_BAND = [20.9, 36.5]
const SKILLS_BAND_RIGHT = 181.8
const POWERS_BOTTOM = 167.9
const POWERS_MIN_HEIGHT = 46.3
const TABLE_GAP = 2

export function drawCharacterSkills(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const width = PAGE_HEIGHT + extra
  const { value, overflow } = firstFitting(
    (scale) => ({ skills: skillsTable(card, scale, colors), powers: powersTable(ctx, card, scale, width, colors) }),
    ({ skills, powers }) => !powers.overflow && SKILLS_TOP + skills.height + TABLE_GAP + powers.height <= POWERS_BOTTOM,
  )
  const room = POWERS_BOTTOM - SKILLS_TOP - value.skills.height - TABLE_GAP
  const height = Math.max(value.powers.height, Math.min(POWERS_MIN_HEIGHT, room))
  const areas: ArtAreas = {
    window: [WINDOW_TOP - 0.6, WINDOW_TOP, width - 7.3, WINDOW_BOTTOM],
    picture: [SKILLS_RIGHT, WINDOW_TOP, width - 7.3, WINDOW_BOTTOM],
    cutOut: [width - 127, 0, width - 5, 179],
  }
  drawFrame(ctx, drawing, colors, areas, [-5, SKILLS_BAND[0], SKILLS_BAND_RIGHT, SKILLS_BAND[1]], colors.panel)
  drawTop(ctx, drawing, colors, { label: 'Character', shiftX: width - PAGE_WIDTH })
  drawTraits(ctx, card, art, traitArea(art, areas.picture), { x: width - TEXT_RIGHT_INSET, top: 21.7, align: 'right' })
  ctx.fillStyle = colors.titleText
  fillFitted(ctx, card.name.toUpperCase(), 10.2, 34.4, 125, NAME_SIZE, { align: 'left' })
  value.skills.draw(ctx)
  value.powers.draw(ctx, POWERS_BOTTOM - height, height)
  drawFooter(ctx, drawing, FOOTER_BASELINE, WHITE, { right: width - 10.2 })
  return overflow
}

const LIST_BAND = [26.7, 42.2]
const LIST_BAND_LEFT = 54.3
const LIST_LEFT = 107.5
const LIST_NAME_LEFT = 70.2
const LIST_RIGHT_INSET = 11.7
const LIST_BAR = [51.2, 59]
const LIST_ROW = 8.4
const LIST_FEAT_LEFT = 160.9
const LIST_FEAT_PITCH = 21.8
const LIST_LINE = '#937252'

function drawCardsList(ctx: Ctx, card: Card, right: number) {
  fillBox(ctx, [LIST_LEFT, LIST_BAR[0], right, LIST_BAR[1]], BLACK)
  ctx.fillStyle = WHITE
  fillFitted(ctx, printed('Cards list'), LIST_LEFT + 2, 57.6, 100, 7, { align: 'left' })
  CHARACTER_DECK_TYPES.forEach((type, i) => {
    const [count = '', ...feats] = deckCounts(card.characterDeck[type])
    const baseline = 67 + i * LIST_ROW
    ctx.fillStyle = BLACK
    fillFitted(ctx, printed(type), LIST_LEFT + 1.8, baseline, 32, 7, { align: 'left' })
    fillFitted(ctx, /^[0-]?$/.test(count) ? '—' : count, 145.5, baseline + 0.2, 14, 8)
    const pitch = Math.min(LIST_FEAT_PITCH, (right - LIST_FEAT_LEFT) / Math.max(1, feats.length))
    feats.forEach((feat, k) => {
      const left = LIST_FEAT_LEFT + k * pitch
      drawFeatSquare(ctx, left, baseline + 0.3, 5.1)
      ctx.fillStyle = BLACK
      fillFitted(ctx, feat, left + 5.9, baseline + 0.2, pitch - 6.5, 8, { align: 'left' })
    })
    fillBox(ctx, [LIST_LEFT + 1.8, baseline + 1.7, right, baseline + 2.1], LIST_LINE)
  })
}

export function drawCharacterFront(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const width = PAGE_HEIGHT + extra
  const right = width - LIST_RIGHT_INSET
  const areas: ArtAreas = {
    window: [WINDOW_TOP - 0.6, WINDOW_TOP, width - 7.3, WINDOW_BOTTOM],
    picture: [WINDOW_TOP - 0.6, WINDOW_TOP, LIST_LEFT - 3, WINDOW_BOTTOM],
    cutOut: [4, 10, 160, 179],
  }
  drawFrame(ctx, drawing, colors, areas, [LIST_BAND_LEFT, LIST_BAND[0], width + 5, LIST_BAND[1]], colors.panel)
  drawTop(ctx, drawing, colors, { label: 'Character', shiftX: width - PAGE_WIDTH, artArea: isCutOut(art) ? undefined : areas.picture })
  ctx.fillStyle = WHITE
  const favored = card.favoredCard.trim().toUpperCase()
  const favoredWidth = favored ? Math.max(fillFitted(ctx, `${printed('Favored card type')}:`, right, 33.6, 80, 7, { align: 'right' }), fillFitted(ctx, favored, right, 40.4, 80, 7, { align: 'right' })) : 0
  fillFitted(ctx, card.name.toUpperCase(), LIST_NAME_LEFT, 39.9, right - LIST_NAME_LEFT - (favoredWidth ? favoredWidth + 5 : 0), NAME_SIZE, { align: 'left' })
  drawCardsList(ctx, card, right)
  drawTraits(ctx, card, null, null, { x: right, top: 119.7, align: 'right' })
  drawFooter(ctx, drawing, FOOTER_BASELINE, WHITE, { right, align: 'right' })
  return false
}

const ROLE_TOP = 14.2
const ROLE_BAND = [143.1, 158.6]
const ROLE_TEXT_LEFT = 12.8
const ROLE_TEXT_RIGHT_INSET = 19.5
const ROLE_TEXT_GAP = 3
const ROLE_NAME_GAP = 10

function drawRoleNames(ctx: Ctx, card: Card, width: number) {
  const name = card.name.toUpperCase()
  const role = card.roleName.toUpperCase()
  const left = 10.7
  const right = width - 10.3
  ctx.font = fontOf(NAME_SIZE)
  const nameWidth = ctx.measureText(name).width
  const roleWidth = ctx.measureText(role).width
  const fit = Math.min(1, (right - left - ROLE_NAME_GAP) / (nameWidth + roleWidth || 1))
  ctx.fillStyle = BLACK
  fillFitted(ctx, name, left, 156.6, nameWidth * fit, NAME_SIZE, { align: 'left' })
  fillFitted(ctx, role, right, 156.6, roleWidth * fit, NAME_SIZE, { align: 'right' })
}

export function drawCharacterRole(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card } = drawing
  const width = PAGE_HEIGHT + extra
  const textWidth = width - ROLE_TEXT_RIGHT_INSET - ROLE_TEXT_LEFT
  const { value, overflow } = firstFitting(
    (scale) => ({ powers: powersTable(ctx, card, scale, width, colors), flavor: layOutDescription(ctx, card, BODY_SIZE * scale, textWidth) }),
    ({ powers, flavor }) => !powers.overflow && !flavor.text.overflow && ROLE_TOP + powers.height + (flavor.text.height ? flavor.text.height + ROLE_TEXT_GAP : 0) <= ROLE_BAND[0] - 1.5,
  )
  const { powers, flavor } = value
  drawPaperWindow(ctx, [WINDOW_TOP - 0.6, WINDOW_TOP, width - 7.3, ROLE_WINDOW_BOTTOM], colors.panel)
  drawBand(ctx, [-5, ROLE_BAND[0], width + 5, ROLE_BAND[1]], colors)
  drawRoleNames(ctx, card, width)
  powers.draw(ctx, ROLE_TOP, powers.height)
  drawLayout(ctx, flavor.text, flavor.font, ROLE_TEXT_LEFT, ROLE_TOP + powers.height + ROLE_TEXT_GAP, textWidth, BLACK, BLACK, 'justify')
  drawTop(ctx, drawing, colors, { label: 'Role', shiftX: width - PAGE_WIDTH, atBottom: true })
  drawFooter(ctx, drawing, 163.8, BLACK, { left: 20.5, right: width - 48 })
  return overflow
}

const TOKEN_WINDOW_BOTTOM = 237
const TOKEN_BACK_WINDOW_BOTTOM = 134.3
const TOKEN_PANEL: Box = [7.3, 141.3, 171.1, 238.1]
const TOKEN_PANEL_PAD = [6.1, 4]

function drawTokenFrame(ctx: Ctx, drawing: CardDrawing, colors: Palette, bottom: number): ArtAreas {
  const areas: ArtAreas = {
    window: [WINDOW[0], WINDOW[1], WINDOW[2], bottom],
    picture: [WINDOW[0], WINDOW[1], WINDOW[2], bottom],
    cutOut: [40, 13, 174, bottom + 2],
  }
  drawFrame(ctx, drawing, colors, areas, [-5, TITLE_BAND[0], PAGE_WIDTH + 5, TITLE_BAND[1]], WHITE, bottom === TOKEN_WINDOW_BOTTOM ? undefined : bottom)
  return areas
}

function drawTokenName(ctx: Ctx, card: Card, colors: Palette) {
  ctx.fillStyle = colors.titleText
  fillFitted(ctx, card.name.toUpperCase(), 11, TITLE_BASELINE, 156, NAME_SIZE, { align: 'left', outline: colors.titleOutline })
}

export function drawToken(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const areas = drawTokenFrame(ctx, drawing, colors, TOKEN_WINDOW_BOTTOM + extra)
  drawTop(ctx, drawing, colors, { label: '', artArea: isCutOut(art) ? undefined : areas.picture })
  drawTokenName(ctx, card, colors)
  drawTraits(ctx, card, art, traitArea(art, areas.picture))
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4)
  return false
}

export function drawTokenBack(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const [left, top, right, bottom] = [TOKEN_PANEL[0], TOKEN_PANEL[1] + extra, TOKEN_PANEL[2], TOKEN_PANEL[3] + extra]
  const width = right - left - 2 * TOKEN_PANEL_PAD[0]
  const room = bottom - top - 2 * TOKEN_PANEL_PAD[1]
  let size = BODY_SIZE
  let bio = layOutDescription(ctx, card, size, width)
  const fits = () => !bio.text.overflow && bio.text.height <= room
  while (!fits() && size - BODY_STEP >= BODY_MIN_SIZE) {
    size -= BODY_STEP
    bio = layOutDescription(ctx, card, size, width)
  }
  const areas = drawTokenFrame(ctx, drawing, colors, TOKEN_BACK_WINDOW_BOTTOM + extra)
  drawTop(ctx, drawing, colors, { label: 'Token', artArea: isCutOut(art) ? undefined : areas.picture })
  drawTokenName(ctx, card, colors)
  roundedPath(ctx, [left, top, right, bottom], WINDOW_RADIUS)
  ctx.fillStyle = WHITE
  ctx.fill()
  drawLayout(ctx, bio.text, bio.font, left + TOKEN_PANEL_PAD[0], (top + bottom - bio.text.height) / 2, width, BLACK, BLACK, 'justify')
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4)
  return !fits()
}
