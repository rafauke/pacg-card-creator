import type { ImageStore } from '../io/imageStore'
import type { SetKeyValueStore } from '../io/sets'
import { normalizeImages, normalizeStorybook, type Storybook } from './file'

export interface StorybookMeta {
  id: string
  name: string
  updatedAt: number
  journalId?: string
}

export const STORYBOOK_INDEX_KEY = 'pacg-storybooks'
export const CURRENT_STORYBOOK_KEY = 'pacg-storybook-current'
export const LEGACY_STORYBOOK_KEY = 'pacg-storybook'

export interface ShelfKeys {
  index: string
  current: string
  item: string
  legacy?: string
}

export const STORYBOOK_KEYS: ShelfKeys = { index: STORYBOOK_INDEX_KEY, current: CURRENT_STORYBOOK_KEY, item: 'pacg-storybook:', legacy: LEGACY_STORYBOOK_KEY }
export const JOURNAL_KEYS: ShelfKeys = { index: 'pacg-journals', current: 'pacg-journal-current', item: 'pacg-journal:' }

export class StorybookStore {
  constructor(
    private store: SetKeyValueStore,
    private makeId: () => string,
    private images: ImageStore,
    private keys: ShelfKeys = STORYBOOK_KEYS,
  ) {}

  private bookKey(id: string) {
    return `${this.keys.item}${id}`
  }

  async list(): Promise<StorybookMeta[]> {
    return (await this.store.get<StorybookMeta[]>(this.keys.index)) ?? []
  }

  async load(id: string): Promise<Storybook | null> {
    const book = normalizeStorybook(await this.store.get(this.bookKey(id)))
    if (!book) return null
    const { images, records } = await this.images.split(book.images)
    if (!records.length) return book
    const converted = { ...book, images }
    try {
      await this.store.setMany([...records, [this.bookKey(id), converted]])
      return converted
    } catch {
      return book
    }
  }

  raw(id: string): Promise<unknown> {
    return this.store.get(this.bookKey(id))
  }

  async open(id: string, whenMissing: Storybook): Promise<Storybook | null> {
    try {
      return (await this.store.get(this.bookKey(id))) === undefined ? whenMissing : await this.load(id)
    } catch {
      return null
    }
  }

  private async storedImages(id: string): Promise<string[]> {
    const stored = await this.store.get<{ images?: unknown } | null>(this.bookKey(id))
    return Object.values(normalizeImages(stored?.images))
  }

  async releaseImages(released: string[]): Promise<void> {
    const used = new Set<string>()
    for (const { id } of await this.list()) {
      for (const src of await this.storedImages(id)) used.add(src)
    }
    await this.images.removeUnused(released, used)
  }

  async save(id: string, book: Storybook): Promise<StorybookMeta[]> {
    const { images, records } = await this.images.split(book.images)
    await this.store.setMany([...records, [this.bookKey(id), { ...book, images }]])
    const meta: StorybookMeta = { id, name: book.name, updatedAt: Date.now(), ...(book.journalId ? { journalId: book.journalId } : {}) }
    const list = await this.list()
    const next = list.some((m) => m.id === id) ? list.map((m) => (m.id === id ? meta : m)) : [...list, meta]
    await this.store.set(this.keys.index, next)
    return next
  }

  async remove(id: string): Promise<StorybookMeta[]> {
    const images = await this.storedImages(id)
    await this.store.del(this.bookKey(id))
    const next = (await this.list()).filter((m) => m.id !== id)
    await this.store.set(this.keys.index, next)
    await this.releaseImages(images).catch(() => undefined)
    return next
  }

  current(): Promise<string | undefined> {
    return this.store.get<string>(this.keys.current)
  }

  setCurrent(id: string): Promise<void> {
    return this.store.set(this.keys.current, id)
  }

  async migrateLegacy(): Promise<string | null> {
    if (!this.keys.legacy || (await this.store.get(this.keys.index)) !== undefined) return null
    const legacy = normalizeStorybook(await this.store.get(this.keys.legacy))
    if (!legacy) return null
    const id = this.makeId()
    await this.save(id, legacy)
    await this.setCurrent(id)
    await this.store.del(this.keys.legacy)
    return id
  }
}
