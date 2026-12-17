import { ENTRY_OPEN, KEYWORD, KEYWORDS_OPEN, keywordKey, keywordMap, parseKeywords } from './journal'
import { CARD_LINK, findCards, mentionKey, type CardIndex, type CardMention } from './cardLinks'
import { storyColorVars, type StoryColors } from './colors'
import { SPACING_SPAN, parseSpacing, spacingStyle, splitTail, type Spacing } from './spacing'

export type StoryPageKind = 'page' | 'cover' | 'backcover'

export interface StoryPage {
  kind: StoryPageKind
  header: string
  html: string
  startLine: number
}

export interface StoryParse {
  pages: StoryPage[]
  sections: Map<string, number>
  warnings: string[]
  cards: CardMention[]
}

export type ImageLookup = (name: string) => string | undefined

interface Ctx {
  images: ImageLookup
  sections: Map<string, number>
  missingRefs: Set<string>
  keywords?: Map<string, string>
  missingKeywords: Set<string>
  cards?: CardIndex
  mentions: Map<string, CardMention>
  spacing?: Spacing
}

export const PAGE_BREAK = /^\\page\s*$/
const COLUMN_BREAK = /^\\column\s*$/
export const DIRECTIVE_OPEN = /^:::\s*([a-z]+)\s*(.*)$/i
export const DIRECTIVE_CLOSE = /^:::\s*$/
export const SINGLE_LINE_DIRECTIVES = new Set(['art', 'space', 'gain'])
export const BLOCK_DIRECTIVES = new Set(['columns', 'box', 'setup', 'reward', 'table', 'note', 'section', 'entry', 'choices', 'cover', 'backcover', 'keywords', 'spacing'])
const COVER_OPEN = /^:::\s*(cover|backcover)\b\s*(.*)$/i
const SECTION_ID = /^[\w-]+$/
const REF = /\[\[([\w-]+)\]\]/g

const emptyCtx = (): Ctx => ({ images: () => undefined, sections: new Map(), missingRefs: new Set(), missingKeywords: new Set(), mentions: new Map() })

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function refHtml(id: string, ctx: Ctx): string {
  const n = ctx.sections.get(id)
  if (n === undefined) {
    ctx.missingRefs.add(id)
    return `<strong class="ref bad">${escapeHtml(id)}?</strong>`
  }
  return `<strong class="ref" data-ref="${n}">${n}</strong>`
}

function keywordHtml(name: string, ctx: Ctx): string {
  const key = keywordKey(name)
  const known = ctx.keywords?.get(key)
  if (known === undefined) {
    ctx.missingKeywords.add(name.trim())
    return `<span class="sb-keyword bad">${escapeHtml(name.trim())}?</span>`
  }
  return `<span class="sb-keyword" data-keyword="${escapeHtml(key)}">${escapeHtml(known)}</span>`
}

function cardLinkHtml(name: string, type: string | undefined, ctx: Ctx): string {
  const key = mentionKey(name, type)
  const mention = ctx.mentions.get(key) ?? (ctx.cards ? findCards(ctx.cards, name, type) : { name: name.trim(), type: (type ?? '').trim(), status: 'missing' as const, matches: [] })
  ctx.mentions.set(key, mention)
  const label = escapeHtml(name.trim())
  const card = mention.matches[0]
  return card ? `<span class="sb-card" data-card="${escapeHtml(card.id)}">${label}</span>` : `<span class="sb-card missing">${label}</span>`
}

