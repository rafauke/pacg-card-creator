import { BLOCK_DIRECTIVES, DIRECTIVE_CLOSE, DIRECTIVE_OPEN, PAGE_BREAK, SINGLE_LINE_DIRECTIVES, escapeHtml } from './markdown'

const INLINE = /(<<[^<>\n]*>>)|(\{\{[^{}\n]*\}\})|(\[\[[^\]]*\]\])|(!\[[^\]]*\]\([^)]*\))|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(<br\s*\/?>)|(->)|(\|)|(\[ \])|(\{\s*(?:letters|words)=[^{}\n]*\})/gi
const INLINE_CLASSES = ['hl-card', 'hl-kw', 'hl-ref', 'hl-img', 'hl-b', 'hl-i', 'hl-tag', 'hl-arrow', 'hl-pipe', 'hl-box', 'hl-arg']

const DEPTH_COLORS = 3
const TITLED_BLOCKS = new Set(['box', 'setup', 'reward', 'table', 'section', 'entry'])

interface DirectiveMark {
  cls: string
  label?: string
}

interface OpenBlock {
  line: number
  cls: string
  label: string
}

function closeLabel(name: string, args: string): string {
  const title = TITLED_BLOCKS.has(name) ? args.split('|')[0].trim() : ''
  return `end of ${name}${title ? `: ${title}` : ''}`
}

function markDirectives(lines: string[]): Map<number, DirectiveMark> {
  const marks = new Map<number, DirectiveMark>()
  let open: OpenBlock[] = []
  lines.forEach((line, i) => {
    const t = line.trim()
    if (PAGE_BREAK.test(t)) {
      open = []
      return
    }
    if (DIRECTIVE_CLOSE.test(t)) {
      const block = open.pop()
      if (block) marks.set(block.line, { cls: block.cls })
      marks.set(i, block ? { cls: block.cls, label: block.label } : { cls: 'hl-bad', label: 'closes nothing' })
      return
    }
    const directive = t.match(DIRECTIVE_OPEN)
    if (!directive) return
    const name = directive[1].toLowerCase()
    if (SINGLE_LINE_DIRECTIVES.has(name)) return
    marks.set(i, { cls: 'hl-bad' })
    if (BLOCK_DIRECTIVES.has(name)) open.push({ line: i, cls: `hl-d${open.length % DEPTH_COLORS}`, label: closeLabel(name, directive[2]) })
  })
  return marks
}

function span(cls: string, text: string): string {
  return `<span class="${cls}">${escapeHtml(text)}</span>`
}

function inlineHighlight(text: string): string {
  let out = ''
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    const group = m.slice(1).findIndex((g) => g !== undefined)
    out += escapeHtml(text.slice(last, m.index)) + span(INLINE_CLASSES[group], m[0])
    last = m.index + m[0].length
  }
  return out + escapeHtml(text.slice(last))
}

function lineHighlight(line: string, mark?: DirectiveMark): string {
  const directive = line.match(/^(\s*:::)(\s*[\w-]*)(.*)$/)
  if (directive) {
    const [, marker, name, rest] = directive
    const cls = mark ? `hl-dir ${mark.cls}` : 'hl-dir'
    if (mark?.label) return `<span class="${cls}" data-label="${escapeHtml(mark.label)}">${escapeHtml(line)}</span>`
    return span(cls, marker + name) + (rest ? span('hl-arg', rest) : '')
  }
  if (/^\s*\\(page|column)\s*$/.test(line)) return span('hl-break', line)
  const heading = line.match(/^(#{1,4})(\s.*)?$/)
  if (heading) return span(`hl-h hl-h${heading[1].length}`, heading[1]) + inlineHighlight(heading[2] ?? '')
  return inlineHighlight(line)
}

export function highlightStorybook(text: string): string {
  const lines = text.split('\n')
  const marks = markDirectives(lines)
  return lines.map((line, i) => lineHighlight(line, marks.get(i))).join('\n') + '\n'
}
