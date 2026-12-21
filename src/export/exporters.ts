import { jsPDF } from 'jspdf'
import { drawMadeWith, stampCreator } from './credit'
import JSZip from 'jszip'
import type { Card, Settings } from '../types'
import { drawWithBleed, loadImage, resolveImageSrc } from '../render/images'
import { renderToCanvas } from '../render/renderToCanvas'
import { templateFor } from '../templates'
import { cellOrigin, gridLayout, innerCorners, trimLines } from './grid'
import { slug } from '../io/download'
import type { OnProgress } from './progress'
import { DEFAULT_BACK, hasBacks, mirroredColumn, sheetItems, singleCardItems, turnsBackOver, type CardBack, type PrintOptions } from './duplex'

function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas export failed'))), type, quality),
  )
}

const pxPerMm = (dpi: number) => dpi / 25.4

export async function cardPng(card: Card, settings: Settings, images: Record<string, string>, withBleed: boolean) {
  const { canvas } = await renderToCanvas(card, settings, images, pxPerMm(settings.dpi), withBleed ? settings.bleedMm : 0)
  return canvasToBlob(canvas)
}

export async function cardsPngZip(
  cards: Card[],
  settings: Settings,
  images: Record<string, string>,
  withBleed: boolean,
  onProgress?: OnProgress,
) {
  const zip = new JSZip()
  const used = new Map<string, number>()
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i]
    const base = `${String(i + 1).padStart(3, '0')}-${slug(c.name)}`
    const n = (used.get(base) ?? 0) + 1
    used.set(base, n)
    zip.file(`${base}${n > 1 ? `-${n}` : ''}.png`, await cardPng(c, settings, images, withBleed))
    await onProgress?.(i + 1, cards.length)
  }
  return zip.generateAsync({ type: 'blob' })
}

const CARD_JPEG_QUALITY = 0.9

function jpegDataUrl(canvas: HTMLCanvasElement) {
  return canvas.toDataURL('image/jpeg', CARD_JPEG_QUALITY)
}

function turnedHalfway(canvas: HTMLCanvasElement) {
  const turned = document.createElement('canvas')
  turned.width = canvas.width
  turned.height = canvas.height
  const ctx = turned.getContext('2d')!
  ctx.setTransform(-1, 0, 0, -1, canvas.width, canvas.height)
  ctx.drawImage(canvas, 0, 0)
  return turned
}

function cardImages(settings: Settings, images: Record<string, string>, dpi: number, bleed: number, w: number, h: number) {
  const cache = new Map<string, string>()
  let defaultBack: Promise<string | null> | null = null
  const edition = templateFor(settings.template).edition
  const render = async (card: Card, turned: boolean) => {
    const alias = turned ? `${card.id}-turned` : card.id
    let data = cache.get(alias)
    if (!data) {
      const { canvas } = await renderToCanvas(card, settings, images, dpi, bleed)
      data = jpegDataUrl(turned ? turnedHalfway(canvas) : canvas)
      cache.set(alias, data)
    }
    return { data, alias }
  }
  const front = (card: Card) => render(card, false)
  const back = async (side: CardBack) => {
    if (side === null) return null
    if (side !== DEFAULT_BACK) return render(side, turnsBackOver(side, edition))
    defaultBack ??= cardBackData(settings, images, w, h, bleed, dpi)
    const data = await defaultBack
    return data ? { data, alias: 'card-back' } : null
  }
  return { front, back }
}

export async function cardsPdf(
  cards: Card[],
  settings: Settings,
  images: Record<string, string>,
  opts: PrintOptions & { withBleed: boolean },
  onProgress?: OnProgress,
) {
  const items = singleCardItems(cards, settings.cardBacks, opts)
  const bleed = opts.withBleed ? settings.bleedMm : 0
  const w = settings.cardWidthMm + bleed * 2
  const h = settings.cardHeightMm + bleed * 2
  const pdf = new jsPDF({ unit: 'mm', format: [w, h], orientation: 'portrait', compress: true })
  stampCreator(pdf, 'Cards')
  const art = cardImages(settings, images, pxPerMm(settings.dpi), bleed, w, h)
  for (let i = 0; i < items.length; i++) {
    if (i > 0) pdf.addPage([w, h], 'portrait')
    const front = await art.front(items[i].front)
    pdf.addImage(front.data, 'JPEG', 0, 0, w, h, front.alias, 'FAST')
    if (items[i].back) {
      pdf.addPage([w, h], 'portrait')
      const back = await art.back(items[i].back)
      if (back) pdf.addImage(back.data, 'JPEG', 0, 0, w, h, back.alias, 'FAST')
    }
    await onProgress?.(i + 1, items.length)
  }
  return pdf.output('blob')
}

