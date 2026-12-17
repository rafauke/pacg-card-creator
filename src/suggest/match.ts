export type RefKind = 'entry' | 'keyword' | 'card'

export interface Suggestion {
  insert: string
  label: string
  note: string
}

export interface SuggestionList {
  items: Suggestion[]
  empty: string
}

export type SuggestionSources = Partial<Record<RefKind, () => SuggestionList>>

export interface Trigger {
  kind: RefKind
  start: number
  end: number
  query: string
}

export const REF_BRACKETS: Record<RefKind, [string, string]> = {
  entry: ['[[', ']]'],
  keyword: ['{{', '}}'],
  card: ['<<', '>>'],
}

export const REF_NOUN: Record<RefKind, string> = { entry: 'journal entry', keyword: 'keyword', card: 'card' }

const OPEN_REF = /(\[\[|\{\{|<<)([^[\]{}<>\n]*)$/
const CLOSED_REF = /^([^[\]{}<>\n]*)(\]\]|\}\}|>>)/
const MAX_QUERY = 60
export const MAX_SHOWN = 50

const searchKey = (text: string) => text.trim().toLowerCase().replace(/[\s_-]+/g, ' ')

export function findTrigger(text: string, caret: number): Trigger | null {
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1
  const m = text.slice(lineStart, caret).match(OPEN_REF)
  if (!m || m[2].length > MAX_QUERY) return null
  const kind = (Object.keys(REF_BRACKETS) as RefKind[]).find((k) => REF_BRACKETS[k][0] === m[1])!
  const closed = text.slice(caret).match(CLOSED_REF)
  const end = closed && closed[2] === REF_BRACKETS[kind][1] ? caret + closed[0].length : caret
  return { kind, start: caret - m[0].length, end, query: m[2] }
}

function rank(label: string, query: string): number {
  if (label === query) return 0
  if (label.startsWith(query)) return 1
  if (label.includes(` ${query}`)) return 2
  return label.includes(query) ? 3 : 4
}

export function matchSuggestions(items: Suggestion[], query: string): Suggestion[] {
  const q = searchKey(query)
  if (!q) return items
  return items
    .map((item) => ({ item, rank: rank(searchKey(item.label), q) }))
    .filter((m) => m.rank < 4)
    .sort((a, b) => a.rank - b.rank)
    .map((m) => m.item)
}

export const refText = (kind: RefKind, name: string): string => REF_BRACKETS[kind].join(name)
