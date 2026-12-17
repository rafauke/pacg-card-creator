import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { moveToIndex, sortCards } from '../src/order'

describe('card order', () => {
  const cards = [
    blankCard({ id: 'b2', type: 'blessing', name: 'Zeal', level: '2' }),
    blankCard({ id: 'm1', type: 'monster', name: 'Goblin', level: '1' }),
    blankCard({ id: 'c', type: 'character', name: 'Varian' }),
    blankCard({ id: 'b0', type: 'blessing', name: 'Abadar', level: '0' }),
    blankCard({ id: 'x', type: 'trap', name: 'Odd' }),
    blankCard({ id: 'l', type: 'location', name: 'Town' }),
    blankCard({ id: 'w', type: 'weapon', name: 'Dagger', level: '1' }),
    blankCard({ id: 'ar', type: 'character-role', name: 'Amiri' }),
    blankCard({ id: 'cs', type: 'character-skills', name: 'Varian' }),
    blankCard({ id: 'af', type: 'character-front', name: 'Amiri' }),
  ]
  const ids = (list: { id: string }[]) => list.map((c) => c.id)

  it('sorts by type in the set order, character cards as one group, keeping order inside', () => {
    expect(ids(sortCards(cards, 'type'))).toEqual(['m1', 'w', 'b2', 'b0', 'l', 'c', 'ar', 'cs', 'af', 'x'])
  })

  it('sorts by type, then level, then name, then type inside the character group', () => {
    expect(ids(sortCards(cards, 'type-level-name'))).toEqual(['m1', 'w', 'b0', 'b2', 'l', 'af', 'ar', 'c', 'cs', 'x'])
  })

  it('sorts by name and reverses', () => {
    expect(ids(sortCards(cards, 'name'))).toEqual(['b0', 'ar', 'af', 'w', 'm1', 'x', 'l', 'c', 'cs', 'b2'])
    expect(ids(sortCards(cards, 'reverse'))).toEqual(ids(cards).reverse())
  })

  it('moves an item to a clamped position', () => {
    expect(moveToIndex(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c'])
    expect(moveToIndex(['a', 'b', 'c', 'd'], 0, 99)).toEqual(['b', 'c', 'd', 'a'])
    expect(moveToIndex(['a', 'b', 'c', 'd'], 1, -5)).toEqual(['b', 'a', 'c', 'd'])
    expect(moveToIndex(['a', 'b'], 5, 0)).toEqual(['a', 'b'])
  })
})
