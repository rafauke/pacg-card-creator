import JSZip from 'jszip'
import { isAppKey } from '../reset'
import { JOURNAL_KEYS, STORYBOOK_KEYS } from '../storybook/store'
import { refuseNewerVersion } from './formatVersion'
import { EXT_FOR_MIME } from './images'
import type { StoredImage } from './imageStore'
import { SET_VERSION } from './project'
import { SET_INDEX_KEY, SET_KEY_PREFIX } from './sets'

export const BACKUP_FORMAT = 'pacg2e-backup'
export const BACKUP_VERSION = 1
export const BACKUP_JSON = 'backup.json'

const PREFERENCE_KEYS = ['pacg-color-presets', 'pacg-keywords:']

interface BackupRecord {
  key: string
  file: string
  image?: { type: string; added: number }
}

export interface Backup {
  savedAt: string
  records: [string, unknown][]
  preferences: Record<string, string>
  counts: { sets: number; storybooks: number; journals: number }
}

export interface ReadableStore {
  get<T>(key: string): Promise<T | undefined>
  keys(): Promise<IDBValidKey[]>
}

const isBackedUpPreference = (key: string) => PREFERENCE_KEYS.some((prefix) => key.startsWith(prefix))

const isImage = (value: unknown): value is StoredImage => (value as StoredImage | null)?.bytes instanceof Uint8Array

function preferenceNames(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => !!key && isBackedUpPreference(key))
}

export async function backupToZip(store: ReadableStore, storage: Storage, now = new Date()): Promise<JSZip> {
  const zip = new JSZip()
  const records: BackupRecord[] = []
  for (const key of (await store.keys()).filter(isAppKey)) {
    const value = await store.get(key)
    if (value === undefined) continue
    const n = records.length + 1
    if (isImage(value)) {
      const file = `images/${n}.${EXT_FOR_MIME[value.type] ?? 'bin'}`
      zip.file(file, value.bytes, { compression: 'STORE' })
      records.push({ key, file, image: { type: value.type, added: value.added } })
    } else {
      const file = `records/${n}.json`
      zip.file(file, JSON.stringify(value), { compression: 'DEFLATE' })
      records.push({ key, file })
    }
  }
  const preferences = Object.fromEntries(preferenceNames(storage).map((key) => [key, storage.getItem(key)]))
  zip.file(BACKUP_JSON, JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, savedAt: now.toISOString(), records, preferences }, null, 2))
  return zip
}

export async function backupFromZip(data: ArrayBuffer | Uint8Array | Blob): Promise<Backup> {
  const zip = await JSZip.loadAsync(data, { checkCRC32: true })
  const entry = zip.file(BACKUP_JSON)
  if (!entry) throw new Error('not a backup file. Open set, storybook and journal files from the menu with the name')
  const raw = JSON.parse(await entry.async('string'))
  if (raw?.format !== BACKUP_FORMAT || !Array.isArray(raw.records)) throw new Error('not a backup file')
  refuseNewerVersion(raw.version, BACKUP_VERSION)
  const records: [string, unknown][] = []
  for (const { key, file, image } of raw.records as BackupRecord[]) {
    if (!isAppKey(key)) continue
    const stored = zip.file(file)
    if (!stored) throw new Error(`the backup is incomplete, ${file} is missing`)
    const value = image ? { ...image, bytes: await stored.async('uint8array') } : JSON.parse(await stored.async('string'))
    if (key.startsWith(SET_KEY_PREFIX)) refuseNewerVersion(value?.version, SET_VERSION)
    records.push([key, value])
  }
  const listed = (index: string) => {
    const list = records.find(([key]) => key === index)?.[1]
    return Array.isArray(list) ? list.length : 0
  }
  const preferences = Object.fromEntries(Object.entries(raw.preferences ?? {}).filter((e): e is [string, string] => isBackedUpPreference(e[0]) && typeof e[1] === 'string'))
  const counts = { sets: listed(SET_INDEX_KEY), storybooks: listed(STORYBOOK_KEYS.index), journals: listed(JOURNAL_KEYS.index) }
  if (!counts.sets && !counts.storybooks && !counts.journals) throw new Error('the backup is empty')
  return { savedAt: String(raw.savedAt ?? ''), records, preferences, counts }
}

export function replacePreferences(storage: Storage, preferences: Record<string, string>) {
  for (const key of preferenceNames(storage)) storage.removeItem(key)
  for (const [key, value] of Object.entries(preferences)) storage.setItem(key, value)
}
