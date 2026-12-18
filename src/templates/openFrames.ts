import { getTypeDef, type CardTypeDef } from '../cardTypes'
import { ATTRIBUTES, CHARACTER_DECK_TYPES } from '../character'
import { LABEL_FONT } from '../render/fonts'
import { tintedTexture, type TextureName, type Tint } from './openTextures'
import { CUSTOM_FRAME_BASES, PACG2E, customFrameDef, type BoxLayer, type CharacterDeckDef, type DeckTableDef, type FrameCheck, type FrameDef, type FrameLayers, type Rect, type SkillsTableDef } from './pacg2e'

const PX_PER_MM = 24
const WIDTH_MM = 63
const HEIGHT_MM = 88
const INK = '#000000'
const WHITE = '#ffffff'
const PARCHMENT = '#e2d6a8'
const PAPER_TINT: Tint = ['#e1d4a2', '#dccd97']
const ART_SHADOW = 'rgba(30, 15, 0, 0.6)'
const ART_SHADOW_MM = 1.8
const BOX_SHADOW = 'rgba(36, 31, 33, 0.6)'
const BOX_SHADOW_BLUR_MM = 0.55
const BOX_SHADOW_OFFSET_MM = 0.35
const INNER_SHADE_BLUR_MM = 2.4
const INNER_SHADE_INSET_MM = 2
const OFF_CANVAS_MM = 200
const HOUR_DARK = 0.45
const HOUR_EDGE = 0.28
const EDGE_LIGHTEN = 0.15
const DARK_EDGE = 0.15
const EDGE_TINTS: Record<string, string> = {
  weapon: '#515355',
  spell: '#842891',
  armor: '#979fa5',
  item: '#46a0b3',
  ally: '#2a75a5',
  blessing: '#00c0f3',
  cohort: '#c9ca30',
  supporter: '#dabb26',
  monster: '#f5881f',
  barrier: '#fad00b',
  'story-bane': '#9d171b',
  'henchman-proxy': '#9d171b',
  'villain-proxy': '#351402',
  'character-front': '#487d26',
  'character-skills': '#477f2b',
  'character-role': '#487d26',
}
const BORDER_MM = 1.5
const BORDER_RADIUS_MM = 2.2
const BAR_LINE_MM = 0.32
const ART_RING_MM = 0.8
const CHECK_LABEL_TOP_MM = 7.79
const BOX_LINE_MM = 0.3
const BOX_RADIUS_MM = 2
const CORNER_LINE_MM = 0.5
const TABLE_LINE_MM = 0.17
const DECK_LABEL = { left: 13.4, baseline: 2.58, cap: 1.72 }
const SKILL_LABEL = { left: 2.25, baseline: 2.36, cap: 1.42 }
const DARK = 0.38
const POWERS_BOX: Rect = [2.2, 63.65, 35.6, 88]
const TRAITS_BOX: Rect = [36.55, 73.42, 63, 82.56]
const HOUR_BOX: Rect = [0, 20.49, 21.85, 33.15]
const ROLE_POWERS_BOX: Rect = [23.24, 0, 63, 71.3]
const ROLE_BAR: Rect = [23.24, 72.19, 63, 82.39]
const SCOURGE_CIRCLE = { x: 48.7, y: 71.8, radius: 9.25 }

type Draw = (ctx: CanvasRenderingContext2D) => void

interface Bar {
  edge: number
  middle: number
}

interface Palette {
  main: string
  ring: string
  dark: string
  line: string
  pale: string
  edge: string
  darkEdge: string
}

interface OpenFrame {
  type: string
  tint: Tint
  texture: TextureName
  art?: Draw
  title?: Bar
  dark?: number
  ring?: number
  decorate?: Draw
  boxes: (def: FrameDef, colors: Palette) => [Exclude<BoxLayer, 'edges'>, Draw][]
}

export interface OpenFrameImages {
  frame: () => HTMLCanvasElement
  cut: () => HTMLCanvasElement
  paper: HTMLCanvasElement | null
  layers: FrameLayers
}

const TITLE: Bar = { edge: 7.1, middle: 6.4 }
const ROLE_TITLE: Bar = { edge: 11.15, middle: 10.45 }
const BOTTOM: Bar = { edge: 83.52, middle: 84.1 }
const ROSTER_TITLE: Bar = { edge: 8.5, middle: 7.8 }
const ROSTER_BOTTOM: Bar = { edge: 58.5, middle: 59.1 }

