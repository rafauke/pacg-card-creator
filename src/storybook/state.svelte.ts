import { del, get, set, setMany } from '../io/appStorage'
import { tick, untrack } from 'svelte'
import { SAMPLE_JOURNAL, SAMPLE_JOURNAL_NAME, SAMPLE_STORYBOOK, SAMPLE_STORYBOOK_NAME } from './sample'
import { DEFAULT_STORYBOOK_SETTINGS, STORYBOOK_JSON, type Storybook } from './file'
import { JOURNAL_KEYS, STORYBOOK_KEYS, StorybookStore, type ShelfKeys, type StorybookMeta } from './store'
import { entryNames, numberEntries, parseKeywords, sameNumbers } from './journal'
import { newId } from '../cards'
import { askDeleteUnreadable } from '../askUnreadable'
import { app, createSetFrom, demoProject, firstEditionDemoProject, loadOtherSet, loadPersisted, openCardInSet, openFirstReadable, prepareAndStore, setStatus } from '../state.svelte'
import type { Card, Project } from '../types'
import { blankCard } from '../cards'
import { resolveTypeId } from '../cardTypes'
import { cardIndex, type CardIndex } from './cardLinks'
import { emptyProject } from '../io/project'
import { EMBER_CROWN_SET_MARK, EMBER_CROWN_SET_NAME, emberCrownCards } from '../demoSet'
import { readFileDataUrl } from '../io/download'
import { resizeSummary } from '../io/images'
import { imageLibrary, journalImages, storybookImages } from '../io/imageLibrary'
import type { ImageStore } from '../io/imageStore'
import { ImageUrls } from '../io/imageUrls'
import { protectAfterEdit } from '../io/storageProtection'
import type { SuggestionSources } from '../suggest/match'
import { cardSuggestions, entrySuggestions, keywordSuggestions } from '../suggest/sources'

export type { Storybook } from './file'

export type AppMode = 'cards' | 'storybook' | 'journal'
export type BookKind = 'storybook' | 'journal'

const MODE_KEY = 'pacg-mode'
const LOW_INK_KEY = 'pacg-storybook-low-ink'
const MODES: AppMode[] = ['cards', 'storybook', 'journal']
const IMAGE_MAX_PX = 2400

export const ui = $state<{ mode: AppMode; lowInk: boolean; returnTo?: string; pendingReturn?: string }>({
  mode: MODES.find((m) => m === localStorage.getItem(MODE_KEY)) ?? 'cards',
  lowInk: localStorage.getItem(LOW_INK_KEY) === '1',
})

export function setMode(mode: AppMode) {
  ui.mode = mode
  localStorage.setItem(MODE_KEY, mode)
}

export function setLowInk(on: boolean) {
  ui.lowInk = on
  localStorage.setItem(LOW_INK_KEY, on ? '1' : '0')
}

export function bookImageName(fileName: string, taken: string[]): string {
  const clean = fileName.trim().replace(/\s+/g, '-').replace(/[^\w.-]/g, '') || 'image.png'
  if (!taken.includes(clean)) return clean
  const dot = clean.lastIndexOf('.')
  const base = dot > 0 ? clean.slice(0, dot) : clean
  const ext = dot > 0 ? clean.slice(dot) : ''
  let n = 2
  while (taken.includes(`${base}-${n}${ext}`)) n++
  return `${base}-${n}${ext}`
}

export class Shelf {
  book = $state<Storybook>() as Storybook
  id = $state('')
  list = $state<StorybookMeta[]>([])
  caretLine = $state(0)
  private store: StorybookStore
  private saveTimer: ReturnType<typeof setTimeout> | undefined
  private pendingSave: (() => Promise<void>) | undefined
  private urls: ImageUrls

  constructor(
    readonly kind: BookKind,
    keys: ShelfKeys,
    private sampleText: string,
    private sampleName: string,
    private images: ImageStore,
  ) {
    this.store = new StorybookStore({ get, set, del, setMany }, newId, images, keys)
    this.urls = new ImageUrls((ref) => images.read(ref))
    this.book = this.sample()
  }

  get noun() {
    return this.kind === 'journal' ? 'journal' : 'storybook'
  }

  get Noun() {
    return this.kind === 'journal' ? 'Journal' : 'Storybook'
  }

  sample(): Storybook {
    const book: Storybook = { name: this.sampleName, markdown: this.sampleText, images: {}, settings: { ...DEFAULT_STORYBOOK_SETTINGS } }
    if (this.kind === 'journal') book.numbers = numberEntries(entryNames(this.sampleText), {})
    return book
  }

  blank(name: string): Storybook {
    return { name, markdown: `# ${name}\n\n`, images: {}, settings: { ...DEFAULT_STORYBOOK_SETTINGS } }
  }

