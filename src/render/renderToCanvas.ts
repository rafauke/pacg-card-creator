import type { Card, Settings } from '../types'
import { LABEL_FONT, fontsReady } from './fonts'
import { artWindowOf, forgetArtWindow, loadImage, resolveImageSrc, type ArtWindow } from './images'
import { templateFor } from '../templates'
import type { MissingPart } from '../templates/template'
import { setMark } from '../cards'
import { getTypeDef } from '../cardTypes'

export interface RenderResult {
  canvas: HTMLCanvasElement
  overflow: boolean
  missing: MissingPart | null
  artWindow: ArtWindow | null
}

function canvasSizePx(settings: Settings, pxPerMm: number, bleedMm: number) {
  return {
    width: Math.round((settings.cardWidthMm + bleedMm * 2) * pxPerMm),
    height: Math.round((settings.cardHeightMm + bleedMm * 2) * pxPerMm),
  }
}

export async function renderToCanvas(
  card: Card,
  settings: Settings,
  images: Record<string, string>,
  pxPerMm: number,
  bleedMm: number,
  canvas: HTMLCanvasElement = document.createElement('canvas'),
): Promise<RenderResult> {
  await fontsReady()
  const mark = setMark(card, settings)
  card = { ...card, set: mark.name, setIcon: mark.icon }
  const [art, setIcon, setLogo] = await Promise.all([card.image, mark.icon, mark.logo].map((src) => loadImage(resolveImageSrc(src, images))))
  const size = canvasSizePx(settings, pxPerMm, bleedMm)
  if (canvas.width !== size.width) canvas.width = size.width
  if (canvas.height !== size.height) canvas.height = size.height
  const ctx = canvas.getContext('2d')!
  forgetArtWindow(canvas)

  const { overflow, missing } = await templateFor(settings.template).draw({ ctx, card, settings, pxPerMm, bleedMm, art, setIcon, setLogo })
  if (missing) drawPlaceholder(ctx, card.name, missing, !!getTypeDef(card.type).custom)
  return { canvas, overflow, missing, artWindow: missing ? null : artWindowOf(canvas) }
}

function drawPlaceholder(ctx: CanvasRenderingContext2D, name: string, missing: MissingPart, custom: boolean) {
  const { width, height } = ctx.canvas
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#555555'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `500 ${Math.round(width / 14)}px "${LABEL_FONT}"`
  ctx.fillText(name.toUpperCase(), width / 2, height / 2 - width / 12, width * 0.9)
  ctx.font = `400 ${Math.round(width / 20)}px "${LABEL_FONT}"`
  ctx.fillText(custom ? 'Your own types need Open 2e' : missing === 'type' ? 'No frame for this type' : 'Template frames missing', width / 2, height / 2 + width / 12, width * 0.9)
}
