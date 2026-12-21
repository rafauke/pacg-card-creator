import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { linkCharactersByName } from '../src/characterLink'
import { DEFAULT_BACK, expandItems, hasBacks, mirroredColumn, printHint, turnsBackOver, printItems, sheetItems, singleCardItems, type PrintItem } from '../src/export/duplex'
import type { Card } from '../src/types'

let n = 0
const makeId = () => `id${++n}`

function label(side: Card | typeof DEFAULT_BACK | null): string {
  if (side === null) return '-'
  if (side === DEFAULT_BACK) return 'BACK'
  return side.roleName || side.type
}

const show = (items: PrintItem[]) => items.map((i) => `${label(i.front)} / ${label(i.back)}`)

function set(): Card[] {
  return linkCharactersByName([
    blankCard({ name: 'Rat', type: 'monster' }),
    blankCard({ name: 'Edda', type: 'character-front' }),
    blankCard({ name: 'Edda', type: 'character-skills' }),
    blankCard({ name: 'Edda', type: 'character-role', roleName: 'R1' }),
    blankCard({ name: 'Edda', type: 'character-role', roleName: 'R2' }),
    blankCard({ name: 'Edda', type: 'character-role', roleName: 'R3' }),
    blankCard({ name: 'Pact', type: 'character-role-alt-front' }),
    blankCard({ name: 'Pact', type: 'character-role-alt', roleName: 'A1' }),
    blankCard({ name: 'Lone', type: 'character-role', roleName: 'L1' }),
  ], makeId)
}

describe('double-sided characters', () => {
  it('prints front with skills, roles in pairs, an odd role with the card back, alt front with alt role', () => {
    expect(show(printItems(set(), { doubleSided: true, cardBacks: false }))).toEqual([
      'monster / -',
      'character-front / character-skills',
      'R1 / R2',
      'R3 / BACK',
      'character-role-alt-front / A1',
      'L1 / -',
    ])
  })

  it('gives every other card the card back when card backs are on', () => {
    const items = printItems(set(), { doubleSided: true, cardBacks: true })
    expect(show(items)[0]).toBe('monster / BACK')
    expect(show(items)[5]).toBe('L1 / BACK')
  })

  it('places a pair where its first card is, even if the back side comes first in the list', () => {
    const cards = set()
    const [rat, front, skills] = cards
    const reordered = [rat, skills, front, ...cards.slice(3)]
    expect(show(printItems(reordered, { doubleSided: true, cardBacks: false })).slice(0, 2)).toEqual(['monster / -', 'character-front / character-skills'])
  })

  it('leaves the old behavior when off', () => {
    expect(show(printItems(set(), { doubleSided: false, cardBacks: false }))).toHaveLength(9)
    expect(hasBacks(printItems(set(), { doubleSided: false, cardBacks: false }))).toBe(false)
    expect(printItems(set(), { doubleSided: false, cardBacks: true }).every((i) => i.back === DEFAULT_BACK)).toBe(true)
  })

  it('repeats a pair by its front card copies', () => {
    const cards = set()
    cards[1].count = 2
    expect(show(expandItems(printItems(cards, { doubleSided: true, cardBacks: false }), true)).slice(1, 3)).toEqual(['character-front / character-skills', 'character-front / character-skills'])
  })

  it('mirrors columns for long-edge flipping', () => {
    expect([0, 1, 2].map((c) => mirroredColumn(c, 3))).toEqual([2, 1, 0])
  })
})

describe('double-sided pages first', () => {
  const opts = { useCount: true, doubleSided: true }

  it('moves cards with a back to the front and keeps the order otherwise', () => {
    expect(show(sheetItems(set(), false, opts))).toEqual([
      'character-front / character-skills',
      'R1 / R2',
      'R3 / BACK',
      'character-role-alt-front / A1',
      'monster / -',
      'L1 / -',
    ])
  })

  it('adds card backs to the 1 per page PDF only when something is double-sided', () => {
    const plain = [blankCard({ name: 'Rat', type: 'monster' })]
    expect(hasBacks(singleCardItems(plain, true, { useCount: true, doubleSided: false }))).toBe(false)
    expect(hasBacks(sheetItems(plain, true, { useCount: true, doubleSided: false }))).toBe(true)
  })

  it('says which pages to print double-sided', () => {
    const items = sheetItems(set(), false, opts)
    expect(printHint(items, 1)).toBe('Print in two goes: pages 1-8 double-sided (flip on the long edge), pages 9-10 one-sided.')
    expect(printHint(items, 5)).toBe('Print in two goes: pages 1-2 double-sided (flip on the long edge), page 3 one-sided.')
    expect(printHint(items, 9)).toBe('Print double-sided, flip on the long edge.')
    expect(printHint(sheetItems(set(), false, { useCount: true, doubleSided: false }), 9)).toBe('')
  })
})

describe('backs of sideways cards', () => {
  it('turns the back of 1e character cards and bane rosters, not upright cards', () => {
    expect(turnsBackOver(blankCard({ type: 'character-skills' }), '1e')).toBe(true)
    expect(turnsBackOver(blankCard({ type: 'character-role' }), '1e')).toBe(true)
    expect(turnsBackOver(blankCard({ type: 'bane-roster' }), '2e')).toBe(true)
    expect(turnsBackOver(blankCard({ type: 'character-skills' }), '2e')).toBe(false)
    expect(turnsBackOver(blankCard({ type: 'location' }), '1e')).toBe(false)
  })
})
