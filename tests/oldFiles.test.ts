import { readdirSync, readFileSync } from 'node:fs'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { ImageStore, type ImageKeyValueStore } from '../src/io/imageStore'
import { parseProjectJson, SET_VERSION } from '../src/io/project'
import { SET_JSON, setFromZip } from '../src/io/setFile'
import { SetStore, type SetKeyValueStore } from '../src/io/sets'
import { JOURNAL_FOLDER, parseStorybookFile, STORYBOOK_JSON, STORYBOOK_VERSION, storybookFromZip, type BookBundle, type Storybook } from '../src/storybook/file'
import { JOURNAL_KEYS, LEGACY_STORYBOOK_KEY, STORYBOOK_KEYS, StorybookStore, type ShelfKeys } from '../src/storybook/store'
import type { Card, Project } from '../src/types'

type RawCard = Record<string, unknown>
type RawSet = { version: number; cards: RawCard[]; images: Record<string, string> }
type OpenedSet = Pick<Project, 'cards' | 'images' | 'settings' | 'traits'> & Partial<Pick<Project, 'translations'>>

const SETS = 'tests/fixtures/sets'
const BOOKS = 'tests/fixtures/books'
const LAMP = 'lamp art.png'
const DROPPED_ON_PURPOSE = ['id', 'type', 'color', 'imageFit', 'artOnPaper']

const setFiles = readdirSync(SETS).sort()
const bookFiles = readdirSync(BOOKS).sort()

let ids = 0
const makeId = () => `id${++ids}`

function browserStorage(initial: Record<string, unknown>): SetKeyValueStore & ImageKeyValueStore {
  const data = new Map(Object.entries(initial))
  return {
    get: async <T>(k: string) => data.get(k) as T | undefined,
    set: async (k, v) => void data.set(k, v),
    del: async (k) => void data.delete(k),
    setMany: async (entries) => entries.forEach(([k, v]) => data.set(k, v)),
    delMany: async (keys) => keys.forEach((k) => data.delete(k)),
    keys: async () => [...data.keys()],
  }
}

async function withArt<T extends { images: Record<string, string> }>(opened: T, images: ImageStore): Promise<T> {
  const art = await Promise.all(Object.entries(opened.images).map(async ([name, ref]) => [name, await images.dataUrl(ref)]))
  return { ...opened, images: Object.fromEntries(art) }
}

async function rawJson(path: string, jsonName: string): Promise<Record<string, unknown>> {
  const data = readFileSync(path)
  if (path.endsWith('.json')) return JSON.parse(data.toString())
  return JSON.parse(await (await JSZip.loadAsync(data)).file(jsonName)!.async('string'))
}

const rawSet = async (file: string) => (await rawJson(`${SETS}/${file}`, SET_JSON)) as unknown as RawSet

async function openFile(file: string): Promise<OpenedSet> {
  const data = readFileSync(`${SETS}/${file}`)
  const parsed = file.endsWith('.json') ? parseProjectJson(data.toString()) : await setFromZip(data)
  return { ...parsed, settings: parsed.settings! }
}

async function openStored(file: string): Promise<OpenedSet> {
  const stored = { ...(await rawSet(file)), images: (await openFile(file)).images }
  const store = browserStorage({ 'pacg2e-set:old': stored })
  const images = new ImageStore(store, makeId)
  return withArt((await new SetStore(store, makeId, images).open('old'))!, images)
}

function texts(value: unknown): string[] {
  if (typeof value === 'string') return value.split('\n').map((line) => line.trim()).filter(Boolean)
  if (value && typeof value === 'object') return Object.values(value).flatMap(texts)
  return []
}

function lostTexts(raw: RawCard, card: Card, { settings }: OpenedSet): string[] {
  const kept = [...texts(card), settings.setName, settings.setIcon]
  const before = texts(Object.fromEntries(Object.entries(raw).filter(([key]) => !DROPPED_ON_PURPOSE.includes(key))))
  return before.filter((line) => !kept.includes(line) && !(raw.type === 'location' && line.startsWith('#')))
}

function changedNumbers(raw: RawCard, card: Card): string[] {
  return Object.keys(raw).filter((key) => typeof raw[key] === 'number' && raw[key] !== card[key as keyof Card])
}

