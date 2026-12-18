import { getTypeDef } from '../cardTypes'
import { drawLayout, layoutBlocks, parseBlocks, type FontSpec } from '../render/richText'
import { STORY_FIELDS, listLines, scenarioLocations, villainLine } from '../storyCard'
import type { Card } from '../types'
import { drawDescriptionBack, layOutDescription } from './firstEditionBack'
import { FIRST_EDITION_FONT } from './firstEditionFonts'
import {
  BLACK, BODY_MIN_SIZE, BODY_SIZE, BODY_STEP, BOX_MAX_GROWTH, CARD_BOX, INNER, PAGE_HEIGHT, PAGE_WIDTH, PAPER, WHITE, WINDOW, WINDOW_RADIUS,
  drawFooter, drawTextBox, drawTitle, drawTop, drawWindow, fillBox, fillFitted, fitSections, printed, printedAsIs, roundedPath, textSections, trimGaps,
  type Box, type Ctx, type Palette,
} from './firstEditionParts'
import type { CardDrawing } from './template'

interface StoryPalette extends Palette {
  ink: string
  line: string
}

const story = (main: string, light: string, ink: string, line: string): StoryPalette => ({
  main, title: light, panel: light, titleText: WHITE, headerText: WHITE, titleOutline: ink, titleBottom: 36.7, ink, line,
})

export const STORY_COLORS: Record<string, StoryPalette> = {
  scenario: story('#cd912d', '#e4c18c', '#76540e', '#f2e3cb'),
  adventure: story('#88743f', '#d9ba65', '#5c4d22', '#d9ba65'),
  'adventure-path': { ...story('#804228', '#b27d62', '#5a2c19', '#b27d62'), bareTitle: true },
}

const ART_TOP = 8.9
const ART_BOTTOM = 152.8
const SCENARIO_ART_BOTTOM = 146
const TABLE: [number, number] = [6.9, 171.3]
const TABLE_INSET = 4
const ROW = 7
const ROW_SIZE = 5.25
const HEADER = 9
const TALL_ROW = 11
const TABLE_MIN_TOP = 88
const BOX_BOTTOM = 214.1
const BOX_GAP = 2.6
const REWARD_TOP = 217.3
const REWARD_BOTTOM = 223.5
const REWARD_LINE = 238.1
const REWARD_PAD = 5
const REWARD_LINE_HEIGHT = 0.9

const DEFAULT_BOX: Record<string, number> = { scenario: 62.9, adventure: 45, 'adventure-path': 53.8 }

interface Table {
  height: number
  draw: (ctx: Ctx, top: number) => void
}

const artAreaOf = (id: string, extra: number): Box => [WINDOW[0], ART_TOP, WINDOW[2], (id.startsWith('scenario') ? SCENARIO_ART_BOTTOM : ART_BOTTOM) + extra]

function drawCell(ctx: Ctx, box: Box, text: string, color: string, opts: { weight?: number; center?: boolean; size?: number; inset?: number } = {}) {
  const { weight = 400, center = false, size = ROW_SIZE, inset = 2.5 } = opts
  const [left, top, right, bottom] = box
  ctx.fillStyle = color
  const baseline = (top + bottom) / 2 + size * 0.38
  fillFitted(ctx, text.toUpperCase(), center ? (left + right) / 2 : left + inset, baseline, right - left - (center ? 2 : inset + 1.5), size, { weight, align: center ? 'center' : 'left' })
}

function drawRow(ctx: Ctx, [left, top, right, bottom]: Box, fill: string, line: string) {
  fillBox(ctx, [left, top, right, bottom], line)
  fillBox(ctx, [left + 0.4, top, right - 0.4, bottom - 0.5], fill)
}

function scenarioTable(card: Card, colors: StoryPalette): Table {
  const henchmen = listLines(card.list)
  const rows = henchmen.length ? henchmen : [printed('None')]
  return {
    height: ROW * (2 + rows.length),
    draw(ctx, top) {
      const row = (i: number): Box => [TABLE[0], top + i * ROW, TABLE[1], top + (i + 1) * ROW]
      const cell = (i: number, text: string, fill: string, color: string, weight: number) => {
        drawRow(ctx, row(i), fill, colors.line)
        drawCell(ctx, row(i), text, color, { weight, inset: TABLE_INSET })
      }
      cell(0, villainLine(card.villain, printed), colors.main, WHITE, 700)
      cell(1, `${printed('Henchmen')}:`, colors.panel, colors.ink, 700)
      rows.forEach((name, i) => cell(i + 2, name, WHITE, colors.ink, 400))
    },
  }
}

function drawOrderHeader(ctx: Ctx, text: string, top: number, colors: StoryPalette) {
  fillBox(ctx, [TABLE[0], top, TABLE[1], top + HEADER], colors.panel)
  ctx.fillStyle = WHITE
  fillFitted(ctx, text, TABLE[0] + TABLE_INSET, top + 6.8, 150, 7, { align: 'left' })
}