  async loadCopy(id: string): Promise<Storybook | null> {
    const book = await this.store.load(id)
    if (book) await this.urls.load(Object.values(book.images))
    return book
  }

  imageUrl(src: string): string {
    return this.urls.urlOf(src)
  }

  releaseUrls(otherBooks: (Storybook | null)[] = []) {
    this.urls.keepOnly([this.book, ...otherBooks].flatMap((book) => Object.values(book?.images ?? {})))
  }

  private cancelPendingSave() {
    clearTimeout(this.saveTimer)
    this.pendingSave = undefined
  }

  async flushSave() {
    const run = this.pendingSave
    this.cancelPendingSave()
    if (run) await run()
  }

  private nameOf(id: string) {
    return this.list.find((m) => m.id === id)?.name ?? this.Noun
  }

  private async open(id: string): Promise<boolean> {
    const name = this.nameOf(id)
    const book = await this.store.open(id, this.blank(name))
    if (!book) {
      setStatus(`Could not open the ${this.noun} "${name}". It's still saved, unchanged.`)
      return false
    }
    await this.urls.load(Object.values(book.images))
    this.book = book
    this.id = id
    this.caretLine = 0
    await this.store.setCurrent(id)
    return true
  }

  private openFirst(current: string | undefined, fallback: () => Storybook) {
    return openFirstReadable(this.list.map((m) => m.id), current, (id) => this.open(id), () => this.add(fallback()), () => this.book.name)
  }

  private async add(book: Storybook): Promise<string> {
    await this.flushSave()
    const id = newId()
    this.list = await this.store.save(id, book)
    await this.open(id)
    return id
  }

  async load(makeSample: () => Storybook = () => this.sample()) {
    try {
      await this.store.migrateLegacy()
      this.list = await this.store.list()
      await this.openFirst(await this.store.current(), makeSample)
    } catch {
      this.book = makeSample()
    }
  }

  async switchTo(id: string): Promise<boolean> {
    if (id === this.id) return true
    await this.flushSave()
    if (!(await this.open(id))) return false
    setStatus(`Opened ${this.noun} "${this.book.name}"`)
    return true
  }

  async pickFromMenu(id: string) {
    if (!(await this.switchTo(id))) await this.offerToDelete(id)
  }

  private async offerToDelete(id: string) {
    const name = this.nameOf(id)
    if (!(await askDeleteUnreadable({ noun: this.noun, name, jsonName: STORYBOOK_JSON, readRaw: () => this.store.raw(id) }))) return
    await this.removeStored(id)
    setStatus(`Deleted ${this.noun} "${name}"`)
  }

  private async removeStored(id: string) {
    if (this.kind === 'journal') localStorage.removeItem(`pacg-keywords:${id}`)
    this.list = await this.store.remove(id)
  }

  async create(name: string) {
    await this.add(this.blank(name))
    setStatus(`Created ${this.noun} "${name}"`)
  }

  async addBook(book: Storybook): Promise<string> {
    const id = await this.add(book)
    protectAfterEdit()
    setStatus(`Opened "${book.name}" as a new ${this.noun}`)
    return id
  }

  async saveCopy(book: Storybook): Promise<string> {
    const id = newId()
    this.list = await this.store.save(id, book)
    return id
  }

  async saveOrReuse(book: Storybook): Promise<string> {
    const same = (b: Storybook | null) => !!b && b.markdown === book.markdown && JSON.stringify(b.numbers ?? {}) === JSON.stringify(book.numbers ?? {})
    for (const meta of this.list.filter((m) => (m.id === this.id ? this.book.name : m.name) === book.name)) {
      if (same(meta.id === this.id ? this.book : await this.store.load(meta.id))) return meta.id
    }
    return this.saveCopy(book)
  }

  async duplicate() {
    const copy = $state.snapshot(this.book) as Storybook
    await this.add({ ...copy, name: `${copy.name} (copy)` })
    setStatus(`Duplicated as "${this.book.name}"`)
  }

  rename(name: string) {
    this.book.name = name
  }

  async deleteCurrent() {
    const name = this.book.name
    this.cancelPendingSave()
    await this.removeStored(this.id)
    await this.openFirst(undefined, () => this.sample())
    setStatus(`Deleted ${this.noun} "${name}"`)
  }

