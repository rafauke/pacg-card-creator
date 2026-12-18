import { cardKind, defaultCheckLabel, getTypeDef, isLandscape } from '../cardTypes'
import { parseChecks, type ParsedCheck } from '../render/checks'
import type { Card } from '../types'
import { firstEditionFontsReady } from './firstEditionFonts'
import { CHARACTER_COLORS, ROLE_COLORS, TOKEN_COLORS, drawCharacterFront, drawCharacterRole, drawCharacterSkills, drawToken, drawTokenBack } from './firstEditionCharacter'
import { LOCATION_COLORS, drawLocationBack, drawLocationFront } from './firstEditionLocation'
import { STORY_COLORS, drawAdventureBack, drawScenarioBack, drawStoryFront } from './firstEditionStory'
import {
  BLACK, WHITE, PAGE_WIDTH, PAGE_HEIGHT, INNER, INNER_RADIUS, WINDOW, TITLE_BAND, BOX_BOTTOM, BOX_MAX_GROWTH, fontOf, fitSections, printed, usePrintedWords, textSections, fillBox, roundedPath, fillFitted, strokedText, drawSetCircle, drawTop, drawTitle, drawTraits, drawTextBox, drawFooter, drawWindow,
  type Ctx, type Box, type Palette,
} from './firstEditionParts'
import { cardBackUrl } from './pacg2e'
import { drawTracker } from './trackerCard'
import { FIRST_EDITION_FONT } from './firstEditionFonts'
import type { CardDrawing, CardTemplate, DrawResult } from './template'

const boon = (main: string, title: string, panel: string): Palette => ({ main, title, panel, titleText: BLACK, headerText: WHITE })
const bane = (main: string, title: string, panel: string): Palette => ({ main, title, panel, titleText: WHITE, headerText: BLACK })

const PALETTES: Record<string, Palette> = {
  weapon: boon('#767c78', '#bdbebc', '#b0b2af'),
  spell: boon('#b99bc9', '#ece7f3', '#d9c8e3'),
  armor: boon('#959ca4', '#dde0e3', '#b8bdc3'),
  item: boon('#8d94b9', '#c9cbde', '#bdc1d7'),
  ally: boon('#669ad2', '#dce4f4', '#adc5e6'),
  blessing: boon('#98bfe6', '#e8eff9', '#cadcf1'),
  loot: boon('#546979', '#cfd2d7', '#9ba3af'),
  barrier: boon('#f2bf1a', '#fae1a6', '#f8db91'),
  monster: bane('#f26722', '#f68446', '#faaf82'),
  'henchman-1e': bane('#e81e26', '#e81e26', '#f3957a'),
  'villain-1e': bane('#954248', '#954248', '#c2938c'),
}

function lighter(color: string, amount: number): string {
  return `#${[1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).map((c) => Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0')).join('')}`
}

function customPainter(color: string, layout: string): [Palette, Painter] {
  const colors = layout === 'bane' ? bane(color, color, lighter(color, 0.45)) : boon(color, lighter(color, 0.75), lighter(color, 0.55))
  return [colors, drawBoonOrBane]
}

const BORDER_OVERLAP = 0.1
const COLUMN: [number, number] = [144.8, WINDOW[2] + BORDER_OVERLAP]
const COLUMN_TOP = 42.9
const BOX_TOP = 149.7
const BOX_ART_GAP = 2.3
const COLUMN_MIN_SCALE = 0.6

function headerLines(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean)
  ctx.font = fontOf(5)
  const lines: string[] = []
  for (const word of words) {
    const joined = lines.length ? `${lines.at(-1)} ${word}` : word
    if (lines.length && ctx.measureText(joined).width <= maxWidth) lines[lines.length - 1] = joined
    else lines.push(word)
  }
  return lines
}