const BLUE: Tint = ['#b9cad8', '#86a2b8']
const BROWN: Tint = ['#ab8d50', '#7b5f27']
const SALMON: Tint = ['#dfae8e', '#c98258']
const GREEN: Tint = ['#88a94c', '#54772a']
const TEAL: Tint = ['#abc5bd', '#6f978c']

const ellipse = (x: number, y: number, rx: number, ry: number): Draw => (ctx) => ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)

const SIDE_OVAL = ellipse(47.3, 32.6, 25.9, 32.7)
const LARGE_OVAL = ellipse(39, 45, 33.4, 41.7)
const CHARACTER_OVAL = ellipse(36, 37.5, 32.1, 40)
const SKILLS_OVAL = ellipse(48.9, 42.85, 23.9, 29.7)
const ROLE_OVAL = ellipse(11.8, 45.05, 24.2, 29.7)
const PANEL: Draw = (ctx) => ctx.roundRect(24.1, -5, 36.3, 64.2, 1.6)
const SWEEP: Draw = (ctx) => {
  ctx.moveTo(-5, -5)
  ctx.lineTo(-5, 16)
  ctx.lineTo(0, 24.6)
  ctx.bezierCurveTo(7, 37, 9, 53.4, 32, 53.2)
  ctx.bezierCurveTo(44, 53.1, 54, 49, 63, 45.6)
  ctx.lineTo(68, 43.7)
  ctx.lineTo(68, -5)
  ctx.closePath()
}

const standardBoxes: OpenFrame['boxes'] = (def, colors) => [
  ['powers', powersBox(colors)],
  ['traits', shadedBox(TRAITS_BOX, colors.main, colors.edge)],
  ['checks', checkRows(def.checks!, colors)],
]

const proxyBoxes: OpenFrame['boxes'] = (_, colors) => [['traits', shadedBox(TRAITS_BOX, colors.main, colors.edge)]]

const roleFrame: OpenFrame = {
  type: 'character-role',
  tint: BROWN,
  texture: 'deco',
  art: ROLE_OVAL,
  title: ROLE_TITLE,
  boxes: (_, colors) => [
    ['powers', outlinedBox([ROLE_POWERS_BOX[0], -5, 68, ROLE_POWERS_BOX[3]], colors)],
    ['flavor', shadedBox(ROLE_BAR, colors.main, colors.edge)],
  ],
}

const TYPE_BAR: Draw = (ctx) => fillBox(ctx, [36.5, 7.83, 63, 11.43], getTypeDef('monster').color)

