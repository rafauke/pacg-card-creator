import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { emptyProject, SET_VERSION, liftSharedSetMark, normalizeStoredProject, parseProjectJson, projectToJson } from '../src/io/project'
import { setMark } from '../src/cards'
import { DEFAULT_SETTINGS } from '../src/types'
import { CURRENT_SET_KEY, DEMO_SEEDED_KEY, LEGACY_PROJECT_KEY, SetStore, type SetKeyValueStore } from '../src/io/sets'
import { ImageStore, isImageRef, type ImageKeyValueStore } from '../src/io/imageStore'

function memoryStore(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(initial))
  const store: SetKeyValueStore & ImageKeyValueStore = {
    get: async <T>(k: string) => data.get(k) as T | undefined,
    set: async (k, v) => void data.set(k, v),
    del: async (k) => void data.delete(k),
    setMany: async (entries) => entries.forEach(([k, v]) => data.set(k, v)),
    delMany: async (keys) => keys.forEach((k) => data.delete(k)),
    keys: async () => [...data.keys()],
  }
  return { data, store }
}

function ids() {
  let n = 0
  return () => `set${++n}`
}

describe('set store', () => {
  it('seeds the demo set once, and not again after it is deleted', async () => {
    const { data, store } = memoryStore()
    const sets = new SetStore(store, ids(), new ImageStore(store, ids()))
    const demo = { ...emptyProject('Demo deck'), cards: [blankCard({ name: 'A' })] }
    const id = await sets.seedDemoOnce(demo)
    expect(id).toBe('set1')
    expect((await sets.list()).map((m) => m.name)).toEqual(['Demo deck'])
    expect(data.get(DEMO_SEEDED_KEY)).toBe(true)
    await sets.remove(id!)
    expect(await sets.seedDemoOnce(demo)).toBeNull()
    expect(await sets.list()).toEqual([])
  })

  it('seeds the first-run sets in order and marks the demo as seeded', async () => {
    const { data, store } = memoryStore()
    const sets = new SetStore(store, ids(), new ImageStore(store, ids()))
    const seeded = await sets.seedFirstRun([emptyProject('Ember'), emptyProject('Generic')])
    expect(seeded).toEqual(['set1', 'set2'])
    expect((await sets.list()).map((m) => m.name)).toEqual(['Ember', 'Generic'])
    expect(data.get(DEMO_SEEDED_KEY)).toBe(true)
    expect(await sets.seedDemoOnce(emptyProject('Generic'))).toBeNull()
  })

  it('saves, lists and removes sets', async () => {
    const { store } = memoryStore()
    const sets = new SetStore(store, ids(), new ImageStore(store, ids()))
    const a = { ...emptyProject('Core'), cards: [blankCard({ name: 'A' })] }
    await sets.save('x', a)
    await sets.save('y', emptyProject('Homebrew'))
    expect((await sets.list()).map((m) => [m.id, m.name, m.cards])).toEqual([
      ['x', 'Core', 1],
      ['y', 'Homebrew', 0],
    ])
    await sets.save('x', { ...a, name: 'Core set' })
    expect((await sets.list()).map((m) => m.name)).toEqual(['Core set', 'Homebrew'])
    expect(((await sets.load('x')) as { name: string }).name).toBe('Core set')
    expect((await sets.remove('x')).map((m) => m.id)).toEqual(['y'])
    expect(await sets.load('x')).toBeUndefined()
  })

  it('lists the card template of each set', async () => {
    const { store } = memoryStore()
    const sets = new SetStore(store, ids(), new ImageStore(store, ids()))
    await sets.save('x', emptyProject('First', { ...DEFAULT_SETTINGS, template: 'open1e' }))
    await sets.save('y', emptyProject('Second'))
    expect((await sets.list()).map((m) => m.template)).toEqual(['open1e', DEFAULT_SETTINGS.template])
  })

  it('turns the old single project into the first set', async () => {
    const legacy = { version: 1, settings: {}, cards: [blankCard({ name: 'Old' })], images: {} }
    const { data, store } = memoryStore({ [LEGACY_PROJECT_KEY]: legacy })
    const sets = new SetStore(store, ids(), new ImageStore(store, ids()))
    expect(await sets.migrateLegacy()).toBe('set1')
    expect(await sets.list()).toMatchObject([{ id: 'set1', name: 'My cards', cards: 1 }])
    expect(data.get(CURRENT_SET_KEY)).toBe('set1')
    expect(data.has(LEGACY_PROJECT_KEY)).toBe(false)
    expect(await sets.migrateLegacy()).toBeNull()
  })

  it('does nothing without an old project', async () => {
    const sets = new SetStore(memoryStore().store, ids(), new ImageStore(memoryStore().store, ids()))
    expect(await sets.migrateLegacy()).toBeNull()
    expect(await sets.list()).toEqual([])
  })
})

