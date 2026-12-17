export interface Run {
  text: string
  bold: boolean
  italic: boolean
  missing?: boolean
  gapEm?: number
}

export type Block =
  | { kind: 'para'; runs: Run[]; italic?: boolean; heading?: boolean; bullet?: boolean; maxWordsPerLine?: number }
  | { kind: 'gap'; lines?: number }
  | { kind: 'rule' }

export const FEAT_BOX = '\u2610'
const FEAT_BOX_MARKUP = /\[ ?\]/g

const MISSING_PAD = 0.08
const MISSING_GAP = 0.12
const MISSING_START = '\ue000'
const MISSING_END = '\ue001'
const MISSING_MARKUP = new RegExp(`${MISSING_START}([^${MISSING_END}]*)${MISSING_END}`)

export function markMissing(text: string): string {
  return `${MISSING_START}${text}${MISSING_END}`
}

function splitMissing(run: Run): Run[] {
  return run.text
    .split(MISSING_MARKUP)
    .map((text, i) => (i % 2 ? { ...run, text, bold: true, missing: true } : { ...run, text }))
    .filter((part) => part.text)
}

export function parseInline(source: string, baseItalic = false): Run[] {
  const text = source.replace(FEAT_BOX_MARKUP, FEAT_BOX)
  const runs: Run[] = []
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g
  let last = 0
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0
    if (idx > last) runs.push({ text: text.slice(last, idx), bold: false, italic: baseItalic })
    const tok = m[0]
    if (tok.startsWith('**')) runs.push({ text: tok.slice(2, -2), bold: true, italic: baseItalic })
    else runs.push({ text: tok.slice(1, -1), bold: false, italic: !baseItalic })
    last = idx + tok.length
  }
  if (last < text.length) runs.push({ text: text.slice(last), bold: false, italic: baseItalic })
  return runs.flatMap(splitMissing)
}

export const PARAGRAPH_GAP_LINES = 0.5
export const NO_BREAK_SPACE = '\u00a0'
const BREAKING_SPACE = /([^\S\u00a0]+)/
const BREAKING_SPACE_ONLY = /^[^\S\u00a0]+$/

export function parseBlocks(text: string, italic = false): Block[] {
  const blocks: Block[] = []
  if (!text.trim()) return blocks
  let blankLines = 0
  const flushBlankLines = () => {
    if (blankLines) blocks.push({ kind: 'gap', lines: PARAGRAPH_GAP_LINES + blankLines - 1 })
    blankLines = 0
  }
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim()
    if (line === '') {
      blankLines++
      continue
    }
    if (/^-{3,}$/.test(line)) {
      blankLines = 0
      blocks.push({ kind: 'rule' })
      continue
    }
    flushBlankLines()
    if (/^[-•]\s+/.test(line)) {
      blocks.push({ kind: 'para', runs: parseInline(line.replace(/^[-•]\s+/, ''), italic), italic, bullet: true })
    } else if (line.startsWith('# ')) {
      blocks.push({ kind: 'para', runs: splitMissing({ text: line.slice(2).trim().toUpperCase(), bold: true, italic: false }), heading: true })
    } else {
      blocks.push({ kind: 'para', runs: parseInline(line, italic), italic })
    }
  }
  while (blocks.length && blocks[blocks.length - 1].kind === 'rule') blocks.pop()
  flushBlankLines()
  return blocks
}

export interface FontSpec {
  family: string
  sizePx: number
  headingFamily?: string
  weight?: number
  boldWeight?: number
}

export const LEVEL_SYMBOL = '#'
const SYMBOL_INK = '#141414'
const SYMBOL_FILL = '#ffffff'
const SYMBOL_WIDTH = 0.84
const SYMBOL_HEIGHT = 0.8
const SYMBOL_BAR = 0.15
const SYMBOL_OUTLINE = 0.06
export const SYMBOL_GAP = 0.08

export interface SymbolShape {
  width: number
  height: number
  bar: number
  fill: number
}

export function textSymbolShape(sizePx: number): SymbolShape {
  return {
    width: sizePx * SYMBOL_WIDTH,
    height: sizePx * SYMBOL_HEIGHT,
    bar: sizePx * (SYMBOL_BAR + 2 * SYMBOL_OUTLINE),
    fill: sizePx * SYMBOL_BAR,
  }
}