const CONVERTED: Record<string, (set: OpenedSet) => void> = {
  '01-first-version.json': ({ cards, settings }) => {
    expect([settings.cardWidthMm, settings.cardHeightMm]).toEqual([63.5, 88.9])
    expect(settings.setName).toBe('Tin Isles')
    expect(cards[0].count).toBe(3)
  },
  '02-location-sections-in-powers.json': ({ cards, settings }) => {
    expect(cards[1]).toMatchObject({ powers: '', atLocation: 'You may not recharge cards.', toClose: 'Succeed at a Craft 7 check.', whenClosed: 'Heal a card.' })
    expect(settings).not.toHaveProperty('style')
  },
  '03-transparent-image.zip': ({ cards }) => {
    expect(cards[0]).not.toHaveProperty('imageFit')
    expect(cards[1].deck.monster).toEqual(['3', '4', '5'])
  },
  '04-cohort-in-character-deck.zip': ({ cards }) => {
    expect(cards.map((c) => c.type)).toEqual(['character-front', 'character-skills', 'character-role'])
    expect(cards[0].cohort).toBe('Brass Gull')
    expect(cards[0].characterDeck.weapon).toBe('2 3')
  },
  '05-set-name-per-card.zip': ({ cards, settings }) => {
    expect([settings.setName, settings.setIcon]).toEqual(['Tin Isles', 'icon.png'])
    expect(cards.map((c) => c.set + c.setIcon)).toEqual(['', ''])
    expect(cards[0]).not.toHaveProperty('artOnPaper')
  },
  '06-one-special-trait.zip': ({ cards }) => {
    expect(cards[0].specialTraits).toEqual([{ name: 'Heirloom', color: '#445566' }])
    expect(cards[1].wildcard[1]).toEqual({ title: 'High Tide', text: 'Shuffle a card in.' })
    expect(cards[2].roster.cells[0].slice(0, 2)).toEqual(['Wisp (0)', 'Gull (1)'])
  },
  '07-v0.23.0.zip': ({ cards, settings, traits }) => {
    expect(cards[0].back).toBe(cards[1].id)
    expect(cards[2].character).toBe(cards[3].character)
    expect(settings.setName).toBe('Tin Isles')
    expect(traits).toEqual([{ name: 'Copper', note: 'Only from the mines.' }])
  },
  '08-languages.zip': ({ cards, translations }) => {
    const { words, frame, cards: texts } = translations!.Deutsch
    expect(words).toEqual({ copper: 'Kupfer', tool: 'Werkzeug', combat: 'Kampf' })
    expect(frame).toEqual({ monster: 'Ungeheuer', then: 'Dann' })
    expect(texts[cards[0].id].name).toEqual({ text: 'Kupferlampe', english: 'Copper Lamp' })
    expect(cards.slice(2).map((c) => texts[c.id].name.text)).toEqual(['Orsina', 'Orsina'])
  },
  '09-custom-types.zip': ({ cards, settings }) => {
    expect(settings.customTypes).toEqual([
      { id: 'custom-brass-ship', label: 'Brass Ship', color: '#2f6f8f', layout: 'bane' },
      { id: 'custom-harbor', label: 'Harbor', color: '#7a5a3a', layout: 'tracker' },
    ])
    expect(cards.map((c) => c.type)).toEqual(['custom-brass-ship', 'custom-harbor'])
    expect(cards[1].list).toBe('Copper Cog\n[x] Tin Barge')
  },
}

describe('set files from older versions', () => {
  it('has a sample of every format version, each with its own checks', async () => {
    const versions = new Set(await Promise.all(setFiles.map(async (file) => (await rawSet(file)).version)))
    expect([...versions].sort((a, b) => Number(a) - Number(b))).toEqual(Array.from({ length: SET_VERSION }, (_, i) => i + 1))
    expect(Object.keys(CONVERTED)).toEqual(setFiles)
  })

  describe.each(setFiles)('%s', (file) => {
    it.each([
      ['opened as a file', openFile],
      ['opened from browser storage', openStored],
    ])('%s, keeps everything', async (_, open) => {
      const raw = await rawSet(file)
      const set = await open(file)
      expect(set.cards.map((c) => c.name)).toEqual(raw.cards.map((c) => c.name))
      expect(set.cards.flatMap((card, i) => lostTexts(raw.cards[i], card, set))).toEqual([])
      expect(set.cards.flatMap((card, i) => changedNumbers(raw.cards[i], card))).toEqual([])
      expect(set.images[LAMP]).toMatch(/^data:image\/png;base64,iVBOR/)
      expect(set.settings.bleedMm).toBe(2)
      CONVERTED[file](set)
    })
  })
})

const MARKDOWN = '# The Tin Isles\n\nThe lamps went out in one night.\n\n:::entry low-tide\nThe sand is bare.\n:::\n\n![map](map.png)\n'

