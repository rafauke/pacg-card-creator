import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { SAMPLE_CARDS, upgradeSampleCards } from '../src/samples'
import { EMBER_CROWN_CARDS } from '../src/demoSet'
import { CARD_TYPES, isInEdition } from '../src/cardTypes'

describe('upgradeSampleCards', () => {
  it('replaces old sample text and keeps edited cards', () => {
    const grasp = SAMPLE_CARDS.find((c) => c.name === 'Shocking Grasp')!
    const old = blankCard({
      name: 'Shocking Grasp',
      check: 'Arcane 6',
      powers:
        'Banish this card to determine your skill for a combat check against a local bane; use your **Arcane** skill + 2d4.\n---\n*Recharge this card if you are proficient.*',
    })
    const edited = blankCard({ name: 'Goblin Raider', powers: 'My own text' })
    expect(upgradeSampleCards([old, edited])).toBe(2)
    expect(old.powers).toBe(grasp.powers)
    expect(old.check).toBe(grasp.check)
    expect(edited.powers).toBe('My own text')
  })

  it('upgrades unedited location text', () => {
    const mill = SAMPLE_CARDS.find((c) => c.name === 'Old Mill')!
    const old = blankCard({ name: 'Old Mill', type: 'location', toClose: 'Succeed at a Strength 8 check.', whenClosed: 'Each character may draw a card.' })
    expect(upgradeSampleCards([old])).toBe(2)
    expect(old.toClose).toBe(mill.toClose)
    expect(old.whenClosed).toBe(mill.whenClosed)
  })

  it.each(['Goblin Raider', 'Marrow', 'Rioting Crowd'])('updates 1e terms on %s', (name) => {
    const current = SAMPLE_CARDS.find((c) => c.name === name)!
    const old = { ...current, powers: current.powers.replace('random other location', 'random open location') }
    expect(old.powers).not.toBe(current.powers)
    expect(upgradeSampleCards([old])).toBe(1)
    expect(old.powers).toBe(current.powers)
  })

  it('gives cohorts, scourges and alt role fronts of both demos level 0', () => {
    const all = [...SAMPLE_CARDS, ...EMBER_CROWN_CARDS]
    const current = all.filter((c) => ['cohort', 'scourge', 'character-role-alt-front'].includes(c.type))
    expect(current.every((c) => c.level === '0')).toBe(true)
    const old = current.map((c) => ({ ...c, level: '' }))
    expect(upgradeSampleCards(old, all)).toBe(current.length)
    expect(old.every((c) => c.level === '0')).toBe(true)
  })

  it('leaves only the bane roster without a level', () => {
    const blank = [...SAMPLE_CARDS, ...EMBER_CROWN_CARDS].filter((c) => !c.level.trim())
    expect(new Set(blank.map((c) => c.type))).toEqual(new Set(['bane-roster']))
  })

  it('leaves current samples alone', () => {
    const cards = SAMPLE_CARDS.map((c) => ({ ...c }))
    expect(upgradeSampleCards(cards)).toBe(0)
  })
})

describe('SAMPLE_CARDS', () => {
  it('covers every second edition card type', () => {
    const types = new Set(SAMPLE_CARDS.map((c) => c.type))
    expect(CARD_TYPES.map((t) => t.id).filter((id) => isInEdition(id, '2e') && !types.has(id))).toEqual([])
  })
})