  startAutosave() {
    let watchedId = ''
    $effect.root(() => {
      $effect(() => {
        const snap = $state.snapshot(this.book) as Storybook
        const id = this.id
        if (!id) return
        if (id === watchedId) protectAfterEdit()
        watchedId = id
        this.cancelPendingSave()
        const run = async () => {
          try {
            const list = await this.store.save(id, snap)
            if (id === this.id) this.list = list
          } catch {
            setStatus(`${this.Noun} autosave failed (storage full?)`)
          }
        }
        this.pendingSave = run
        this.saveTimer = setTimeout(() => {
          this.pendingSave = undefined
          run()
        }, 400)
      })
      if (this.kind === 'journal') {
        $effect(() => {
          const names = entryNames(this.book.markdown)
          const locked = !!this.book.locked
          const previous = untrack(() => $state.snapshot(this.book.numbers) ?? {})
          const next = numberEntries(names, previous, Math.random, locked)
          if (!sameNumbers(next, previous)) this.book.numbers = next
        })
      }
    })
  }

  reshuffle() {
    if (this.book.locked) return
    this.book.numbers = numberEntries(entryNames(this.book.markdown), {})
    setStatus('Entry numbers dealt again')
  }

  async addImages(files: Iterable<File>): Promise<string[]> {
    const sources: [string, () => Promise<string>][] = []
    const taken = Object.keys(this.book.images)
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue
      const name = bookImageName(f.name || `pasted-${Date.now()}.png`, taken)
      taken.push(name)
      sources.push([name, () => readFileDataUrl(f)])
    }
    if (!sources.length) return []
    const { images, resized, failed } = await prepareAndStore(sources, Math.max(IMAGE_MAX_PX, app.project.settings.maxImagePx), this.images)
    await this.urls.load(Object.values(images))
    Object.assign(this.book.images, images)
    const summary = resizeSummary(resized, failed)
    const names = Object.keys(images)
    setStatus(`Added ${names.join(', ')}${summary ? `; ${summary}` : ''}`)
    return names
  }

  async removeImage(name: string) {
    const src = this.book.images[name]
    delete this.book.images[name]
    await tick()
    await this.flushSave()
    await this.store.releaseImages([src]).catch(() => undefined)
  }
}

export const storybook = new Shelf('storybook', STORYBOOK_KEYS, SAMPLE_STORYBOOK, SAMPLE_STORYBOOK_NAME, storybookImages)
export const journal = new Shelf('journal', JOURNAL_KEYS, SAMPLE_JOURNAL, SAMPLE_JOURNAL_NAME, journalImages)
export const setArtUrls = new ImageUrls((ref) => imageLibrary.read(ref))

const journalCopies = $state<Record<string, Storybook | null>>({})

export function releaseImageUrls(setArt: string[]) {
  storybook.releaseUrls()
  journal.releaseUrls(Object.values(journalCopies))
  setArtUrls.keepOnly(setArt)
}

export function journalById(id: string | undefined): Storybook | null {
  if (!id) return null
  if (id === journal.id) return journal.book
  return journalCopies[id] ?? null
}

export function linkedJournal(): Storybook | null {
  return journalById(storybook.book.journalId)
}

export function setJournal(): Storybook | null {
  return journalById(app.project.settings.journalId || undefined)
}

export function cardJournal(): { numbers?: Record<string, number>; keywords: string[] } | undefined {
  const linked = setJournal()
  if (!linked) return undefined
  return { numbers: $state.snapshot(linked.numbers), keywords: parseKeywords(linked.markdown) }
}

const cardSetCopies = $state<Record<string, Project | null>>({})

function setJournalId(setId: string): string | undefined {
  if (setId === app.setId) return app.project.settings.journalId || undefined
  return app.sets.find((m) => m.id === setId)?.journalId
}

export function cardSetIdFor(shelf: Shelf): string | undefined {
  const chosen = shelf.book.cardSetId
  if (chosen) return app.sets.some((m) => m.id === chosen) ? chosen : undefined
  const journalId = shelf.kind === 'journal' ? shelf.id : shelf.book.journalId
  if (!journalId) return undefined
  return app.sets.find((m) => setJournalId(m.id) === journalId)?.id
}

let copiesFor = ''

export function ensureCardSet(id: string | undefined) {
  if (copiesFor !== app.setId) {
    for (const key of Object.keys(cardSetCopies)) delete cardSetCopies[key]
    copiesFor = app.setId
  }
  if (!id || id === app.setId || id in cardSetCopies) return
  cardSetCopies[id] = null
  loadOtherSet(id).then((p) => {
    cardSetCopies[id] = p
  })
}

export function cardSetById(id: string | undefined): Project | null {
  if (!id) return null
  if (id === app.setId) return app.project
  return cardSetCopies[id] ?? null
}

export function cardIndexFor(project: Project | null): CardIndex | undefined {
  return project ? cardIndex(project.cards.map((c) => ({ id: c.id, name: c.name, type: c.type }))) : undefined
}

export function journalInfo(id: string | undefined): { numbers?: Record<string, number>; keywords: string[] } | undefined {
  const j = journalById(id)
  return j ? { numbers: $state.snapshot(j.numbers), keywords: parseKeywords(j.markdown) } : undefined
}