export function inline(text: string, ctx: Ctx = emptyCtx()): string {
  const refs: string[] = []
  const token = (html: string) => {
    refs.push(html)
    return `\u0000${refs.length - 1}\u0000`
  }
  const withTokens = text.replace(REF, (_, id: string) => token(refHtml(id, ctx))).replace(KEYWORD, (_, name: string) => token(keywordHtml(name, ctx))).replace(CARD_LINK, (_, name: string, type?: string) => token(cardLinkHtml(name, type, ctx)))
  return escapeHtml(withTokens)
    .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
    .replace(/\\ /g, '&nbsp;')
    .replace(/\\-/g, '&shy;')
    .replace(SPACING_SPAN, (_, words: string, settings: string) => `<span${spacingStyle(parseSpacing(settings))}>${words}</span>`)
    .replace(/\[([ xX])\]/g, (_, mark: string) => `<span class="box">${mark === ' ' ? '' : '&#x2715;'}</span>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_(?!\s)(.+?)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => refs[Number(i)])
}

function textHtml(tag: string, source: string, ctx: Ctx, render: (text: string, ctx: Ctx) => string = inline): string {
  const { text, spacing } = splitTail(source)
  return `<${tag}${spacingStyle({ ...ctx.spacing, ...spacing })}>${render(text, ctx)}</${tag}>`
}

function headingInline(text: string, ctx: Ctx): string {
  const trailing = text.match(/((?:\s*\[[ xX]\]\s*[^\s[]*)+)\s*$/)
  if (!trailing || trailing.index === 0) return inline(text, ctx)
  const title = text.slice(0, trailing.index)
  const marks = [...trailing[1].matchAll(/\[([ xX])\]\s*([^\s[]*)/g)]
    .map((m) => `<span class="mark">${inline(`[${m[1]}]`)}${inline(m[2], ctx)}</span>`)
    .join('')
  return `<span class="title">${inline(title.trim(), ctx)}</span><span class="marks">${marks}</span>`
}

function resolveSrc(src: string, images: ImageLookup): string | undefined {
  const trimmed = src.trim()
  if (/^(https?:|data:image\/)/i.test(trimmed)) return trimmed
  return images(trimmed)
}

function imageHtml(alt: string, src: string, images: ImageLookup, cls: string, style = ''): string {
  const url = resolveSrc(src, images)
  if (!url) return `<div class="${cls} missing"${style}>Image not found: ${escapeHtml(src)}</div>`
  return `<img class="${cls}" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"${style}>`
}

function splitRow(line: string): string[] {
  let body = line.trim()
  if (body.length > 1 && body.startsWith('|') && body.endsWith('|')) body = body.slice(1, -1)
  const links: string[] = []
  const masked = body.replace(CARD_LINK, (m) => `\u0001${links.push(m) - 1}\u0001`)
  return masked.split('|').map((c) => c.trim().replace(/\u0001(\d+)\u0001/g, (_, i: string) => links[Number(i)]))
}

function tableHtml(args: string, lines: string[], ctx: Ctx): string {
  const [title, ...extraHeaders] = splitRow(args)
  const rows: string[][] = []
  for (const line of lines) {
    if (!line.trim()) continue
    if (/^\s/.test(line) && rows.length) {
      const row = rows[rows.length - 1]
      row[row.length - 1] += `<br>${line.trim()}`
      continue
    }
    rows.push(splitRow(line))
  }
  for (const row of rows) while (row.length > 1 && !row[row.length - 1]) row.pop()
  const titleSpan = Math.max(1, ...rows.map((r) => r.length))
  const cols = titleSpan + extraHeaders.length
  const head = `<tr class="head"><th colspan="${titleSpan}">${inline(title ?? '', ctx)}</th>${extraHeaders.map((h) => `<th class="extra">${inline(h, ctx)}</th>`).join('')}</tr>`
  const body = rows
    .map((r) => {
      const cells = Array.from({ length: cols }, (_, i) => r[i] ?? '')
      const tds = cells.map((c, i) => {
        const cls = i >= titleSpan ? ' class="extra"' : i === 0 && cols > 1 ? ' class="first"' : ''
        return `<td${cls}>${c.split('<br>').map((part) => inline(part, ctx)).join('<br>')}</td>`
      })
      return `<tr>${tds.join('')}</tr>`
    })
    .join('')
  return `<table class="sb-table"${spacingStyle(ctx.spacing)}><tbody>${head}${body}</tbody></table>`
}

function choicesHtml(lines: string[], ctx: Ctx): string {
  const items = lines
    .map((l) => l.trim().replace(/^[-*]\s+/, ''))
    .filter(Boolean)
    .map((l) => {
      const m = l.match(/^(.*?)\s*->\s*([\w-]+)\s*$/)
      if (!m) return `<li><span class="text">${inline(l, ctx)}</span></li>`
      return `<li><span class="text">${inline(m[1], ctx)}</span><span class="dots"></span>${refHtml(m[2], ctx)}</li>`
    })
  return `<ul class="sb-choices"${spacingStyle(ctx.spacing)}>${items.join('')}</ul>`
}

function findClose(lines: string[], from: number): number {
  let depth = 1
  for (let i = from; i < lines.length; i++) {
    const open = lines[i].trim().match(DIRECTIVE_OPEN)
    if (open && BLOCK_DIRECTIVES.has(open[1].toLowerCase())) depth++
    else if (DIRECTIVE_CLOSE.test(lines[i].trim())) {
      depth--
      if (depth === 0) return i
    }
  }
  return lines.length
}

function directiveHtml(name: string, args: string, inner: string[], ctx: Ctx): string {
  const content = () => blocksHtml(inner, ctx)
  switch (name) {
    case 'columns': {
      const count = Math.min(4, Math.max(1, Number.parseInt(args, 10) || 2))
      const keep = args.split(/\s+/).some((t) => t.toLowerCase() === 'keep')
      return `<div class="sb-columns${keep ? ' keep' : ''}" style="column-count:${count}">${content()}</div>`
    }
    case 'box':
      return `<div class="sb-box"><div class="bar">${inline(args || 'During This Scenario', ctx)}</div><div class="inner">${content()}</div></div>`
    case 'setup':
      return `<div class="sb-band setup"><div class="bar">${inline(args || 'Setup', ctx)}</div><div class="inner">${content()}</div></div>`
    case 'reward':
      return `<div class="sb-band reward"><div class="bar">${inline(args || 'Reward', ctx)}</div><div class="inner">${content()}</div></div>`
    case 'spacing':
      return blocksHtml(inner, { ...ctx, spacing: { ...ctx.spacing, ...parseSpacing(args) } })
    case 'note':
      return `<div class="sb-note">${content()}</div>`
    case 'table':
      return tableHtml(args, inner, ctx)
    case 'choices':
      return choicesHtml(inner, ctx)
    case 'keywords':
      return ''
    case 'section':
    case 'entry': {
      const id = args.split(/\s+/)[0] ?? ''
      const n = ctx.sections.get(id)
      return `<div class="sb-section"${n === undefined ? '' : ` data-section="${n}"`}><div class="num">${n ?? '?'}</div>${content()}</div>`
    }
    default:
      return ''
  }
}

function singleDirectiveHtml(name: string, args: string, ctx: Ctx): string {
  if (name === 'gain') {
    const keyword = args.trim().replace(/^\{\{|\}\}$/g, '')
    return `<div class="sb-gain"><span class="label">Gain the keyword</span>${keywordHtml(keyword, ctx)}</div>`
  }
  if (name === 'space') {
    const mm = Number.parseFloat(args) || 4
    return `<div class="sb-space" style="height:${mm}mm"></div>`
  }
  const tokens = args.trim().split(/\s+/).filter(Boolean)
  const wide = tokens.some((t) => t.toLowerCase() === 'wide')
  const src = tokens.find((t) => t.toLowerCase() !== 'wide' && !/^\d+(\.\d+)?$/.test(t)) ?? ''
  const mm = Number.parseFloat(tokens.find((t) => /^\d+(\.\d+)?$/.test(t)) ?? '')
  const style = mm > 0 ? ` style="height:${mm}mm"` : ''
  return imageHtml('', src, ctx.images, wide ? 'sb-art wide' : 'sb-art', style)
}

export function isBlockStart(line: string): boolean {
  const t = line.trim()
  return (
    !t ||
    /^#{1,4}\s/.test(t) ||
    DIRECTIVE_OPEN.test(t) ||
    DIRECTIVE_CLOSE.test(t) ||
    COLUMN_BREAK.test(t) ||
    /^[-*]\s+/.test(t) ||
    /^!\[[^\]]*\]\([^)]*\)$/.test(t)
  )
}

