import { describe, expect, it } from 'vitest'
import { emptyRoster, formatRoster, parseRoster, ROSTER_SIZE } from '../src/roster'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { blankCard } from '../src/cards'
import { isLandscape } from '../src/cardTypes'

describe('roster', () => {
  it('parses columns and rows split by |', () => {
    const roster = parseRoster('Criminal | Critter\nThug (0) | Spider (0)\n\n| Wererat (1)')
    expect(roster.columns).toEqual(['Criminal', 'Critter', '', '', '', ''])
    expect(roster.cells[0]).toEqual(['Thug (0)', 'Spider (0)', '', '', '', ''])
    expect(roster.cells[1]).toEqual(['', 'Wererat (1)', '', '', '', ''])
    expect(roster.cells).toHaveLength(ROSTER_SIZE)
  })

  it('reads objects', () => {
    const roster = parseRoster({ columns: ['A'], cells: [['x', 'y']] })
    expect(roster.columns[0]).toBe('A')
    expect(roster.cells[0].slice(0, 2)).toEqual(['x', 'y'])
    expect(roster.cells[5]).toEqual(['', '', '', '', '', ''])
  })

  it('formats empty as nothing and round-trips', () => {
    expect(formatRoster(emptyRoster())).toBe('')
    const roster = parseRoster('A | B\nx | y')
    expect(parseRoster(formatRoster(roster))).toEqual(roster)
  })

  it('round-trips through CSV and is landscape', () => {
    const card = blankCard({ name: 'Roster', type: 'bane-roster', roster: parseRoster('A | B\nThug (0) | Imp (1)') })
    const { cards, errors } = parseCsv(cardsToCsv([card]))
    expect(errors).toEqual([])
    expect(cards[0].type).toBe('bane-roster')
    expect(cards[0].roster).toEqual(card.roster)
    expect(isLandscape('Bane Roster')).toBe(true)
    expect(isLandscape('weapon')).toBe(false)
  })
})
