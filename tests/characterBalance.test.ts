import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { parseCharacterDeck } from '../src/character'
import { characterBalance, powerFeats } from '../src/characterBalance'
import { EMBER_CROWN_CARDS } from '../src/demoSet'
import { SAMPLE_CARDS } from '../src/samples'
import type { Card } from '../src/types'

const misses = (cards: Card[]) =>
  characterBalance(cards).flatMap(({ card, checks }) => checks.filter((c) => !c.ok).map((c) => `${card.type} ${card.roleName} ${c.label}: ${c.value}/${c.target}`))

describe('character balance', () => {
  it.each([
    ['Kaelen', SAMPLE_CARDS],
    ['Corvin', SAMPLE_CARDS],
    ['Edda Thorn', EMBER_CROWN_CARDS],
  ])('%s follows the rulebook numbers', (name, cards) => {
    const members = cards.filter((c) => c.name === name)
    expect(characterBalance(members).length).toBeGreaterThanOrEqual(3)
    expect(misses(members)).toEqual([])
  })

  it('reports what is off', () => {
    const front = blankCard({ type: 'character-front', characterDeck: parseCharacterDeck('Weapon 3 4; Blessing 4 5 6') })
    const skills = blankCard({ type: 'character-skills', handSize: '5', skills: 'Strength d12 +1\nMelee: Strength +1\nDexterity d12' })
    expect(misses([front, skills])).toEqual([
      'character-front  Cards in deck: 7/15',
      'character-front  Card feats: 3/10',
      'character-skills  Sum of skill dice: 24/42',
      'character-skills  d12 skills: 2/1',
      'character-skills  Skill feats: 1/15',
      'character-skills  Power feats: 0/4',
    ])
  })

  it('counts hand size, proficiency and power boxes as power feats', () => {
    const role = blankCard({ type: 'character-role', handSize: '5 6 7', proficiencies: 'Weapon, [ ] Heavy Armor', powers: 'Add 1d4 ([ ] 1d6).\n\n[] Draw a card.' })
    expect(powerFeats(role)).toBe(5)
  })

  it('handles empty cards and skips alt roles', () => {
    expect(characterBalance([blankCard({ type: 'character-front' })])[0].checks.map((c) => c.value)).toEqual([0, 0])
    expect(characterBalance([blankCard({ type: 'character-skills' })])[0].checks[0].value).toBe(0)
    expect(characterBalance([blankCard({ type: 'character-role-alt' })])).toEqual([])
  })
})
