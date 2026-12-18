import { afterEach, describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { emptyProject, parseProjectJson, projectToJson, stampVersion } from '../src/io/project'
import { setFromZip, setToZip } from '../src/io/setFile'
import { DEFAULT_SETTINGS } from '../src/types'
import { customTypeId, mergeCustomTypes, defaultCheckLabel, getTypeDef, isInEdition, isKnownType, isLandscape, resolveTypeId, useCustomTypes, type CustomType } from '../src/cardTypes'
import { trackerEntries } from '../src/templates/trackerCard'

const TYPES: CustomType[] = [
  { id: customTypeId('Ship'), label: 'Ship', color: '#2f6f8f', layout: 'bane' },
  { id: customTypeId('Bazaar'), label: 'Bazaar', color: '#7a5a3a', layout: 'tracker' },
]

describe('custom card types', () => {
  afterEach(() => useCustomTypes(() => []))

  it('are known only while the set that has them is open', () => {
    expect(isKnownType('Ship')).toBe(false)
    useCustomTypes(() => TYPES)
    expect(resolveTypeId('ship')).toBe('custom-ship')
    expect(getTypeDef('custom-ship')).toMatchObject({ label: 'Ship', color: '#2f6f8f', category: 'support', custom: 'bane' })
    expect(isInEdition('custom-ship', '1e')).toBe(true)
    expect(isInEdition('custom-ship', '2e')).toBe(true)
  })

  it('take their check label and orientation from the layout', () => {
    useCustomTypes(() => TYPES)
    expect(defaultCheckLabel('custom-ship')).toBe('Check to Defeat')
    expect(isLandscape('custom-bazaar')).toBe(true)
    expect(isLandscape('custom-ship')).toBe(false)
  })
})

describe('tracker list', () => {
  it('reads one entry per line, [x] checked', () => {
    expect(trackerEntries('Falsin Deek\n\n[x] Smiths of Wati\n[ ] Udjebet')).toEqual([
      { name: 'Falsin Deek', checked: false },
      { name: 'Smiths of Wati', checked: true },
      { name: 'Udjebet', checked: false },
    ])
  })
})

describe('custom types in files', () => {
  afterEach(() => useCustomTypes(() => []))

  const settings = { ...DEFAULT_SETTINGS, template: 'open2e', customTypes: TYPES }
  const project = () => ({
    ...emptyProject('Fleet', settings),
    cards: [
      blankCard({ id: 'a', type: 'custom-ship', name: 'Copper Cog', check: 'Craft 7' }),
      blankCard({ id: 'b', type: 'custom-bazaar', name: 'Harbor', subtype: 'Ship', list: 'Copper Cog\n[x] Tin Barge' }),
    ],
  })

  it('survive a set file', async () => {
    const opened = await setFromZip(await setToZip(project()))
    expect(opened.settings?.customTypes).toEqual(TYPES)
    expect(opened.cards.map((c) => [c.type, c.list])).toEqual([['custom-ship', ''], ['custom-bazaar', 'Copper Cog\n[x] Tin Barge']])
  })

  it('survive a JSON file and mark it as format 3', () => {
    const json = projectToJson(project(), false)
    expect(JSON.parse(json).version).toBe(3)
    const parsed = parseProjectJson(json)
    expect(parsed.settings?.customTypes).toEqual(TYPES)
    expect(parsed.cards.map((c) => c.type)).toEqual(['custom-ship', 'custom-bazaar'])
  })

  it('survive a CSV, by id or by name, while the set has them', () => {
    useCustomTypes(() => TYPES)
    const { cards, errors } = parseCsv(cardsToCsv([...project().cards, blankCard({ type: 'Ship', name: 'Plain Cog' })]))
    expect(errors).toEqual([])
    expect(cards.map((c) => c.type)).toEqual(['custom-ship', 'custom-bazaar', 'custom-ship'])
    expect(cards[1].list).toBe('Copper Cog\n[x] Tin Barge')
  })

  it('show up as unknown in a CSV going to a set without them', () => {
    const { cards, errors } = parseCsv(cardsToCsv(project().cards))
    expect(cards.map((c) => c.type)).toEqual(['custom-ship', 'custom-bazaar'])
    expect(errors).toHaveLength(2)
  })

  it('are merged, not replaced, when cards from a file are added', () => {
    const mine: CustomType = { id: 'custom-trader', label: 'Trader', color: '#6b4a8a', layout: 'support' }
    expect(mergeCustomTypes([mine, TYPES[0]], TYPES).map((t) => t.id)).toEqual(['custom-trader', 'custom-ship', 'custom-bazaar'])
    expect(mergeCustomTypes(undefined, undefined)).toEqual([])
  })

  it('come along when cards are copied from another set', async () => {
    const { app, importFromSet } = await import('../src/state.svelte')
    app.project = emptyProject('Target', { ...DEFAULT_SETTINGS, template: 'open2e' })
    useCustomTypes(() => app.project.settings.customTypes ?? [])
    importFromSet(project(), ['b'])
    expect(app.project.settings.customTypes).toEqual([TYPES[1]])
    expect(app.project.cards.map((c) => c.type)).toEqual(['custom-bazaar'])
  })

  it('make older versions of the app refuse the set', () => {
    expect(stampVersion(project()).version).toBe(3)
    expect(stampVersion({ ...project(), settings: { ...settings, customTypes: [] } }).version).toBe(1)
  })
})
