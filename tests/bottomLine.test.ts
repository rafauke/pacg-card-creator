import { describe, expect, it } from 'vitest'
import { cardBottomLine } from '../src/bottomLine'
import { DEFAULT_SETTINGS } from '../src/types'

const card = (licenseLine = '') => ({ licenseLine })

describe('line at the bottom of a card', () => {
  it("says it's a fan creation by default", () => {
    expect(cardBottomLine(card(), DEFAULT_SETTINGS)).toBe('This fan creation uses the Paizo Community Use Policy: paizo.com/licenses/communityuse')
  })

  it("uses the set's line, then the card's own", () => {
    const settings = { ...DEFAULT_SETTINGS, licenseLine: 'Set line' }
    expect(cardBottomLine(card(' '), settings)).toBe('Set line')
    expect(cardBottomLine(card('Card line'), settings)).toBe('Card line')
  })

  it("prints nothing when hidden, except a card's own line", () => {
    const settings = { ...DEFAULT_SETTINGS, licenseLine: 'Set line', hideBottomLine: true }
    expect(cardBottomLine(card(), settings)).toBe('')
    expect(cardBottomLine(card('Card line'), settings)).toBe('Card line')
  })
})