const FRAMES: Record<string, OpenFrame> = {
  'monster-2': { type: 'monster', tint: BLUE, texture: 'acanthus', art: SIDE_OVAL, ring: 0.24, boxes: standardBoxes },
  'ally-2': { type: 'ally', tint: BROWN, texture: 'deco', art: SIDE_OVAL, boxes: standardBoxes },
  'blessing-1': {
    type: 'blessing',
    tint: BROWN,
    texture: 'deco',
    art: SIDE_OVAL,
    boxes: (def, colors) => [...standardBoxes(def, colors), ['hour', hourBox(colors.main)]],
  },
  'story-bane-2': { type: 'story-bane', tint: GREEN, texture: 'acanthus', art: SIDE_OVAL, decorate: TYPE_BAR, boxes: standardBoxes },
  'story-bane-barrier': { type: 'story-bane', tint: GREEN, texture: 'acanthus', art: SWEEP, decorate: TYPE_BAR, boxes: standardBoxes },
  'weapon-2': { type: 'weapon', tint: TEAL, texture: 'flourish', art: PANEL, boxes: standardBoxes },
  'armor-1': { type: 'armor', tint: SALMON, texture: 'flourish', art: PANEL, dark: 0.62, boxes: standardBoxes },
  'item-2': { type: 'item', tint: BROWN, texture: 'deco', art: PANEL, boxes: standardBoxes },
  barrier: { type: 'barrier', tint: BLUE, texture: 'acanthus', art: SWEEP, boxes: standardBoxes },
  'spell-2': { type: 'spell', tint: SALMON, texture: 'flourish', art: SWEEP, boxes: standardBoxes },
  scourge: { type: 'scourge', tint: BLUE, texture: 'grunge', art: SWEEP, decorate: markerCircle, boxes: (_, colors) => [['powers', powersBox(colors)]] },
  location: {
    type: 'location',
    tint: BLUE,
    texture: 'grunge',
    art: SWEEP,
    boxes: (def, colors) => [
      ['powers', powersBox(colors)],
      ['traits', shadowedBox([36.11, 78.62, 63, 82.81], colors.dark)],
      ['table', deckSizeTable(def.deckTable!, colors)],
    ],
  },
  cohort: {
    type: 'cohort',
    tint: SALMON,
    texture: 'flourish',
    art: LARGE_OVAL,
    boxes: (_, colors) => [
      ['powers', powersBox(colors)],
      ['traits', shadedBox(TRAITS_BOX, colors.main, colors.edge)],
      ['flavor', shadedBox([36.55, 50.81, 63, 71.98], colors.main, colors.edge)],
    ],
  },
  supporter: {
    type: 'supporter',
    tint: BLUE,
    texture: 'deco',
    art: LARGE_OVAL,
    boxes: (_, colors) => [
      ['powers', powersBox(colors)],
      ['flavor', shadedBox([36.55, 62.11, 63, 74.81], colors.dark, colors.darkEdge)],
      ['traits', shadedBox([36.55, 76.21, 63, 82.56], colors.main, colors.edge)],
    ],
  },
  'henchman-proxy': { type: 'henchman-proxy', tint: GREEN, texture: 'acanthus', art: LARGE_OVAL, boxes: proxyBoxes },
  'villain-proxy': { type: 'villain-proxy', tint: GREEN, texture: 'acanthus', art: LARGE_OVAL, boxes: proxyBoxes },
  character: {
    type: 'character-front',
    tint: BROWN,
    texture: 'deco',
    art: CHARACTER_OVAL,
    boxes: (def, colors) => [
      ['table', characterDeckTable(def.characterDeck!, colors)],
      ['flavor', shadedBox([11.98, 41.7, 63, 58.6], colors.main, colors.edge)],
    ],
  },
  'character-skills': {
    type: 'character-skills',
    tint: BROWN,
    texture: 'deco',
    art: SKILLS_OVAL,
    boxes: (def, colors) => [
      ['traits', shadedBox([36.55, 76.59, 63, 82.56], colors.main, colors.edge)],
      ['powers', powersBox(colors)],
      ['skills', skillsTable(def.skills!, colors)],
    ],
  },
  'role-alt-front': { type: 'character-role-alt-front', tint: BROWN, texture: 'deco', art: CHARACTER_OVAL, boxes: (_, colors) => [['powers', powersBox(colors)]] },
  role: roleFrame,
  'role-alt': roleFrame,
  wildcard: { type: 'wildcard', tint: BROWN, texture: 'grunge', boxes: () => [] },
  roster: { type: 'bane-roster', tint: BROWN, texture: 'grunge', boxes: () => [] },
}

const drawn = new Map<OpenFrame, Promise<OpenFrameImages>>()

function mixedChannels(color: string, target: number, amount: number): number[] {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).map((c) => Math.round(c + (target - c) * amount))
}

function mix(color: string, target: number, amount: number): string {
  return `rgb(${mixedChannels(color, target, amount).join(',')})`
}

