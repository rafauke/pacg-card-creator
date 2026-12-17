import { expect, it } from 'vitest'
import { matchesFilter } from '../src/cardFilter'
import { blankCard } from '../src/cards'

it('matches name, type id, type label and traits in any case', () => {
  const card = blankCard({ name: 'Ember Roster', type: 'bane-roster', traits: ['Fire'] })
  for (const q of ['', '  ', 'ember', 'bane-ro', 'bane ro', 'FIRE']) expect(matchesFilter(card, q)).toBe(true)
  expect(matchesFilter(card, 'water')).toBe(false)
})
