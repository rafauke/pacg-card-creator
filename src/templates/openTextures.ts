import { loadImage } from '../render/images'

export type Tint = [top: string, bottom: string]

const STRENGTH = { acanthus: 0.5, deco: 0.5, flourish: 0.4, grunge: 0.35, paper: 0.32 }
const DARKEST = 0.62
const LIGHTEST = 0.5

export type TextureName = keyof typeof STRENGTH

const channelsOf = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))

export function shadeChannel(base: number, gray: number, strength: number): number {
  const shade = (gray / 127.5 - 1) * strength
  return shade < 0 ? base * (1 + shade * DARKEST) : base + (255 - base) * shade * LIGHTEST
}

export async function tintedTexture(name: TextureName, [top, bottom]: Tint, landscape = false): Promise<HTMLCanvasElement | null> {
  const image = await loadImage(`${import.meta.env.BASE_URL}templates/open2e/${name}.webp`)
  if (!image) return null
  const canvas = document.createElement('canvas')
  const { width, height } = image
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height)
  const from = channelsOf(top)
  const to = channelsOf(bottom)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4
      const along = landscape ? x / width : y / height
      const gray = pixels.data[at]
      for (let c = 0; c < 3; c++) pixels.data[at + c] = shadeChannel(from[c] + (to[c] - from[c]) * along, gray, STRENGTH[name])
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}
