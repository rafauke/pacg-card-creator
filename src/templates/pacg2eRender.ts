import { frameWord } from '../frameWords'
import type { Card, Settings } from '../types'
import { cardBottomLine } from '../bottomLine'
import { defaultCheckLabel, storyBaneKind } from '../cardTypes'
import type { BoxLayer, DeckTableDef, FrameCheck, FrameDef, FrameLayers, Rect, RosterDef } from './pacg2e'
import { PACG2E } from './pacg2e'
import { LABEL_FONT } from '../render/fonts'
import { drawAdjustedIcon, drawArt, drawWithBleed, type FrameImage } from '../render/images'
import { parseChecks, splitDifficulty, type ParsedCheck } from '../render/checks'
import { FEAT_BOX, LEVEL_SYMBOL, type FontSpec, type Layout, NO_BREAK_SPACE, SYMBOL_GAP, drawFeatSquare, drawLayout, drawLevelSymbol, fitBlocks, layoutBlocks, parseBlocks, parseInline, symbolWidth, textSymbolShape, type Block } from '../render/richText'
import { DECK_SIZES, DECK_TYPES, LOCATION_SECTIONS } from '../location'
import { CHARACTER_DECK_TYPES, deckCounts, parseHandSize, parseSkills } from '../character'
import type { WildcardEntry } from '../wildcard'
import { ROSTER_SIZE, type Roster } from '../roster'
import { specialTraitColor } from '../specialTrait'

export interface Pacg2eRenderOptions {
  pxPerMm: number
  bleedMm: number
  art: HTMLImageElement | null
  setIcon: HTMLImageElement | null
  frame: FrameImage
  cut: FrameImage | null
  paper: FrameImage | null
  layers: FrameLayers
  def: FrameDef
}

interface CheckStack {
  rows: FrameCheck[]
  connectors: Rect[]
  slices: [number, number, number][]
  noneBars: Rect[]
  bottom: number
}

const WHITE = '#ffffff'
const INK = '#141414'
const LABEL_WEIGHT = '500'
const NUMBER_WEIGHT = '700'
const TEXT_WEIGHT = 300
const STRONG_WEIGHT = 500
const TITLE_CAP_MM = 3.05
const OUTLINE = '#000000'
const TITLE_OUTLINE = 0.045
const LEVEL_OUTLINE = 0.11
const TITLE_BASELINE_MM = 5.5
const TITLE_RIGHT_MM = 60.2
const LABEL_CAP_MM = 1.75
const LABEL_BASELINE_MM = 10.5
const LABEL_LEFT_MM = 2.36
const HOUR_CAP_MM = 1.52
const HOUR_LABEL_RIGHT_MM = 20.6
const SKILL_CAP_MM = 1.46
const SKILL_PITCH_MM = 2.08
const NUMBER_CAP_MM = 3.65
const MODIFIER_TEXT_CAP_MM = 1.4
const NUMBER_STRETCH = 1.1
const MODIFIER_SYMBOL_HEIGHT_MM = 1.58
const MODIFIER_SYMBOL_WIDTH_MM = 2.07
const MODIFIER_SYMBOL_BAR_MM = 0.36
const MODIFIER_PLUS_SIZE = 0.62
const MODIFIER_PLUS_BAR = 0.17
const MODIFIER_GAP = 0.32
const CONNECTOR_CAP_MM = 1.65
const POWERS_MM = 2.3
const POWERS_LINE_HEIGHT = 1.235
const SKILLS_LINE_HEIGHT = 1.113
const SKILLS_PARAGRAPH_GAP_LINES = 0.26
const POWERS_LEFT_MM = 4.5
const POWERS_TOP_INSET_MM = 2.35
const POWERS_RIGHT_INSET_MM = 2.43
const TRAITS_TEXT_INSET_MM = 1.37
const TRAITS_TEXT_RIGHT_MM = 60.5
const POWERS_BOTTOM_MM = 84.06
const TRAIT_CAP_MM = 1.7
const TRAIT_STRETCH = 1.05
const TRAIT_PITCH_MM = 2.8
const TRAIT_PAD_TOP_MM = 1.0
const TRAIT_PAD_BOTTOM_MM = 0.9
const TRAITS_MIN_BOX_MM = 4.1
const TRAITS_BOTTOM_DROP_MM = 0.45
const SPECIAL_TRAIT_HEIGHT_MM = 3.05
const SPECIAL_TRAIT_GAP_MM = 1.05
const LOCATION_TABLE_MIN_TOP_MM = 14
const GROW_CLEARANCE_MM = 2
const NONE_BAR_MM = 3.2
const POWERS_FIXED_TOP_MM = 3
const POWERS_ABOVE_KEPT_BOTTOM_MM = 3
const TRAITS_FIXED_TOP_MM = 1.4
const TRAITS_FIXED_BOTTOM_MM = 3
const TRAITS_MIN_SLICE_MM = 0.2
const BOX_TEXT_SLACK_MM = 0.4
const CHECKLESS_FLOOR_MM = 12
const FLAVOR_PAD_MM = 1.2
const FLAVOR_GRADIENT_MM = 4
const FLAVOR_LINE_HEIGHT = 1.156
const FLAVOR_MIN_TOP_MM = 14
const CHARACTER_DECK_CAP_MM = 1.69
const CHARACTER_DECK_LABEL_LEFT_MM = 1.39
const CHARACTER_DECK_RIGHT_INSET_MM = 0.7
const CHARACTER_DECK_COUNT_MM = 31.85
const CHARACTER_DECK_FEAT_MM = 37
const CHARACTER_DECK_FEAT_PITCH_MM = 6.85
const CHARACTER_DECK_BOX_MM = 2.1
const CHARACTER_DECK_TEXT_DROP = 0.6
const CHARACTER_DECK_BOX_GAP_MM = 0.5
const SKILLS_LABEL_LEFT_MM = 2.22
const SKILLS_HEADER_CAP_MM = 1.65
const SKILLS_LABEL_LIFT_MM = 0.38
const SKILLS_ROW_EDGE_MM = 0.07
const SKILLS_BASELINE_MM = 2.34 - SKILLS_LABEL_LIFT_MM
const SKILLS_CAP_MM = 1.4
const SKILLS_DIE_MM = 16
const SKILLS_FEAT_MM = 19.1
const SKILLS_FEAT_PITCH_MM = 4.5
const SKILLS_BOX_MM = 1.38
const SKILLS_BOX_GAP_MM = 0.25
const SKILLS_SUB_LEFT_MM = 3.04
const SKILLS_RIGHT_INSET_MM = 0.5
const SKILLS_BLANK_ROW = 6
const SKILLS_POWERS_GAP_MM = 0.64
const SKILLS_EDGE_TRIM_MM = 0.06
const HAND_SIZE_GAP_EM = 0.9
const HAND_SIZE_FEAT_GAP_EM = 1.4
const PROFICIENCIES_PER_ROW = 3
const PROFICIENCY_GAP_EM = 1
const ROLE_TITLE_CAP_MM = 2.45
const ROLE_TITLE_BASELINES_MM = [5.5, 9.0]
const ROLE_NAME_CAP_MM = 2.35
const ROLE_TEXT_LINE_HEIGHT = 1.156
const ROLE_TEXT_BOTTOM_PAD_MM = 0.7
const ROLE_NAME_BOTTOM_PAD_MM = 1.2
const ROLE_BAR_MIN_TOP_MM = 40
const ROLE_POWERS_FOOT_MM = 2
const ROLE_POWERS_MIN_BOTTOM_MM = 20
const ROLE_HEADER_BOTTOM_PAD_MM = 0.9
const ROLE_HEADER_POWERS_GAP_MM = 2.25
const ROLE_ALT_POWERS_MIN_MM = 12
const ROLE_POWERS_MIN_TEXT_MM = 1.4
const FIT_SLACK_MM = 0.05
const ROLE_LINE_HEIGHT = 1.109
const ROLE_PARAGRAPH_GAP_LINES = 0.18
const WILDCARD_MAX_HUG_MM = 2.5
const WILDCARD_MIN_TEXT_MM = 1.4
const OPAQUE_ALPHA = 250
const BOTTOM_BAR_LINE_MM = 83.62
const BAR_PROBE_X_MM = 5.95
const BAR_SEARCH_MM: [number, number] = [82, 86]
const SET_ICON_FILL = 0.9
const SET_NAME_CAP_MM = 1.95
const CARD_NUMBER_CORNER_GAP_MM = 1
const CARD_NUMBER_CAP_MM = 1.5
const LICENSE_CORNER_GAP_MM = 3.6
const ROSTER_CELL_LINE_HEIGHT = 1.055
const ROSTER_CELL_PAD_MM = 0.8
const ROSTER_CELL_SIDE_MM = 0.25
const ROSTER_MIN_TEXT_MM = 1.3
const ROSTER_HEADER_CAP_MM = 1.65
const ROSTER_NUMBER_CAP_MM = 1.6
const ROSTER_FOOTER_MM = 1.9
const ROSTER_FOOTER_LINE_HEIGHT = 1.137
const ROSTER_FOOTER_WEIGHT = 400
const ROSTER_FOOTER_INSET_MM = 0.2
const CHECKS_PROBE_Y_MM = 9.5
const CHECKS_PROBE_X_MM = 5
const POWERS_PROBE_Y_MM = 75
const TRAITS_PROBE_Y_MM = 80
const TRAITS_PROBE_X_MM = 50
const capCache = new Map<string, number>()
const pixelCache = new WeakMap<FrameImage, CanvasRenderingContext2D>()
const boundsCache = new WeakMap<FrameImage, LayerBounds>()
const barLineCache = new WeakMap<FrameImage, number | null>()
const flattenedCache = new WeakMap<FrameImage, HTMLCanvasElement>()
const TRAITS_FLATTEN = 0.85

interface LayerBounds {
  block: Rect
  box: Rect
}

function capRatio(ctx: CanvasRenderingContext2D, font: string): number {
  let r = capCache.get(font)
  if (r === undefined) {
    ctx.font = `${font.replace('{px}', '100')}`
    r = ctx.measureText('H').actualBoundingBoxAscent / 100 || 0.7
    capCache.set(font, r)
  }
  return r
}

function pixelContext(img: FrameImage): CanvasRenderingContext2D {
  if (img instanceof HTMLCanvasElement) return img.getContext('2d')!
  let pctx = pixelCache.get(img)
  if (!pctx) {
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    pctx = c.getContext('2d', { willReadFrequently: true })!
    pctx.drawImage(img, 0, 0)
    pixelCache.set(img, pctx)
  }
  return pctx
}