describe('set files', () => {
  it('keep the set name through save and open', () => {
    const p = { ...emptyProject('Goblin Week'), cards: [blankCard({ name: 'A' })] }
    const back = parseProjectJson(projectToJson(p, true))
    expect(back.name).toBe('Goblin Week')
    expect(back.cards.map((c) => c.name)).toEqual(['A'])
  })

  it('normalize stored projects without a name', () => {
    const p = normalizeStoredProject({ cards: [{ name: 'A', type: 'Story Bane', color: '#fff' }] }, 'Fallback')!
    expect(p.name).toBe('Fallback')
    expect(p.cards[0].type).toBe('story-bane')
    expect('color' in p.cards[0]).toBe(false)
    expect(normalizeStoredProject({ nope: 1 }, 'x')).toBeNull()
  })

  it('moves sets saved at the old 63 x 88 default to poker size, keeps other sizes', () => {
    const old = normalizeStoredProject({ cards: [], settings: { cardWidthMm: 63, cardHeightMm: 88 } }, 'x')!
    expect([old.settings.cardWidthMm, old.settings.cardHeightMm]).toEqual([63.5, 88.9])
    const custom = normalizeStoredProject({ cards: [], settings: { cardWidthMm: 70, cardHeightMm: 120 } }, 'x')!
    expect([custom.settings.cardWidthMm, custom.settings.cardHeightMm]).toEqual([70, 120])
  })
})

describe('set name and icon', () => {
  const settings = { ...DEFAULT_SETTINGS, setName: 'Homebrew', setIcon: 'icon.webp' }

  it('uses the set settings unless the card has its own name or icon', () => {
    expect(setMark(blankCard(), settings)).toEqual({ name: 'Homebrew', icon: 'icon.webp', logo: '' })
    expect(setMark(blankCard({ set: 'Promo' }), settings)).toEqual({ name: 'Promo', icon: '', logo: '' })
    expect(setMark(blankCard({ setIcon: 'other.webp' }), settings)).toEqual({ name: '', icon: 'other.webp', logo: '' })
  })

  it('uses the set logo only on cards without their own name or icon', () => {
    const withLogo = { ...settings, setLogo: ' logo.png ' }
    expect(setMark(blankCard(), withLogo).logo).toBe('logo.png')
    expect(setMark(blankCard({ set: 'Promo' }), withLogo).logo).toBe('')
  })

  it('moves a set name shared by every card of an old set into the set settings', () => {
    const cards = [blankCard({ set: 'Homebrew' }), blankCard({ set: 'Homebrew ' })]
    const lifted = liftSharedSetMark(cards, DEFAULT_SETTINGS, {})
    expect(lifted.settings.setName).toBe('Homebrew')
    expect(lifted.cards.map((c) => c.set)).toEqual(['', ''])
  })

  it('leaves mixed set names and already migrated sets alone', () => {
    const mixed = [blankCard({ set: 'A' }), blankCard({ set: 'B' })]
    expect(liftSharedSetMark(mixed, DEFAULT_SETTINGS, {}).cards).toBe(mixed)
    const same = [blankCard({ set: 'A' })]
    expect(liftSharedSetMark(same, DEFAULT_SETTINGS, { setName: '' }).cards).toBe(same)
  })

  it('migrates stored sets on load', () => {
    const project = normalizeStoredProject({ name: 'Old', settings: { style: 'pacg2e' }, cards: [blankCard({ set: 'Core', setIcon: 'core.webp' })] }, 'x')!
    expect([project.settings.setName, project.settings.setIcon, project.cards[0].set, project.cards[0].setIcon]).toEqual(['Core', 'core.webp', '', ''])
  })
})

const PNG = 'data:image/png;base64,iVBORw0KGgo='
const WEBP = 'data:image/webp;base64,UklGRg=='
const DAY_MS = 24 * 60 * 60 * 1000
const imageKeys = (data: Map<string, unknown>) => [...data.keys()].filter((k) => k.startsWith('pacg2e-img:'))

function storeWithImages(now = () => 0) {
  const { data, store } = memoryStore()
  const images = new ImageStore(store, ids(), now)
  return { data, store, images, sets: new SetStore(store, ids(), images) }
}

