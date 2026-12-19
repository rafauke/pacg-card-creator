import type { Card } from '../types'
import { imageLibrary } from '../io/imageLibrary'
import { isImageRef } from '../io/imageStore'

export type FrameImage = HTMLImageElement | HTMLCanvasElement

const MAX_CACHED_ART = 30

const cache = new Map<string, Promise<HTMLImageElement | null>>()
const artCache = new Map<string, Promise<HTMLImageElement | null>>()

export function resolveImageSrc(ref: string, library: Record<string, string>): string {
  if (!ref) return ''
  if (library[ref]) return library[ref]
  const base = ref.split(/[\\/]/).pop() ?? ref
  if (library[base]) return library[base]
  if (/^(data:|blob:|https?:|\/)/.test(ref)) return ref
  return ''
}

function fetchImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function fetchStoredArt(ref: string): Promise<HTMLImageElement | null> {
  const stored = await imageLibrary.read(ref).catch(() => null)
  if (!stored) return null
  const url = URL.createObjectURL(new Blob([stored.bytes], { type: stored.type }))
  try {
    return await fetchImage(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadStoredArt(ref: string): Promise<HTMLImageElement | null> {
  const art = artCache.get(ref) ?? fetchStoredArt(ref)
  artCache.delete(ref)
  artCache.set(ref, art)
  if (artCache.size > MAX_CACHED_ART) artCache.delete(artCache.keys().next().value!)
  return art
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  if (isImageRef(src)) return loadStoredArt(src)
  let p = cache.get(src)
  if (!p) {
    p = fetchImage(src)
    cache.set(src, p)
  }
  return p
}

export function drawContained(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

export interface IconAdjust {
  setIconScale: number
  setIconX: number
  setIconY: number
  setIconRotation: number
}

export function drawAdjustedIcon(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, adjust: IconAdjust) {
  const fit = Math.min(w / img.naturalWidth, h / img.naturalHeight) * (adjust.setIconScale > 0 ? adjust.setIconScale : 100) / 100
  const dw = img.naturalWidth * fit
  const dh = img.naturalHeight * fit
  ctx.save()
  ctx.translate(x + w / 2 + (w * (adjust.setIconX || 0)) / 100, y + h / 2 + (h * (adjust.setIconY || 0)) / 100)
  ctx.rotate(((adjust.setIconRotation || 0) * Math.PI) / 180)
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh)
  ctx.restore()
}

export function placeArt(card: Card, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const fit = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const scale = fit * (card.imageScale > 0 ? card.imageScale : 100) / 100
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  return { x: x + (w - dw) / 2 + (w * card.imageX) / 100, y: y + (h - dh) / 2 + (h * card.imageY) / 100, w: dw, h: dh }
}

export interface ArtWindow {
  x: number
  y: number
  w: number
  h: number
  toLocal: DOMMatrix
}

const artWindows = new WeakMap<HTMLCanvasElement, ArtWindow>()

export function artWindowOf(canvas: HTMLCanvasElement): ArtWindow | null {
  return artWindows.get(canvas) ?? null
}

export function forgetArtWindow(canvas: HTMLCanvasElement) {
  artWindows.delete(canvas)
}

export function artPoint(window: ArtWindow, x: number, y: number) {
  const p = window.toLocal.transformPoint(new DOMPoint(x, y))
  return { x: p.x, y: p.y, inside: p.x >= window.x && p.x <= window.x + window.w && p.y >= window.y && p.y <= window.y + window.h }
}

function rememberArtWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  artWindows.set(ctx.canvas as HTMLCanvasElement, { x, y, w, h, toLocal: ctx.getTransform().inverse() })
}

export function drawArt(ctx: CanvasRenderingContext2D, card: Card, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  rememberArtWindow(ctx, x, y, w, h)
  const p = placeArt(card, img, x, y, w, h)
  const degrees = card.imageRotation || 0
  if (!degrees && !card.imageMirror) {
    ctx.drawImage(img, p.x, p.y, p.w, p.h)
    return
  }
  ctx.save()
  ctx.translate(p.x + p.w / 2, p.y + p.h / 2)
  ctx.rotate((degrees * Math.PI) / 180)
  if (card.imageMirror) ctx.scale(-1, 1)
  ctx.drawImage(img, -p.w / 2, -p.h / 2, p.w, p.h)
  ctx.restore()
}

export function drawWithBleed(ctx: CanvasRenderingContext2D, img: FrameImage, bp: number, trimW: number, trimH: number) {
  const iw = img.width
  const ih = img.height
  ctx.save()
  if (bp > 0) {
    const e = 2
    const i = Math.max(2, Math.round(iw * 0.004))
    const r = iw - i - e
    const btm = ih - i - e
    const cw = ctx.canvas.width
    const ch = ctx.canvas.height
    const left = Math.ceil(bp) + 1
    const top = Math.ceil(bp) + 1
    const right = Math.floor(bp + trimW) - 1
    const bottom = Math.floor(bp + trimH) - 1
    ctx.drawImage(img, i, 0, e, ih, 0, top, left, bottom - top)
    ctx.drawImage(img, r, 0, e, ih, right, top, cw - right, bottom - top)
    ctx.drawImage(img, 0, i, iw, e, left, 0, right - left, top)
    ctx.drawImage(img, 0, btm, iw, e, left, bottom, right - left, ch - bottom)
    ctx.drawImage(img, i, i, e, e, 0, 0, left + 1, top + 1)
    ctx.drawImage(img, r, i, e, e, right - 1, 0, cw - right + 1, top + 1)
    ctx.drawImage(img, i, btm, e, e, 0, bottom - 1, left + 1, ch - bottom + 1)
    ctx.drawImage(img, r, btm, e, e, right - 1, bottom - 1, cw - right + 1, ch - bottom + 1)
  }
  ctx.drawImage(img, 0, 0, iw - 1, ih - 1, bp, bp, trimW, trimH)
  ctx.restore()
}
