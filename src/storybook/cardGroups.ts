import { CARD_LINK, mentionKey, type CardMention } from './cardLinks'
import { ENTRY_OPEN } from './journal'
import { SPACING_BLOCK, stripSpacing } from './spacing'

export interface CardGroup {
  label: string
  line: number
  mentions: CardMention[]
}

const HEADING = /^(#{1,2})\s+(.+?)\s*#*\s*$/
const DIRECTIVE_OPEN = /^:::\s*[a-z]+/i
const DIRECTIVE_CLOSE = /^:::\s*$/
const SINGLE_LINE = /^:::\s*(art|space|gain)\b/i

export function mentionType(m: CardMention): string {
  return m.matches[0]?.type || m.type || 'no type'
}

function blankSpacingBlocks(lines: string[]): string[] {
  const open: boolean[] = []
  return lines.map((line) => {
    const t = line.trim()
    if (DIRECTIVE_CLOSE.test(t)) return open.pop() ? '' : line
    if (!DIRECTIVE_OPEN.test(t) || SINGLE_LINE.test(t)) return line
    const spacing = SPACING_BLOCK.test(t)
    open.push(spacing)
    return spacing ? '' : line
  })
}

export function groupMentions(markdown: string, mentions: CardMention[], front = 'Front'): CardGroup[] {
  const byKey = new Map(mentions.map((m) => [mentionKey(m.name, m.type), m]))
  const groups = new Map<string, { line: number; keys: Set<string> }>()
  const lines = blankSpacingBlocks(markdown.replace(/\r\n?/g, '\n').split('\n'))
  let h1 = ''
  let h2 = ''
  let entry = ''
  let depth = 0
  let entryDepth = -1
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    const heading = depth === 0 ? t.match(HEADING) : null
    if (heading) {
      if (heading[1] === '#') {
        h1 = heading[2]
        h2 = ''
      } else h2 = stripSpacing(heading[2])
      continue
    }
    const open = t.match(ENTRY_OPEN)
    if (open && depth === 0) {
      entry = open[2].trim().split(/\s+/)[0] ?? ''
      entryDepth = depth
      depth++
      continue
    }
    if (DIRECTIVE_CLOSE.test(t)) {
      if (depth > 0) depth--
      if (depth === entryDepth) {
        entry = ''
        entryDepth = -1
      }
      continue
    }
    if (DIRECTIVE_OPEN.test(t) && !SINGLE_LINE.test(t)) depth++
    const label = entry ? `Entry ${entry}` : h2 || h1 || front
    for (const m of lines[i].matchAll(CARD_LINK)) {
      const key = mentionKey(m[1], m[2])
      if (!byKey.has(key)) continue
      const group = groups.get(label) ?? { line: i, keys: new Set<string>() }
      group.keys.add(key)
      groups.set(label, group)
    }
  }
  return [...groups].map(([label, g]) => ({ label, line: g.line, mentions: [...g.keys].map((k) => byKey.get(k)!) }))
}