function framePixel(img: FrameImage, xMm: number, yMm: number): string {
  const k = img.width / PACG2E.widthMm
  const [r, g, b] = pixelContext(img).getImageData(Math.round(xMm * k), Math.round(yMm * k), 1, 1).data
  return `rgb(${r},${g},${b})`
}

function layerBounds(img: FrameImage): LayerBounds {
  const cached = boundsCache.get(img)
  if (cached) return cached
  const w = img.width
  const h = img.height
  const alpha = pixelContext(img).getImageData(0, 0, w, h).data
  let x0 = w
  let y0 = h
  let x1 = 0
  let y1 = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alpha[(y * w + x) * 4 + 3] <= 8) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  const cx = Math.round((x0 + x1) / 2)
  const cy = Math.round((y0 + y1) / 2)
  const opaque = (x: number, y: number) => alpha[(y * w + x) * 4 + 3] > OPAQUE_ALPHA
  let top = y0
  while (top < y1 && !opaque(cx, top)) top++
  let bottom = y1
  while (bottom > top && !opaque(cx, bottom)) bottom--
  let left = x0
  while (left < x1 && !opaque(left, cy)) left++
  let right = x1
  while (right > left && !opaque(right, cy)) right--
  const k = w / PACG2E.widthMm
  const mm = (r: Rect): Rect => [r[0] / k, r[1] / k, (r[2] + 1) / k, (r[3] + 1) / k]
  const bounds = { block: mm([x0, y0, x1, y1]), box: mm([left, top, right, bottom]) }
  boundsCache.set(img, bounds)
  return bounds
}

function flattened(img: FrameImage): HTMLCanvasElement {
  const cached = flattenedCache.get(img)
  if (cached) return cached
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const fctx = c.getContext('2d')!
  const data = pixelContext(img).getImageData(0, 0, c.width, c.height)
  const px = data.data
  const sum = [0, 0, 0]
  let n = 0
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 255) continue
    sum[0] += px[i]
    sum[1] += px[i + 1]
    sum[2] += px[i + 2]
    n++
  }
  if (n) {
    const mean = sum.map((v) => v / n)
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 255) continue
      for (let ch = 0; ch < 3; ch++) px[i + ch] += (mean[ch] - px[i + ch]) * TRAITS_FLATTEN
    }
  }
  fctx.putImageData(data, 0, 0)
  flattenedCache.set(img, c)
  return c
}

function opaqueSpan(img: FrameImage, horizontal: boolean, atMm: number): [number, number] {
  const k = img.width / PACG2E.widthMm
  const at = Math.round(atMm * k)
  const length = horizontal ? img.width : img.height
  const line = horizontal ? pixelContext(img).getImageData(0, at, length, 1).data : pixelContext(img).getImageData(at, 0, 1, length).data
  let first = 0
  while (first < length - 1 && line[first * 4 + 3] <= OPAQUE_ALPHA) first++
  let last = length - 1
  while (last > first && line[last * 4 + 3] <= OPAQUE_ALPHA) last--
  return [first / k, (last + 1) / k]
}

function bottomBandTop(img: FrameImage, xRange: [number, number]): number {
  const k = img.width / PACG2E.widthMm
  const h = img.height
  const x0 = Math.max(0, Math.round(xRange[0] * k))
  const x1 = Math.min(img.width - 1, Math.round(xRange[1] * k))
  const data = pixelContext(img).getImageData(x0, 0, x1 - x0 + 1, h).data
  const w = x1 - x0 + 1
  let top = h
  for (let x = 0; x < w; x++) {
    let y = h - 1
    while (y >= 0 && data[(y * w + x) * 4 + 3] > 8) y--
    if (y < h - 1) top = Math.min(top, y + 1)
  }
  return top / k
}

function bottomBarLineTop(img: FrameImage): number | null {
  const cached = barLineCache.get(img)
  if (cached !== undefined) return cached
  const k = img.width / PACG2E.widthMm
  const x = Math.round(BAR_PROBE_X_MM * k)
  const y0 = Math.round(BAR_SEARCH_MM[0] * k)
  const y1 = Math.round(BAR_SEARCH_MM[1] * k)
  const data = pixelContext(img).getImageData(x, y0, 1, y1 - y0).data
  let found: number | null = null
  for (let y = 0; y < y1 - y0; y++) {
    const i = y * 4
    if (data[i + 3] > 200 && data[i] + data[i + 1] + data[i + 2] < 150) {
      found = (y + y0) / k
      break
    }
  }
  barLineCache.set(img, found)
  return found
}

function edgeMap(from: [number, number], to: [number, number]): (v: number) => number {
  return (v) => to[0] + ((v - from[0]) * (to[1] - to[0])) / (from[1] - from[0])
}

function moveTable(t: DeckTableDef, dx: number, dy: number): DeckTableDef {
  const moveX = ([a, b]: [number, number]): [number, number] => [a + dx, b + dx]
  const moveY = ([a, b]: [number, number]): [number, number] => [a + dy, b + dy]
  return { ...t, label: moveX(t.label), columns: t.columns.map(moveX), header: moveY(t.header), rows: t.rows.map(moveY) }
}

function shiftRect(r: Rect, dy: number): Rect {
  return [r[0], r[1] + dy, r[2], r[3] + dy]
}

function stackCheckRows(def: Pick<FrameDef, 'checks' | 'connector'>, checks: ParsedCheck[], block: Rect, count: number): CheckStack {
  const [first, spriteNext] = def.checks!
  const gap = spriteNext ? spriteNext.skill[1] - first.skill[3] : def.connector ? def.connector[1] + def.connector[3] - 2 * first.skill[3] : 0
  const next = spriteNext ?? first
  const last = spriteNext ?? first
  const connectorSource: [number, number] = spriteNext ? [first.skill[3], spriteNext.skill[1]] : [first.skill[1] - gap, first.skill[1]]
  const shifted = (row: FrameCheck, top: number): FrameCheck => {
    const dy = top - row.skill[1]
    return { skill: shiftRect(row.skill, dy), difficulty: row.difficulty && shiftRect(row.difficulty, dy) }
  }
  const stack: CheckStack = { rows: [], connectors: [], slices: [[block[1], first.skill[1], block[1]]], noneBars: [], bottom: 0 }
  let y = first.skill[1]
  for (let i = 0; i < count; i++) {
    const source = i === 0 ? first : next
    if (i > 0) {
      stack.slices.push([connectorSource[0], connectorSource[1], y])
      stack.connectors.push(shiftRect(def.connector!, y - first.skill[3]))
      y += gap
    }
    stack.rows.push(shifted(source, y))
    const c = checks[i]
    if (c && isNoneCheck(c.skills, c.difficulty)) {
      stack.noneBars.push([source.skill[0], y, (source.difficulty ?? source.skill)[2], y + NONE_BAR_MM])
      y += NONE_BAR_MM
      continue
    }
    stack.slices.push([source.skill[1], source.skill[3], y])
    y += source.skill[3] - source.skill[1]
  }
  stack.slices.push([last.skill[3], block[3], y])
  stack.bottom = y
  return stack
}

function isNoneCheck(skills: string[], difficulty: string) {
  return !difficulty && skills.length === 1 && /^none$/i.test(skills[0])
}