function drawTypeBox(ctx: Ctx, kind: string, colors: Palette): number {
  const [left, right] = COLUMN
  const center = (left + right) / 2
  fillBox(ctx, [left, COLUMN_TOP, right, COLUMN_TOP + 8], colors.main)
  fillBox(ctx, [left, COLUMN_TOP + 8, right, COLUMN_TOP + 15], colors.panel)
  ctx.fillStyle = WHITE
  fillFitted(ctx, printed('Type'), center, COLUMN_TOP + 5.7, 24, 5)
  ctx.fillStyle = BLACK
  fillFitted(ctx, printed(kind), center, COLUMN_TOP + 13.2, 24, 5)
  return COLUMN_TOP + 17.1
}

function drawChecks(ctx: Ctx, label: string, checks: ParsedCheck[], top: number, colors: Palette): number {
  const [left, right] = COLUMN
  const center = (left + right) / 2
  const lines = headerLines(ctx, printed(label), right - left - 3)
  const headerBottom = top + 2.9 + Math.max(1, lines.length) * 4
  fillBox(ctx, [left, top, right, headerBottom], colors.main)
  ctx.fillStyle = colors.headerText
  lines.forEach((line, i) => fillFitted(ctx, line, center, top + 5.5 + i * 4, right - left - 2, 5))
  let y = headerBottom
  checks.forEach((check, i) => {
    if (i > 0) {
      fillBox(ctx, [left, y, right, y + 5.4], colors.main)
      ctx.fillStyle = colors.headerText
      fillFitted(ctx, printed(check.connector || 'Or'), center, y + 4.5, 24, 5)
      y += 5.4
    }
    const skills = check.skills.length ? check.skills : check.difficulty ? [] : ['None']
    const height = skills.length * 5 + (check.difficulty ? 23.2 : 2.9)
    fillBox(ctx, [left, y - 0.05, right, y + height], colors.panel)
    ctx.fillStyle = BLACK
    skills.forEach((skill, k) => fillFitted(ctx, skill.trim().toLowerCase() === 'none' ? printed('None') : skill.toUpperCase(), center, y + 4.9 + k * 5, 24.5, 5))
    if (check.difficulty) {
      const middle = y + skills.length * 5 + 11.6
      ctx.beginPath()
      ctx.arc(center, middle, 9.15, 0, 2 * Math.PI)
      ctx.fillStyle = colors.main
      ctx.fill()
      ctx.strokeStyle = WHITE
      ctx.lineWidth = 1
      ctx.stroke()
      const text = check.difficulty.replace(/\s+/g, '')
      ctx.font = fontOf(11.5, 900)
      const size = Math.min(11.5, (11.5 * 15) / ctx.measureText(text).width)
      strokedText(ctx, text, center, middle + size * 0.345, fontOf(size, 900), BLACK, WHITE, 2)
    }
    y += height
  })
  return y
}

function drawColumn(ctx: Ctx, card: Card, bottom: number, colors: Palette): boolean {
  const draw = (target: Ctx): number => {
    const kind = cardKind(card.type, card.subtype)
    const top = kind ? drawTypeBox(target, kind, colors) : COLUMN_TOP
    const checks = parseChecks(card.check)
    const label = card.checkLabel.trim() || defaultCheckLabel(card.type)
    return checks.length && label ? drawChecks(target, label, checks, top, colors) : top
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, 0, 0)
  ctx.clip()
  const height = draw(ctx) - COLUMN_TOP
  ctx.restore()
  const scale = Math.min(1, Math.max(COLUMN_MIN_SCALE, (bottom - COLUMN_TOP) / height))
  ctx.save()
  ctx.translate(COLUMN[1], COLUMN_TOP)
  ctx.scale(scale, scale)
  ctx.translate(-COLUMN[1], -COLUMN_TOP)
  draw(ctx)
  ctx.restore()
  return height * scale > bottom - COLUMN_TOP + 0.1
}

