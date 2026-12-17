import { BLOCK_DIRECTIVES, DIRECTIVE_CLOSE, DIRECTIVE_OPEN, PAGE_BREAK, isBlockStart } from './markdown'
import { ENTRY_OPEN } from './journal'
import { SPACING_BLOCK, SPACING_BRACES, SPACING_SPAN_CLOSE, formatSpacing, nudgeSpacing, parseSpacing, splitTail, stripSpacing, type SpacingKey } from './spacing'

export interface Edit {
  text: string
  caret: number
  anchor?: number
}

const COVER_LINE = /^\s*:::\s*cover\b/i
const IMAGE_LINE = /^(\s*:::\s*(?:art|cover|backcover)\b)(.*)$/i

export function insertBlock(text: string, caret: number, block: string, end = caret): Edit {
  const before = text.slice(0, caret)
  const prefix = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : ''
  return { text: before + prefix + block + text.slice(end), caret: caret + prefix.length + block.length }
}

export function placeImage(text: string, caret: number, name: string): Edit {
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1
  const lineEndAt = text.indexOf('\n', caret)
  const lineEnd = lineEndAt < 0 ? text.length : lineEndAt
  const line = text.slice(lineStart, lineEnd)
  const m = line.match(IMAGE_LINE)
  if (!m) return insertBlock(text, line.trim() ? lineEnd : caret, `:::art ${name} 70\n`)
  const tokens = m[2].trim().split(/\s+/).filter(Boolean)
  const artAt = tokens.findIndex((t) => !t.toLowerCase().startsWith('logo=') && t.toLowerCase() !== 'wide' && !/^\d+(\.\d+)?$/.test(t))
  if (artAt >= 0) tokens[artAt] = name
  else tokens.unshift(name)
  const newLine = `${m[1]} ${tokens.join(' ')}`
  return { text: text.slice(0, lineStart) + newLine + text.slice(lineEnd), caret: lineStart + newLine.length }
}

export function prependCover(text: string, block: string): Edit {
  const rest = text.replace(/^\s+/, '')
  return { text: `${block}\n\\page\n\n${rest}`, caret: block.length }
}

export function appendBackCover(text: string, block: string): Edit {
  const base = text.replace(/\s+$/, '')
  const next = `${base}${base ? '\n\n' : ''}\\page\n\n${block}`
  return { text: next, caret: next.length }
}

export function insertAfterCover(text: string, block: string): Edit {
  const lines = text.split('\n')
  const cover = lines.findIndex((l) => COVER_LINE.test(l))
  const close = cover < 0 ? -1 : lines.findIndex((l, i) => i > cover && DIRECTIVE_CLOSE.test(l.trim()))
  const before = lines.slice(0, close + 1).join('\n').trimEnd()
  const rest = lines.slice(close + 1).join('\n').trimStart()
  const head = `${before ? `${before}\n\n\\page\n\n` : ''}${block}`
  const startsPage = PAGE_BREAK.test(rest.split('\n')[0].trim())
  const tail = rest && !startsPage ? `\\page\n\n${rest}` : rest
  return { text: tail ? `${head}\n${tail}` : head, caret: head.length - block.length }
}