function blocksHtml(lines: string[], ctx: Ctx): string {
  const out: string[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const t = line.trim()
    if (!t || /^#\s/.test(t) || DIRECTIVE_CLOSE.test(t)) {
      i++
      continue
    }
    if (COLUMN_BREAK.test(t)) {
      out.push('<div class="sb-column-break"></div>')
      i++
      continue
    }
    const heading = t.match(/^(#{2,4})\s+(.*)$/)
    if (heading) {
      const level = heading[1].length
      out.push(textHtml(`h${level}`, heading[2], ctx, level === 4 ? headingInline : inline))
      i++
      continue
    }
    const directive = t.match(DIRECTIVE_OPEN)
    if (directive) {
      const name = directive[1].toLowerCase()
      if (SINGLE_LINE_DIRECTIVES.has(name)) {
        out.push(singleDirectiveHtml(name, directive[2], ctx))
        i++
        continue
      }
      const close = findClose(lines, i + 1)
      out.push(directiveHtml(name, directive[2].trim(), lines.slice(i + 1, close), ctx))
      i = close + 1
      continue
    }
    const image = t.match(/^!\[([^\]]*)\]\(([^)]*)\)$/)
    if (image) {
      out.push(imageHtml(image[1], image[2], ctx.images, 'sb-image'))
      i++
      continue
    }
    if (/^[-*]\s+/.test(t)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(textHtml('li', lines[i].trim().replace(/^[-*]\s+/, ''), ctx))
        i++
      }
      out.push(`<ul>${items.join('')}</ul>`)
      continue
    }
    const para: string[] = [t]
    i++
    while (i < lines.length && !isBlockStart(lines[i])) {
      para.push(lines[i].trim())
      i++
    }
    const text = para.map((l, n) => (n < para.length - 1 && /\\$/.test(l) ? `${l.slice(0, -1).trimEnd()}<br>` : l)).join(' ')
    out.push(textHtml('p', text.replace(/<br> /g, '<br>'), ctx))
  }
  return out.join('')
}

