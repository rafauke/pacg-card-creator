import { pageMarkup, parseJournalFull, type ImageLookup, type JournalParse, type StoryLayout, type StoryPage } from './markdown'
import { paginate } from './journal'
import { DEFAULT_JOURNAL_COLUMNS, type JournalColumns } from './file'
import type { CardIndex } from './cardLinks'
import type { StoryColors } from './colors'

export interface PageOpts {
  lowInk: boolean
  layout: StoryLayout
  pageSize: string
  colors?: StoryColors
}

export interface JournalLayout {
  pages: StoryPage[]
  parse: JournalParse
  entryPage: Map<string, number>
}

const entriesHtml = (entries: JournalParse['entries'], columns: JournalColumns) => `<div class="sb-entries cols-${columns}">${entries.map((e) => e.html).join('')}</div>`

const INLINE_IMAGE = 'img.sb-image'
const imageSizes = new Map<string, { w: number; h: number }>()

async function loadImageSizes(entries: JournalParse['entries']) {
  const holder = document.createElement('template')
  holder.innerHTML = entries.map((e) => e.html).join('')
  const missing = new Set([...holder.content.querySelectorAll<HTMLImageElement>(INLINE_IMAGE)].map((img) => img.src).filter((src) => /^(blob|data):/.test(src) && !imageSizes.has(src)))
  await Promise.all(
    [...missing].map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = () => {
            imageSizes.set(src, { w: img.naturalWidth, h: img.naturalHeight })
            resolve()
          }
          img.onerror = () => resolve()
          img.src = src
        }),
    ),
  )
}

function applyImageSizes(root: HTMLElement) {
  for (const img of root.querySelectorAll<HTMLImageElement>(INLINE_IMAGE)) {
    const size = imageSizes.get(img.src)
    if (!size) continue
    img.style.width = `${size.w}px`
    img.style.height = 'auto'
    img.style.aspectRatio = `${size.w} / ${size.h}`
  }
}

function measureHost(opts: PageOpts, header: string) {
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none'
  host.innerHTML = pageMarkup({ kind: 'page', header, html: '', startLine: 0 }, 1, opts)
  document.body.appendChild(host)
  return { host, body: host.querySelector<HTMLElement>('.sb-body')! }
}

export async function layoutJournal(
  markdown: string,
  images: ImageLookup,
  numbers: Record<string, number>,
  opts: PageOpts,
  fallbackHeader: string,
  columns: JournalColumns = DEFAULT_JOURNAL_COLUMNS,
  cards?: CardIndex,
): Promise<JournalLayout> {
  const parse = parseJournalFull(markdown, images, numbers, cards)
  const header = parse.header || fallbackHeader
  await loadImageSizes(parse.entries)
  const { host, body } = measureHost(opts, header)
  let groups: JournalParse['entries'][]
  try {
    body.innerHTML = entriesHtml(parse.entries, columns)
    await document.fonts.ready
    groups = paginate(parse.entries, (page) => {
      body.innerHTML = entriesHtml(page, columns)
      applyImageSizes(body)
      const box = body.firstElementChild as HTMLElement
      return body.scrollHeight <= body.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1
    })
  } finally {
    host.remove()
  }
  const pages: StoryPage[] = [...parse.front]
  const entryPage = new Map<string, number>()
  for (const group of groups) {
    for (const e of group) entryPage.set(e.id, pages.length)
    pages.push({ kind: 'page', header, html: entriesHtml(group, columns), startLine: Math.min(...group.map((e) => e.startLine)) })
  }
  if (parse.keywordPage) pages.push(parse.keywordPage)
  if (parse.back) pages.push(parse.back)
  return { pages, parse, entryPage }
}

export function journalPageForLine(layout: JournalLayout, line: number, pageForLine: (pages: StoryPage[], line: number) => number): number {
  const entry = layout.parse.entries.find((e) => line >= e.startLine && line <= e.endLine)
  if (entry) return layout.entryPage.get(entry.id) ?? 0
  const back = layout.parse.back
  if (back && line >= back.startLine) return layout.pages.length - 1
  const block = layout.parse.keywordLines
  if (block && layout.parse.keywordPage && line >= block[0] && line <= block[1]) return layout.pages.indexOf(layout.parse.keywordPage)
  return layout.parse.front.length ? pageForLine(layout.parse.front, line) : 0
}