function drawBoonOrBane(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const bottom = BOX_BOTTOM + extra
  const boxHeight = BOX_BOTTOM - BOX_TOP
  const { laid, font, height, overflow } = fitSections(ctx, textSections(card), boxHeight + BOX_MAX_GROWTH)
  const boxTop = bottom - Math.max(boxHeight, height)
  const artArea: Box = [WINDOW[0], TITLE_BAND[1], WINDOW[2], WINDOW[3] + extra]
  drawWindow(ctx, card, art, artArea, boxTop - BOX_ART_GAP)
  drawTop(ctx, drawing, colors)
  drawTitle(ctx, card.name, colors)
  drawTraits(ctx, card, art, artArea)
  const columnOverflow = drawColumn(ctx, card, boxTop - BOX_ART_GAP, colors)
  drawTextBox(ctx, laid, font, boxTop, bottom)
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4)
  return overflow || columnOverflow
}

type Painter = (ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number) => boolean

const PAINTERS: Record<string, [Palette, Painter]> = {
  ...Object.fromEntries(Object.entries(PALETTES).map(([id, colors]) => [id, [colors, drawBoonOrBane]])),
  location: [LOCATION_COLORS, drawLocationFront],
  'location-back': [LOCATION_COLORS, drawLocationBack],
  scenario: [STORY_COLORS.scenario, drawStoryFront],
  'scenario-back': [STORY_COLORS.scenario, drawScenarioBack],
  adventure: [STORY_COLORS.adventure, drawStoryFront],
  'adventure-back': [STORY_COLORS.adventure, drawAdventureBack],
  'adventure-path': [STORY_COLORS['adventure-path'], drawStoryFront],
  'adventure-path-back': [STORY_COLORS['adventure-path'], drawAdventureBack],
  'character-front': [CHARACTER_COLORS, drawCharacterFront],
  'character-skills': [CHARACTER_COLORS, drawCharacterSkills],
  'character-role': [ROLE_COLORS, drawCharacterRole],
  token: [TOKEN_COLORS, drawToken],
  'token-back': [TOKEN_COLORS, drawTokenBack],
}

async function draw(drawing: CardDrawing): Promise<DrawResult> {
  const { ctx, card, settings, pxPerMm, bleedMm } = drawing
  const { id, custom, color } = getTypeDef(card.type)
  if (custom === 'tracker') {
    await firstEditionFontsReady()
    return drawTracker(drawing, { family: FIRST_EDITION_FONT, weight: 400, boldWeight: 700, border: BLACK, main: color, dark: color, pale: lighter(color, 0.75), paper: '#f3ecdb' })
  }
  const painter = custom ? customPainter(color, custom) : PAINTERS[id]
  if (!painter) return { overflow: false, missing: 'type' }
  const [colors, paint] = painter
  await firstEditionFontsReady()
  usePrintedWords(settings.frameWords)
  const scale = (settings.cardWidthMm * pxPerMm) / PAGE_WIDTH
  const pageHeight = (settings.cardHeightMm * pxPerMm) / scale
  const extra = pageHeight - PAGE_HEIGHT

  ctx.save()
  ctx.fillStyle = BLACK
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.translate(bleedMm * pxPerMm, bleedMm * pxPerMm)
  ctx.scale(scale, scale)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const turn = () => {
    if (isLandscape(card.type, '1e')) ctx.transform(0, -1, 1, 0, 0, pageHeight)
  }
  ctx.save()
  roundedPath(ctx, [INNER[0], INNER[1], INNER[2], INNER[3] + extra], INNER_RADIUS)
  ctx.clip()
  fillBox(ctx, [0, 0, PAGE_WIDTH, pageHeight], colors.main)
  turn()
  const overflow = paint(ctx, drawing, colors, extra)
  ctx.restore()
  turn()
  drawSetCircle(ctx, drawing, colors, id === 'character-role')
  ctx.restore()
  return { overflow, missing: null }
}

export const firstEditionTemplate: CardTemplate = { id: 'open1e', name: 'Open 1e (simple shapes)', edition: '1e', note: 'First edition cards drawn in code. You can add your own card types, like the traders and fleets of the expansions.', ownTypes: true, cardBackUrl: cardBackUrl(), draw }
