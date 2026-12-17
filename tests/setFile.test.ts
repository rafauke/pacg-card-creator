import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { emptyProject, parseProjectJson, SET_VERSION } from '../src/io/project'
import { dataUrlBytes, fitWithin, mimeOfDataUrl } from '../src/io/images'
import { rawToZip, SET_JSON, setFromZip, setToZip } from '../src/io/setFile'

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const WEBP = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='

describe('image sizing', () => {
  it('fits the long side and keeps small images', () => {
    expect(fitWithin(4032, 3024, 2100)).toEqual({ w: 2100, h: 1575 })
    expect(fitWithin(1500, 3000, 2100)).toEqual({ w: 1050, h: 2100 })
    expect(fitWithin(800, 600, 2100)).toEqual({ w: 800, h: 600 })
  })

  it('reads data URL type and size', () => {
    expect(mimeOfDataUrl(PNG)).toBe('image/png')
    expect(dataUrlBytes(PNG)).toBe(70)
  })
})

describe('zip set files', () => {
  const project = {
    ...emptyProject('Goblin Week'),
    cards: [blankCard({ name: 'Raider', image: 'raider art.png' }), blankCard({ name: 'Linked', image: 'https://x/y.jpg' })],
    images: { 'raider art.png': WEBP, 'icon.png': PNG, 'remote.jpg': 'https://x/y.jpg' },
  }

  it('stores images as files and only names in set.json', async () => {
    const zip = await JSZip.loadAsync(await setToZip(project))
    expect(Object.keys(zip.files).sort()).toEqual(['images/', 'images/icon.png', 'images/raider_art.webp', SET_JSON])
    const json = JSON.parse(await zip.file(SET_JSON)!.async('string'))
    expect(json.imageFiles).toEqual({ 'raider art.png': 'images/raider_art.webp', 'icon.png': 'images/icon.png' })
    expect(json.images).toEqual({ 'remote.jpg': 'https://x/y.jpg' })
    expect(JSON.stringify(json)).not.toContain('base64')
  })

  it('writes stored images as files', async () => {
    const stored = { type: 'image/png', bytes: new Uint8Array([1, 2, 3]), added: 0 }
    const bytes = await setToZip({ ...project, images: { 'a.png': 'img:1', 'gone.png': 'img:2' } }, null, async (ref) => (ref === 'img:1' ? stored : null))
    expect((await setFromZip(bytes)).images).toEqual({ 'a.png': 'data:image/png;base64,AQID' })
  })

  it('refuses files from a newer version, reads files without one', async () => {
    const newer = { ...project, version: SET_VERSION + 1 }
    await expect(setFromZip(await rawToZip(SET_JSON, newer, async () => null))).rejects.toThrow(/newer version/)
    expect(() => parseProjectJson(JSON.stringify(newer))).toThrow(/newer version/)
    const { version: _version, ...unversioned } = project
    expect(parseProjectJson(JSON.stringify(unversioned)).cards).toHaveLength(2)
  })

  it('saves broken data as it is, with the art it can find', async () => {
    const image = { type: 'image/png', bytes: new Uint8Array([1, 2, 3]), added: 0 }
    const raw = { name: 'Bad', cards: [null, { name: 'A', odd: 1 }], images: { 'a.png': 'img:1', 'gone.png': 'img:2', 'odd.png': 5 } }
    const zip = await JSZip.loadAsync(await rawToZip(SET_JSON, raw, async (ref) => (ref === 'img:1' ? image : null)))
    expect(JSON.parse(await zip.file(SET_JSON)!.async('string'))).toEqual({ ...raw, images: { 'gone.png': 'img:2', 'odd.png': 5 }, imageFiles: { 'a.png': 'images/a.png' } })
    expect(await zip.file('images/a.png')!.async('uint8array')).toEqual(image.bytes)
    for (const odd of [null, 'text', { images: 'no' }]) {
      const oddZip = await JSZip.loadAsync(await rawToZip(SET_JSON, odd, async () => null))
      expect(JSON.parse(await oddZip.file(SET_JSON)!.async('string'))).toEqual(odd)
    }
  })

  it('round-trips cards, name and images', async () => {
    const back = await setFromZip(await setToZip(project))
    expect(back.name).toBe('Goblin Week')
    expect(back.cards.map((c) => c.image)).toEqual(['raider art.png', 'https://x/y.jpg'])
    expect(back.images).toEqual(project.images)
  })

  it('keeps two images with the same base name apart', async () => {
    const p = { ...project, images: { 'a.png': PNG, 'a.webp': WEBP, 'a.jpg': PNG } }
    const back = await setFromZip(await setToZip(p))
    expect(back.images).toEqual(p.images)
  })

  it('rejects a zip without set.json', async () => {
    const zip = new JSZip()
    zip.file('x.txt', 'hi')
    await expect(setFromZip(await zip.generateAsync({ type: 'uint8array' }))).rejects.toThrow(SET_JSON)
  })
})

describe('set file with a journal', () => {
  it('carries the linked journal in the zip', async () => {
    const journal = { name: 'Ember journal', markdown: ':::entry a\nA\n:::', images: {}, settings: { layout: 'single' as const, pageSize: 'half-letter' as const }, numbers: { a: 4 }, locked: true }
    const project = { ...emptyProject('Goblin Week'), cards: [blankCard({ name: 'Corvin', powers: 'Read [[a]].' })] }
    const zip = await JSZip.loadAsync(await setToZip(project, journal))
    expect(zip.file('journal/storybook.json')).toBeTruthy()
    const parsed = await setFromZip(await setToZip(project, journal))
    expect(parsed.journal).toEqual(journal)
    expect(parsed.cards[0].powers).toBe('Read [[a]].')
  })

  it('has no journal when none is linked', async () => {
    expect((await setFromZip(await setToZip(emptyProject('Plain')))).journal).toBeUndefined()
  })
})
