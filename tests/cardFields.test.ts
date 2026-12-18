import { describe, expect, it } from 'vitest'
import { blankCard, cardFromRecord } from '../src/cards'
import { CARD_TYPES } from '../src/cardTypes'
import { CARD_FIELDS } from '../src/io/cardFields'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { parseProjectJson } from '../src/io/project'
import { FILE_FORMAT_HTML, TRANSLATED_LINES } from '../src/help/fileFormat'
import { cardSlots, inLanguage, TEXT_FIELDS } from '../src/translation'
import { DEFAULT_SETTINGS } from '../src/types'
import { HELP_TOPICS } from '../src/help/topics'
import { searchHelp } from '../src/help/search'
import type { Card } from '../src/types'

const typeFor = (field: (typeof CARD_FIELDS)[number]) => field.types?.[0] ?? 'weapon'
const content = ({ id, number, ...rest }: Card) => rest

describe('card file format', () => {
  it('documents every card field', () => {
    const fields = Object.keys(blankCard()).filter((k) => k !== 'id' && k !== 'number')
    expect(CARD_FIELDS.map((f) => f.key).sort()).toEqual(fields.sort())
  })

  it('names only real card types', () => {
    const ids = CARD_TYPES.map((t) => t.id)
    for (const field of CARD_FIELDS) for (const type of field.types ?? []) expect(ids, field.column).toContain(type)
  })

  it.each(CARD_FIELDS)('example for $column imports into the field', (field) => {
    const card = cardFromRecord({ type: typeFor(field), [field.column]: field.example })
    const blank = cardFromRecord({ type: typeFor(field) })
    expect(card[field.key], field.column).not.toEqual(blank[field.key])
    expect(JSON.stringify(card[field.key]), field.column).not.toContain('\\\\n')
  })

  it.each(CARD_FIELDS)('$column reads the same from CSV, its JSON name and its JSON form', (field) => {
    const fromCsv = cardFromRecord({ type: typeFor(field), [field.column]: field.example })
    const byKey = cardFromRecord({ type: typeFor(field), [field.key]: field.example })
    expect(byKey[field.key]).toEqual(fromCsv[field.key])
    if (field.json) {
      const byJson = cardFromRecord({ type: typeFor(field), [field.key]: JSON.parse(field.json) })
      expect(byJson[field.key]).toEqual(fromCsv[field.key])
    }
  })

  it('a CSV with every example survives export and import', () => {
    const cards = CARD_FIELDS.map((field) => cardFromRecord({ name: field.column, type: typeFor(field), [field.column]: field.example }))
    cards.push(cardFromRecord({ name: 'Watchtower', type: 'location' }))
    const { cards: back, errors } = parseCsv(cardsToCsv(cards))
    expect(errors).toEqual([])
    expect(back.map(content)).toEqual(parseCsv(cardsToCsv(back)).cards.map(content))
    for (const field of CARD_FIELDS) {
      const card = back.find((c) => c.name === field.column)!
      if (field.key !== 'name' && field.key !== 'back') expect(card[field.key], field.column).toEqual(cards.find((c) => c.name === field.column)![field.key])
    }
  })

  const samples = [...FILE_FORMAT_HTML.matchAll(/<pre>([\s\S]*?)<\/pre>/g)].map((m) => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))

  it('the JSON sample in the help imports', () => {
    const { cards } = parseProjectJson(samples[0])
    expect(cards.map((c) => c.name)).toEqual(['Longsword', 'Goblin Raider'])
    expect(cards[1].count).toBe(3)
  })

  it('the translation sample in the help imports and prints translated', () => {
    const { cards, translations } = parseProjectJson(samples[1])
    const german = inLanguage(cards, DEFAULT_SETTINGS, translations!.German)
    expect(german.cards[0].name).toBe('Langschwert')
    expect(german.cards[0].powers).toBe('Lade auf, um 1d4 hinzuzufügen.')
    expect(german.cards[0].traits).toEqual(['Schwert', 'Nahkampf'])
    expect(german.cards[0].check).toContain('Stärke')
    expect(german.settings.frameWords).toMatchObject({ weapon: 'Waffe', 'check to acquire': 'Erwerbsprobe', powers: 'Fähigkeiten' })
  })

  it('documents every translated card text key', () => {
    const documented = [...TEXT_FIELDS.map((f) => f.key), ...TRANSLATED_LINES.map((l) => l.key)].map((k) => new RegExp(`^${k.split('.').map((part) => (/^[NRC]$/.test(part) ? '\\d+' : part)).join('\\.')}$`))
    const card = cardFromRecord(Object.fromEntries(CARD_FIELDS.map((f) => [f.column, f.example])))
    const rich = { ...card, proficiencies: 'Light Armor, [ ] Heavy Armor', skills: 'Strength d8\nMelee: Strength +2' }
    const keys = cardSlots(rich).map((s) => s.key)
    expect(keys).toEqual(expect.arrayContaining(['list.0', 'skills.1', 'proficiencies', 'wildcard.0.title', 'roster.0', 'roster.0.1']))
    for (const key of keys) expect(documented.some((r) => r.test(key)), key).toBe(true)
  })

  it('lists every column and type in the help', () => {
    for (const field of CARD_FIELDS) expect(FILE_FORMAT_HTML).toContain(`<code>${field.column}</code>`)
    for (const type of CARD_TYPES) expect(FILE_FORMAT_HTML).toContain(`<code>${type.id}</code>`)
    expect(HELP_TOPICS.find((t) => t.id === 'card-file-format')?.html).toBe(FILE_FORMAT_HTML)
    expect(searchHelp(HELP_TOPICS, 'json schema').map((r) => r.topic.id)).toContain('card-file-format')
  })
})
