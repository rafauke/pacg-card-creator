import { dataUrlBytes, mimeOfDataUrl } from './images'

export const IMAGE_SPACES = {
  set: { ref: 'img:', key: 'pacg2e-img:' },
  storybook: { ref: 'storybook-img:', key: 'pacg-storybook-img:' },
  journal: { ref: 'journal-img:', key: 'pacg-journal-img:' },
} as const

export type ImageSpace = keyof typeof IMAGE_SPACES

const ORPHAN_AGE_MS = 24 * 60 * 60 * 1000

export interface StoredImage {
  type: string
  bytes: Uint8Array<ArrayBuffer>
  added: number
}

export interface ImageKeyValueStore {
  get<T>(key: string): Promise<T | undefined>
  setMany(entries: [string, unknown][]): Promise<void>
  delMany(keys: string[]): Promise<void>
  keys(): Promise<IDBValidKey[]>
}

export type ReadImage = (ref: string) => Promise<StoredImage | null>

const spaceOfRef = (src: string) => Object.values(IMAGE_SPACES).find((space) => src.startsWith(space.ref))

export const isImageRef = (src: string): boolean => !!spaceOfRef(src)

function keyOfRef(ref: string): string {
  const space = spaceOfRef(ref)
  if (!space) throw new Error(`not a stored image: ${ref.slice(0, 40)}`)
  return space.key + ref.slice(space.ref.length)
}

function decodeDataUrl(url: string): Uint8Array<ArrayBuffer> | null {
  const comma = url.indexOf(',')
  if (comma < 0 || !/;base64$/i.test(url.slice(0, comma))) return null
  try {
    const binary = atob(url.slice(comma + 1))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

function encodeBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  return btoa(binary)
}

async function contentId(type: string, bytes: Uint8Array<ArrayBuffer>, makeId: () => string): Promise<string> {
  if (!globalThis.crypto?.subtle) return makeId()
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const hash = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hash}-${type.replace(/[^a-z0-9]+/gi, '_')}`
}

export interface SplitImages {
  images: Record<string, string>
  records: [string, StoredImage][]
}

export class ImageStore {
  constructor(
    private store: ImageKeyValueStore,
    private makeId: () => string,
    private now: () => number = Date.now,
    private space: ImageSpace = 'set',
  ) {}

  async split(images: Record<string, string>): Promise<SplitImages> {
    const out: Record<string, string> = {}
    const records = new Map<string, StoredImage>()
    for (const [name, src] of Object.entries(images)) {
      const bytes = src.startsWith('data:') ? decodeDataUrl(src) : null
      if (!bytes) {
        out[name] = src
        continue
      }
      const type = mimeOfDataUrl(src)
      const ref = IMAGE_SPACES[this.space].ref + (await contentId(type, bytes, this.makeId))
      records.set(keyOfRef(ref), { type, bytes, added: this.now() })
      out[name] = ref
    }
    return { images: out, records: [...records] }
  }

  async put(images: Record<string, string>): Promise<Record<string, string>> {
    const { images: refs, records } = await this.split(images)
    if (records.length) await this.store.setMany(records)
    return refs
  }

  async read(ref: string): Promise<StoredImage | null> {
    return (await this.store.get<StoredImage>(keyOfRef(ref))) ?? null
  }

  async dataUrl(src: string): Promise<string> {
    if (!isImageRef(src)) return src
    const image = await this.read(src)
    return image ? `data:${image.type};base64,${encodeBase64(image.bytes)}` : ''
  }

  async size(src: string): Promise<number> {
    if (src.startsWith('data:')) return dataUrlBytes(src)
    return isImageRef(src) ? ((await this.read(src))?.bytes.length ?? 0) : 0
  }

  async removeUnused(released: string[], used: Set<string>): Promise<void> {
    const { key: ownKeys } = IMAGE_SPACES[this.space]
    const gone = new Set(released.filter((src) => isImageRef(src) && !used.has(src)).map(keyOfRef).filter((key) => key.startsWith(ownKeys)))
    const usedKeys = new Set([...used].filter(isImageRef).map(keyOfRef))
    for (const key of await this.store.keys()) {
      if (typeof key !== 'string' || !key.startsWith(ownKeys) || usedKeys.has(key) || gone.has(key)) continue
      const image = await this.store.get<StoredImage>(key)
      if (image && this.now() - image.added > ORPHAN_AGE_MS) gone.add(key)
    }
    if (gone.size) await this.store.delMany([...gone])
  }
}
