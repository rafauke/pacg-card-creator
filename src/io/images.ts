export const KEEP_ORIGINAL_MAX_BYTES = 600_000
const QUALITY = 0.9

export const EXT_FOR_MIME: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
}

export interface ImageStats {
  w: number
  h: number
  bytes: number
}

export interface PreparedImage {
  dataUrl: string
  changed: boolean
  from: ImageStats
  to: ImageStats
}

export function fitWithin(w: number, h: number, maxPx: number): { w: number; h: number } {
  const s = Math.min(1, maxPx / Math.max(w, h))
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) }
}

export function mimeOfDataUrl(url: string): string {
  return url.match(/^data:([^;,]+)/)?.[1]?.toLowerCase() ?? ''
}

export function dataUrlBytes(url: string): number {
  const b64 = url.slice(url.indexOf(',') + 1)
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0
  return Math.floor((b64.length * 3) / 4) - padding
}

export function formatBytes(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} MB`
  return `${Math.max(1, Math.round(n / 1000))} KB`
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('not a readable image'))
    img.src = src
  })
}

function hasTransparency(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  const data = ctx.getImageData(0, 0, w, h).data
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true
  return false
}

export async function prepareImage(src: string, maxPx: number): Promise<PreparedImage> {
  const mime = mimeOfDataUrl(src)
  const bytes = dataUrlBytes(src)
  if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/gif') {
    return { dataUrl: src, changed: false, from: { w: 0, h: 0, bytes }, to: { w: 0, h: 0, bytes } }
  }
  const img = await loadImage(src)
  const from = { w: img.naturalWidth, h: img.naturalHeight, bytes }
  const size = fitWithin(from.w, from.h, maxPx)
  const unchanged = { dataUrl: src, changed: false, from, to: from }
  if (size.w === from.w && size.h === from.h && bytes <= KEEP_ORIGINAL_MAX_BYTES) return unchanged
  const canvas = document.createElement('canvas')
  canvas.width = size.w
  canvas.height = size.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, size.w, size.h)
  let out = canvas.toDataURL('image/webp', QUALITY)
  if (!out.startsWith('data:image/webp')) {
    out = hasTransparency(ctx, size.w, size.h) ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', QUALITY)
  }
  const outBytes = dataUrlBytes(out)
  if (outBytes >= bytes && size.w === from.w) return unchanged
  return { dataUrl: out, changed: true, from, to: { ...size, bytes: outBytes } }
}

export function describeResize(name: string, p: PreparedImage): string {
  const dims = (s: ImageStats) => `${s.w}x${s.h}`
  return `${name}: ${dims(p.from)} -> ${dims(p.to)}, ${formatBytes(p.from.bytes)} -> ${formatBytes(p.to.bytes)}`
}

export async function prepareImages(
  images: Record<string, string>,
  maxPx: number,
): Promise<{ images: Record<string, string>; resized: string[]; failed: string[] }> {
  const out: Record<string, string> = {}
  const resized: string[] = []
  const failed: string[] = []
  for (const [name, src] of Object.entries(images)) {
    if (!src.startsWith('data:')) {
      out[name] = src
      continue
    }
    try {
      const p = await prepareImage(src, maxPx)
      out[name] = p.dataUrl
      if (p.changed) resized.push(describeResize(name, p))
    } catch {
      out[name] = src
      failed.push(name)
    }
  }
  return { images: out, resized, failed }
}

export function resizeSummary(resized: string[], failed: string[]): string {
  const parts: string[] = []
  if (resized.length === 1) parts.push(`resized ${resized[0]}`)
  else if (resized.length) parts.push(`resized ${resized.length} images (${resized[0]}; ...)`)
  if (failed.length) parts.push(`could not read ${failed.join(', ')}`)
  return parts.join('; ')
}