export function symbolWidth(sizePx: number): number {
  return sizePx * (SYMBOL_WIDTH + 2 * SYMBOL_GAP)
}

function fontPx(font: string): number {
  return Number(font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? 10)
}

export function drawLevelSymbol(ctx: CanvasRenderingContext2D, x: number, baseline: number, shape: SymbolShape) {
  const w = shape.width
  const h = shape.height
  const top = baseline - h
  const slant = w * 0.3
  const bars: [number, number, number, number][] = [
    [x + w * 0.18, baseline, x + w * 0.18 + slant, top],
    [x + w * 0.52, baseline, x + w * 0.52 + slant, top],
    [x + w * 0.12, top + h * 0.3, x + w, top + h * 0.3],
    [x, top + h * 0.68, x + w * 0.88, top + h * 0.68],
  ]
  const stroke = (color: string, width: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    for (const [x0, y0, x1, y1] of bars) {
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
    }
    ctx.stroke()
  }
  ctx.save()
  ctx.lineCap = 'square'
  ctx.lineJoin = 'round'
  stroke(SYMBOL_INK, shape.bar)
  if (shape.fill > 0) stroke(SYMBOL_FILL, shape.fill)
  ctx.restore()
}

const FEAT_BOX_SIZE = 0.72
const FEAT_BOX_LINE = 0.1
const FEAT_BOX_DROP = 0.02
const FEAT_BOX_GAP = 0.1

export function featBoxWidth(sizePx: number): number {
  return sizePx * (FEAT_BOX_SIZE + 2 * FEAT_BOX_GAP)
}

function drawFeatBox(ctx: CanvasRenderingContext2D, x: number, baseline: number, sizePx: number) {
  drawFeatSquare(ctx, x, baseline + sizePx * FEAT_BOX_DROP, sizePx * FEAT_BOX_SIZE)
}

export function drawFeatSquare(ctx: CanvasRenderingContext2D, x: number, bottom: number, side: number) {
  const line = side * FEAT_BOX_LINE
  const top = bottom - side
  ctx.save()
  ctx.fillStyle = SYMBOL_FILL
  ctx.fillRect(x, top, side, side)
  ctx.strokeStyle = SYMBOL_INK
  ctx.lineWidth = line
  ctx.strokeRect(x + line / 2, top + line / 2, side - line, side - line)
  ctx.restore()
}

const SYMBOL_SPLIT = new RegExp(`([${LEVEL_SYMBOL}${FEAT_BOX}])`)

function symbolAdvance(symbol: string, sizePx: number): number {
  return symbol === FEAT_BOX ? featBoxWidth(sizePx) : symbolWidth(sizePx)
}

export function measureTextWithSymbols(ctx: CanvasRenderingContext2D, text: string, font: string): number {
  const size = fontPx(font)
  ctx.font = font
  return text.split(SYMBOL_SPLIT).reduce((n, part, i) => {
    if (!part) return n
    return n + (i % 2 ? symbolAdvance(part, size) : ctx.measureText(part).width)
  }, 0)
}

export function fillTextWithSymbols(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, font: string) {
  const size = fontPx(font)
  const prevAlign = ctx.textAlign
  ctx.textAlign = 'left'
  ctx.font = font
  let cx = x
  text.split(SYMBOL_SPLIT).forEach((part, i) => {
    if (!part) return
    if (i % 2 === 0) {
      ctx.fillText(part, cx, y)
      cx += ctx.measureText(part).width
    } else if (part === FEAT_BOX) {
      drawFeatBox(ctx, cx + size * FEAT_BOX_GAP, y, size)
      cx += featBoxWidth(size)
    } else {
      drawLevelSymbol(ctx, cx + size * SYMBOL_GAP, y, textSymbolShape(size))
      cx += symbolWidth(size)
    }
  })
  ctx.textAlign = prevAlign
}

export function fontString(f: FontSpec, bold: boolean, italic: boolean, heading = false): string {
  const boldW = f.boldWeight ?? 700
  if (heading) return `${boldW} ${f.sizePx}px "${f.headingFamily ?? f.family}"`
  return `${italic ? 'italic ' : ''}${bold ? boldW : (f.weight ?? 400)} ${f.sizePx}px "${f.family}"`
}