export function numberSections(lines: string[]): { sections: Map<string, number>; warnings: string[] } {
  const ids: string[] = []
  const warnings: string[] = []
  for (const line of lines) {
    const m = line.trim().match(ENTRY_OPEN)
    if (!m) continue
    const id = m[2].trim().split(/\s+/)[0] ?? ''
    if (!SECTION_ID.test(id)) {
      warnings.push('Section without a name (use :::section name)')
      continue
    }
    if (ids.includes(id)) warnings.push(`Section "${id}" is defined twice`)
    else ids.push(id)
  }
  const sections = new Map<string, number>()
  const taken = new Set<number>()
  for (const id of ids) {
    if (/^\d+$/.test(id)) {
      sections.set(id, Number(id))
      taken.add(Number(id))
    }
  }
  let next = 1
  for (const id of ids) {
    if (sections.has(id)) continue
    while (taken.has(next)) next++
    sections.set(id, next)
    taken.add(next)
  }
  return { sections, warnings }
}

function coverArgs(args: string): { art: string; logo: string } {
  let art = ''
  let logo = ''
  for (const token of args.trim().split(/\s+/).filter(Boolean)) {
    if (token.toLowerCase().startsWith('logo=')) logo = token.slice(5)
    else if (!art) art = token
  }
  return { art, logo }
}

function coverImage(src: string, cls: string, ctx: Ctx): string {
  if (!src) return ''
  return imageHtml('', src, ctx.images, cls)
}

