import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { readFileSync } from 'node:fs'
import { SAMPLE_JOURNAL, SAMPLE_STORYBOOK } from '../src/storybook/sample'
import { entryNames, parseKeywords } from '../src/storybook/journal'
import { setFromZip, setToZip } from '../src/io/setFile'
import { emptyProject } from '../src/io/project'
import { EMBER_CROWN_CARDS } from '../src/demoSet'
import { missingCardKeywords, missingCardRefs } from '../src/journalRefs'
import { normalizeStorybook, parseStorybookFile, STORYBOOK_FORMAT, STORYBOOK_JSON, STORYBOOK_MD, STORYBOOK_VERSION, storybookFromZip, storybookToZip } from '../src/storybook/file'
import { JOURNAL_KEYS, StorybookStore, LEGACY_STORYBOOK_KEY } from '../src/storybook/store'
import { IMAGE_SPACES, ImageStore, isImageRef } from '../src/io/imageStore'

const book = { name: 'Book', markdown: '# Hi', images: { 'a.png': 'data:image/png;base64,AA' }, settings: { layout: 'booklet' as const, pageSize: 'a5' as const } }

function memoryStore() {
  const data = new Map<string, unknown>()
  return {
    data,
    get: async <T>(k: string) => data.get(k) as T | undefined,
    set: async (k: string, v: unknown) => void data.set(k, structuredClone(v)),
    del: async (k: string) => void data.delete(k),
    setMany: async (entries: [string, unknown][]) => entries.forEach(([k, v]) => data.set(k, structuredClone(v))),
    delMany: async (keys: string[]) => keys.forEach((k) => data.delete(k)),
    keys: async () => [...data.keys()],
  }
}

const makeId = () => 'random'

function shelves(now = Date.now) {
  const kv = memoryStore()
  const storybookImages = new ImageStore(kv, makeId, now, 'storybook')
  const journalImages = new ImageStore(kv, makeId, now, 'journal')
  return {
    kv,
    setImages: new ImageStore(kv, makeId, now),
    storybookImages,
    journalImages,
    storybooks: new StorybookStore(kv, makeId, storybookImages),
    journals: new StorybookStore(kv, makeId, journalImages, JOURNAL_KEYS),
    imageKeys: (space: keyof typeof IMAGE_SPACES) => [...kv.data.keys()].filter((k) => k.startsWith(IMAGE_SPACES[space].key)),
  }
}

describe('storybook file', () => {
  it('reads an older single-JSON storybook (format 1)', () => {
    const text = JSON.stringify({ format: STORYBOOK_FORMAT, version: 1, savedAt: '2026-12-14T00:00:00Z', ...book, settings: { ...book.settings, paper: 'a4-2up', dpi: 200 } })
    expect(parseStorybookFile(text, 'x.storybook.json')).toEqual(book)
  })

  it('opens plain markdown with the file name', () => {
    expect(parseStorybookFile('# Adventure', 'my-book.md')).toEqual({ name: 'my-book', markdown: '# Adventure', images: {}, settings: { layout: 'single', pageSize: 'half-letter' } })
  })

  it('rejects newer versions and other json', () => {
    expect(() => parseStorybookFile(JSON.stringify({ format: STORYBOOK_FORMAT, version: STORYBOOK_VERSION + 1, markdown: '' }), 'a.json')).toThrow(/newer version/)
    expect(() => parseStorybookFile('{"cards":[]}', 'a.json')).toThrow(/not a storybook/)
    expect(() => parseStorybookFile('{oops', 'a.json')).toThrow(/not valid JSON/)
  })

  it('fills defaults for bad settings and images', () => {
    expect(normalizeStorybook({ markdown: 'x', settings: { layout: 'spread', pageSize: 'b5', paper: 'tabloid', dpi: 7 }, images: { a: 1, b: 'data:' } })).toEqual({
      name: 'Storybook',
      markdown: 'x',
      images: { b: 'data:' },
      settings: { layout: 'single', pageSize: 'half-letter' },
    })
  })
})