interface Word {
  text: string
  bold: boolean
  italic: boolean
  heading: boolean
  missing: boolean
  width: number
  spaceBefore: boolean
  gapBefore: number
}

export interface LaidSegment {
  text: string
  bold: boolean
  italic: boolean
  heading: boolean
  missing?: boolean
  x: number
}

export interface LaidLine {
  segments: LaidSegment[]
  y: number
  width: number
  wrapped?: boolean
}

export interface LaidRule {
  y: number
}

export interface Layout {
  lines: LaidLine[]
  rules: LaidRule[]
  height: number
  overflow: boolean
}

function toWords(ctx: CanvasRenderingContext2D, runs: Run[], font: FontSpec, heading: boolean): Word[] {
  const words: Word[] = []
  let pendingSpace = false
  let pendingGap = 0
  let afterMissing = false
  for (const run of runs) {
    if (!!run.missing !== afterMissing) pendingGap += MISSING_GAP * font.sizePx
    afterMissing = !!run.missing
    if (run.gapEm) {
      pendingGap += run.gapEm * font.sizePx
      continue
    }
    ctx.font = fontString(font, run.bold, run.italic, heading)
    const parts = run.text.split(BREAKING_SPACE)
    for (const part of parts) {
      if (part === '') continue
      if (BREAKING_SPACE_ONLY.test(part)) {
        pendingSpace = true
        continue
      }
      words.push({
        text: part,
        bold: run.bold,
        italic: run.italic,
        heading,
        missing: !!run.missing,
        width: measureTextWithSymbols(ctx, part, ctx.font),
        spaceBefore: pendingSpace && words.length > 0,
        gapBefore: words.length > 0 ? pendingGap : 0,
      })
      pendingSpace = false
      pendingGap = 0
    }
  }
  return words
}

export function layoutBlocks(
  ctx: CanvasRenderingContext2D,
  blocks: Block[],
  font: FontSpec,
  maxWidth: number,
  maxHeight: number,
  lineHeight = 1.15,
  paragraphGap = PARAGRAPH_GAP_LINES,
): Layout {
  const lh = font.sizePx * lineHeight
  const lines: LaidLine[] = []
  const rules: LaidRule[] = []
  let y = 0
  let tooWide = false
  for (const block of blocks) {
    if (block.kind === 'gap') {
      y += lh * ((block.lines ?? PARAGRAPH_GAP_LINES) - PARAGRAPH_GAP_LINES + paragraphGap)
      continue
    }
    if (block.kind === 'rule') {
      y += lh * 0.35
      rules.push({ y })
      y += lh * 0.35
      continue
    }
    if (block.heading && y > 0) y += lh * 0.5
    const words = toWords(ctx, block.runs, font, !!block.heading)
    ctx.font = fontString(font, false, false)
    const spaceW = ctx.measureText(' ').width
    const indent = block.bullet ? font.sizePx * 0.85 : 0
    const hangingIndent = words[0]?.text === FEAT_BOX ? indent + words[0].width + spaceW : indent
    let line: LaidSegment[] = []
    let x = indent
    let first = true
    let wordsInLine = 0
    const flush = (wrapped = false) => {
      if (block.bullet && first) line.unshift({ text: '•', bold: false, italic: false, heading: false, x: font.sizePx * 0.1 })
      lines.push({ segments: line, y: y + font.sizePx * 0.82, width: x, ...(wrapped ? { wrapped } : {}) })
      y += lh
      line = []
      x = hangingIndent
      first = false
      wordsInLine = 0
    }
    for (const w of words) {
      if (w.width + (first ? indent : hangingIndent) > maxWidth + 0.01) tooWide = true
      const gap = line.length ? (w.spaceBefore ? spaceW : 0) + w.gapBefore : 0
      if (line.length && (x + gap + w.width > maxWidth || (block.maxWordsPerLine && wordsInLine >= block.maxWordsPerLine))) flush(true)
      wordsInLine++
      const g = line.length ? (w.spaceBefore ? spaceW : 0) : 0
      const extra = line.length ? w.gapBefore : 0
      const prev = line[line.length - 1]
      if (!extra && prev && prev.bold === w.bold && prev.italic === w.italic && prev.heading === w.heading && !!prev.missing === w.missing) {
        prev.text += (g ? ' ' : '') + w.text
      } else {
        line.push({ text: (g ? ' ' : '') + w.text, bold: w.bold, italic: w.italic, heading: w.heading, ...(w.missing ? { missing: true } : {}), x: x + extra })
      }
      x += g + extra + w.width
    }
    if (line.length) flush()
  }
  return { lines, rules, height: y, overflow: tooWide || y > maxHeight + 0.01 }
}

