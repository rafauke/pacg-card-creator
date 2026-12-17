import { describe, expect, it } from 'vitest'
import { emptyWildcard, formatWildcard, parseWildcard, WILDCARD_SLOTS } from '../src/wildcard'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { blankCard } from '../src/cards'

describe('wildcard', () => {
  it('parses heading lines into slots and pads to 6', () => {
    const entries = parseWildcard('# Harrow of Books\nFirst line\nsecond line\n# Harrow of Keys\nText')
    expect(entries).toHaveLength(WILDCARD_SLOTS)
    expect(entries[0]).toEqual({ title: 'Harrow of Books', text: 'First line\nsecond line' })
    expect(entries[1]).toEqual({ title: 'Harrow of Keys', text: 'Text' })
    expect(entries[2]).toEqual({ title: '', text: '' })
  })

  it('reads objects and drops extra slots', () => {
    const raw = Array.from({ length: 8 }, (_, i) => ({ title: `T${i}`, text: `x${i}` }))
    const entries = parseWildcard(raw)
    expect(entries).toHaveLength(WILDCARD_SLOTS)
    expect(entries[5].title).toBe('T5')
  })

  it('keeps empty slots in the middle when formatting', () => {
    const entries = emptyWildcard()
    entries[0] = { title: 'A', text: 'one' }
    entries[2] = { title: 'C', text: 'three' }
    const text = formatWildcard(entries)
    expect(parseWildcard(text)).toEqual(entries)
  })

  it('round-trips through CSV', () => {
    const card = blankCard({ name: 'Omens', type: 'wildcard', wildcard: parseWildcard('# One\nFirst\n# Two\nSecond') })
    const { cards, errors } = parseCsv(cardsToCsv([card]))
    expect(errors).toEqual([])
    expect(cards[0].type).toBe('wildcard')
    expect(cards[0].wildcard).toEqual(card.wildcard)
  })
})