describe('storybook zip', () => {
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  const zipped = { ...book, images: { 'ember cover.png': PNG, 'remote.jpg': 'https://x/y.jpg' } }

  it('stores the text as storybook.md and images as files', async () => {
    const zip = await JSZip.loadAsync(await storybookToZip(zipped, new Date('2026-12-14T00:00:00Z')))
    expect(Object.keys(zip.files).sort()).toEqual(['images/', 'images/ember_cover.png', STORYBOOK_JSON, STORYBOOK_MD])
    expect(await zip.file(STORYBOOK_MD)!.async('string')).toBe('# Hi')
    const json = JSON.parse(await zip.file(STORYBOOK_JSON)!.async('string'))
    expect(json).toEqual({
      format: STORYBOOK_FORMAT,
      version: STORYBOOK_VERSION,
      kind: 'storybook',
      savedAt: '2026-12-14T00:00:00.000Z',
      name: 'Book',
      settings: book.settings,
      images: { 'remote.jpg': 'https://x/y.jpg' },
      imageFiles: { 'ember cover.png': 'images/ember_cover.png' },
    })
  })

  it('round-trips', async () => {
    expect(await storybookFromZip(await storybookToZip(zipped), 'book.zip')).toEqual({ kind: 'storybook', book: zipped })
  })

  it('bundles the linked journal with its numbers, and drops local ids', async () => {
    const journal = { ...book, images: {}, name: 'Journal', markdown: ':::entry a\n:::', numbers: { a: 1 } }
    const bytes = await storybookToZip({ ...zipped, journalId: 'local-id' }, new Date(), 'storybook', journal)
    const files = Object.keys((await JSZip.loadAsync(bytes)).files).sort()
    expect(files).toContain('journal/storybook.json')
    expect(files).toContain('journal/storybook.md')
    expect(await storybookFromZip(bytes, 'book.zip')).toEqual({ kind: 'storybook', book: zipped, journal })
  })

  it('reads a journal zip as a journal', async () => {
    const journal = { ...book, images: {}, numbers: { a: 3 } }
    expect(await storybookFromZip(await storybookToZip(journal, new Date(), 'journal'), 'j.zip')).toEqual({ kind: 'journal', book: journal })
  })

  it('refuses card set zips and newer versions', async () => {
    const setZip = new JSZip()
    setZip.file('set.json', '{}')
    await expect(storybookFromZip(await setZip.generateAsync({ type: 'uint8array' }), 'set.zip')).rejects.toThrow(/card set/)
    const newer = new JSZip()
    newer.file(STORYBOOK_JSON, JSON.stringify({ format: STORYBOOK_FORMAT, version: STORYBOOK_VERSION + 1 }))
    await expect(storybookFromZip(await newer.generateAsync({ type: 'uint8array' }), 'n.zip')).rejects.toThrow(/newer version/)
  })
})

describe('storybook store', () => {
  it('saves, lists and removes', async () => {
    const { storybooks: store, storybookImages } = shelves()
    expect((await store.save('a', book)).map((m) => m.name)).toEqual(['Book'])
    const loaded = (await store.load('a'))!
    expect(isImageRef(loaded.images['a.png'])).toBe(true)
    expect(await storybookImages.dataUrl(loaded.images['a.png'])).toBe('data:image/png;base64,AA==')
    expect({ ...loaded, images: book.images }).toEqual(book)
    expect(await store.remove('a')).toEqual([])
    expect(await store.load('a')).toBeNull()
  })

  it('reports a book it cannot read and leaves it and its images as they were', async () => {
    let time = 0
    const { kv, storybooks, journals, imageKeys } = shelves(() => time)
    for (const [shelf, key, kind] of [[storybooks, 'pacg-storybook:bad', 'storybook'], [journals, 'pacg-journal:bad', 'journal']] as const) {
      await shelf.save('bad', book)
      await shelf.save('good', { ...book, name: 'Good', images: { 'b.png': 'data:image/png;base64,BBBB' } })
      const bad = { ...(kv.data.get(key) as object), markdown: null }
      kv.data.set(key, bad)
      expect(await shelf.open('bad', book)).toBeNull()
      expect((await shelf.open('good', book))?.name).toBe('Good')
      expect(await shelf.open('missing', book)).toBe(book)
      time += 3 * 24 * 60 * 60 * 1000
      await shelf.remove('good')
      expect(kv.data.get(key)).toBe(bad)
      expect(imageKeys(kind)).toHaveLength(1)
    }
  })

  it('migrates the single legacy storybook', async () => {
    const kv = memoryStore()
    kv.data.set(LEGACY_STORYBOOK_KEY, { name: 'Old', markdown: 'text', images: {} })
    const store = new StorybookStore(kv, () => 'new', new ImageStore(kv, makeId, Date.now, 'storybook'))
    expect(await store.migrateLegacy()).toBe('new')
    expect(await store.current()).toBe('new')
    expect((await store.load('new'))?.markdown).toBe('text')
    expect(kv.data.has(LEGACY_STORYBOOK_KEY)).toBe(false)
    expect(await store.migrateLegacy()).toBeNull()
  })
})

