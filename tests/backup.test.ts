import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { BACKUP_JSON, BACKUP_VERSION, backupFromZip, backupToZip, replacePreferences } from '../src/io/backup'
import { emptyProject, SET_VERSION } from '../src/io/project'

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
  }
}

const RECORDS: Record<string, unknown> = {
  'pacg2e-sets': [{ id: 'a', name: 'A' }, { id: 'broken', name: 'Broken' }],
  'pacg2e-current-set': 'a',
  'pacg2e-demo-seeded': true,
  'pacg2e-set:a': { ...emptyProject('A'), images: { 'x.png': 'img:1' } },
  'pacg2e-set:broken': { cards: [null] },
  'pacg2e-img:1': { type: 'image/png', bytes: new Uint8Array([1, 2, 3]), added: 5 },
  'pacg-storybooks': [{ id: 's', name: 'S', journalId: 'j' }],
  'pacg-storybook:s': { name: 'S', markdown: '# Żółw', images: {}, journalId: 'j' },
  'pacg-journals': [{ id: 'j', name: 'J' }],
  'pacg-journal:j': { name: 'J', markdown: '', images: {}, numbers: { a: 1 } },
}

const PREFERENCES = { 'pacg-color-presets': '[1]', 'pacg-keywords:j': '["Lamp"]' }

async function makeBackup(records = RECORDS, storage = memoryStorage({ ...PREFERENCES, 'pacg-theme': 'dark', other: 'x' })) {
  const store = { get: async <T>(k: string) => records[k] as T | undefined, keys: async () => Object.keys(records) }
  return backupToZip(store, storage, new Date('2026-12-17T10:00:00Z'))
}

const bytesOf = (zip: JSZip) => zip.generateAsync({ type: 'uint8array' })

describe('backup of everything', () => {
  it('brings back every record exactly, broken ones too', async () => {
    const backup = await backupFromZip(await bytesOf(await makeBackup({ ...RECORDS, 'someone-elses-key': 1 })))
    expect(Object.fromEntries(backup.records)).toEqual(RECORDS)
    expect(backup.counts).toEqual({ sets: 2, storybooks: 1, journals: 1 })
    expect(backup.savedAt).toBe('2026-12-17T10:00:00.000Z')
  })

  it('carries color presets and keywords, not the settings of the machine', async () => {
    const { preferences } = await backupFromZip(await bytesOf(await makeBackup()))
    expect(preferences).toEqual(PREFERENCES)
    const storage = memoryStorage({ 'pacg-keywords:old': '[]', 'pacg-theme': 'light' })
    replacePreferences(storage, preferences)
    expect([storage.getItem('pacg-keywords:old'), storage.getItem('pacg-theme'), storage.getItem('pacg-color-presets')]).toEqual([null, 'light', '[1]'])
  })

  it('refuses other files, incomplete, empty and newer backups', async () => {
    const other = new JSZip()
    other.file('set.json', '{}')
    await expect(backupFromZip(await bytesOf(other))).rejects.toThrow(/not a backup file/)
    const incomplete = await makeBackup()
    incomplete.remove('images/6.png')
    await expect(backupFromZip(await bytesOf(incomplete))).rejects.toThrow(/incomplete/)
    await expect(backupFromZip(await bytesOf(await makeBackup({})))).rejects.toThrow(/empty/)
    const newer = await makeBackup()
    newer.file(BACKUP_JSON, (await newer.file(BACKUP_JSON)!.async('string')).replace(`"version": ${BACKUP_VERSION}`, `"version": ${BACKUP_VERSION + 1}`))
    await expect(backupFromZip(await bytesOf(newer))).rejects.toThrow(/newer version/)
    const newerSet = await makeBackup({ ...RECORDS, 'pacg2e-set:a': { ...emptyProject('A'), version: SET_VERSION + 1 } })
    await expect(backupFromZip(await bytesOf(newerSet))).rejects.toThrow(/newer version/)
  })

  it('refuses a damaged backup', async () => {
    const bytes = await bytesOf(await makeBackup())
    const at = bytes.findIndex((b, i) => b === 1 && bytes[i + 1] === 2 && bytes[i + 2] === 3)
    bytes[at] = 9
    await expect(backupFromZip(bytes)).rejects.toThrow()
  })
})