describe('set images', () => {
  it('stores each image once, outside the set, and reads it back unchanged', async () => {
    const { data, images, sets } = storeWithImages()
    await sets.save('a', { ...emptyProject('A'), images: { 'x.png': PNG, 'same.png': PNG, 'y.webp': WEBP, 'web.jpg': 'https://x/y.jpg' } })
    const saved = data.get('pacg2e-set:a') as { images: Record<string, string> }
    expect(saved.images['web.jpg']).toBe('https://x/y.jpg')
    expect(saved.images['x.png']).toBe(saved.images['same.png'])
    expect(isImageRef(saved.images['x.png'])).toBe(true)
    expect(imageKeys(data)).toHaveLength(2)
    expect(await images.dataUrl(saved.images['x.png'])).toBe(PNG)
    expect(await images.dataUrl(saved.images['y.webp'])).toBe(WEBP)
  })

  it('converts a set with its art inside when it is opened', async () => {
    const { data, images, sets } = storeWithImages()
    data.set('pacg2e-set:old', { ...emptyProject('Old'), images: { 'x.png': PNG } })
    const opened = (await sets.load('old')) as { images: Record<string, string> }
    expect(await images.dataUrl(opened.images['x.png'])).toBe(PNG)
    expect(data.get('pacg2e-set:old')).toEqual(opened)
  })

  it('reports a set it cannot read and leaves it as it was', async () => {
    const { data, sets } = storeWithImages()
    await sets.save('good', emptyProject('Good'))
    const badCard = { ...emptyProject('Bad card'), cards: [null] }
    const noCards = { version: 1, name: 'No cards' }
    data.set('pacg2e-set:badCard', badCard)
    data.set('pacg2e-set:noCards', noCards)
    expect(await sets.open('badCard')).toBeNull()
    expect(await sets.open('noCards')).toBeNull()
    expect(data.get('pacg2e-set:badCard')).toBe(badCard)
    expect(data.get('pacg2e-set:noCards')).toBe(noCards)
    expect((await sets.open('good'))?.name).toBe('Good')
    expect((await sets.open('missing'))?.cards).toEqual([])
  })

  it('refuses a set saved by a newer version and leaves it as it was', async () => {
    const { data, sets } = storeWithImages()
    const newer = { ...emptyProject('Newer'), version: SET_VERSION + 1, images: { 'x.png': PNG } }
    data.set('pacg2e-set:newer', newer)
    await expect(sets.open('newer')).rejects.toThrow(/newer version/)
    expect(data.get('pacg2e-set:newer')).toBe(newer)
    expect(imageKeys(data)).toEqual([])
  })

  it('reads stored sets without a version', async () => {
    const { data, sets } = storeWithImages()
    const { version: _version, ...unversioned } = emptyProject('Old')
    data.set('pacg2e-set:old', unversioned)
    expect((await sets.open('old'))?.version).toBe(1)
  })

  it('leaves the old set alone when the conversion cannot be written', async () => {
    const { data, store } = memoryStore()
    store.setMany = async () => {
      throw new Error('full')
    }
    const old = { ...emptyProject('Old'), images: { 'x.png': PNG } }
    data.set('pacg2e-set:old', old)
    const sets = new SetStore(store, ids(), new ImageStore(store, ids()))
    expect(await sets.load('old')).toEqual(old)
    expect(data.get('pacg2e-set:old')).toBe(old)
  })

  it('keeps an image it cannot decode as it was', async () => {
    const { data, sets } = storeWithImages()
    data.set('pacg2e-set:old', { ...emptyProject('Old'), images: { 'x.png': PNG, 'bad.png': 'data:image/png;base64,%%%' } })
    const opened = (await sets.load('old')) as { images: Record<string, string> }
    expect(opened.images['bad.png']).toBe('data:image/png;base64,%%%')
  })

  it('deletes the images of a deleted set, except the ones another set uses', async () => {
    const { data, sets } = storeWithImages()
    await sets.save('a', { ...emptyProject('A'), images: { 'x.png': PNG, 'y.webp': WEBP } })
    await sets.save('b', { ...emptyProject('B'), images: { 'z.png': PNG } })
    await sets.remove('a')
    const left = data.get('pacg2e-set:b') as { images: Record<string, string> }
    expect(imageKeys(data)).toEqual([`pacg2e-img:${left.images['z.png'].slice(4)}`])
    await sets.remove('b')
    expect(imageKeys(data)).toEqual([])
  })

  it('cleans up leftover images only after a day', async () => {
    let time = 0
    const { data, images, sets } = storeWithImages(() => time)
    await images.put({ 'left.png': PNG })
    time = DAY_MS / 2
    await sets.releaseImages([])
    expect(imageKeys(data)).toHaveLength(1)
    time = DAY_MS * 2
    await sets.releaseImages([])
    expect(imageKeys(data)).toEqual([])
  })
})
