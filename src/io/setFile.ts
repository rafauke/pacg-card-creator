import JSZip from 'jszip'
import type { Project } from '../types'
import { parseProjectJson, stampVersion, type ParsedProject } from './project'
import { EXT_FOR_MIME, mimeOfDataUrl } from './images'
import { isImageRef, type ReadImage } from './imageStore'
import { addJournalToZip, journalFromZip, type Storybook } from '../storybook/file'

export const SET_JSON = 'set.json'
export const MIME_FOR_EXT: Record<string, string> = Object.fromEntries(
  Object.entries(EXT_FOR_MIME).map(([mime, ext]) => [ext, mime]),
)
MIME_FOR_EXT.jpeg = 'image/jpeg'

export function imagePath(name: string, mime: string, taken: Set<string>): string {
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w.-]+/g, '_') || 'image'
  const ext = EXT_FOR_MIME[mime] ?? 'bin'
  let path = `images/${base}.${ext}`
  for (let n = 2; taken.has(path.toLowerCase()); n++) path = `images/${base}-${n}.${ext}`
  taken.add(path.toLowerCase())
  return path
}

export async function addImagesToZip(zip: JSZip, images: Record<string, string>, readImage: ReadImage) {
  const imageFiles: Record<string, string> = {}
  const linked: Record<string, string> = {}
  const taken = new Set<string>()
  for (const [name, src] of Object.entries(images)) {
    if (isImageRef(src)) {
      const image = await readImage(src)
      if (!image) continue
      const path = imagePath(name, image.type, taken)
      zip.file(path, image.bytes, { compression: 'STORE' })
      imageFiles[name] = path
      continue
    }
    if (!src.startsWith('data:')) {
      linked[name] = src
      continue
    }
    const path = imagePath(name, mimeOfDataUrl(src), taken)
    zip.file(path, src.slice(src.indexOf(',') + 1), { base64: true, compression: 'STORE' })
    imageFiles[name] = path
  }
  return { linked, imageFiles }
}

export async function setToZip(project: Project, journal: Storybook | null = null, readImage: ReadImage = async () => null): Promise<Uint8Array> {
  const zip = new JSZip()
  if (journal) await addJournalToZip(zip, journal, new Date(), readImage)
  const { linked, imageFiles } = await addImagesToZip(zip, project.images, readImage)
  const json = { ...stampVersion(project), images: linked, imageFiles }
  zip.file(SET_JSON, JSON.stringify(json, null, 2), { compression: 'DEFLATE' })
  return zip.generateAsync({ type: 'uint8array' })
}

export async function rawToZip(jsonName: string, raw: unknown, readImage: ReadImage): Promise<Uint8Array> {
  const zip = new JSZip()
  let json = raw
  const images = (raw as { images?: unknown } | null)?.images
  if (images && typeof images === 'object') {
    const readable = Object.fromEntries(Object.entries(images).filter((e): e is [string, string] => typeof e[1] === 'string'))
    const { imageFiles } = await addImagesToZip(zip, readable, readImage)
    json = { ...(raw as object), images: Object.fromEntries(Object.entries(images).filter(([name]) => !(name in imageFiles))), imageFiles }
  }
  zip.file(jsonName, JSON.stringify(json, null, 2), { compression: 'DEFLATE' })
  return zip.generateAsync({ type: 'uint8array' })
}

export async function setFromZip(data: ArrayBuffer | Uint8Array | Blob): Promise<ParsedProject & { journal?: Storybook }> {
  const zip = await JSZip.loadAsync(data)
  const entry = zip.file(SET_JSON)
  if (!entry) throw new Error(`no ${SET_JSON} in the zip`)
  const text = await entry.async('string')
  const parsed = parseProjectJson(text)
  const raw = JSON.parse(text) as { imageFiles?: Record<string, string> }
  for (const [name, path] of Object.entries(raw.imageFiles ?? {})) {
    const file = zip.file(path)
    if (!file) continue
    const ext = path.split('.').pop()?.toLowerCase() ?? ''
    const mime = MIME_FOR_EXT[ext] ?? 'application/octet-stream'
    parsed.images[name] = `data:${mime};base64,${await file.async('base64')}`
  }
  const journal = await journalFromZip(zip, `${parsed.name ?? 'Set'} journal`)
  return journal ? { ...parsed, journal } : parsed
}

export function isZip(file: File): boolean {
  return /\.zip$/i.test(file.name) || file.type === 'application/zip' || file.type === 'application/x-zip-compressed'
}