function coverHtml(kind: 'cover' | 'backcover', args: string, inner: string[], ctx: Ctx): string {
  const { art, logo } = coverArgs(args)
  const parts = [coverImage(art, 'sb-cover-art', ctx), coverImage(logo, 'sb-cover-logo', ctx)]
  if (kind === 'cover') {
    const text = inner.map((l) => l.trim()).filter(Boolean)
    const title = (text[0] ?? '').replace(/^#+\s*/, '')
    const subtitle = text.slice(1).map((l) => inline(l, ctx)).join('<br>')
    parts.push(`<div class="sb-cover-title"><div class="title">${inline(title, ctx)}</div>${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}</div>`)
  } else if (inner.some((l) => l.trim())) {
    parts.push(`<div class="sb-back-text">${blocksHtml(inner, ctx)}</div>`)
  }
  return `<div class="sb-cover">${parts.join('')}</div>`
}

function coverPage(pageLines: string[], startLine: number, ctx: Ctx): StoryPage | null {
  const at = pageLines.findIndex((l) => COVER_OPEN.test(l.trim()))
  if (at < 0) return null
  const m = pageLines[at].trim().match(COVER_OPEN)!
  const kind = m[1].toLowerCase() as 'cover' | 'backcover'
  const close = findClose(pageLines, at + 1)
  return { kind, header: '', html: coverHtml(kind, m[2], pageLines.slice(at + 1, close), ctx), startLine }
}

function splitPages(lines: string[], ctx: Ctx): StoryPage[] {
  const pages: StoryPage[] = []
  let header = ''
  let start = 0
  const flush = (end: number) => {
    const pageLines = lines.slice(start, end)
    const cover = coverPage(pageLines, start, ctx)
    if (cover) {
      pages.push(cover)
      return
    }
    for (const l of pageLines) {
      const h = l.trim().match(/^#\s+(.*)$/)
      if (h) header = h[1].trim()
    }
    pages.push({ kind: 'page', header, html: blocksHtml(pageLines, ctx), startLine: start })
  }
  for (let i = 0; i < lines.length; i++) {
    if (PAGE_BREAK.test(lines[i].trim())) {
      flush(i)
      start = i + 1
    }
  }
  flush(lines.length)
  return pages
}

function coverWarnings(pages: StoryPage[], warnings: string[]): StoryPage | undefined {
  const covers = pages.filter((p) => p.kind === 'cover')
  const backs = pages.filter((p) => p.kind === 'backcover')
  if (covers.length > 1) warnings.push('More than one cover; only the first page should have :::cover')
  else if (covers.length && pages[0] !== covers[0]) warnings.push('The cover is not the first page')
  if (backs.length > 1) warnings.push('More than one back cover; the last one is used')
  return backs[backs.length - 1]
}

function keywordWarnings(ctx: Ctx, warnings: string[], journalLinked: boolean) {
  for (const name of ctx.missingKeywords) warnings.push(journalLinked ? `No keyword "${name}" in the journal's :::keywords list` : `Keyword "${name}" needs a linked journal with a :::keywords list`)
}

function cardWarnings(ctx: Ctx, warnings: string[]): CardMention[] {
  const mentions = [...ctx.mentions.values()]
  for (const m of mentions) {
    if (m.status === 'ambiguous') warnings.push(`<<${m.name}>> matches ${m.matches.length} cards (${[...new Set(m.matches.map((c) => c.type))].join(', ')}); write <<${m.name}|type>> to pick one`)
  }
  return mentions
}

export function parseStorybookFull(
  markdown: string,
  images: ImageLookup = () => undefined,
  journal?: Map<string, number>,
  keywords?: string[],
  cards?: CardIndex,
): StoryParse {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const { sections, warnings } = numberSections(lines)
  const refs = new Map(journal ?? [])
  for (const [id, n] of sections) {
    if (refs.has(id)) warnings.push(`Section "${id}" has the same name as a journal entry; [[${id}]] points to the section here, not the journal`)
    refs.set(id, n)
  }
  const ctx: Ctx = { images, sections: refs, missingRefs: new Set(), keywords: keywords ? keywordMap(keywords) : undefined, missingKeywords: new Set(), cards, mentions: new Map() }
  const pages = splitPages(lines, ctx)
  for (const id of ctx.missingRefs) warnings.push(journal ? `No journal entry named "${id}"` : `No section named "${id}"`)
  keywordWarnings(ctx, warnings, !!keywords)
  const mentions = cardWarnings(ctx, warnings)
  const back = coverWarnings(pages, warnings)
  const ordered = back ? [...pages.filter((p) => p !== back && p.kind !== 'backcover'), back] : pages
  return { pages: ordered, sections, warnings, cards: mentions }
}

export function keywordSheetHtml(keywords: string[]): string {
  const items = keywords.map((k) => `<li data-keyword="${escapeHtml(keywordKey(k))}"><span class="box"></span><span class="sb-keyword">${escapeHtml(k)}</span></li>`).join('')
  return `<h2>Keywords</h2><p class="sb-keyword-help">Cross off a keyword when you gain it.</p><ul class="sb-keyword-sheet">${items}</ul>`
}

export interface JournalEntry {
  id: string
  number: number | undefined
  html: string
  startLine: number
  endLine: number
}

export interface JournalParse {
  front: StoryPage[]
  keywords: string[]
  keywordPage: StoryPage | undefined
  keywordLines: [number, number] | null
  cards: CardMention[]
  entries: JournalEntry[]
  back: StoryPage | undefined
  header: string
  warnings: string[]
}

export function parseJournalFull(markdown: string, images: ImageLookup, numbers: Record<string, number>, cards?: CardIndex): JournalParse {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const warnings: string[] = []
  const keywords = parseKeywords(lines.join('\n'))
  const ctx: Ctx = { images, sections: new Map(Object.entries(numbers)), missingRefs: new Set(), keywords: keywordMap(keywords), missingKeywords: new Set(), cards, mentions: new Map() }
  const rest = [...lines]
  let keywordLines: [number, number] | null = null
  const raw: { id: string; inner: string[]; startLine: number; endLine: number }[] = []
  const seen = new Set<string>()
  let depth = 0
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    const entry = depth === 0 ? t.match(ENTRY_OPEN) : null
    if (entry) {
      const close = findClose(lines, i + 1)
      const id = entry[2].trim().split(/\s+/)[0] ?? ''
      if (!SECTION_ID.test(id)) warnings.push('Entry without a name (use :::entry name)')
      else if (seen.has(id)) warnings.push(`Entry "${id}" is defined twice`)
      else {
        seen.add(id)
        raw.push({ id, inner: lines.slice(i + 1, close), startLine: i, endLine: close })
      }
      for (let j = i; j <= Math.min(close, lines.length - 1); j++) rest[j] = ''
      i = close
      continue
    }
    if (depth === 0 && KEYWORDS_OPEN.test(t)) {
      const close = findClose(lines, i + 1)
      if (!keywordLines) keywordLines = [i, close]
      for (let j = i; j <= Math.min(close, lines.length - 1); j++) rest[j] = ''
      i = close
      continue
    }
    const open = t.match(DIRECTIVE_OPEN)
    if (open && BLOCK_DIRECTIVES.has(open[1].toLowerCase())) depth++
    else if (DIRECTIVE_CLOSE.test(t) && depth > 0) depth--
  }
  const entries = raw
    .map((e) => {
      const number = numbers[e.id]
      const body = blocksHtml(e.inner, ctx)
      return { id: e.id, number, startLine: e.startLine, endLine: e.endLine, html: `<div class="sb-section"${number === undefined ? '' : ` data-section="${number}"`}><div class="num">${number ?? '?'}</div>${body}</div>` }
    })
    .sort((a, b) => (a.number ?? Infinity) - (b.number ?? Infinity))
  const pages = splitPages(rest, ctx)
  const header = [...pages].reverse().find((p) => p.kind === 'page' && p.header)?.header ?? ''
  const back = coverWarnings(pages, warnings)
  const front = pages.filter((p) => p.kind === 'cover' || (p.kind === 'page' && p.html.trim()))
  for (const id of ctx.missingRefs) warnings.push(`No entry named "${id}"`)
  keywordWarnings(ctx, warnings, true)
  const mentions = cardWarnings(ctx, warnings)
  const keywordPage: StoryPage | undefined = keywords.length
    ? { kind: 'page', header, html: keywordSheetHtml(keywords), startLine: keywordLines?.[0] ?? 0 }
    : undefined
  return { front, keywords, keywordPage, keywordLines, entries, back, header, warnings, cards: mentions }
}

export function parseStorybook(markdown: string, images: ImageLookup = () => undefined): StoryPage[] {
  return parseStorybookFull(markdown, images).pages
}

export function pageIndexForLine(pages: StoryPage[], line: number): number {
  let index = 0
  let best = -1
  for (let i = 0; i < pages.length; i++) {
    if (pages[i].startLine <= line && pages[i].startLine > best) {
      best = pages[i].startLine
      index = i
    }
  }
  return index
}

export type StoryLayout = 'single' | 'booklet'

export function pageMarkup(page: StoryPage, position: number, opts: { lowInk: boolean; layout: StoryLayout; pageSize?: string; colors?: StoryColors }): string {
  const classes = ['sb-page', opts.layout]
  if (opts.pageSize && opts.pageSize !== 'half-letter') classes.push(`size-${opts.pageSize}`)
  if (opts.layout === 'booklet') classes.push((position + 1) % 2 ? 'odd' : 'even')
  if (page.kind !== 'page') classes.push(page.kind)
  if (opts.lowInk) classes.push('low-ink')
  const vars = opts.lowInk ? '' : storyColorVars(opts.colors)
  const open = `<div class="${classes.join(' ')}"${vars ? ` style="${escapeHtml(vars)}"` : ''}>`
  if (page.kind !== 'page') return `${open}${page.html}</div>`
  return `${open}<div class="sb-head">${escapeHtml(page.header)}</div><div class="sb-body">${page.html}</div><div class="sb-foot">${position + 1}</div></div>`
}