async function openBookFile(file: string): Promise<BookBundle> {
  const data = readFileSync(`${BOOKS}/${file}`)
  return file.endsWith('.json') ? { kind: 'storybook', book: parseStorybookFile(data.toString(), file) } : storybookFromZip(data, file)
}

async function storedShape(file: string, jsonName: string, opened: Storybook): Promise<Record<string, unknown>> {
  const { name, settings, numbers, locked } = await rawJson(`${BOOKS}/${file}`, jsonName)
  return { name, settings, markdown: opened.markdown, images: opened.images, ...(numbers ? { numbers } : {}), ...(locked ? { locked } : {}) }
}

async function openStoredBook(stored: Record<string, unknown>, keys: ShelfKeys): Promise<Storybook> {
  const store = browserStorage({ [`${keys.item}old`]: stored })
  const space = keys === JOURNAL_KEYS ? 'journal' : 'storybook'
  const images = new ImageStore(store, makeId, Date.now, space)
  const missing: Storybook = { name: 'Missing', markdown: '', images: {}, settings: { layout: 'single', pageSize: 'half-letter' } }
  return withArt((await new StorybookStore(store, makeId, images, keys).open('old', missing))!, images)
}

async function openStoredBundle(file: string): Promise<BookBundle> {
  const { book, journal } = await openBookFile(file)
  const opened = await openStoredBook(await storedShape(file, STORYBOOK_JSON, book), STORYBOOK_KEYS)
  if (!journal) return { kind: 'storybook', book: opened }
  return { kind: 'storybook', book: opened, journal: await openStoredBook(await storedShape(file, `${JOURNAL_FOLDER}/${STORYBOOK_JSON}`, journal), JOURNAL_KEYS) }
}

const BOOK_CHECKS: Record<string, (bundle: BookBundle) => void> = {
  '01-format-1.json': ({ book }) => expect(book.settings).toEqual({ layout: 'single', pageSize: 'half-letter' }),
  '02-first-zip.zip': ({ book }) => expect(book.settings).toEqual({ layout: 'booklet', pageSize: 'a5' }),
  '03-v0.23.0.zip': ({ book, journal }) => {
    expect(book.settings).toEqual({ layout: 'booklet', pageSize: 'a5', colors: { band: '#1f3d74' } })
    expect(journal).toMatchObject({ name: 'Tin Isles journal', numbers: { 'low-tide': 2, 'high-tide': 1 }, locked: true, settings: { columns: 3 } })
    expect(journal?.images['shell.png']).toMatch(/^data:image\/png/)
  },
}

describe('storybook files from older versions', () => {
  it('has a sample of every format version, each with its own checks', async () => {
    const versions = new Set(await Promise.all(bookFiles.map(async (file) => (await rawJson(`${BOOKS}/${file}`, STORYBOOK_JSON)).version)))
    expect([...versions].sort((a, b) => Number(a) - Number(b))).toEqual(Array.from({ length: STORYBOOK_VERSION }, (_, i) => i + 1))
    expect(Object.keys(BOOK_CHECKS)).toEqual(bookFiles)
  })

  describe.each(bookFiles)('%s', (file) => {
    it.each([
      ['opened as a file', openBookFile],
      ['opened from browser storage', openStoredBundle],
    ])('%s, keeps everything', async (_, open) => {
      const bundle = await open(file)
      expect(bundle.kind).toBe('storybook')
      expect(bundle.book).toMatchObject({ name: 'The Tin Isles', markdown: MARKDOWN })
      expect(bundle.book.images['map.png']).toMatch(/^data:image\/png;base64,iVBOR/)
      BOOK_CHECKS[file](bundle)
    })
  })

  it('keeps the links to a journal and a card set in browser storage', async () => {
    const { book } = await openBookFile('03-v0.23.0.zip')
    const links = { journalId: 'journal1', cardSetId: 'set1' }
    expect(await openStoredBook({ ...book, ...links }, STORYBOOK_KEYS)).toMatchObject(links)
  })

  it('moves the one storybook the first version stored to the list', async () => {
    const { name, markdown, images } = (await openBookFile('01-format-1.json')).book
    const store = browserStorage({ [LEGACY_STORYBOOK_KEY]: { name, markdown, images } })
    const art = new ImageStore(store, makeId, Date.now, 'storybook')
    const storybooks = new StorybookStore(store, makeId, art)
    const id = (await storybooks.migrateLegacy())!
    expect(await withArt((await storybooks.load(id))!, art)).toMatchObject({ name, markdown, images })
    expect((await storybooks.list()).map((m) => m.name)).toEqual([name])
  })
})
