import type { Project } from '../types'
import type { ImageStore } from './imageStore'
import { isNewerVersion, NewerVersionError, refuseNewerVersion } from './formatVersion'
import { emptyProject, normalizeStoredProject, SET_VERSION, stampVersion } from './project'

export interface SetMeta {
  id: string
  name: string
  updatedAt: number
  cards: number
  template?: string
  journalId?: string
}

export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, value: unknown): Promise<void>
  del(key: string): Promise<void>
}

export interface SetKeyValueStore extends KeyValueStore {
  setMany(entries: [string, unknown][]): Promise<void>
}

export const LEGACY_PROJECT_KEY = 'pacg2e-project'
export const SET_INDEX_KEY = 'pacg2e-sets'
export const CURRENT_SET_KEY = 'pacg2e-current-set'
export const DEFAULT_SET_NAME = 'My cards'
export const DEMO_SET_NAME = 'Demo: Generic cards'
export const DEMO_SET_MARK = 'Homebrew'
export const DEMO_SEEDED_KEY = 'pacg2e-demo-seeded'

export const SET_KEY_PREFIX = 'pacg2e-set:'

const setKey = (id: string) => `${SET_KEY_PREFIX}${id}`

export class SetStore {
  constructor(
    private store: SetKeyValueStore,
    private makeId: () => string,
    private images: ImageStore,
  ) {}

  async list(): Promise<SetMeta[]> {
    return (await this.store.get<SetMeta[]>(SET_INDEX_KEY)) ?? []
  }

  async load(id: string): Promise<unknown> {
    const stored = await this.store.get<Partial<Project>>(setKey(id))
    refuseNewerVersion(stored?.version, SET_VERSION)
    if (!stored?.images) return stored
    const { images, records } = await this.images.split(stored.images)
    if (!records.length) return stored
    const converted = { ...stored, images }
    try {
      await this.store.setMany([...records, [setKey(id), converted]])
      return converted
    } catch {
      return stored
    }
  }

  raw(id: string): Promise<unknown> {
    return this.store.get(setKey(id))
  }

  async isNewer(id: string): Promise<boolean> {
    return isNewerVersion((await this.store.get<Partial<Project>>(setKey(id)))?.version, SET_VERSION)
  }

  async open(id: string): Promise<Project | null> {
    const name = (await this.list()).find((m) => m.id === id)?.name ?? DEFAULT_SET_NAME
    try {
      const stored = await this.load(id)
      return stored === undefined ? emptyProject(name) : normalizeStoredProject(stored, name)
    } catch (error) {
      if (error instanceof NewerVersionError) throw error
      return null
    }
  }

  async releaseImages(released: string[]): Promise<void> {
    const used = new Set<string>()
    for (const { id } of await this.list()) {
      const stored = await this.store.get<Partial<Project>>(setKey(id))
      for (const src of Object.values(stored?.images ?? {})) used.add(src)
    }
    await this.images.removeUnused(released, used)
  }

  async save(id: string, project: Project): Promise<SetMeta[]> {
    const { images, records } = await this.images.split(project.images)
    await this.store.setMany([...records, [setKey(id), { ...stampVersion(project), images }]])
    const meta: SetMeta = { id, name: project.name, updatedAt: Date.now(), cards: project.cards.length, ...(project.settings?.template ? { template: project.settings.template } : {}), ...(project.settings?.journalId ? { journalId: project.settings.journalId } : {}) }
    const list = await this.list()
    const i = list.findIndex((m) => m.id === id)
    const next = i < 0 ? [...list, meta] : list.map((m) => (m.id === id ? meta : m))
    await this.store.set(SET_INDEX_KEY, next)
    return next
  }

  async remove(id: string): Promise<SetMeta[]> {
    const stored = await this.store.get<Partial<Project>>(setKey(id))
    await this.store.del(setKey(id))
    const next = (await this.list()).filter((m) => m.id !== id)
    await this.store.set(SET_INDEX_KEY, next)
    await this.releaseImages(Object.values(stored?.images ?? {})).catch(() => undefined)
    return next
  }

  current(): Promise<string | undefined> {
    return this.store.get<string>(CURRENT_SET_KEY)
  }

  setCurrent(id: string): Promise<void> {
    return this.store.set(CURRENT_SET_KEY, id)
  }

  async seedDemoOnce(project: Project): Promise<string | null> {
    if (await this.store.get(DEMO_SEEDED_KEY)) return null
    const id = this.makeId()
    await this.save(id, project)
    await this.store.set(DEMO_SEEDED_KEY, true)
    return id
  }

  async seedFirstRun(projects: Project[]): Promise<string[]> {
    const ids: string[] = []
    for (const project of projects) {
      const id = this.makeId()
      await this.save(id, project)
      ids.push(id)
    }
    await this.store.set(DEMO_SEEDED_KEY, true)
    return ids
  }

  async migrateLegacy(): Promise<string | null> {
    if ((await this.store.get(SET_INDEX_KEY)) !== undefined) return null
    const legacy = await this.store.get<Project>(LEGACY_PROJECT_KEY)
    if (!legacy || !Array.isArray(legacy.cards)) return null
    const id = this.makeId()
    await this.save(id, { ...legacy, name: legacy.name || DEFAULT_SET_NAME })
    await this.setCurrent(id)
    await this.store.del(LEGACY_PROJECT_KEY)
    return id
  }
}