function drawCutMarks(pdf: jsPDF, g: ReturnType<typeof gridLayout>) {
  const { xs, ys } = trimLines(g)
  const left = g.originX
  const top = g.originY
  const right = g.originX + g.cols * g.cellW + (g.cols - 1) * g.gap
  const bottom = g.originY + g.rows * g.cellH + (g.rows - 1) * g.gap
  const off = 1
  const len = Math.min(5, left - off - 0.5, top - off - 0.5)
  if (len < 1) return
  pdf.setDrawColor(0)
  pdf.setLineWidth(0.15)
  for (const x of xs) {
    pdf.line(x, top - off - len, x, top - off)
    pdf.line(x, bottom + off, x, bottom + off + len)
  }
  for (const y of ys) {
    pdf.line(left - off - len, y, left - off, y)
    pdf.line(right + off, y, right + off + len, y)
  }
  const arm = 1.25
  pdf.setDrawColor(140)
  for (const { x, y } of innerCorners(g)) {
    pdf.line(x - arm, y, x + arm, y)
    pdf.line(x, y - arm, x, y + arm)
  }
}

async function cardBackData(settings: Settings, images: Record<string, string>, cellW: number, cellH: number, bleed: number, dpi: number) {
  const custom = settings.backImage ? await loadImage(resolveImageSrc(settings.backImage, images)) : null
  const back = custom ?? (await loadImage(templateFor(settings.template).cardBackUrl))
  if (!back) return null
  const c = document.createElement('canvas')
  c.width = Math.round(cellW * dpi)
  c.height = Math.round(cellH * dpi)
  const ctx = c.getContext('2d')!
  if (custom) {
    const scale = Math.max(c.width / back.naturalWidth, c.height / back.naturalHeight)
    const dw = back.naturalWidth * scale
    const dh = back.naturalHeight * scale
    ctx.drawImage(back, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh)
  } else {
    const bp = bleed * dpi
    drawWithBleed(ctx, back, bp, c.width - bp * 2, c.height - bp * 2)
  }
  return jpegDataUrl(c)
}

export async function gridPdf(
  cards: Card[],
  settings: Settings,
  images: Record<string, string>,
  opts: PrintOptions,
  onProgress?: OnProgress,
) {
  const g = gridLayout(settings)
  const items = sheetItems(cards, settings.cardBacks, opts)
  const perPage = g.cols * g.rows
  const orientation = g.pageW > g.pageH ? 'landscape' : 'portrait'
  const pdf = new jsPDF({ unit: 'mm', format: [g.pageW, g.pageH], orientation, compress: true })
  stampCreator(pdf, 'Card sheets')
  const art = cardImages(settings, images, pxPerMm(settings.dpi), g.bleed, g.cellW, g.cellH)
  const pages = Math.max(1, Math.ceil(items.length / perPage))
  let done = 0
  for (let p = 0; p < pages; p++) {
    if (p > 0) pdf.addPage([g.pageW, g.pageH], orientation)
    const slice = items.slice(p * perPage, (p + 1) * perPage)
    for (let i = 0; i < slice.length; i++) {
      const front = await art.front(slice[i].front)
      const { x, y } = cellOrigin(g, i % g.cols, Math.floor(i / g.cols))
      pdf.addImage(front.data, 'JPEG', x, y, g.cellW, g.cellH, front.alias, 'FAST')
      await onProgress?.(++done, items.length)
    }
    if (settings.cutMarks) drawCutMarks(pdf, g)
    drawMadeWith(pdf, g.pageW, g.pageH, g.originY)
    if (hasBacks(slice)) {
      pdf.addPage([g.pageW, g.pageH], orientation)
      for (let i = 0; i < slice.length; i++) {
        const back = await art.back(slice[i].back)
        if (!back) continue
        const { x, y } = cellOrigin(g, mirroredColumn(i % g.cols, g.cols), Math.floor(i / g.cols))
        pdf.addImage(back.data, 'JPEG', x, y, g.cellW, g.cellH, back.alias, 'FAST')
      }
      if (settings.cutMarks) drawCutMarks(pdf, g)
    }
  }
  return pdf.output('blob')
}
