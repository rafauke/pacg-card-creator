import { describe, expect, it } from 'vitest'
import { formatCharacterDeck, parseCharacterDeck, parseHandSize, parseSkills } from '../src/character'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { blankCard } from '../src/cards'

describe('character deck list', () => {
  it('reads counts and feat counts per type', () => {
    const deck = parseCharacterDeck('Weapon 2 3; Spell 0/1/2; Armor 0; Blessing 7, 8, 9, 10; Monster 4')
    expect(deck.weapon).toBe('2 3')
    expect(deck.spell).toBe('0 1 2')
    expect(deck.blessing).toBe('7 8 9 10')
    expect(deck.item).toBe('')
    expect(formatCharacterDeck(deck)).toBe('Weapon 2 3; Spell 0 1 2; Armor 0; Blessing 7 8 9 10')
  })

  it('round-trips through CSV with the favored card', () => {
    const card = blankCard({ name: 'Kaelen', type: 'character-front', favoredCard: 'Blessing', cohort: 'Familiar', characterDeck: parseCharacterDeck('Weapon 2 3; Ally 3 4 5') })
    const [back] = parseCsv(cardsToCsv([card])).cards
    expect(back.type).toBe('character-front')
    expect(parseCsv(cardsToCsv([{ ...card, type: 'character' }])).cards[0].type).toBe('character-front')
    expect(parseCsv(cardsToCsv([{ ...card, type: 'role' }])).cards[0].type).toBe('character-role')
    expect(back.favoredCard).toBe('Blessing')
    expect(back.cohort).toBe('Familiar')
    expect(back.characterDeck).toEqual(card.characterDeck)
  })
})

describe('character skills', () => {
  it('groups skills under their attribute', () => {
    const groups = parseSkills('Strength d8 +1 +2 +3\nMelee: Strength +1\n\nDexterity D8 +1 +2\nAcrobatics: Dexterity +2\nCharisma d6 +1 +2')
    expect(groups).toHaveLength(6)
    expect(groups[0]).toEqual({ die: 'd8', feats: ['+1', '+2', '+3'], skills: ['Melee: Strength +1'] })
    expect(groups[1]).toEqual({ die: 'd8', feats: ['+1', '+2'], skills: ['Acrobatics: Dexterity +2'] })
    expect(groups[2]).toEqual({ die: '', feats: [], skills: [] })
    expect(groups[5].die).toBe('d6')
  })
})

describe('hand size', () => {
  it('reads a count and feat counts', () => {
    expect(parseHandSize('6 7 8')).toEqual({ count: '6', feats: ['7', '8'] })
  })

  it('reads explicit feat boxes without a count', () => {
    expect(parseHandSize('[ ] +1 [ ] +2')).toEqual({ count: '', feats: ['+1', '+2'] })
    expect(parseHandSize('6 [] 7')).toEqual({ count: '6', feats: ['7'] })
  })
})