function adventureTable(card: Card, colors: StoryPalette, compact: boolean): Table {
  const scenarios = listLines(card.list)
  const rows = scenarios.length ? scenarios : ['']
  const rowHeight = compact || rows.length > 6 ? ROW + 1 : TALL_ROW
  return {
    height: HEADER + rowHeight * rows.length,
    draw(ctx, top) {
      drawOrderHeader(ctx, printedAsIs('Complete these scenarios, in this order:'), top, colors)
      rows.forEach((name, i) => {
        const box: Box = [TABLE[0], top + HEADER + i * rowHeight, TABLE[1], top + HEADER + (i + 1) * rowHeight]
        drawRow(ctx, box, WHITE, colors.line)
        drawCell(ctx, box, name, colors.ink, { size: rowHeight === TALL_ROW ? 7 : 6, inset: TABLE_INSET })
      })
    },
  }
}

interface SplitEntry {
  key: string
  name: string
}

function drawSplitTable(ctx: Ctx, entries: SplitEntry[], top: number, opts: { rows: number; gap: number; keyWidth: number; ink: string; line: string }) {
  const middle = (TABLE[0] + TABLE[1]) / 2
  const columns: [number, number][] = [[TABLE[0], middle - opts.gap / 2], [middle + opts.gap / 2, TABLE[1]]]
  columns.forEach(([left, right], c) => {
    for (let r = 0; r < opts.rows; r++) {
      const entry = entries[c * opts.rows + r]
      const y = top + r * ROW
      const key: Box = [left, y, left + opts.keyWidth, y + ROW]
      const name: Box = [left + opts.keyWidth - 0.4, y, right, y + ROW]
      drawRow(ctx, key, WHITE, opts.line)
      drawRow(ctx, name, WHITE, opts.line)
      if (!entry) continue
      drawCell(ctx, key, entry.key, opts.ink, { center: true })
      drawCell(ctx, name, entry.name, opts.ink)
    }
  })
  return columns
}

function adventurePathTable(card: Card, colors: StoryPalette): Table {
  const adventures = listLines(card.list)
  const rows = Math.max(3, Math.ceil(adventures.length / 2))
  return {
    height: HEADER + rows * ROW,
    draw(ctx, top) {
      drawOrderHeader(ctx, printedAsIs('Complete these adventures, in this order:'), top, colors)
      drawSplitTable(ctx, adventures.map((name, i) => ({ key: String(i + 1), name })), top + HEADER, { rows, gap: 0, keyWidth: 16, ink: colors.ink, line: colors.line })
    },
  }
}

function drawReward(ctx: Ctx, card: Card, colors: StoryPalette, extra: number): boolean {
  const top = REWARD_BOTTOM + extra
  const line = REWARD_LINE + extra
  fillBox(ctx, [0, top, PAGE_WIDTH, PAGE_HEIGHT + extra], PAPER)
  fillBox(ctx, [0, REWARD_TOP + extra, PAGE_WIDTH, top], colors.panel)
  fillBox(ctx, [0, line, PAGE_WIDTH, line + 0.8], '#a39c8d')
  ctx.fillStyle = colors.main
  fillFitted(ctx, printed('Reward'), PAGE_WIDTH / 2, top - 1, 60, 6.1, { outline: PAPER, outlineWidth: 1, weight: 900 })
  const blocks = trimGaps(parseBlocks(card.reward))
  const width = TABLE[1] - TABLE[0] - 2 * REWARD_PAD
  for (let size = BODY_SIZE; ; size -= BODY_STEP) {
    const font: FontSpec = { family: FIRST_EDITION_FONT, sizePx: size, weight: 700, boldWeight: 900 }
    const layout = layoutBlocks(ctx, blocks, font, width, line - top - 2, REWARD_LINE_HEIGHT, 0.4)
    if (layout.overflow && size - BODY_STEP >= BODY_MIN_SIZE) continue
    drawLayout(ctx, layout, font, TABLE[0] + REWARD_PAD, (top + line - layout.height) / 2, width, BLACK, BLACK, 'center')
    return layout.overflow
  }
}

export function drawStoryFront(ctx: Ctx, drawing: CardDrawing, _colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const { id } = getTypeDef(card.type)
  const colors = STORY_COLORS[id]
  const hasBox = id === 'scenario' || !!card.powers.trim()
  const table = id === 'scenario' ? scenarioTable(card, colors) : id === 'adventure' ? adventureTable(card, colors, hasBox) : adventurePathTable(card, colors)
  const gap = hasBox ? BOX_GAP : 0
  const available = BOX_BOTTOM - gap - table.height - TABLE_MIN_TOP
  const box = hasBox ? fitSections(ctx, textSections({ powers: card.powers, flavor: '' }, printed(STORY_FIELDS[id].during!)), available, CARD_BOX) : null
  const boxHeight = box ? Math.max(box.height, Math.min(DEFAULT_BOX[id], available)) : 0
  const bottom = BOX_BOTTOM + extra
  const tableTop = bottom - boxHeight - gap - table.height
  const artArea = artAreaOf(id, extra)

  drawWindow(ctx, card, art, artArea, tableTop + WINDOW_RADIUS, { border: colors.panel, top: ART_TOP })
  fillBox(ctx, [0, tableTop, PAGE_WIDTH, PAGE_HEIGHT + extra], colors.main)
  drawTop(ctx, drawing, colors, { artArea })
  drawTitle(ctx, card.name, colors)
  table.draw(ctx, tableTop)
  if (box) drawTextBox(ctx, box.laid, box.font, bottom - boxHeight, bottom, CARD_BOX)
  const rewardOverflow = drawReward(ctx, card, colors, extra)
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4)
  return !!box?.overflow || rewardOverflow || available < 0
}