function mixHex(color: string, target: number, amount: number): string {
  return `#${mixedChannels(color, target, amount).map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

function paletteOf(color: string, dark = DARK, ring = dark, edge = mix(color, 255, EDGE_LIGHTEN)): Palette {
  const darkHex = mixHex(color, 0, dark)
  return {
    main: color,
    ring: mix(color, 0, ring),
    dark: darkHex,
    line: mix(color, 0, dark + 0.12),
    pale: mix(color, 255, 0.87),
    edge,
    darkEdge: mix(darkHex, 0, DARK_EDGE),
  }
}

function paint(draw: Draw): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH_MM * PX_PER_MM
  canvas.height = HEIGHT_MM * PX_PER_MM
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.scale(PX_PER_MM, PX_PER_MM)
  draw(ctx)
  return canvas
}

function once(draw: Draw): () => HTMLCanvasElement {
  let canvas: HTMLCanvasElement | null = null
  return () => (canvas ??= paint(draw))
}

function snapped(box: Rect): Rect {
  return box.map((mm) => Math.round(mm * PX_PER_MM) / PX_PER_MM) as Rect
}

function fillBox(ctx: CanvasRenderingContext2D, box: Rect, color: string) {
  const [x0, y0, x1, y1] = snapped(box)
  ctx.fillStyle = color
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0)
}

function shadowedBox(box: Rect, color: string): Draw {
  return (ctx) => {
    ctx.save()
    ctx.shadowColor = BOX_SHADOW
    ctx.shadowBlur = BOX_SHADOW_BLUR_MM * PX_PER_MM
    ctx.shadowOffsetX = BOX_SHADOW_OFFSET_MM * PX_PER_MM
    ctx.shadowOffsetY = BOX_SHADOW_OFFSET_MM * PX_PER_MM
    fillBox(ctx, box, color)
    ctx.restore()
  }
}

function innerShade(ctx: CanvasRenderingContext2D, box: Rect, edge: string) {
  const [x0, y0, x1, y1] = snapped(box)
  const margin = 10
  const inset = INNER_SHADE_INSET_MM
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, x1 - x0, y1 - y0)
  ctx.clip()
  ctx.beginPath()
  ctx.rect(x0 - margin - OFF_CANVAS_MM, y0 - margin, x1 - x0 + 2 * margin, y1 - y0 + 2 * margin)
  ctx.rect(x0 + inset - OFF_CANVAS_MM, y0 + inset, x1 - x0 - 2 * inset, y1 - y0 - 2 * inset)
  ctx.shadowColor = edge
  ctx.shadowBlur = INNER_SHADE_BLUR_MM * PX_PER_MM
  ctx.shadowOffsetX = OFF_CANVAS_MM * PX_PER_MM
  ctx.fillStyle = edge
  ctx.fill('evenodd')
  ctx.restore()
}

function hourBox(main: string): Draw {
  const color = mixHex(main, 0, HOUR_DARK)
  return shadedBox(HOUR_BOX, color, mix(color, 0, HOUR_EDGE))
}

function shadedBox(box: Rect, color: string, edge: string): Draw {
  return (ctx) => {
    shadowedBox(box, color)(ctx)
    innerShade(ctx, box, edge)
  }
}

function outlinedBox([left, top, right, bottom]: Rect, colors: Palette): Draw {
  return (ctx) => {
    const inset = BOX_LINE_MM / 2
    ctx.beginPath()
    ctx.roundRect(left + inset, top + inset, right - left - BOX_LINE_MM, bottom - top - BOX_LINE_MM, BOX_RADIUS_MM)
    ctx.fillStyle = colors.pale
    ctx.fill()
    ctx.strokeStyle = colors.line
    ctx.lineWidth = BOX_LINE_MM
    ctx.stroke()
  }
}

function powersBox(colors: Palette): Draw {
  const [left, top, right, bottom] = POWERS_BOX
  return outlinedBox([left, top, right, bottom + BOX_RADIUS_MM + 1], colors)
}

function checkRows(rows: FrameCheck[], colors: Palette): Draw {
  return (ctx) => {
    const right = rows[0].difficulty![2]
    shadowedBox([0, CHECK_LABEL_TOP_MM, right, rows[rows.length - 1].skill[3]], INK)(ctx)
    fillBox(ctx, [0, CHECK_LABEL_TOP_MM, right, rows[0].skill[1]], colors.dark)
    fillBox(ctx, [0, rows[0].skill[1], right, rows[rows.length - 1].skill[3]], INK)
    for (const { skill } of rows) {
      fillBox(ctx, [0, skill[1], skill[2], skill[3]], colors.main)
      fillBox(ctx, [skill[2], skill[1], right, skill[3]], WHITE)
    }
  }
}

function rowLabel(ctx: CanvasRenderingContext2D, text: string, { left, baseline, cap }: typeof DECK_LABEL, rowTop: number) {
  const font = (sizeMm: number) => `700 ${sizeMm}px "${LABEL_FONT}"`
  ctx.save()
  ctx.scale(0.01, 0.01)
  ctx.font = font(100)
  ctx.font = font((100 * cap * 100) / ctx.measureText('H').actualBoundingBoxAscent)
  ctx.fillStyle = '#141414'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(text.toUpperCase(), left * 100, (rowTop + baseline) * 100)
  ctx.restore()
}

function deckSizeTable({ label, columns, header, rows, ink }: DeckTableDef, colors: Palette): Draw {
  return (ctx) => {
    const line = TABLE_LINE_MM
    fillBox(ctx, [label[0] - line, header[0], columns[columns.length - 1][1] + line, rows[rows.length - 1][1] + line], ink)
    fillBox(ctx, [label[0] - line, header[0], label[1], header[1]], colors.dark)
    for (const [x0, x1] of columns) fillBox(ctx, [x0, header[0] + line, x1, header[1] - line], WHITE)
    for (const [y0, y1] of rows) for (const [x0, x1] of [label, ...columns]) fillBox(ctx, [x0, y0, x1, y1], WHITE)
  }
}

function characterDeckTable({ label, header, rows }: CharacterDeckDef, colors: Palette): Draw {
  return (ctx) => {
    shadowedBox([label[0], header[0], WIDTH_MM, rows[rows.length - 1][1]], colors.main)(ctx)
    fillBox(ctx, [label[0], header[0], WIDTH_MM, header[1]], colors.main)
    rows.forEach(([top, bottom], i) => {
      fillBox(ctx, [label[0], top, WIDTH_MM, bottom], WHITE)
      fillBox(ctx, [label[0], bottom - TABLE_LINE_MM, WIDTH_MM, bottom], colors.line)
      rowLabel(ctx, CHARACTER_DECK_TYPES[i], DECK_LABEL, top)
    })
  }
}

function skillsTable({ header, rows }: SkillsTableDef, colors: Palette): Draw {
  const right = 37.6
  return (ctx) => {
    shadowedBox([0, header[0], right, rows[rows.length - 1][1] + TABLE_LINE_MM], colors.main)(ctx)
    rows.forEach(([top, bottom], i) => {
      fillBox(ctx, [0, top, right, bottom], WHITE)
      if (ATTRIBUTES[i]) rowLabel(ctx, ATTRIBUTES[i], SKILL_LABEL, top)
    })
  }
}

function markerCircle(ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  ctx.arc(SCOURGE_CIRCLE.x, SCOURGE_CIRCLE.y, SCOURGE_CIRCLE.radius, 0, Math.PI * 2)
  ctx.fillStyle = WHITE
  ctx.fill()
  ctx.strokeStyle = paletteOf(getTypeDef('scourge').color).line
  ctx.lineWidth = BOX_LINE_MM
  ctx.stroke()
}

function curvedBar(ctx: CanvasRenderingContext2D, width: number, outside: number, { edge, middle }: Bar, color: string) {
  const control = 2 * middle - edge
  ctx.beginPath()
  ctx.moveTo(0, outside)
  ctx.lineTo(0, edge)
  ctx.quadraticCurveTo(width / 2, control, width, edge)
  ctx.lineTo(width, outside)
  ctx.fillStyle = color
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, edge)
  ctx.quadraticCurveTo(width / 2, control, width, edge)
  ctx.strokeStyle = INK
  ctx.lineWidth = BAR_LINE_MM
  ctx.stroke()
}

function cornerCircle(ctx: CanvasRenderingContext2D, [x, y, radius]: FrameDef['corner'], color: string) {
  ctx.beginPath()
  ctx.arc(x, y, radius + CORNER_LINE_MM / 2, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = CORNER_LINE_MM
  ctx.stroke()
}

function artShadow(ctx: CanvasRenderingContext2D, color: string) {
  ctx.save()
  ctx.clip()
  ctx.shadowColor = ART_SHADOW
  ctx.shadowBlur = ART_SHADOW_MM * PX_PER_MM
  ctx.strokeStyle = color
  ctx.lineWidth = ART_RING_MM
  ctx.stroke()
  ctx.restore()
}

function paintFrame(
  ctx: CanvasRenderingContext2D,
  { art, tint, title = TITLE, decorate }: OpenFrame,
  colors: Palette,
  { landscape, openArt, texture, paper }: { landscape: boolean; openArt: boolean; texture: HTMLCanvasElement | null; paper: HTMLCanvasElement | null },
) {
  const background = ctx.createLinearGradient(0, 0, landscape ? WIDTH_MM : 0, landscape ? 0 : HEIGHT_MM)
  background.addColorStop(0, tint[0])
  background.addColorStop(1, tint[1])
  ctx.fillStyle = background
  ctx.fillRect(0, 0, WIDTH_MM, HEIGHT_MM)
  if (texture) ctx.drawImage(texture, 0, 0, WIDTH_MM, HEIGHT_MM)
  if (art) {
    ctx.beginPath()
    art(ctx)
    ctx.globalCompositeOperation = openArt ? 'destination-out' : 'source-over'
    ctx.fillStyle = PARCHMENT
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    if (paper && !openArt) {
      ctx.save()
      ctx.clip()
      ctx.drawImage(paper, 0, 0, WIDTH_MM, HEIGHT_MM)
      ctx.restore()
    }
    artShadow(ctx, colors.ring)
    ctx.strokeStyle = colors.ring
    ctx.lineWidth = ART_RING_MM
    ctx.stroke()
  }
  decorate?.(ctx)
  if (!landscape) curvedBar(ctx, WIDTH_MM, 0, title, colors.main)
}

function paintEdges(ctx: CanvasRenderingContext2D, corner: FrameDef['corner'], color: string, landscape: boolean) {
  ctx.save()
  if (landscape) {
    ctx.transform(0, -1, 1, 0, 0, HEIGHT_MM)
    curvedBar(ctx, HEIGHT_MM, 0, ROSTER_TITLE, color)
    curvedBar(ctx, HEIGHT_MM, WIDTH_MM, ROSTER_BOTTOM, color)
  } else {
    curvedBar(ctx, WIDTH_MM, HEIGHT_MM, BOTTOM, color)
  }
  cornerCircle(ctx, corner, color)
  ctx.restore()
  ctx.beginPath()
  ctx.rect(0, 0, WIDTH_MM, HEIGHT_MM)
  ctx.roundRect(BORDER_MM, BORDER_MM, WIDTH_MM - 2 * BORDER_MM, HEIGHT_MM - 2 * BORDER_MM, BORDER_RADIUS_MM)
  ctx.fillStyle = INK
  ctx.fill('evenodd')
}

async function drawOpenFrame(open: OpenFrame, def: FrameDef): Promise<OpenFrameImages> {
  const colors = paletteOf(getTypeDef(open.type).color, open.dark, open.ring, EDGE_TINTS[open.type])
  const landscape = def.landscape ?? false
  const [texture, paper] = await Promise.all([tintedTexture(open.texture, open.tint, landscape), open.art ? tintedTexture('paper', PAPER_TINT) : null])
  const boxes = open.boxes(def, colors)
  const layers: FrameLayers = {
    order: [...boxes.map(([layer]) => layer), ...(def.wildcard ? ['wildcard' as const] : []), ...(def.roster ? ['roster' as const] : []), 'edges'],
    above: { edges: paint((ctx) => paintEdges(ctx, def.corner, colors.main, landscape)) },
  }
  for (const [layer, draw] of boxes) layers[layer] = paint(draw)
  return {
    frame: once((ctx) => paintFrame(ctx, open, colors, { landscape, openArt: false, texture, paper })),
    cut: once((ctx) => paintFrame(ctx, open, colors, { landscape, openArt: true, texture, paper })),
    paper,
    layers,
  }
}

export function openFrameImages(id: string, def: FrameDef): Promise<OpenFrameImages> | null {
  const open = FRAMES[id]
  if (!open) return null
  const images = drawn.get(open) ?? drawOpenFrame(open, def)
  drawn.set(open, images)
  return images
}

const customFrames = new Map<string, OpenFrame>()

export function customTint(color: string): Tint {
  return [mixHex(mixHex(color, 160, 0.55), 255, 0.25), mixHex(color, 128, 0.45)]
}

export function customFrameImages(type: CardTypeDef): { def: FrameDef; images: Promise<OpenFrameImages> } | null {
  const def = customFrameDef(type)
  if (!def || !type.custom || type.custom === 'tracker') return null
  const base = CUSTOM_FRAME_BASES[type.custom]
  const key = `${type.id}|${type.color}|${type.custom}`
  const open = customFrames.get(key) ?? { ...FRAMES[base], type: type.id, tint: customTint(type.color) }
  customFrames.set(key, open)
  const images = drawn.get(open) ?? drawOpenFrame(open, def)
  drawn.set(open, images)
  return { def, images }
}