const LINE_BY_LINE_BLOCKS = new Set(['table', 'choices', 'keywords', 'cover'])
const PAGE_LEVEL = /^:::\s*(cover|backcover|keywords)\b/i
const TEXT_LINE = /^(#{2,4}|[-*])\s+\S/
const SPAN_OPEN = /\[$/

interface LineSpan {
  first: number
  last: number
}

function splice(text: string, from: number, to: number, middle: string, anchor: number, caret: number): Edit {
  return { text: text.slice(0, from) + middle + text.slice(to), anchor, caret }
}

function enclosingBlock(lines: string[], at: number): string {
  let open: string[] = []
  for (const line of lines.slice(0, at)) {
    const t = line.trim()
    const name = t.match(DIRECTIVE_OPEN)?.[1].toLowerCase()
    if (PAGE_BREAK.test(t)) open = []
    else if (DIRECTIVE_CLOSE.test(t)) open.pop()
    else if (name && BLOCK_DIRECTIVES.has(name)) open.push(name)
  }
  return open[open.length - 1] ?? ''
}

function paragraphAt(lines: string[], at: number): LineSpan | null {
  if (isBlockStart(lines[at])) return TEXT_LINE.test(lines[at].trim()) ? { first: at, last: at } : null
  let first = at
  let last = at
  while (first > 0 && !isBlockStart(lines[first - 1])) first--
  while (last < lines.length - 1 && !isBlockStart(lines[last + 1])) last++
  return lines.slice(first, last + 1).some((l) => PAGE_BREAK.test(l.trim())) ? null : { first, last }
}

function canWrap(lines: string[]): boolean {
  let depth = 0
  for (const line of lines) {
    const t = line.trim()
    if (PAGE_BREAK.test(t) || PAGE_LEVEL.test(t) || ENTRY_OPEN.test(t) || /^#\s/.test(t)) return false
    const name = t.match(DIRECTIVE_OPEN)?.[1].toLowerCase()
    if (name && BLOCK_DIRECTIVES.has(name)) depth++
    else if (DIRECTIVE_CLOSE.test(t) && --depth < 0) return false
  }
  return depth === 0
}

function spaceWords(text: string, start: number, end: number, key: SpacingKey, step: number): Edit {
  const close = text.slice(end).match(SPACING_SPAN_CLOSE)
  const wrapped = close && SPAN_OPEN.test(text.slice(0, start))
  const settings = formatSpacing(nudgeSpacing(wrapped ? parseSpacing(close[1]) : {}, key, step))
  const words = stripSpacing(text.slice(start, end))
  const from = wrapped ? start - 1 : start
  const to = wrapped ? end + close[0].length : end
  if (!settings) return splice(text, from, to, words, from, from + words.length)
  return splice(text, from, to, `[${words}]{${settings}}`, from + 1, from + 1 + words.length)
}

function spaceParagraph(text: string, from: number, to: number, caret: number, key: SpacingKey, step: number): Edit {
  const { text: body, spacing } = splitTail(text.slice(from, to))
  const settings = formatSpacing(nudgeSpacing(spacing, key, step))
  const at = Math.min(caret, from + body.length)
  return splice(text, from, to, settings ? `${body} {${settings}}` : body, at, at)
}

function spaceLines(lines: string[], span: LineSpan, key: SpacingKey, step: number): Edit | null {
  const inner = lines.slice(span.first, span.last + 1)
  if (!canWrap(inner)) return null
  const open = lines[span.first - 1]?.trim().match(SPACING_BLOCK)
  const wrapped = open && DIRECTIVE_CLOSE.test(lines[span.last + 1]?.trim() ?? '')
  const settings = formatSpacing(nudgeSpacing(wrapped ? parseSpacing(open[1]) : {}, key, step))
  const before = lines.slice(0, wrapped ? span.first - 1 : span.first)
  const after = lines.slice(wrapped ? span.last + 2 : span.last + 1)
  const head = settings ? [...before, `:::spacing ${settings}`] : before
  const anchor = head.reduce((sum, l) => sum + l.length + 1, 0)
  return { text: [...head, ...inner, ...(settings ? [':::'] : []), ...after].join('\n'), anchor, caret: anchor + inner.join('\n').length }
}

export function adjustSpacing(text: string, selectionStart: number, selectionEnd: number, key: SpacingKey, step: number): Edit | null {
  const selected = text.slice(selectionStart, selectionEnd)
  const start = selected.trim() ? selectionStart + selected.length - selected.trimStart().length : selectionStart
  const end = selected.trim() ? start + selected.trim().length : selectionStart
  const lines = text.split('\n')
  const lineStart = (line: number) => lines.slice(0, line).reduce((sum, l) => sum + l.length + 1, 0)
  const lineOf = (offset: number) => text.slice(0, offset).split('\n').length - 1
  const first = lineOf(start)
  const last = lineOf(end)
  const lineByLine = LINE_BY_LINE_BLOCKS.has(enclosingBlock(lines, first))
  if (lineByLine) return start < end && first === last && !DIRECTIVE_CLOSE.test(lines[first].trim()) ? spaceWords(text, start, end, key, step) : null
  const paragraph = paragraphAt(lines, first)
  if (paragraph && last <= paragraph.last) {
    const marker = lines[paragraph.first].match(/^\s*(?:(?:#{2,4}|[-*])\s+)?/)![0].length
    const from = lineStart(paragraph.first) + marker
    const to = lineStart(paragraph.last) + lines[paragraph.last].length
    const whole = start === end || SPACING_BRACES.test(text.slice(start, end)) || (start <= from && end >= from + splitTail(text.slice(from, to)).text.length)
    if (whole) return spaceParagraph(text, from, to, start, key, step)
    return start < from ? null : spaceWords(text, start, end, key, step)
  }
  if (first === last) return null
  const lastParagraph = paragraphAt(lines, last)
  return spaceLines(lines, { first: paragraph?.first ?? first, last: lastParagraph?.last ?? last }, key, step)
}
