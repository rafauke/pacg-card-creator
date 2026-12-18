import type { HelpTopic } from './topics'

export interface SnippetPart {
  text: string
  match: boolean
}

export interface HelpResult {
  topic: HelpTopic
  titleMatches: boolean
  snippet: SnippetPart[]
}

const BLOCK_TAGS = /<\/?(?:p|ul|ol|li|table|tr|td|th|h3|pre|br|figure|figcaption)\b[^>]*>/g
const ANY_TAG = /<[^>]+>/g
const CALLOUTS = /<span class="callout[^"]*"[^>]*>[^<]*<\/span>/g
const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&amp;': '&' }
const SNIPPET_BEFORE = 30
const SNIPPET_LENGTH = 110
const TITLE_WEIGHT = 100
const PHRASE_WEIGHT = 10

export function plainText(html: string): string {
  return html
    .replace(CALLOUTS, '')
    .replace(BLOCK_TAGS, ' ')
    .replace(ANY_TAG, '')
    .replace(/&(?:lt|gt|quot|amp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim()
}

function wordPattern(word: string): string {
  const singular = /^\p{L}{3,}s$/u.test(word) ? word.slice(0, -1) : word
  const escaped = singular.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (singular === word ? '' : 's?')
  return /^[\p{L}\p{N}]/u.test(word) ? `(?<![\\p{L}\\p{N}])${escaped}` : escaped
}

function wordPatterns(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean).map(wordPattern)
}

export function searchPattern(query: string): RegExp | null {
  const patterns = wordPatterns(query)
  return patterns.length ? new RegExp(patterns.join('|'), 'giu') : null
}

function splitMatches(text: string, pattern: RegExp): SnippetPart[] {
  const parts: SnippetPart[] = []
  let at = 0
  for (const found of text.matchAll(pattern)) {
    if (found.index > at) parts.push({ text: text.slice(at, found.index), match: false })
    parts.push({ text: found[0], match: true })
    at = found.index + found[0].length
  }
  if (at < text.length) parts.push({ text: text.slice(at), match: false })
  return parts
}

function snippetOf(text: string, pattern: RegExp, phrase: RegExp): SnippetPart[] {
  const phraseAt = text.search(phrase)
  const first = Math.max(0, phraseAt < 0 ? text.search(pattern) : phraseAt)
  const start = first <= SNIPPET_BEFORE ? 0 : text.indexOf(' ', first - SNIPPET_BEFORE) + 1
  const from = start > first ? first : start
  const hardEnd = from + SNIPPET_LENGTH
  const end = hardEnd >= text.length ? text.length : Math.max(text.lastIndexOf(' ', hardEnd), first + 1)
  return splitMatches(`${from > 0 ? '... ' : ''}${text.slice(from, end)}${end < text.length ? ' ...' : ''}`, pattern)
}

export function searchHelp(topics: HelpTopic[], query: string): HelpResult[] {
  const pattern = searchPattern(query)
  if (!pattern) return []
  const words = wordPatterns(query).map((p) => new RegExp(p, 'giu'))
  const phrase = new RegExp(wordPatterns(query).join('\\s+'), 'giu')
  return topics
    .flatMap((topic) => {
      const text = plainText(topic.html)
      const hits = words.map((word) => ({ title: [...topic.title.matchAll(word)].length, text: [...text.matchAll(word)].length }))
      if (hits.some((h) => !h.title && !h.text)) return []
      const score = hits.reduce((sum, h) => sum + (h.title ? TITLE_WEIGHT : 0) + h.text, 0) + (words.length > 1 ? PHRASE_WEIGHT * [...text.matchAll(phrase)].length : 0)
      return [{ score, result: { topic, titleMatches: hits.every((h) => h.title > 0), snippet: snippetOf(text, pattern, phrase) } }]
    })
    .sort((a, b) => b.score - a.score)
    .map((r) => r.result)
}
