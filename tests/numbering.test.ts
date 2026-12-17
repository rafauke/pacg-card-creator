import { describe, expect, it } from 'vitest'
import { blankCard, numberedCards } from '../src/cards'

describe('card numbers', () => {
  const all = [blankCard({ id: 'a' }), blankCard({ id: 'b', number: '7' }), blankCard({ id: 'c', number: '3/9' })]

  it('numbers by position out of the set size, ignoring saved numbers', () => {
    expect(numberedCards(all, all, true).map((c) => c.number)).toEqual(['1/3', '2/3', '3/3'])
  })

  it('numbers a single card by its place in the whole set', () => {
    expect(numberedCards([all[0]], all, true)[0].number).toBe('1/3')
  })

  it('leaves cards alone when off', () => {
    expect(numberedCards(all, all, false).map((c) => c.number)).toEqual(['', '7', '3/9'])
  })
})