const PICK_JOURNAL_FOR_SET = 'No journal linked. Pick one in Set settings.'
const PICK_JOURNAL_FOR_BOOK = 'No journal linked. Pick one above the preview.'
const NO_ENTRIES = 'The journal has no entries yet.'
const NO_KEYWORDS = 'The journal has no keywords yet.'

export function cardTextSuggestions(): SuggestionSources {
  const linked = setJournal()
  return {
    entry: () => ({ items: linked ? entrySuggestions(entryNames(linked.markdown), linked.numbers) : [], empty: linked ? NO_ENTRIES : PICK_JOURNAL_FOR_SET }),
    keyword: () => ({ items: linked ? keywordSuggestions(parseKeywords(linked.markdown)) : [], empty: linked ? NO_KEYWORDS : PICK_JOURNAL_FOR_SET }),
  }
}

export function bookSuggestions(shelf: Shelf): SuggestionSources {
  const source = shelf.kind === 'journal' ? shelf.book : linkedJournal()
  return {
    entry: () => {
      const own = entryNames(shelf.book.markdown)
      const names = new Set([...own, ...(source ? entryNames(source.markdown) : [])])
      return { items: entrySuggestions([...names], source?.numbers), empty: source ? NO_ENTRIES : PICK_JOURNAL_FOR_BOOK }
    },
    keyword: () => ({ items: source ? keywordSuggestions(parseKeywords(source.markdown)) : [], empty: source ? NO_KEYWORDS : PICK_JOURNAL_FOR_BOOK }),
    card: () => {
      const project = cardSetById(cardSetIdFor(shelf))
      return { items: cardSuggestions(project?.cards ?? []), empty: project ? 'The card set has no cards yet.' : 'No card set linked. Pick one under Cards above the preview.' }
    },
  }
}

export async function openCard(setId: string, cardId: string, from?: string) {
  if (!(await openCardInSet(setId, cardId))) return
  ui.pendingReturn = from
  setMode('cards')
}

export async function createCardInSet(setId: string, name: string, type: string, from?: string) {
  const card: Card = blankCard({ name, type: resolveTypeId(type) ?? (type || 'story-bane'), level: '1' })
  if (!(await openCardInSet(setId, card.id, card))) return
  ui.pendingReturn = from
  setMode('cards')
  setStatus(`Added the card "${name}"; fill it in`)
}

export function journalUsers(id: string): string[] {
  const books = storybook.list.filter((m) => (m.id === storybook.id ? storybook.book.journalId : m.journalId) === id).map((m) => `storybook "${m.id === storybook.id ? storybook.book.name : m.name}"`)
  const sets = app.sets.filter((m) => (m.id === app.setId ? app.project.settings.journalId : m.journalId) === id).map((m) => `card set "${m.id === app.setId ? app.project.name : m.name}"`)
  return [...books, ...sets]
}

async function sampleJournalId(): Promise<string> {
  const existing = journal.list.find((m) => m.name === journal.sample().name)
  if (existing) return existing.id
  return journal.saveCopy(journal.sample())
}

function emberCrownProject(journalId: string): Project {
  const project = emptyProject(EMBER_CROWN_SET_NAME)
  return { ...project, settings: { ...project.settings, setName: EMBER_CROWN_SET_MARK, journalId }, cards: emberCrownCards(newId) }
}

export async function addEmberCrownSet() {
  await createSetFrom(emberCrownProject(await sampleJournalId()))
  setStatus(`Added the set "${EMBER_CROWN_SET_NAME}", linked to the journal "${journal.sample().name}"`)
}

export async function addSampleStorybook() {
  const journalId = await sampleJournalId()
  await storybook.addBook({ ...storybook.sample(), journalId })
}

export async function loadAll() {
  await journal.load()
  await loadPersisted(async () => [emberCrownProject(await sampleJournalId()), demoProject(), firstEditionDemoProject()])
  const journalId = journal.list.find((m) => m.name === journal.sample().name)?.id
  const cardSetId = app.sets.find((m) => m.name === EMBER_CROWN_SET_NAME && m.journalId === journalId)?.id
  await storybook.load(() => ({ ...storybook.sample(), journalId, cardSetId }))
}

export function startBookAutosave() {
  storybook.startAutosave()
  journal.startAutosave()
  $effect.root(() => {
    $effect(() => {
      const open = journal.id
      const wanted = [storybook.book.journalId, app.project.settings.journalId].filter((id): id is string => !!id && id !== open)
      void journal.list
      for (const id of new Set(wanted)) {
        journal.flushSave().then(() =>
          journal.loadCopy(id).then((book) => {
            journalCopies[id] = book
          }),
        )
      }
    })
  })
}