export function fitBlocks(
  ctx: CanvasRenderingContext2D,
  blocks: Block[],
  family: string,
  maxSizePx: number,
  minSizePx: number,
  maxWidth: number,
  maxHeight: number,
  opts: { headingFamily?: string; lineHeight?: number; paragraphGap?: number; weight?: number; boldWeight?: number } = {},
): { layout: Layout; font: FontSpec } {
  let size = maxSizePx
  const step = Math.max(maxSizePx * 0.03, 0.1)
  for (;;) {
    const font = { family, sizePx: size, headingFamily: opts.headingFamily, weight: opts.weight, boldWeight: opts.boldWeight }
    const layout = layoutBlocks(ctx, blocks, font, maxWidth, maxHeight, opts.lineHeight, opts.paragraphGap)
    if (!layout.overflow || size - step < minSizePx) return { layout, font }
    size -= step
  }
}

const MISSING_FILL = '#c0392b'
const MISSING_ASCENT = 0.92
const MISSING_DESCENT = 0.24

function drawMissing(ctx: CanvasRenderingContext2D, text: string, x: number, baseline: number, font: string, sizePx: number) {
  const word = text.trimStart()
  const left = x + measureTextWithSymbols(ctx, text, font) - measureTextWithSymbols(ctx, word, font)
  const pad = sizePx * MISSING_PAD
  ctx.save()
  ctx.fillStyle = MISSING_FILL
  ctx.fillRect(left - pad, baseline - sizePx * MISSING_ASCENT, measureTextWithSymbols(ctx, word, font) + 2 * pad, sizePx * (MISSING_ASCENT + MISSING_DESCENT))
  ctx.fillStyle = '#ffffff'
  fillTextWithSymbols(ctx, word, left, baseline, font)
  ctx.restore()
}

const spacesIn = (text: string) => text.split(' ').length - 1

export function drawLayout(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  font: FontSpec,
  x: number,
  y: number,
  width: number,
  color: string,
  ruleColor: string,
  align: 'left' | 'center' | 'right' | 'justify' = 'left',
  edgeInset: (lineY: number) => number = () => 0,
) {
  ctx.fillStyle = color
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  for (const line of layout.lines) {
    const inset = edgeInset(line.y)
    const dx = align === 'center' ? (width - line.width) / 2 : align === 'right' ? width - line.width - inset : inset
    const gaps = line.segments.reduce((sum, seg) => sum + spacesIn(seg.text), 0)
    const stretch = align === 'justify' && line.wrapped && gaps ? (width - line.width) / gaps : 0
    let spaces = 0
    for (const seg of line.segments) {
      const segFont = fontString(font, seg.bold, seg.italic, seg.heading)
      if (seg.missing) drawMissing(ctx, seg.text, x + dx + seg.x, y + line.y, segFont, font.sizePx)
      else if (!stretch) fillTextWithSymbols(ctx, seg.text, x + dx + seg.x, y + line.y, segFont)
      else {
        let at = x + dx + seg.x + spaces * stretch
        for (const part of seg.text.split(/( )/)) {
          fillTextWithSymbols(ctx, part, at, y + line.y, segFont)
          at += measureTextWithSymbols(ctx, part, segFont) + (part === ' ' ? stretch : 0)
        }
      }
      spaces += spacesIn(seg.text)
    }
  }
  ctx.strokeStyle = ruleColor
  ctx.lineWidth = Math.max(font.sizePx * 0.06, 0.5)
  for (const r of layout.rules) {
    ctx.beginPath()
    ctx.moveTo(x + width * 0.08, y + r.y)
    ctx.lineTo(x + width * 0.92, y + r.y)
    ctx.stroke()
  }
}
