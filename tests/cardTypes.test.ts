import { describe, expect, it } from 'vitest'
import { CARD_TYPES, defaultCheckLabel, getTypeDef, isKnownType, resolveTypeId, storyBaneKind, levelForNewType } from '../src/cardTypes'
import { cardFromRecord } from '../src/cards'
import { parseCsv } from '../src/io/csv'

describe('card types', () => {
  it('resolves ids and labels in any case or separator', () => {
    expect(resolveTypeId('spell')).toBe('spell')
    expect(resolveTypeId('Story Bane')).toBe('story-bane')
    expect(resolveTypeId('story_bane')).toBe('story-bane')
    expect(resolveTypeId(' MONSTER ')).toBe('monster')
    expect(resolveTypeId('trap')).toBeNull()
    expect(resolveTypeId('')).toBeNull()
  })

  it('gives every type a color', () => {
    expect(getTypeDef('Spell').color).toBe(getTypeDef('spell').color)
    expect(isKnownType('wizard')).toBe(false)
  })

  it('groups support cards apart from boons and banes', () => {
    expect(CARD_TYPES.filter((t) => t.category === 'support').map((t) => t.id)).toEqual(['cohort', 'supporter', 'scourge', 'wildcard', 'bane-roster'])
    expect(defaultCheckLabel('cohort')).toBe('')
    expect(defaultCheckLabel('scourge')).toBe('Check to Defeat')
  })

  it('stores imported types as ids and keeps unknown ones', () => {
    expect(cardFromRecord({ name: 'A', type: 'Story Bane' }).type).toBe('story-bane')
    expect(cardFromRecord({ name: 'B', type: 'trap' }).type).toBe('trap')
  })

  it('warns about unknown types in CSV', () => {
    const { cards, errors } = parseCsv('name,type\nA,Monster\nB,trap\n')
    expect(cards.map((c) => c.type)).toEqual(['monster', 'trap'])
    expect(errors).toEqual(['row 3: unknown type "trap"'])
  })

  it('reads story bane kinds, defaulting to monster', () => {
    expect(storyBaneKind('')).toBe('Monster')
    expect(storyBaneKind('barrier')).toBe('Barrier')
    expect(storyBaneKind(' MONSTER ')).toBe('Monster')
    expect(storyBaneKind('Henchman')).toBe('Henchman')
  })
})

describe('default level', () => {
  it('follows the type until the level is changed', () => {
    expect(levelForNewType('0', 'weapon', 'bane-roster')).toBe('')
    expect(levelForNewType('', 'bane-roster', 'ally')).toBe('0')
    expect(levelForNewType('0', 'weapon', 'scourge')).toBe('0')
    expect(levelForNewType('1', 'weapon', 'scourge')).toBe('1')
  })
})