describe('storybook images', () => {
  const A = 'data:image/png;base64,AAAA'
  const B = 'data:image/png;base64,BBBB'
  const withImages = (images: Record<string, string>) => ({ ...book, images })

  it('converts an older book when it opens, and keeps the old one if that fails', async () => {
    const { kv, storybooks, storybookImages, imageKeys } = shelves()
    const old = withImages({ 'a.png': A, 'web.png': 'https://x/y.png' })
    kv.data.set('pacg-storybook:old', old)
    const setMany = kv.setMany
    kv.setMany = async () => {
      throw new Error('full')
    }
    expect(await storybooks.load('old')).toEqual(old)
    expect(kv.data.get('pacg-storybook:old')).toEqual(old)
    kv.setMany = setMany
    const loaded = (await storybooks.load('old'))!
    expect(kv.data.get('pacg-storybook:old')).toEqual(loaded)
    expect(loaded.images['web.png']).toBe('https://x/y.png')
    expect(await storybookImages.dataUrl(loaded.images['a.png'])).toBe(A)
    expect(imageKeys('storybook')).toHaveLength(1)
  })

  it('deletes images with the last book that uses them', async () => {
    const { storybooks, imageKeys } = shelves()
    await storybooks.save('one', withImages({ a: A, b: B }))
    await storybooks.save('two', withImages({ a: A }))
    await storybooks.remove('one')
    expect(imageKeys('storybook')).toHaveLength(1)
    await storybooks.remove('two')
    expect(imageKeys('storybook')).toEqual([])
  })

  it('cleaning up sets, storybooks or journals never touches the images of the others', async () => {
    let time = 0
    const { storybooks, journals, setImages, imageKeys } = shelves(() => time)
    await storybooks.save('s', withImages({ a: A }))
    await journals.save('j', withImages({ a: A }))
    const refs = [...Object.values((await storybooks.load('s'))!.images), ...Object.values((await journals.load('j'))!.images), ...Object.values(await setImages.put({ a: A }))]
    expect(new Set(refs).size).toBe(3)
    time = 3 * 24 * 60 * 60 * 1000
    await setImages.removeUnused(refs, new Set())
    expect([imageKeys('set').length, imageKeys('storybook').length, imageKeys('journal').length]).toEqual([0, 1, 1])
    await storybooks.remove('s')
    expect([imageKeys('storybook').length, imageKeys('journal').length]).toEqual([0, 1])
  })

  it('puts stored images back in the files, also for the linked journal', async () => {
    const { storybooks, journals, setImages } = shelves()
    await storybooks.save('s', withImages({ 'a.png': A }))
    await journals.save('j', { ...withImages({ 'b.png': B }), numbers: { x: 1 } })
    const journal = (await journals.load('j'))!
    const read = (ref: string) => setImages.read(ref)
    const bundle = await storybookFromZip(await storybookToZip((await storybooks.load('s'))!, new Date(), 'storybook', journal, read), 'book.zip')
    expect(bundle.book.images).toEqual({ 'a.png': A })
    expect(bundle.journal?.images).toEqual({ 'b.png': B })
    const set = await setFromZip(await setToZip(emptyProject('Set'), journal, read))
    expect(set.journal?.images).toEqual({ 'b.png': B })
  })
})

describe('storybook settings', () => {
  it('keeps every page size', () => {
    for (const pageSize of ['half-letter', 'a5', 'letter', 'a4']) expect(normalizeStorybook({ markdown: '', settings: { pageSize } })?.settings.pageSize).toBe(pageSize)
  })

  it('drops the old paper and DPI settings', () => {
    expect(normalizeStorybook({ markdown: '', settings: { paper: 'a4-2up', dpi: 150, layout: 'booklet' } })?.settings).toEqual({ layout: 'booklet', pageSize: 'half-letter' })
  })
})

describe('demo zip', () => {
  it('imports and matches the current sample (run pnpm demo after changing it)', async () => {
    const data = readFileSync(new URL('../examples/ember-crown-demo.zip', import.meta.url))
    const bundle = await storybookFromZip(data, 'ember-crown-demo.zip')
    expect(bundle.book.markdown).toBe(SAMPLE_STORYBOOK)
    expect(bundle.journal?.markdown).toBe(SAMPLE_JOURNAL)
    expect(Object.keys(bundle.journal?.numbers ?? {}).sort()).toEqual(entryNames(SAMPLE_JOURNAL).sort())
  })
})

describe('journal columns', () => {
  it('keeps 1 or 3, drops anything else (2 is the default)', () => {
    const cols = (columns: unknown) => normalizeStorybook({ name: 'J', markdown: '', settings: { columns } }, 'J').settings.columns
    expect(cols(1)).toBe(1)
    expect(cols(3)).toBe(3)
    expect(cols(2)).toBeUndefined()
    expect(cols(7)).toBeUndefined()
  })
})

describe('demo card set', () => {
  it('imports with its journal, and every journal entry and keyword on the cards resolves', async () => {
    const data = readFileSync(new URL('../examples/ember-crown-cards.zip', import.meta.url))
    const parsed = await setFromZip(data)
    expect(parsed.cards.map((c) => c.name)).toEqual(EMBER_CROWN_CARDS.map((c) => c.name))
    expect(parsed.journal?.markdown).toBe(SAMPLE_JOURNAL)
    const keywords = parseKeywords(SAMPLE_JOURNAL)
    for (const card of parsed.cards) {
      expect(missingCardRefs(card, parsed.journal?.numbers)).toEqual([])
      expect(missingCardKeywords(card, keywords)).toEqual([])
    }
    expect(parsed.cards.filter((c) => /\[\[|\{\{/.test(JSON.stringify(c))).length).toBeGreaterThan(4)
  })
})