const LOCATIONS_TOP = 143.6
const LOCATIONS_GAP = 5.5
const PLAYERS_WIDTH = 22.6
const SCENARIO_PANEL: [number, number] = [9.8, 168.4]
const SCENARIO_PANEL_BOTTOM = 237.6
const SCENARIO_PANEL_PAD = 4.5
const SCENARIO_TEXT_PAD = [2.6, 3]
const SCENARIO_ART_GAP = 4.9

export function drawScenarioBack(ctx: Ctx, drawing: CardDrawing, _colors: Palette, extra: number): boolean {
  const { card, art } = drawing
  const colors = STORY_COLORS.scenario
  const locations = scenarioLocations(card.list)
  const rows = Math.max(4, Math.ceil(locations.length / 2))
  const tableHeight = ROW * (rows + 1)
  const width = SCENARIO_PANEL[1] - SCENARIO_PANEL[0] - 2 * SCENARIO_PANEL_PAD
  let size = BODY_SIZE
  const topFor = (height: number) => Math.min(LOCATIONS_TOP, SCENARIO_PANEL_BOTTOM - height - SCENARIO_TEXT_PAD[0] - SCENARIO_TEXT_PAD[1] - tableHeight)
  const fits = (height: number) => topFor(height) >= LOCATIONS_TOP - BOX_MAX_GROWTH
  let description = layOutDescription(ctx, card, size, width)
  while ((description.text.overflow || !fits(description.text.height)) && size - BODY_STEP >= BODY_MIN_SIZE) {
    size -= BODY_STEP
    description = layOutDescription(ctx, card, size, width)
  }
  const { font, text } = description
  const top = topFor(text.height) + extra
  const tableBottom = top + tableHeight
  const panelBottom = SCENARIO_PANEL_BOTTOM + extra
  const artArea = artAreaOf('scenario', extra)

  drawWindow(ctx, card, art, artArea, top - SCENARIO_ART_GAP, { sepia: true, border: colors.panel, top: ART_TOP })
  drawTop(ctx, drawing, colors, { label: 'Scenario', artArea })
  drawTitle(ctx, card.name, colors)
  roundedPath(ctx, [SCENARIO_PANEL[0], top + 2 * ROW, SCENARIO_PANEL[1], panelBottom], [0, 0, 10, 10])
  ctx.fillStyle = PAPER
  ctx.fill()
  ctx.strokeStyle = colors.panel
  ctx.lineWidth = 1
  ctx.stroke()
  const columns = drawSplitTable(ctx, locations.map(({ players, name }) => ({ key: players, name })), top + ROW, { rows, gap: LOCATIONS_GAP, keyWidth: PLAYERS_WIDTH, ink: BLACK, line: colors.line })
  for (const [left, right] of columns) {
    const key: Box = [left, top, left + PLAYERS_WIDTH, top + ROW]
    const name: Box = [left + PLAYERS_WIDTH - 0.4, top, right, top + ROW]
    drawRow(ctx, key, colors.main, colors.line)
    drawRow(ctx, name, colors.main, colors.line)
    drawCell(ctx, key, printed('Players'), WHITE, { weight: 700, center: true })
    drawCell(ctx, name, printed('Locations'), WHITE, { weight: 700 })
  }
  const textTop = tableBottom + SCENARIO_TEXT_PAD[0]
  const spare = panelBottom - SCENARIO_TEXT_PAD[1] - textTop - text.height
  drawLayout(ctx, text, font, SCENARIO_PANEL[0] + SCENARIO_PANEL_PAD, textTop + Math.max(0, spare) / 2, width, BLACK, BLACK, 'justify')
  drawFooter(ctx, drawing, INNER[3] + extra - 1.4, WHITE)
  return text.overflow || !fits(text.height)
}

export function drawAdventureBack(ctx: Ctx, drawing: CardDrawing, colors: Palette, extra: number): boolean {
  const id = getTypeDef(drawing.card.type).id.replace(/-back$/, '')
  return drawDescriptionBack(ctx, drawing, colors, extra, {
    label: getTypeDef(id).label,
    sections: [],
    box: CARD_BOX,
    panelTop: id === 'adventure' ? 131.4 : 157.5,
    artArea: artAreaOf(id, extra),
    footerColor: WHITE,
  })
}
