import { describe, expect, it } from 'vitest'
import { cardFromRecord } from '../src/cards'
import { EMBER_CROWN_CARDS } from '../src/demoSet'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { deckTotals, formatDeckList, parseDeckList, splitLocationSections } from '../src/location'

describe('location cards', () => {
  it('parses deck lists from text and objects', () => {
    const deck = parseDeckList('Monster 3/4/5; barrier 1 2 3\nBlessing: 1/1/2')
    expect(deck.monster).toEqual(['3', '4', '5'])
    expect(deck.barrier).toEqual(['1', '2', '3'])
    expect(deck.blessing).toEqual(['1', '1', '2'])
    expect(deck.spell).toEqual(['', '', ''])
    expect(parseDeckList({ ally: [0, 1, 1] }).ally).toEqual(['0', '1', '1'])
  })

  it('adds up each location size', () => {
    expect(deckTotals(parseDeckList('Monster 3/4/5; Ally 0/x/1'))).toEqual([3, 4, 6])
    for (const card of EMBER_CROWN_CARDS.filter((c) => c.type === 'location')) expect(deckTotals(card.deck)).toEqual([6, 9, 12])
  })

  it('formats only filled rows', () => {
    expect(formatDeckList(parseDeckList('Monster 3/4/5; Ally 0/1/1'))).toBe('Monster 3/4/5; Ally 0/1/1')
  })

  it('splits old heading-style powers into sections', () => {
    expect(splitLocationSections('# At this location\nA\n# To close or to guard\nB\n# When closed\nC')).toEqual({
      atLocation: 'A',
      toClose: 'B',
      whenClosed: 'C',
    })
    expect(splitLocationSections('plain text')).toBeNull()
    const card = cardFromRecord({ name: 'X', type: 'Location', powers: '# At this location\nA\n# When closed\nC' })
    expect([card.atLocation, card.whenClosed, card.powers]).toEqual(['A', 'C', ''])
  })

  it('round-trips through CSV', () => {
    const card = cardFromRecord({
      name: 'Old Mill',
      type: 'location',
      at_this_location: 'A',
      to_close: 'B',
      when_closed: 'C',
      deck_list: 'Monster 2/3/4; Blessing 1/1/2',
    })
    const [back] = parseCsv(cardsToCsv([card])).cards
    expect([back.atLocation, back.toClose, back.whenClosed]).toEqual(['A', 'B', 'C'])
    expect(back.deck.monster).toEqual(['2', '3', '4'])
    expect(back.deck.blessing).toEqual(['1', '1', '2'])
  })
})
