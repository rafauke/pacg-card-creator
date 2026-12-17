import JSZip from 'jszip'
import type { StoryLayout } from './markdown'
import { STORY_PAGE_SIZES, type StoryPageSize } from './pageSize'
import { addImagesToZip, MIME_FOR_EXT } from '../io/setFile'
import type { ReadImage } from '../io/imageStore'
import { refuseNewerVersion } from '../io/formatVersion'
import { normalizeColors, type StoryColors } from './colors'

export const STORYBOOK_FORMAT = 'pacg2e-storybook'
export const STORYBOOK_VERSION = 2
export const STORYBOOK_JSON = 'storybook.json'
export const STORYBOOK_MD = 'storybook.md'
export const JOURNAL_FOLDER = 'journal'

export interface StorybookSettings {
  layout: StoryLayout
  pageSize: StoryPageSize
  columns?: JournalColumns
  colors?: StoryColors
}

export type JournalColumns = 1 | 2 | 3
export const DEFAULT_JOURNAL_COLUMNS: JournalColumns = 2

export interface Storybook {
  name: string
  markdown: string
  images: Record<string, string>
  settings: StorybookSettings
  journalId?: string
  cardSetId?: string
  numbers?: Record<string, number>
  locked?: boolean
}

export const DEFAULT_STORYBOOK_SETTINGS: StorybookSettings = { layout: 'single', pageSize: 'half-letter' }

function normalizeSettings(raw: unknown): StorybookSettings {
  const s = (raw ?? {}) as Partial<StorybookSettings>
  const colors = normalizeColors(s.colors)
  return {
    layout: s.layout === 'booklet' ? 'booklet' : 'single',
    pageSize: s.pageSize && s.pageSize in STORY_PAGE_SIZES ? s.pageSize : DEFAULT_STORYBOOK_SETTINGS.pageSize,
    ...(s.columns === 1 || s.columns === 3 ? { columns: s.columns } : {}),
    ...(colors ? { colors } : {}),
  }
}

export function normalizeImages(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {}
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string'))
}

function normalizeNumbers(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const entries = Object.entries(raw as Record<string, unknown>).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) > 0)
  return entries.length ? Object.fromEntries(entries) : undefined
}

export function normalizeStorybook(raw: unknown, fallbackName = 'Storybook'): Storybook | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.markdown !== 'string') return null
  const book: Storybook = {
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : fallbackName,
    markdown: r.markdown,
    images: normalizeImages(r.images),
    settings: normalizeSettings(r.settings),
  }
  if (typeof r.journalId === 'string' && r.journalId) book.journalId = r.journalId
  if (typeof r.cardSetId === 'string' && r.cardSetId) book.cardSetId = r.cardSetId
  const numbers = normalizeNumbers(r.numbers)
  if (numbers) book.numbers = numbers
  if (r.locked === true) book.locked = true
  return book
}

export function parseStorybookFile(text: string, fileName: string): Storybook {
  const baseName = fileName.replace(/\.(storybook\.json|json|md|markdown|txt)$/i, '') || 'Storybook'
  const trimmed = text.trimStart()
  if (!trimmed.startsWith('{')) return { name: baseName, markdown: text, images: {}, settings: { ...DEFAULT_STORYBOOK_SETTINGS } }
  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('not valid JSON')
  }
  checkHeader(raw)
  const book = normalizeStorybook(raw, baseName)
  if (!book) throw new Error('no storybook text in the file')
  return book
}

export type BookFileKind = 'storybook' | 'journal'

export interface BookBundle {
  kind: BookFileKind
  book: Storybook
  journal?: Storybook
}

async function writeBook(zip: JSZip, book: Storybook, kind: BookFileKind, now: Date, readImage: ReadImage) {
  const { linked, imageFiles } = await addImagesToZip(zip, book.images, readImage)
  const json: Record<string, unknown> = {
    format: STORYBOOK_FORMAT,
    version: STORYBOOK_VERSION,
    kind,
    savedAt: now.toISOString(),
    name: book.name,
    settings: book.settings,
    images: linked,
    imageFiles,
  }
  if (kind === 'journal' && book.numbers) json.numbers = book.numbers
  if (kind === 'journal' && book.locked) json.locked = true
  zip.file(STORYBOOK_JSON, JSON.stringify(json, null, 2), { compression: 'DEFLATE' })
  zip.file(STORYBOOK_MD, book.markdown, { compression: 'DEFLATE' })
}

export async function addJournalToZip(zip: JSZip, journal: Storybook, now: Date, readImage: ReadImage) {
  await writeBook(zip.folder(JOURNAL_FOLDER)!, journal, 'journal', now, readImage)
}

export async function journalFromZip(zip: JSZip, fallbackName: string): Promise<Storybook | null> {
  const folder = zip.folder(JOURNAL_FOLDER)
  if (!folder || !folder.file(STORYBOOK_JSON)) return null
  return (await readBook(folder, fallbackName))?.book ?? null
}

export async function storybookToZip(
  book: Storybook,
  now = new Date(),
  kind: BookFileKind = 'storybook',
  journal: Storybook | null = null,
  readImage: ReadImage = async () => null,
): Promise<Uint8Array> {
  const zip = new JSZip()
  await writeBook(zip, book, kind, now, readImage)
  if (kind === 'storybook' && journal) await addJournalToZip(zip, journal, now, readImage)
  return zip.generateAsync({ type: 'uint8array' })
}

function checkHeader(raw: Record<string, unknown>) {
  if (raw.format !== STORYBOOK_FORMAT) throw new Error('not a storybook file')
  const version = Number(raw.version)
  if (!Number.isInteger(version) || version < 1) throw new Error('missing format version')
  refuseNewerVersion(version, STORYBOOK_VERSION)
}

async function readBook(zip: JSZip, fallbackName: string): Promise<{ kind: BookFileKind; book: Storybook } | null> {
  const entry = zip.file(STORYBOOK_JSON)
  if (!entry) return null
  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(await entry.async('string'))
  } catch {
    throw new Error(`${STORYBOOK_JSON} is not valid JSON`)
  }
  checkHeader(raw)
  const md = zip.file(STORYBOOK_MD)
  const markdown = md ? await md.async('string') : typeof raw.markdown === 'string' ? raw.markdown : ''
  const { journalId: _ignored, cardSetId: _local, ...rest } = raw
  const book = normalizeStorybook({ ...rest, markdown }, fallbackName)!
  for (const [name, path] of Object.entries((raw.imageFiles ?? {}) as Record<string, string>)) {
    const file = zip.file(path)
    if (!file) continue
    const ext = path.split('.').pop()?.toLowerCase() ?? ''
    book.images[name] = `data:${MIME_FOR_EXT[ext] ?? 'application/octet-stream'};base64,${await file.async('base64')}`
  }
  if (raw.kind !== 'journal') {
    delete book.numbers
    delete book.locked
  }
  return { kind: raw.kind === 'journal' ? 'journal' : 'storybook', book }
}

export async function storybookFromZip(data: ArrayBuffer | Uint8Array | Blob, fileName: string): Promise<BookBundle> {
  const zip = await JSZip.loadAsync(data)
  const main = await readBook(zip, fileName.replace(/\.zip$/i, '') || 'Storybook')
  if (!main) throw new Error(`no ${STORYBOOK_JSON} in the zip (a card set file?)`)
  const folder = zip.folder(JOURNAL_FOLDER)
  const linked = main.kind === 'storybook' && folder ? await readBook(folder, `${main.book.name} journal`) : null
  return linked ? { ...main, journal: linked.book } : main
}
