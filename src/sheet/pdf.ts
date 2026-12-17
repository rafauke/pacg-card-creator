import '@fontsource/roboto-condensed/400.css'
import '@fontsource/roboto-condensed/400-italic.css'
import '@fontsource/roboto-condensed/700.css'
import '@fontsource/roboto-condensed/700-italic.css'
import '@fontsource/oswald/500.css'
import { jsPDF } from 'jspdf'
import { MADE_WITH, stampCreator } from '../export/credit'
import type { OnProgress } from '../export/progress'
import sheetCss from './sheet.css?inline'
import { rasterizePage } from '../storybook/raster'
import { resolveImageSrc } from '../render/images'
import { imageLibrary } from '../io/imageLibrary'
import { PAPER_MM, type PaperSize } from '../types'
import type { CharacterGroup } from '../characterLink'
import type { FrameWords } from '../frameWords'
import { sheetMarkup, sheetPages } from './characterSheet'

const PDF_DPI = 300
const BASE_PT = 11
const MIN_PT = 6
const STEP_PT = 0.25
const STYLE_ID = 'character-sheet-css'
const FONTS = ['10pt "Roboto Condensed"', 'italic 10pt "Roboto Condensed"', 'bold 10pt "Roboto Condensed"', 'italic bold 10pt "Roboto Condensed"', '500 10pt Oswald']

export interface SheetPdfOptions {
  paper: PaperSize
  images: Record<string, string>
  footer: string
  words?: FrameWords
}

function ensureStyle() {
  const style = document.getElementById(STYLE_ID) ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: STYLE_ID }))
  style.textContent = sheetCss
}

function overflows(page: HTMLElement): boolean {
  if (page.scrollHeight > page.clientHeight + 1) return true
  return [...page.querySelectorAll<HTMLElement>('.cs-table, .cs-col, .cs-role')].some((el) => el.scrollWidth > el.clientWidth + 1)
}

function fitPage(html: string): string {
  ensureStyle()
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none'
  host.innerHTML = html
  document.body.append(host)
  const page = host.firstElementChild as HTMLElement
  let size = BASE_PT
  while (size > MIN_PT && overflows(page)) {
    size -= STEP_PT
    page.style.fontSize = `${size}pt`
  }
  const out = page.outerHTML
  host.remove()
  return out
}

export async function characterSheetHtml(groups: CharacterGroup[], opts: SheetPdfOptions): Promise<string[]> {
  await Promise.all(FONTS.map((f) => document.fonts.load(f).catch(() => [])))
  const { w, h } = PAPER_MM[opts.paper]
  const pages: string[] = []
  for (const group of groups) {
    const art = await imageLibrary.dataUrl(resolveImageSrc((group.front ?? group.altFront)?.image ?? '', opts.images))
    pages.push(...sheetPages(group).map((page) => fitPage(sheetMarkup(page, { widthMm: w, heightMm: h, art, footer: opts.footer, words: opts.words, credit: MADE_WITH }))))
  }
  return pages
}

export async function characterSheetsPdf(groups: CharacterGroup[], opts: SheetPdfOptions, onProgress?: OnProgress): Promise<Blob> {
  const { w, h } = PAPER_MM[opts.paper]
  const pdf = new jsPDF({ unit: 'mm', format: [w, h], orientation: 'portrait', compress: true })
  stampCreator(pdf, 'Character sheets')
  const pxPerMm = 96 / 25.4
  const pages = await characterSheetHtml(groups, opts)
  for (let i = 0; i < pages.length; i++) {
    if (i > 0) pdf.addPage([w, h], 'portrait')
    const canvas = await rasterizePage(pages[i], w * pxPerMm, h * pxPerMm, PDF_DPI / 96, sheetCss)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, w, h, undefined, 'FAST')
    await onProgress?.(i + 1, pages.length)
  }
  return pdf.output('blob')
}