export function renderPacg2eCard(ctx: CanvasRenderingContext2D, card: Card, settings: Settings, o: Pacg2eRenderOptions) {
  const printed = (word: string) => frameWord(settings.frameWords, word).toUpperCase()
  const s = o.pxPerMm
  const b = o.bleedMm
  let kx = settings.cardWidthMm / PACG2E.widthMm
  let ky = settings.cardHeightMm / PACG2E.heightMm
  const X = (mm: number) => (mm * kx + b) * s
  const Y = (mm: number) => (mm * ky + b) * s
  const W = (mm: number) => mm * kx * s
  const H = (mm: number) => mm * ky * s
  const rect = (r: Rect) => ({ x: X(r[0]), y: Y(r[1]), w: W(r[2] - r[0]), h: H(r[3] - r[1]) })
  const fillRect = (r: Rect, color: string) => {
    const p = rect(r)
    ctx.fillStyle = color
    ctx.fillRect(p.x, p.y, p.w, p.h)
  }
  const trimW = settings.cardWidthMm * s
  const trimH = settings.cardHeightMm * s
  const bp = b * s
  const def = o.def
  let overflow = false

  const checks = parseChecks(card.check)
  const layers = o.layers
  const std = PACG2E.standard
  const checkCount = def.connector ? Math.max(1, checks.length) : 1
  const ownStack = layers.checks && def.checks ? stackCheckRows(def, checks, layerBounds(layers.checks).block, checkCount) : null
  const standardChecks = def.standard && def.checks?.[0].difficulty
  const stack = ownStack && standardChecks ? stackCheckRows(std, checks, std.checkBox, checkCount) : ownStack
  const rows = stack ? stack.rows : []
  const connectors = stack ? stack.connectors : []

  ctx.save()
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)

  const drawFrame = (img: FrameImage) => drawWithBleed(ctx, img, bp, trimW, trimH)
  const drawAlignedToBar = (img: FrameImage) => {
    const line = bottomBarLineTop(img)
    if (line === null) return drawFrame(img)
    const bottom = ctx.canvas.height
    const f = (bottom - Y(BOTTOM_BAR_LINE_MM)) / (bottom - Y(line))
    ctx.save()
    ctx.setTransform(1, 0, 0, f, 0, bottom * (1 - f))
    drawFrame(img)
    ctx.restore()
  }

  if (o.art && o.cut && def.art) {
    const a = rect(def.art)
    drawFrame(o.frame)
    ctx.save()
    ctx.beginPath()
    ctx.rect(a.x, a.y, a.w, a.h)
    ctx.clip()
    if (o.paper) {
      const s = Math.max(a.w / o.paper.width, a.h / o.paper.height)
      const pw = o.paper.width * s
      const ph = o.paper.height * s
      ctx.drawImage(o.paper, a.x + (a.w - pw) / 2, a.y + (a.h - ph) / 2, pw, ph)
    }
    drawArt(ctx, card, o.art, a.x, a.y, a.w, a.h)
    ctx.restore()
    drawFrame(o.cut)
  } else {
    drawFrame(o.frame)
  }

  const blitLayer = (img: FrameImage, srcX: [number, number], src: [number, number], dstX: [number, number], dst: [number, number]) => {
    if (src[1] <= src[0] || dst[1] <= dst[0]) return
    const pxX = img.width / PACG2E.widthMm
    const pxY = img.height / PACG2E.heightMm
    const sx = Math.round(srcX[0] * pxX)
    const sy = Math.round(src[0] * pxY)
    const dx = Math.round(X(dstX[0]))
    const dy = Math.round(Y(dst[0]))
    ctx.drawImage(img, sx, sy, Math.round(srcX[1] * pxX) - sx, Math.round(src[1] * pxY) - sy, dx, dy, Math.round(X(dstX[1])) - dx, Math.round(Y(dst[1])) - dy)
  }

  const heading = (text: string): Block => ({ kind: 'para', heading: true, runs: [{ text: text.toUpperCase(), bold: true, italic: false }] })
  const blocks: Block[] = def.sections
    ? LOCATION_SECTIONS.flatMap((section) => [heading(printed(section.heading)), ...parseBlocks(card[section.key])])
    : [heading(printed(def.powersLabel ?? 'Powers')), ...parseBlocks(card.powers)]
  if (def.sections && card.powers.trim()) blocks.push({ kind: 'gap' }, ...parseBlocks(card.powers))
  const headerBlocks = characterHeaderBlocks(card.handSize, card.proficiencies)
  if (def.skills || (def.role && !def.role.header)) blocks.unshift(...headerBlocks)
  const flavor = card.flavor.trim()
  if (flavor && !def.flavor && !def.role) {
    blocks.push({ kind: 'gap' })
    blocks.push(...parseBlocks(card.flavor, true))
  }
  const powersLayer = layers.powers
  const powersBounds = powersLayer ? layerBounds(powersLayer) : null
  const basePowersLineHeight = def.skills ? SKILLS_LINE_HEIGHT : POWERS_LINE_HEIGHT
  const basePowersParagraphGap = def.skills ? SKILLS_PARAGRAPH_GAP_LINES : undefined
  const basePowersRect: Rect | null = powersBounds && [
    POWERS_LEFT_MM,
    powersBounds.box[1] + POWERS_TOP_INSET_MM,
    (def.standard ? std.powersBox[2] : powersBounds.box[2]) - POWERS_RIGHT_INSET_MM,
    POWERS_BOTTOM_MM,
  ]

  let floor = CHECKLESS_FLOOR_MM
  let hourShift = 0
  const paint: Partial<Record<BoxLayer, () => void>> = {}
  if (stack && ownStack && layers.checks) {
    const cb = layerBounds(layers.checks).block
    const ownFirstTop = def.checks![0].skill[1]
    const mapX = standardChecks ? edgeMap(opaqueSpan(layers.checks, true, CHECKS_PROBE_Y_MM), [std.checkBox[0], std.checkBox[2]]) : (v: number) => v
    const mapTop = standardChecks
      ? edgeMap([opaqueSpan(layers.checks, false, CHECKS_PROBE_X_MM)[0], ownFirstTop], [std.checkBox[1], std.checks[0].skill[1]])
      : (v: number) => v
    const dstX: [number, number] = [mapX(cb[0]), mapX(cb[2])]
    const checkFill = framePixel(layers.checks, def.checks![0].skill[0] + 3, def.checks![0].skill[1] + 2)
    const lastSlice = ownStack.slices.length - 1
    paint.checks = () => {
      ownStack.slices.forEach(([srcTop, srcBottom], i) => {
        const [placedTop, placedBottom, dstTop] = stack.slices[i]
        const dst: [number, number] =
          i === 0 ? [mapTop(cb[1]), dstTop + placedBottom - placedTop] : i === lastSlice ? [dstTop, dstTop + srcBottom - srcTop] : [dstTop, dstTop + placedBottom - placedTop]
        blitLayer(layers.checks!, [cb[0], cb[2]], [srcTop, srcBottom], dstX, dst)
      })
      for (const bar of stack.noneBars) fillRect(bar, checkFill)
    }
    floor = stack.bottom
  }
  if (layers.hour && def.checks) {
    hourShift = floor - def.checks[def.checks.length - 1].skill[3]
    const hb = layerBounds(layers.hour).block
    const shift = hourShift
    paint.hour = () => blitLayer(layers.hour!, [hb[0], hb[2]], [hb[1], hb[3]], [hb[0], hb[2]], [hb[1] + shift, hb[3] + shift])
    floor = hb[3] + hourShift
  }
  const minBoxTop = floor + GROW_CLEARANCE_MM

  type SkillLine = { baseline: number; group: number; skill?: string }
  const skillLines: SkillLine[] = []
  const skillGroups = parseSkills(card.skills)
  let skillsRight = 0
  let skillsBottom: number | null = null
  if (def.skills && layers.skills) {
    const table = def.skills
    const img = layers.skills
    const block = layerBounds(img).block
    const rows = table.rows
    const pitch = rows[1][0] - rows[0][0]
    const blank = rows[SKILLS_BLANK_ROW]
    const groups = skillGroups
    const slices: [number, number, number, number][] = [[block[1], rows[0][0], block[1], rows[0][0]]]
    let y = rows[0][0]
    groups.forEach((group, i) => {
      const [top, bottom] = rows[i]
      skillLines.push({ baseline: y + SKILLS_BASELINE_MM, group: i })
      const trim = group.skills.length ? SKILLS_EDGE_TRIM_MM : 0
      const lift = SKILLS_LABEL_LIFT_MM
      const edge = SKILLS_ROW_EDGE_MM
      const rowBottom = y + bottom - top - trim
      slices.push([top, top + edge, y, y + edge])
      slices.push([top + edge + lift, bottom - trim - edge, y + edge, rowBottom - edge - lift])
      slices.push([top + edge, top + edge + lift, rowBottom - edge - lift, rowBottom - edge])
      slices.push([bottom - trim - edge, bottom - trim, rowBottom - edge, rowBottom])
      const fillTop = y + bottom - top - trim
      const fillBottom = y + bottom - top + group.skills.length * pitch
      group.skills.forEach((skill, j) => skillLines.push({ baseline: y + (j + 1) * pitch + SKILLS_BASELINE_MM, group: i, skill }))
      if (group.skills.length) slices.push([blank[0] + SKILLS_EDGE_TRIM_MM, blank[1] - SKILLS_EDGE_TRIM_MM, fillTop, fillBottom])
      y += bottom - top + group.skills.length * pitch
      if (i < groups.length - 1) {
        slices.push([bottom, rows[i + 1][0], y, y + rows[i + 1][0] - bottom])
        y += rows[i + 1][0] - bottom
      }
    })
    const lastWhite = rows[rows.length - 1][1]
    slices.push([lastWhite, block[3], y, y + block[3] - lastWhite])
    skillsBottom = y
    skillsRight = table.box[2]
    const x: [number, number] = [block[0], block[2]]
    paint.skills = () => slices.forEach(([srcTop, srcBottom, dstTop, dstBottom]) => blitLayer(img, x, [srcTop, srcBottom], x, [dstTop, dstBottom]))
  }

  let powersBoxTop = minBoxTop
  let clearedPowers: Rect | null = null
  let roleBarTop = 0
  let rolePowersBottom = 0
  let rolePowersTop = 0
  let roleHeaderBottom = 0
  const blitFlipY = (img: FrameImage, srcX: [number, number], src: [number, number], dstX: [number, number], dst: [number, number]) => {
    ctx.save()
    ctx.translate(0, Math.round(Y(dst[0])) + Math.round(Y(dst[1])))
    ctx.scale(1, -1)
    blitLayer(img, srcX, src, dstX, dst)
    ctx.restore()
  }
  if (def.role && powersLayer && def.powers && def.powersBox) {
    const role = def.role
    const barBottom = role.bar[3]
    const textOffset = role.text[1] - role.bar[1]
    const nameOffset = role.nameBaseline - role.bar[1]
    const wantedBar = flavor
      ? textOffset + flavorTextHeight(parseBlocks(card.flavor), role.text[2] - role.text[0]) + ROLE_TEXT_BOTTOM_PAD_MM
      : nameOffset + ROLE_NAME_BOTTOM_PAD_MM
    roleBarTop = Math.max(ROLE_BAR_MIN_TOP_MM, barBottom - wantedBar)
    const pb = layerBounds(powersLayer).block
    const ownBox = layerBounds(powersLayer).box
    const ownPowersBottom = ownBox[3]
    const shadowBelow = pb[3] - ownPowersBottom
    const px: [number, number] = [pb[0], pb[2]]
    const foot = ROLE_POWERS_FOOT_MM
    const hangingBox = (bottom: number) => {
      blitLayer(powersLayer, px, [pb[1], Math.min(bottom, ownPowersBottom) - foot], px, [pb[1], bottom - foot])
      blitLayer(powersLayer, px, [ownPowersBottom - foot, pb[3]], px, [bottom - foot, bottom + shadowBelow])
    }
    const textInset = def.powersBox[3] - def.powers[3]
    const boxGap = role.bar[1] - def.powersBox[3]
    if (role.header) {
      const header = role.header
      const headerText = headerBlocks.length ? flavorTextHeightAt(headerBlocks, header.text[2] - header.text[0], ROLE_LINE_HEIGHT, ROLE_PARAGRAPH_GAP_LINES) : 0
      roleHeaderBottom = Math.max(header.box[3], header.text[1] + headerText + ROLE_HEADER_BOTTOM_PAD_MM)
      rolePowersTop = Math.max(def.powersBox[1], roleHeaderBottom + ROLE_HEADER_POWERS_GAP_MM)
      const topInset = def.powers[1] - def.powersBox[1]
      const wanted = rolePowersTop + topInset + powersTextHeight(blocks, def.powers, ROLE_LINE_HEIGHT, ROLE_PARAGRAPH_GAP_LINES) + textInset
      rolePowersBottom = Math.min(roleBarTop - boxGap, Math.max(rolePowersTop + ROLE_ALT_POWERS_MIN_MM, wanted))
      const textTop = rolePowersTop + topInset
      rolePowersBottom = Math.min(rolePowersBottom, textTop + fittedPowersHeight([def.powers[0], textTop, def.powers[2], rolePowersBottom - textInset]) + textInset)
      const [left] = def.powersBox
      const cornerX = ownBox[0] + foot
      const xs: [[number, number], [number, number]][] = [
        [[pb[0], cornerX], [left - (ownBox[0] - pb[0]), left + foot]],
        [[cornerX, pb[2]], [left + foot, pb[2]]],
      ]
      const [top, bottom, headerBottom] = [rolePowersTop, rolePowersBottom, roleHeaderBottom]
      paint.powers = () => {
        hangingBox(headerBottom)
        for (const [src, dst] of xs) {
          blitFlipY(powersLayer, src, [ownPowersBottom - foot, ownPowersBottom], dst, [top, top + foot])
          blitLayer(powersLayer, src, [ownBox[1] + foot, ownPowersBottom - foot], dst, [top + foot, bottom - foot])
          blitLayer(powersLayer, src, [ownPowersBottom - foot, pb[3]], dst, [bottom - foot, bottom + shadowBelow])
        }
      }
    } else {
      const wantedPowers = def.powers[1] + powersTextHeight(blocks, def.powers, ROLE_LINE_HEIGHT, ROLE_PARAGRAPH_GAP_LINES) + textInset
      rolePowersBottom = Math.min(roleBarTop - boxGap, Math.max(ROLE_POWERS_MIN_BOTTOM_MM, wantedPowers))
      const textTop = def.powers[1]
      rolePowersBottom = Math.min(rolePowersBottom, Math.max(ROLE_POWERS_MIN_BOTTOM_MM, textTop + fittedPowersHeight([def.powers[0], textTop, def.powers[2], rolePowersBottom - textInset]) + textInset))
      const powersBottom = rolePowersBottom
      paint.powers = () => hangingBox(powersBottom)
    }
    if (layers.flavor) {
      const bar = layers.flavor
      const bb = layerBounds(bar)
      const fb = bb.block
      const [ownTop, ownBottom] = [bb.box[1], bb.box[3]]
      const top = roleBarTop
      const bottom = ownBottom
      const edge = Math.min(FLAVOR_GRADIENT_MM, (bottom - top) / 2)
      const srcX: [number, number] = [fb[0], fb[2]]
      paint.flavor = () => {
        blitLayer(bar, srcX, [fb[1], ownTop], srcX, [top - (ownTop - fb[1]), top])
        blitLayer(bar, srcX, [ownTop, ownTop + FLAVOR_GRADIENT_MM], srcX, [top, top + edge])
        if (bottom - top > 2 * edge) blitLayer(bar, srcX, [ownTop + FLAVOR_GRADIENT_MM, ownBottom - FLAVOR_GRADIENT_MM], srcX, [top + edge, bottom - edge])
        blitLayer(bar, srcX, [ownBottom - FLAVOR_GRADIENT_MM, ownBottom], srcX, [bottom - edge, bottom])
        blitLayer(bar, srcX, [ownBottom, fb[3]], srcX, [bottom, fb[3]])
      }
    }
  } else if (powersLayer && powersBounds && basePowersRect) {
    const pb = powersBounds.block
    const boxOffset = powersBounds.box[1] - pb[1]
    const wanted = POWERS_BOTTOM_MM - powersTextHeight(blocks, basePowersRect, basePowersLineHeight, basePowersParagraphGap) - POWERS_TOP_INSET_MM - BOX_TEXT_SLACK_MM
    powersBoxTop = skillsBottom !== null ? skillsBottom + SKILLS_POWERS_GAP_MM : Math.max(minBoxTop, wanted)
    const powersFixed = boxOffset + POWERS_FIXED_TOP_MM
    const powersBlockTop = powersBoxTop - boxOffset
    const powersX: [number, number] = [pb[0], pb[2]]
    const mapPowersX = def.standard ? edgeMap(opaqueSpan(powersLayer, true, POWERS_PROBE_Y_MM), [std.powersBox[0], std.powersBox[2]]) : (v: number) => v
    const powersDstX: [number, number] = [mapPowersX(pb[0]), mapPowersX(pb[2])]
    const powersBottom = pb[3]
    const keptBottom = layers.above.powers ? bottomBandTop(layers.above.powers, powersDstX) : Infinity
    clearedPowers = [powersDstX[0], powersBoxTop, powersDstX[1], Math.min(keptBottom, powersBounds.box[3] - POWERS_ABOVE_KEPT_BOTTOM_MM)]
    paint.powers = () => {
      blitLayer(powersLayer, powersX, [pb[1], pb[1] + powersFixed], powersDstX, [powersBlockTop, powersBlockTop + powersFixed])
      blitLayer(powersLayer, powersX, [pb[1] + powersFixed, pb[3]], powersDstX, [powersBlockTop + powersFixed, powersBottom])
    }
  }

  let traitsLayout: { capTop: number; scale: number; left: number } | null = null
  let specialTraitBars: { bar: Rect; name: string; color: string }[] = []
  const specialTraits = card.specialTraits.filter((t) => t.name.trim())
  const specialTraitPitch = SPECIAL_TRAIT_HEIGHT_MM + SPECIAL_TRAIT_GAP_MM
  const specialTraitReserve = specialTraits.length * specialTraitPitch
  let tableMove: [number, number] = [0, 0]
  let traitsBoxShift = 0
  const cohort = def.characterDeck ? card.cohort.trim() : ''
  const deckShift = cohort && def.characterDeck ? def.characterDeck.header[0] - def.characterDeck.rows[0][0] : 0
  const paintAbove: Partial<Record<BoxLayer, () => void>> = {}
  const abovePowers = layers.above.powers
  if (clearedPowers && abovePowers) {
    const cleared = rect(clearedPowers)
    paintAbove.powers = () => {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.rect(cleared.x, cleared.y, cleared.w, cleared.h)
      ctx.clip('evenodd')
      drawFrame(abovePowers)
      ctx.restore()
    }
  }
  if (layers.traits && def.traits && (card.traits.length || specialTraits.length || layers.table)) {
    const traitsBounds = layerBounds(layers.traits)
    const tb = traitsBounds.block
    const defaultBoxTop = traitsBounds.box[1]
    const ownTraitsX = opaqueSpan(layers.traits, true, TRAITS_PROBE_Y_MM)
    const ownBoxBottom = opaqueSpan(layers.traits, false, TRAITS_PROBE_X_MM)[1]
    const mapTraitsX = def.standard ? edgeMap(ownTraitsX, [std.traitsBox[0], std.traitsBox[2]]) : (v: number) => v
    const boxLeft = def.standard ? std.traitsBox[0] : ownTraitsX[0]
    const boxBottom = def.standard ? std.traitsBox[3] + TRAITS_BOTTOM_DROP_MM : ownBoxBottom
    const placedBlockBottom = boxBottom + tb[3] - ownBoxBottom
    const span = (card.traits.length - 1) * TRAIT_PITCH_MM + TRAIT_CAP_MM
    const maxBaseline = boxBottom - TRAIT_PAD_BOTTOM_MM
    const boxOffsetT = defaultBoxTop - tb[1]
    const fixedTop = boxOffsetT + TRAITS_FIXED_TOP_MM
    const srcFixedBottom = tb[3] - TRAITS_FIXED_BOTTOM_MM
    const fixedBottom = placedBlockBottom - TRAITS_FIXED_BOTTOM_MM
    const lowest = fixedBottom - fixedTop + boxOffsetT
    const placedDefaultBoxTop = defaultBoxTop + placedBlockBottom - tb[3]
    const table = layers.table ? layerBounds(layers.table).block : null
    const highest = (table
      ? LOCATION_TABLE_MIN_TOP_MM + placedDefaultBoxTop - table[1]
      : minBoxTop) + specialTraitReserve
    const boxHeight = Math.max(TRAITS_MIN_BOX_MM, span + TRAIT_PAD_TOP_MM + TRAIT_PAD_BOTTOM_MM)
    const boxTop = Math.min(lowest, Math.max(highest, boxBottom - boxHeight))
    const room = maxBaseline - boxTop - TRAIT_PAD_TOP_MM
    const scale = Math.min(1, room / span)
    const capTop = boxTop + TRAIT_PAD_TOP_MM + Math.max(0, (room - span * scale) / 2)
    if (scale < 0.6) overflow = true
    traitsLayout = { capTop, scale, left: boxLeft + TRAITS_TEXT_INSET_MM }
    const boxRight = def.standard ? std.traitsBox[2] : ownTraitsX[1]
    const bars = specialTraits.map((t, i) => {
      const top = boxTop - specialTraitReserve + i * specialTraitPitch
      return { bar: [boxLeft, top, boxRight, top + SPECIAL_TRAIT_HEIGHT_MM] as Rect, name: t.name.trim(), color: specialTraitColor(t) }
    })
    specialTraitBars = bars
    const blockTop = boxTop - boxOffsetT
    const srcX: [number, number] = [tb[0], tb[2]]
    const dstX: [number, number] = [mapTraitsX(tb[0]), mapTraitsX(tb[2])]
    const traitsArt = flattened(layers.traits)
    const srcMiddleTop = tb[1] + fixedTop
    const srcMiddleCenter = (srcMiddleTop + srcFixedBottom) / 2
    const srcMiddle: [number, number] = srcFixedBottom - srcMiddleTop > TRAITS_MIN_SLICE_MM
      ? [srcMiddleTop, srcFixedBottom]
      : [srcMiddleCenter - TRAITS_MIN_SLICE_MM / 2, srcMiddleCenter + TRAITS_MIN_SLICE_MM / 2]
    paint.traits = () => {
      blitLayer(traitsArt, srcX, [tb[1], tb[1] + fixedTop], dstX, [blockTop, blockTop + fixedTop])
      blitLayer(traitsArt, srcX, srcMiddle, dstX, [blockTop + fixedTop, fixedBottom])
      blitLayer(traitsArt, srcX, [srcFixedBottom, tb[3]], dstX, [fixedBottom, placedBlockBottom])
      for (const { bar, color } of bars) fillRect(bar, color)
    }
    traitsBoxShift = boxTop - defaultBoxTop
    if (layers.table) {
      tableMove = [boxLeft - ownTraitsX[0], boxTop - specialTraitReserve - placedDefaultBoxTop]
      const moved = (img: FrameImage) => () => {
        const b = layerBounds(img).block
        blitLayer(img, [b[0], b[2]], [b[1], b[3]], [b[0] + tableMove[0], b[2] + tableMove[0]], [b[1] + tableMove[1], b[3] + tableMove[1]])
      }
      paint.table = moved(layers.table)
      if (layers.above.table) paintAbove.table = moved(layers.above.table)
    }
  }
  let flavorRect: Rect | null = null
  if (flavor && def.flavor && layers.flavor) {
    const fb = layerBounds(layers.flavor).block
    const [rx0, , rx1] = def.flavor.rect
    const ownBottom = layerBounds(layers.flavor).box[3]
    const bottom = ownBottom + traitsBoxShift - (specialTraitBars.length ? specialTraitReserve : 0) + deckShift
    const wanted = flavorTextHeight(parseBlocks(card.flavor, def.flavor.italic), rx1 - rx0) + 2 * FLAVOR_PAD_MM
    const ownBox = layerBounds(layers.flavor).box
    const top = Math.max(FLAVOR_MIN_TOP_MM, bottom - wanted)
    const edge = Math.min(FLAVOR_GRADIENT_MM, (bottom - top) / 2)
    flavorRect = [rx0, top + FLAVOR_PAD_MM, rx1, bottom - FLAVOR_PAD_MM]
    const shadowTop = ownBox[1] - fb[1]
    const shadowBottom = fb[3] - ownBottom
    const srcX: [number, number] = [fb[0], fb[2]]
    paint.flavor = () => {
      blitLayer(layers.flavor!, srcX, [fb[1], ownBox[1]], srcX, [top - shadowTop, top])
      blitLayer(layers.flavor!, srcX, [ownBox[1], ownBox[1] + FLAVOR_GRADIENT_MM], srcX, [top, top + edge])
      if (bottom - top > 2 * edge) blitLayer(layers.flavor!, srcX, [ownBox[1] + FLAVOR_GRADIENT_MM, ownBottom - FLAVOR_GRADIENT_MM], srcX, [top + edge, bottom - edge])
      blitLayer(layers.flavor!, srcX, [ownBottom - FLAVOR_GRADIENT_MM, ownBottom], srcX, [bottom - edge, bottom])
      blitLayer(layers.flavor!, srcX, [ownBottom, fb[3]], srcX, [bottom, bottom + shadowBottom])
    }
  }
  if (def.characterDeck && layers.table) {
    const table = layers.table
    const tb = layerBounds(table).block
    const headerTop = def.characterDeck.header[0]
    const rowsTop = def.characterDeck.rows[0][0]
    paint.table = () => {
      if (!deckShift) return drawFrame(table)
      const x: [number, number] = [tb[0], tb[2]]
      blitLayer(table, x, [tb[1], rowsTop], x, [tb[1] + deckShift, rowsTop + deckShift])
      blitLayer(table, x, [headerTop, rowsTop], x, [headerTop, rowsTop])
      blitLayer(table, x, [rowsTop, tb[3]], x, [rowsTop, tb[3]])
    }
  }
  const wildcard = def.wildcard ? layoutWildcard(def.wildcard, card.wildcard) : null
  if (wildcard) paint.wildcard = () => paintWildcardBoxes(wildcard)
  const turnLandscape = () => {
    ctx.transform(0, -1, 1, 0, 0, ctx.canvas.height)
    ;[kx, ky] = [ky, kx]
  }
  let roster: RosterLayout | null = null
  if (def.roster) {
    const rosterDef = def.roster
    paint.roster = () => {
      ctx.save()
      turnLandscape()
      roster = layoutRoster(rosterDef, card.roster, card.powers)
      paintRoster(roster)
      ;[kx, ky] = [ky, kx]
      ctx.restore()
    }
  }
  for (const layer of layers.order) {
    paint[layer]?.()
    const above = layers.above[layer]
    if (paintAbove[layer]) paintAbove[layer]!()
    else if (above && layer === 'traits' && def.standard) drawAlignedToBar(above)
    else if (above) drawFrame(above)
  }
  if (def.landscape) turnLandscape()

  const label = (
    text: string,
    r: Rect,
    opts: {
      capMm: number
      weight?: string
      family?: string
      color?: string
      align?: CanvasTextAlign
      baselineMm?: number
      outline?: number
      heavyTail?: string
      stretch?: number
      skew?: number
    },
  ) => {
    if (!text) return
    const family = opts.family ?? LABEL_FONT
    const weight = opts.weight ?? LABEL_WEIGHT
    const tpl = `${weight} {px}px "${family}"`
    const box = rect(r)
    let px = H(opts.capMm) / capRatio(ctx, tpl)
    ctx.font = tpl.replace('{px}', String(px))
    const stretch = opts.stretch ?? 1
    const parts = text.split(LEVEL_SYMBOL)
    const widthAt = (size: number) => {
      ctx.font = tpl.replace('{px}', String(size))
      const textW = parts.reduce((n, part) => n + ctx.measureText(part).width, 0) * stretch
      return textW + (parts.length - 1) * symbolWidth(size)
    }
    let w = widthAt(px)
    if (w > box.w) {
      px *= box.w / w
      w = widthAt(px)
    }
    const capPx = px * capRatio(ctx, tpl)
    const baseline = opts.baselineMm !== undefined ? Y(opts.baselineMm) : box.y + (box.h + capPx) / 2
    const align = opts.align ?? 'left'
    const x = align === 'center' ? box.x + box.w / 2 : align === 'right' ? box.x + box.w : box.x
    const startX = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x
    ctx.textBaseline = 'alphabetic'
    ctx.save()
    ctx.fillStyle = opts.color ?? WHITE
    ctx.strokeStyle = OUTLINE
    ctx.lineJoin = 'round'
    ctx.textAlign = 'left'
    let cx = startX
    const outlinedText = (piece: string, outline: number | undefined) => {
      ctx.save()
      ctx.translate(cx, baseline)
      ctx.transform(stretch, 0, -(opts.skew ?? 0), 1, 0, 0)
      if (outline) {
        ctx.lineWidth = capPx * outline * 2
        ctx.strokeText(piece, 0, 0)
      }
      ctx.fillText(piece, 0, 0)
      ctx.restore()
      cx += ctx.measureText(piece).width * stretch
    }
    parts.forEach((part, i) => {
      const tail = i === parts.length - 1 && opts.heavyTail && part.endsWith(opts.heavyTail) ? opts.heavyTail : ''
      const head = tail ? part.slice(0, -tail.length) : part
      if (head) outlinedText(head, opts.outline)
      if (tail) outlinedText(tail, LEVEL_OUTLINE)
      if (i === parts.length - 1) return
      drawLevelSymbol(ctx, cx + px * SYMBOL_GAP, baseline, textSymbolShape(px))
      cx += symbolWidth(px)
    })
    ctx.restore()
  }

  const modifierMark = (modifier: string, r: Rect, baselineMm: number) => {
    if (!/^[+#]+$/.test(modifier)) {
      label(modifier, r, { capMm: MODIFIER_TEXT_CAP_MM, weight: NUMBER_WEIGHT, color: INK, align: 'center', baselineMm })
      return
    }
    const h = H(MODIFIER_SYMBOL_HEIGHT_MM)
    const symbol = { width: H(MODIFIER_SYMBOL_WIDTH_MM), height: h, bar: H(MODIFIER_SYMBOL_BAR_MM), fill: 0 }
    const plus = h * MODIFIER_PLUS_SIZE
    const gap = h * MODIFIER_GAP
    const marks = [...modifier]
    const widthOf = (m: string) => (m === '+' ? plus : symbol.width)
    const total = marks.reduce((n, m) => n + widthOf(m), 0) + gap * (marks.length - 1)
    const box = rect(r)
    const baseline = Y(baselineMm)
    let cx = box.x + (box.w - total) / 2
    ctx.save()
    ctx.fillStyle = INK
    for (const m of marks) {
      if (m === '+') {
        const cy = baseline - h / 2
        const t = h * MODIFIER_PLUS_BAR
        ctx.fillRect(cx, cy - t / 2, plus, t)
        ctx.fillRect(cx + (plus - t) / 2, cy - plus / 2, t, plus)
      } else {
        drawLevelSymbol(ctx, cx, baseline, symbol)
      }
      cx += widthOf(m) + gap
    }
    ctx.restore()
  }

  const textWidthMm = (text: string, capMm: number, weight = LABEL_WEIGHT) => {
    const tpl = `${weight} {px}px "${LABEL_FONT}"`
    ctx.font = tpl.replace('{px}', String(H(capMm) / capRatio(ctx, tpl)))
    return ctx.measureText(text).width / (kx * s)
  }

  const textBlock = (
    blocks: Block[],
    r: Rect,
    opts: {
      family: string
      heading?: string
      maxMm: number
      minMm: number
      color: string
      align?: 'left' | 'center'
      lineHeight?: number
      paragraphGap?: number
      vcenter?: boolean
      weight?: number
      boldWeight?: number
    },
  ) => {
    if (!blocks.length) return
    const box = rect(r)
    const { layout, font } = fitBlocks(ctx, blocks, opts.family, H(opts.maxMm), H(opts.minMm), box.w, box.h, {
      headingFamily: opts.heading,
      lineHeight: opts.lineHeight,
      paragraphGap: opts.paragraphGap,
      weight: opts.weight ?? TEXT_WEIGHT,
      boldWeight: opts.boldWeight ?? STRONG_WEIGHT,
    })
    if (layout.overflow) overflow = true
    const top = opts.vcenter ? box.y + Math.max(0, (box.h - layout.height) / 2) : box.y
    drawLayout(ctx, layout, font, box.x, top, box.w, opts.color, 'rgba(0,0,0,0.35)', opts.align)
  }

  const level = card.level.trim()
  const typeText = def.typeLabel ? [printed(def.typeLabel), level].filter(Boolean).join(' ') : ''
  if (def.roster) {
    const [left, , right] = def.name
    label(card.name.toUpperCase(), [left, 0, right, 0], { capMm: def.roster.title.capMm, baselineMm: def.roster.title.baseline, align: 'center', outline: TITLE_OUTLINE })
  } else if (def.role) {
    const [left, , right] = def.name
    label(card.name.toUpperCase(), [left, 0, right, 0], { capMm: ROLE_TITLE_CAP_MM, baselineMm: ROLE_TITLE_BASELINES_MM[0], outline: TITLE_OUTLINE })
    label(typeText, [left, 0, right, 0], { capMm: ROLE_TITLE_CAP_MM, baselineMm: ROLE_TITLE_BASELINES_MM[1], outline: TITLE_OUTLINE, heavyTail: level })
  } else {
    const typeLeft = TITLE_RIGHT_MM - textWidthMm(typeText, TITLE_CAP_MM)
    const title = { capMm: TITLE_CAP_MM, baselineMm: TITLE_BASELINE_MM, outline: TITLE_OUTLINE }
    label(typeText, [typeLeft - 1, 0, TITLE_RIGHT_MM, 7.6], { ...title, align: 'right', heavyTail: level })
    label(card.name.toUpperCase(), [def.name[0] - 0.2, 0, typeLeft - 2, 7.6], title)
  }

  const bar = { capMm: LABEL_CAP_MM, baselineMm: LABEL_BASELINE_MM }
  if (rows.length) {
    const checkLabel = card.checkLabel || printed(defaultCheckLabel(card.type) || 'Check to Acquire')
    label(checkLabel.toUpperCase(), [LABEL_LEFT_MM, 0, 21.4, 0], bar)
  }
  if (def.subtype) {
    const sub = storyBaneKind(card.subtype)
    const barColor = def.typeBar?.colors[sub.toLowerCase()]
    if (def.typeBar && barColor) fillRect(def.typeBar.rect, barColor)
    label(printed('Type'), [def.subtype[0] - 5.6, 0, def.subtype[0], 0], bar)
    label(printed(sub), [def.subtype[0], 0, def.subtype[2] - 0.6, 0], { ...bar, align: 'right' })
  }

  if (checks.length > rows.length && rows.length) overflow = true
  rows.forEach((row, i) => {
    const c = checks[i]
    if (!c) return
    const textLeft = row.skill[0] + 0.9
    if (row.difficulty && isNoneCheck(c.skills, c.difficulty)) {
      const noneBar: Rect = [row.skill[0], row.skill[1], row.difficulty[2], row.skill[1] + NONE_BAR_MM]
      label(printed('None'), [textLeft, noneBar[1], noneBar[2], noneBar[3]], { capMm: CONNECTOR_CAP_MM })
      return
    }
    if (!row.difficulty) {
      const text = [c.skills.map((s) => s.toUpperCase()).join(` ${printed('Or')} `), c.difficulty].filter(Boolean).join('  ')
      label(text, [textLeft, row.skill[1], row.skill[2] - 0.4, row.skill[3]], { capMm: SKILL_CAP_MM })
      return
    }
    const n = c.skills.length
    const available = row.skill[3] - row.skill[1] - 1
    const scale = Math.min(1, available / ((n - 1) * SKILL_PITCH_MM + SKILL_CAP_MM))
    const cap = SKILL_CAP_MM * scale
    const pitch = SKILL_PITCH_MM * scale
    const firstBaseline = (row.skill[1] + row.skill[3]) / 2 + 0.15 - ((n - 1) * pitch + cap) / 2 + cap
    c.skills.forEach((sk, j) => {
      label(sk.toUpperCase(), [textLeft, 0, row.skill[2] - 0.4, 0], { capMm: cap, baselineMm: firstBaseline + j * pitch })
    })
    const d = row.difficulty
    const { base, modifier } = splitDifficulty(c.difficulty)
    const sq: Rect = [d[0] + 0.5, d[1], d[2] - 0.5, d[3]]
    const h = d[3] - d[1]
    const number = { capMm: NUMBER_CAP_MM, weight: NUMBER_WEIGHT, color: INK, align: 'center' as const, stretch: NUMBER_STRETCH }
    if (modifier) {
      label(base, sq, { ...number, baselineMm: d[1] + h * 0.585 })
      modifierMark(modifier, sq, d[1] + h * 0.9)
    } else {
      label(base, sq, { ...number, baselineMm: d[1] + h / 2 + NUMBER_CAP_MM / 2 })
    }
  })
  connectors.forEach((connector, i) => {
    const next = checks[i + 1]
    if (!next) return
    const word = printed(next.connector || 'Then')
    label(word, [connector[0] + 0.9, connector[1] + 0.15, connector[2], connector[3] + 0.15], { capMm: CONNECTOR_CAP_MM })
  })

  const hourLabelShift = def.hourLabel ? def.hourLabel[1] - def.hourLabel[0] : 0
  if (def.hourLabel) {
    const hourLabelBaseline = def.hourLabel[0] + hourShift
    const hourLabelText = printed('When this is the hour')
    const hourLabelMaxW = HOUR_LABEL_RIGHT_MM - (LABEL_LEFT_MM - 0.2)
    const hourCap = Math.min(HOUR_CAP_MM, (HOUR_CAP_MM * hourLabelMaxW) / textWidthMm(hourLabelText, HOUR_CAP_MM))
    label(hourLabelText, [LABEL_LEFT_MM - 0.2, 0, HOUR_LABEL_RIGHT_MM, 0], { capMm: hourCap, baselineMm: hourLabelBaseline })
  }
  if (def.hour && card.hour.trim()) {
    const [hx1, hy1, hx2, hy2] = def.hour
    textBlock(parseBlocks(card.hour), [hx1, hy1 - hourLabelShift + hourShift, hx2, hy2 + hourShift], { family: LABEL_FONT, maxMm: 2.4, minMm: 1.2, color: WHITE })
  }

  if (flavorRect && def.flavor) {
    textBlock(parseBlocks(card.flavor, def.flavor.italic), flavorRect, {
      family: LABEL_FONT,
      maxMm: POWERS_MM,
      minMm: 1.2,
      color: def.flavor.color,
      lineHeight: FLAVOR_LINE_HEIGHT,
    })
  }
  if (def.role) {
    const role = def.role
    const [textLeft, , textRight, textBottom] = role.text
    if (def.powers && def.powersBox) {
      const [powersLeft, powersTop, powersRight] = def.powers
      const top = role.header ? rolePowersTop + powersTop - def.powersBox[1] : powersTop
      textBlock(blocks, [powersLeft, top, powersRight, rolePowersBottom - (def.powersBox[3] - def.powers[3])], { family: LABEL_FONT, heading: LABEL_FONT, maxMm: POWERS_MM, minMm: ROLE_POWERS_MIN_TEXT_MM, color: INK, lineHeight: ROLE_LINE_HEIGHT, paragraphGap: ROLE_PARAGRAPH_GAP_LINES })
    }
    if (role.header && headerBlocks.length) {
      const [headerLeft, headerTop, headerRight] = role.header.text
      textBlock(headerBlocks, [headerLeft, headerTop, headerRight, roleHeaderBottom - ROLE_HEADER_BOTTOM_PAD_MM], { family: LABEL_FONT, heading: LABEL_FONT, maxMm: POWERS_MM, minMm: ROLE_POWERS_MIN_TEXT_MM, color: INK, lineHeight: ROLE_LINE_HEIGHT, paragraphGap: ROLE_PARAGRAPH_GAP_LINES })
    }
    label(card.roleName.trim().toUpperCase(), [textLeft, 0, textRight, 0], { capMm: ROLE_NAME_CAP_MM, baselineMm: roleBarTop + role.nameBaseline - role.bar[1] })
    if (flavor) textBlock(parseBlocks(card.flavor), [textLeft, roleBarTop + role.text[1] - role.bar[1], textRight, textBottom], { family: LABEL_FONT, maxMm: POWERS_MM, minMm: 1.2, color: WHITE, lineHeight: ROLE_TEXT_LINE_HEIGHT })
  } else if (basePowersRect) {
    textBlock(blocks, [basePowersRect[0], powersBoxTop + POWERS_TOP_INSET_MM, basePowersRect[2], basePowersRect[3]], {
      family: LABEL_FONT,
      heading: LABEL_FONT,
      maxMm: POWERS_MM,
      minMm: 1.4,
      color: INK,
      lineHeight: basePowersLineHeight,
      paragraphGap: basePowersParagraphGap,
    })
  }

  if (traitsLayout) {
    const { capTop, scale, left } = traitsLayout
    for (const { bar: [, top, , bottom], name } of specialTraitBars) {
      label(name.toUpperCase(), [left, 0, TRAITS_TEXT_RIGHT_MM, 0], { capMm: TRAIT_CAP_MM, stretch: TRAIT_STRETCH, baselineMm: (top + bottom + TRAIT_CAP_MM) / 2 })
    }
    card.traits.forEach((t, j) => {
      const baselineMm = capTop + TRAIT_CAP_MM * scale + j * TRAIT_PITCH_MM * scale
      label(t.toUpperCase(), [left, 0, TRAITS_TEXT_RIGHT_MM, 0], { capMm: TRAIT_CAP_MM * scale, stretch: TRAIT_STRETCH, baselineMm })
    })
  }

  if (def.deckTable) {
    const t = moveTable(def.deckTable, tableMove[0], tableMove[1])
    const cell = { capMm: t.capMm, color: t.ink }
    const labelBox = (y: [number, number]): Rect => [t.label[0] + 0.78, y[0], t.label[1] - 0.3, y[1]]
    label(printed('Deck size'), labelBox(t.header), { capMm: t.capMm, baselineMm: t.header[0] + t.baselineInsetMm + 0.15 })
    DECK_SIZES.forEach((size, i) => {
      const [c0, c1] = t.columns[i]
      label(printed(size), [c0, 0, c1, 0], { ...cell, align: 'center', baselineMm: t.header[0] + t.baselineInsetMm + 0.15 })
    })
    DECK_TYPES.forEach((type, r) => {
      const row = t.rows[r]
      const baselineMm = row[0] + t.baselineInsetMm
      label(printed(type), labelBox(row), { ...cell, baselineMm })
      card.deck[type].forEach((value, i) => {
        const [c0, c1] = t.columns[i]
        label(value.trim() || '0', [c0 + 0.2, 0, c1 - 0.2, 0], { capMm: t.capMm, color: INK, weight: String(TEXT_WEIGHT), align: 'center', baselineMm })
      })
    })
  }

  if (def.skills && skillLines.length) {
    const [headerTop, headerBottom] = def.skills.header
    label(printed('Skills'), [SKILLS_LABEL_LEFT_MM, 0, skillsRight, 0], { capMm: SKILLS_HEADER_CAP_MM, baselineMm: (headerTop + headerBottom + SKILLS_HEADER_CAP_MM) / 2 })
    const right = skillsRight - SKILLS_RIGHT_INSET_MM
    const value = { capMm: SKILLS_CAP_MM, color: INK, weight: String(TEXT_WEIGHT) }
    for (const line of skillLines) {
      if (line.skill) {
        label(line.skill.toUpperCase(), [SKILLS_SUB_LEFT_MM, 0, right, 0], { ...value, baselineMm: line.baseline })
        continue
      }
      const group = skillGroups[line.group]
      if (group.die) label(group.die, [SKILLS_DIE_MM, 0, SKILLS_FEAT_MM, 0], { ...value, baselineMm: line.baseline })
      group.feats.forEach((feat, i) => {
        const boxLeft = SKILLS_FEAT_MM + i * SKILLS_FEAT_PITCH_MM
        const textLeft = boxLeft + SKILLS_BOX_MM + SKILLS_BOX_GAP_MM
        if (textLeft + textWidthMm(feat, SKILLS_CAP_MM, String(TEXT_WEIGHT)) > right) overflow = true
        drawFeatSquare(ctx, X(boxLeft), Y(line.baseline), H(SKILLS_BOX_MM))
        label(feat, [textLeft, 0, right, 0], { ...value, baselineMm: line.baseline })
      })
    }
  }

  if (def.characterDeck) {
    const t = def.characterDeck
    const cap = CHARACTER_DECK_CAP_MM
    const headerBaseline = (t.header[0] + t.header[1] + cap) / 2 + deckShift
    const left = t.label[0] + CHARACTER_DECK_LABEL_LEFT_MM
    const right = t.label[1] - CHARACTER_DECK_RIGHT_INSET_MM
    label(printed('Deck list'), [left, 0, right, 0], { capMm: cap, baselineMm: headerBaseline })
    const favored = [`${printed('Favored card')}:`, card.favoredCard.trim().toUpperCase()].filter(Boolean).join(' ')
    label(favored, [left + 12, 0, right, 0], { capMm: cap, align: 'right', baselineMm: headerBaseline })
    CHARACTER_DECK_TYPES.forEach((type, r) => {
      const row = t.rows[r]
      if (!row) return
      const baselineMm = row[0] + (row[1] - row[0] - cap) * CHARACTER_DECK_TEXT_DROP + cap
      const [count, ...feats] = deckCounts(card.characterDeck[type])
      const value = { capMm: cap, color: INK, baselineMm }
      if (count) label(count, [CHARACTER_DECK_COUNT_MM - 2, 0, CHARACTER_DECK_COUNT_MM + 2, 0], { ...value, align: 'center' })
      feats.forEach((feat, i) => {
        const boxLeft = CHARACTER_DECK_FEAT_MM + i * CHARACTER_DECK_FEAT_PITCH_MM
        const textLeft = boxLeft + CHARACTER_DECK_BOX_MM + CHARACTER_DECK_BOX_GAP_MM
        if (textLeft + textWidthMm(feat, cap) > right) overflow = true
        drawFeatSquare(ctx, X(boxLeft), Y(baselineMm + (CHARACTER_DECK_BOX_MM - cap) / 2), H(CHARACTER_DECK_BOX_MM))
        label(feat, [textLeft, 0, right, 0], value)
      })
    })
    if (cohort) label(`${printed('Cohort')}: ${cohort.toUpperCase()}`, [left, 0, right, 0], { capMm: cap, align: 'right', baselineMm: headerBaseline - deckShift })
  }

  if (wildcard) drawWildcardText(wildcard)

  const cardNumber = settings.showCardNumbers ? card.number.trim() : ''
  if (roster) drawRosterText(roster)
  const cardNumberRight = def.corner[0] - def.corner[2] - CARD_NUMBER_CORNER_GAP_MM
  if (cardNumber) label(cardNumber, [cardNumberRight - 8, 0, cardNumberRight, 0], { capMm: CARD_NUMBER_CAP_MM, weight: '500', align: 'right', baselineMm: def.license + (CARD_NUMBER_CAP_MM - 1.1) / 2 })
  const bottomLine = cardBottomLine(card, settings)
  if (bottomLine) label(bottomLine, [2.8, 0, cardNumber ? cardNumberRight - 8 - 0.8 : def.corner[0] - def.corner[2] - LICENSE_CORNER_GAP_MM, 0], { capMm: 1.1, weight: '300', baselineMm: def.license })

  function characterHeaderBlocks(handSize: string, proficiencies: string): Block[] {
    const { count, feats } = parseHandSize(handSize)
    const values = [count, ...feats.map((n) => `${FEAT_BOX} ${n}`)].filter(Boolean)
    const hand: Block = {
      kind: 'para',
      runs: [
        { text: printed('Hand size'), bold: true, italic: false },
        ...values.flatMap((text, i) => [{ text: '', bold: false, italic: false, gapEm: i ? HAND_SIZE_FEAT_GAP_EM : HAND_SIZE_GAP_EM }, { text, bold: false, italic: false }]),
      ],
    }
    const list: Block[] = [hand]
    const items = proficiencies.split(/[,;]/).map((p) => p.trim()).filter(Boolean)
    if (items.length) list.push({ kind: 'para', runs: [{ text: printed('Proficiencies'), bold: true, italic: false }] })
    const unbreakable = (item: string) => parseInline(item).map((run) => ({ ...run, text: run.text.replace(/\s+/g, NO_BREAK_SPACE) }))
    if (items.length) {
      list.push({
        kind: 'para',
        maxWordsPerLine: PROFICIENCIES_PER_ROW,
        runs: items.flatMap((item, j) => [...(j ? [{ text: '', bold: false, italic: false, gapEm: PROFICIENCY_GAP_EM }] : []), ...unbreakable(item)]),
      })
    }
    return list
  }

  type WildcardDef = NonNullable<FrameDef['wildcard']>
  type WildcardRow = { box: Rect; circle: [number, number]; side: 'left' | 'right'; text: [number, number]; blocks: Block[]; layout: Layout | null; capTop: number }
  type WildcardLayout = { def: WildcardDef; rows: WildcardRow[]; sizePx: number }

  function layoutWildcard(wc: WildcardDef, entries: WildcardEntry[]): WildcardLayout {
    const r = wc.circleRadius
    const base = wc.rows.map((row, i) => {
      const entry = entries[i] ?? { title: '', text: '' }
      const title = entry.title.trim()
      const blocks: Block[] = [...(title ? [heading(title)] : []), ...parseBlocks(entry.text)]
      const text: [number, number] =
        row.side === 'right'
          ? [row.x[0] + wc.textSide, row.circleX - r - wc.textCircleGap.right]
          : [row.circleX + r + wc.textCircleGap.left, row.x[1] - wc.textSide]
      return { row, blocks, text }
    })
    const [stackTop, stackBottom] = wc.stack
    const span = stackBottom - stackTop - wc.gap * (base.length - 1)
    const measure = (sizePx: number) => {
      const font = wildcardFont(sizePx)
      const cap = (sizePx * capRatio(ctx, fontTemplate(font))) / (ky * s)
      let tooWide = false
      const rows = base.map(({ blocks, text }) => {
        if (!blocks.length) return { layout: null, need: 0 }
        const layout = layoutBlocks(ctx, blocks, font, W(text[1] - text[0]), Infinity, POWERS_LINE_HEIGHT)
        if (layout.overflow) tooWide = true
        const lines = layout.lines
        const textHeight = cap + (lines[lines.length - 1].y - lines[0].y) / (ky * s)
        return { layout, need: wc.textTop + textHeight + wc.textBottom }
      })
      const heights = rows.map((row) => Math.max(wc.minBoxHeight, row.need))
      const total = heights.reduce((a, b) => a + b, 0)
      return { rows, heights, total, cap, tooWide }
    }
    const minPx = H(WILDCARD_MIN_TEXT_MM)
    const step = Math.max(H(POWERS_MM) * 0.03, 0.1)
    let sizePx = H(POWERS_MM)
    let m = measure(sizePx)
    while (m.total > span + 0.01 && sizePx - step >= minPx) {
      sizePx -= step
      m = measure(sizePx)
    }
    if (m.total > span + 0.01 || m.tooWide) overflow = true
    const extra = Math.max(0, span - m.total) / base.length
    const rows: WildcardRow[] = []
    const lastCenter: Record<'left' | 'right', number> = { left: -Infinity, right: -Infinity }
    let top = stackTop
    base.forEach(({ row, blocks, text }, i) => {
      const height = m.heights[i] + extra
      const { layout, need } = m.rows[i]
      const capTop = top + (height - need) / 2 + wc.textTop
      const center = Math.max(top + wc.circleBelowTop, wc.circleMinCenter, lastCenter[row.side] + 2 * r + wc.circleMinGap)
      lastCenter[row.side] = center
      rows.push({ box: [row.x[0], top, row.x[1], top + height], circle: [row.circleX, center], side: row.side, text, blocks, layout, capTop })
      top += height + wc.gap
    })
    return { def: wc, rows, sizePx }
  }

  function wildcardFont(sizePx: number) {
    return { family: LABEL_FONT, sizePx, headingFamily: LABEL_FONT, weight: TEXT_WEIGHT, boldWeight: STRONG_WEIGHT }
  }

  function fontTemplate(font: FontSpec) {
    return `${font.weight ?? 400} {px}px "${font.family}"`
  }

  function paintWildcardBoxes({ def: wc, rows }: WildcardLayout) {
    const lw = wc.lineWidth
    ctx.save()
    ctx.lineWidth = H(lw)
    ctx.strokeStyle = wc.ink
    for (const i of wc.paintOrder) {
      const row = rows[i]
      if (!row) continue
      const [x0, y0, x1, y1] = row.box
      ctx.beginPath()
      ctx.roundRect(X(x0 + lw / 2), Y(y0 + lw / 2), W(x1 - x0 - lw), H(y1 - y0 - lw), H(wc.boxRadius - lw / 2))
      ctx.fillStyle = wc.fill
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(X(row.circle[0]), Y(row.circle[1]), W(wc.circleRadius), H(wc.circleRadius), 0, 0, Math.PI * 2)
      ctx.fillStyle = wc.circleFill
      ctx.fill()
      ctx.stroke()
    }
    ctx.restore()
  }

  function drawWildcardText({ def: wc, rows, sizePx }: WildcardLayout) {
    const r = wc.circleRadius
    const font = wildcardFont(sizePx)
    const cap = (sizePx * capRatio(ctx, fontTemplate(font))) / (ky * s)
    for (const row of rows) {
      const layout = row.layout
      if (!layout?.lines.length) continue
      const [left, right] = row.text
      const drawTop = row.capTop + cap - layout.lines[0].y / (ky * s)
      const edgeInset = (lineY: number) => {
        const dy = drawTop + lineY / (ky * s) - cap / 2 - row.circle[1]
        const curve = r - Math.sqrt(Math.max(0, r * r - dy * dy))
        return -W(Math.min(WILDCARD_MAX_HUG_MM, wc.hug * curve))
      }
      drawLayout(ctx, layout, font, X(left), Y(drawTop), W(right - left), INK, 'rgba(0,0,0,0.35)', row.side, edgeInset)
    }
  }

  type RosterCell = { layout: Layout; font: FontSpec; cap: number; pitch: number }
  type RosterLayout = { def: RosterDef; roster: Roster; headerTop: number; rowTops: number[]; bottom: number; panelTop: number; cells: (RosterCell | null)[][]; footer: RosterCell | null; footerTop: number }

  function rosterFont(sizePx: number, weight = TEXT_WEIGHT) {
    return { family: LABEL_FONT, sizePx, headingFamily: LABEL_FONT, weight, boldWeight: STRONG_WEIGHT }
  }

  function capMmOf(font: FontSpec) {
    return (font.sizePx * capRatio(ctx, fontTemplate(font))) / (ky * s)
  }

  function layoutRoster(rd: RosterDef, data: Roster, footerText: string): RosterLayout {
    const t = rd.table
    const right = t.left + t.numberWidth + ROSTER_SIZE * t.columnWidth
    const footerBlocks = parseBlocks(footerText)
    let footer: RosterCell | null = null
    let footerTop = t.bottom + rd.footer.capTop
    if (footerBlocks.length) {
      const font = rosterFont(H(ROSTER_FOOTER_MM), ROSTER_FOOTER_WEIGHT)
      const left = t.left + ROSTER_FOOTER_INSET_MM
      const layout = layoutBlocks(ctx, footerBlocks, font, W(right - left - ROSTER_FOOTER_INSET_MM), Infinity, ROSTER_FOOTER_LINE_HEIGHT)
      const cap = capMmOf(font)
      const lines = layout.lines
      footer = { layout, font, cap, pitch: 0 }
      footerTop = rd.footer.lastBaseline - (lines[lines.length - 1].y - lines[0].y) / (ky * s) - cap
    }
    const bottom = Math.min(t.bottom, footerTop - rd.footer.capTop)
    const cellWidth = t.columnWidth - 2 * ROSTER_CELL_SIDE_MM
    const measure = (sizePx: number) => {
      const font = rosterFont(sizePx)
      const cap = capMmOf(font)
      const pitch = (sizePx * ROSTER_CELL_LINE_HEIGHT) / (ky * s)
      let tooWide = false
      const cells = data.cells.map((row) =>
        row.map((text): RosterCell | null => {
          const blocks = parseBlocks(text)
          if (!blocks.length) return null
          const fitted = fitBlocks(ctx, blocks, LABEL_FONT, sizePx, H(ROSTER_MIN_TEXT_MM), W(cellWidth), Infinity, { headingFamily: LABEL_FONT, lineHeight: ROSTER_CELL_LINE_HEIGHT, weight: TEXT_WEIGHT, boldWeight: STRONG_WEIGHT })
          if (fitted.layout.overflow) tooWide = true
          return { layout: fitted.layout, font: fitted.font, cap: capMmOf(fitted.font), pitch: (fitted.font.sizePx * ROSTER_CELL_LINE_HEIGHT) / (ky * s) }
        }),
      )
      const heights = cells.map((row) =>
        Math.max(t.rowHeight, ...row.map((cell) => (cell ? cell.cap + (cell.layout.lines.length - 1) * cell.pitch + 2 * ROSTER_CELL_PAD_MM : 0))),
      )
      return { cells, heights, headerTop: bottom - heights.reduce((a, b) => a + b, 0) - t.headerHeight, cap, pitch, tooWide }
    }
    const minPx = H(ROSTER_MIN_TEXT_MM)
    const step = Math.max(H(POWERS_MM) * 0.03, 0.1)
    let sizePx = H(POWERS_MM)
    let m = measure(sizePx)
    while (m.headerTop < t.minTop - 0.01 && sizePx - step >= minPx) {
      sizePx -= step
      m = measure(sizePx)
    }
    if (m.headerTop < t.minTop - 0.01 || m.tooWide) overflow = true
    const rowTops: number[] = []
    let y = m.headerTop + t.headerHeight
    for (const h of m.heights) {
      rowTops.push(y)
      y += h
    }
    rowTops.push(y)
    const panelTop = Math.min(rd.panel.top, m.headerTop - rd.panel.aboveTable)
    return { def: rd, roster: data, headerTop: m.headerTop, rowTops, bottom, panelTop, cells: m.cells, footer, footerTop }
  }

  function paintRoster(l: RosterLayout) {
    const { panel, table: t } = l.def
    const edge = 2 * b + 2
    const fill = (r: Rect, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(X(r[0]), Y(r[1]), W(r[2] - r[0]), H(r[3] - r[1]))
    }
    const cardW = PACG2E.heightMm
    fill([-edge, l.panelTop, cardW + edge, panel.bottom], panel.fill)
    fill([-edge, l.panelTop, cardW + edge, l.panelTop + panel.ringWidth], panel.ring)
    fill([-edge, panel.bottom - panel.ringWidth, cardW + edge, panel.bottom], panel.ring)
    const numberRight = t.left + t.numberWidth
    const columnX = (i: number) => numberRight + i * t.columnWidth
    const right = columnX(ROSTER_SIZE)
    const headerBottom = l.headerTop + t.headerHeight
    fill([t.left, l.headerTop, numberRight, headerBottom], t.cell)
    fill([numberRight, l.headerTop, right, headerBottom], t.fill)
    fill([t.left, headerBottom, numberRight, l.bottom], t.fill)
    fill([numberRight, headerBottom, right, l.bottom], t.cell)
    ctx.save()
    ctx.strokeStyle = t.line
    ctx.lineWidth = H(t.lineWidth)
    ctx.beginPath()
    for (const x of [t.left, ...Array.from({ length: ROSTER_SIZE + 1 }, (_, i) => columnX(i))]) {
      ctx.moveTo(X(x), Y(l.headerTop))
      ctx.lineTo(X(x), Y(l.bottom))
    }
    for (const y of [l.headerTop, ...l.rowTops]) {
      ctx.moveTo(X(t.left), Y(y))
      ctx.lineTo(X(right), Y(y))
    }
    ctx.stroke()
    ctx.restore()
  }

  function drawRosterText(l: RosterLayout) {
    const t = l.def.table
    const numberRight = t.left + t.numberWidth
    const headerBaseline = l.headerTop + (t.headerHeight + ROSTER_HEADER_CAP_MM) / 2
    l.roster.columns.forEach((name, i) => {
      if (!name.trim()) return
      const x0 = numberRight + i * t.columnWidth
      label(`${i + 1}. ${name.trim().toUpperCase()}`, [x0 + ROSTER_CELL_SIDE_MM, 0, x0 + t.columnWidth - ROSTER_CELL_SIDE_MM, 0], { capMm: ROSTER_HEADER_CAP_MM, align: 'center', baselineMm: headerBaseline })
    })
    for (let r = 0; r < ROSTER_SIZE; r++) {
      const top = l.rowTops[r]
      const center = (top + l.rowTops[r + 1]) / 2
      label(String(r + 1), [t.left, 0, numberRight, 0], { capMm: ROSTER_NUMBER_CAP_MM, weight: NUMBER_WEIGHT, align: 'center', baselineMm: center + ROSTER_NUMBER_CAP_MM / 2 })
      l.cells[r].forEach((cell, c) => {
        if (!cell) return
        const lines = cell.layout.lines
        const capTop = center - (cell.cap + (lines.length - 1) * cell.pitch) / 2
        const drawTop = capTop + cell.cap - lines[0].y / (ky * s)
        const x0 = numberRight + c * t.columnWidth + ROSTER_CELL_SIDE_MM
        drawLayout(ctx, cell.layout, cell.font, X(x0), Y(drawTop), W(t.columnWidth - 2 * ROSTER_CELL_SIDE_MM), INK, 'rgba(0,0,0,0.35)', 'center')
      })
    }
    if (l.footer) {
      const { layout, font, cap } = l.footer
      const drawTop = l.footerTop + cap - layout.lines[0].y / (ky * s)
      const left = t.left + ROSTER_FOOTER_INSET_MM
      drawLayout(ctx, layout, font, X(left), Y(drawTop), W(numberRight + ROSTER_SIZE * t.columnWidth - left), INK, 'rgba(0,0,0,0.35)')
    }
  }

  function flavorTextHeight(list: Block[], widthMm: number): number {
    return flavorTextHeightAt(list, widthMm, FLAVOR_LINE_HEIGHT)
  }

  function flavorTextHeightAt(list: Block[], widthMm: number, lineHeight: number, paragraphGap?: number): number {
    const font = { family: LABEL_FONT, sizePx: H(POWERS_MM), headingFamily: LABEL_FONT, weight: TEXT_WEIGHT, boldWeight: STRONG_WEIGHT }
    return layoutBlocks(ctx, list, font, W(widthMm), Infinity, lineHeight, paragraphGap).height / (ky * s)
  }

  function fittedPowersHeight(r: Rect): number {
    const box = rect(r)
    const { layout } = fitBlocks(ctx, blocks, LABEL_FONT, H(POWERS_MM), H(ROLE_POWERS_MIN_TEXT_MM), box.w, box.h, {
      headingFamily: LABEL_FONT,
      lineHeight: ROLE_LINE_HEIGHT,
      paragraphGap: ROLE_PARAGRAPH_GAP_LINES,
      weight: TEXT_WEIGHT,
      boldWeight: STRONG_WEIGHT,
    })
    return layout.height / (ky * s) + FIT_SLACK_MM
  }

  function powersTextHeight(list: Block[], powersRect: Rect, lineHeight = POWERS_LINE_HEIGHT, paragraphGap?: number): number {
    const box = rect(powersRect)
    const font = { family: LABEL_FONT, sizePx: H(POWERS_MM), headingFamily: LABEL_FONT, weight: TEXT_WEIGHT, boldWeight: STRONG_WEIGHT }
    return layoutBlocks(ctx, list, font, box.w, Infinity, lineHeight, paragraphGap).height / (ky * s)
  }

  const [cornerX, cornerY, cornerR] = def.corner
  if (o.setIcon) {
    const iconR = cornerR * SET_ICON_FILL
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(X(cornerX), Y(cornerY), W(iconR), H(iconR), 0, 0, Math.PI * 2)
    ctx.clip()
    drawAdjustedIcon(ctx, o.setIcon, X(cornerX - iconR), Y(cornerY - iconR), W(iconR * 2), H(iconR * 2), settings)
    ctx.restore()
  } else if (card.set.trim()) {
    label(card.set.trim().toUpperCase(), [cornerX - cornerR * 0.8, cornerY - cornerR, cornerX + cornerR * 0.8, cornerY + cornerR], { capMm: SET_NAME_CAP_MM, align: 'center' })
  }

  ctx.restore()
  return { overflow }
}
