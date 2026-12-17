import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { levelColumn, setOverview } from '../src/overview'
import type { Card } from '../src/types'

const card = (id: string, type: string, level: string, check = '') => blankCard({ id, type, level, check } as Partial<Card>)

const cards = [
  card('bandit', 'monster', '1', 'Combat 9\nor Diplomacy 7'),
  card('ogre', 'Monster', '1', 'Combat 14'),
  card('ash', 'story-bane', '2', 'Combat 8 + #\nThen Combat 10 + #'),
  card('sage', 'ally', '1', 'Charisma or diplomacy 6'),
  card('proxy', 'henchman-proxy', 'A1', 'Combat 99'),
  card('mill', 'location', '1', 'Stealth 5'),
]

describe('set overview', () => {
  it('sorts numeric levels and puts the rest under Other', () => {
    expect(['1', ' 02 ', 'A1', ''].map(levelColumn)).toEqual(['1', '2', 'Other', 'Other'])
    expect(setOverview([card('a', 'item', '10'), card('b', 'item', 'A1'), card('c', 'item', '2')], 1).levels).toEqual(['2', '10', 'Other'])
  })

  it('counts types per level and keeps empty boon and bane types', () => {
    const { groups } = setOverview(cards, 1)
    expect(groups.map((g) => g.label)).toEqual(['Banes', 'Boons', 'Other'])
    const banes = groups[0].rows
    expect(banes.find((r) => r.id === 'monster')!.byLevel).toEqual([['bandit', 'ogre'], [], []])
    expect(banes.find((r) => r.id === 'barrier')!.ids).toEqual([])
    expect(banes.find((r) => r.id === 'henchman-proxy')!.byLevel).toEqual([[], [], ['proxy']])
    expect(banes.find((r) => r.id === 'villain-proxy')).toBeUndefined()
    expect(groups[2].rows.map((r) => r.id)).toEqual(['location'])
  })

  it('counts each card once per skill, to defeat and to acquire apart', () => {
    const { skills, unusedSkills } = setOverview(cards, 1)
    expect(skills).toEqual([
      { name: 'Combat', defeat: ['bandit', 'ogre', 'ash'], acquire: [] },
      { name: 'Diplomacy', defeat: ['bandit'], acquire: ['sage'] },
      { name: 'Charisma', defeat: [], acquire: ['sage'] },
    ])
    expect(unusedSkills).toContain('Stealth')
    expect(unusedSkills).not.toContain('Diplomacy')
  })

  it('lists skills of the set\'s characters that no check asks for', () => {
    const hero = blankCard({ id: 'hero', type: 'character-skills', level: '0', skills: 'Strength d8 +1\nMelee: Strength +1\nSmithing: Strength +2' } as Partial<Card>)
    expect(setOverview([hero], 1).unusedSkills).toContain('Smithing')
    expect(setOverview([hero, card('door', 'barrier', '1', 'Smithing 6')], 1).unusedSkills).not.toContain('Smithing')
  })

  it('gives the range and average per type and level, combat apart', () => {
    const { difficulties, difficultyLevels, usesAdventure } = setOverview(cards, 2)
    expect(usesAdventure).toBe(true)
    expect(difficultyLevels).toEqual(['1', '2'])
    expect(difficulties.map((r) => r.label)).toEqual(['Monster, combat', 'Monster, other checks', 'Story Bane, combat', 'Ally'])
    expect(difficulties[0].byLevel[0]).toEqual({ min: 9, max: 14, average: 11.5, minIds: ['bandit'], maxIds: ['ogre'] })
    expect(difficulties[2].byLevel[1]).toEqual({ min: 10, max: 12, average: 11, minIds: ['ash'], maxIds: ['ash'] })
    expect(difficulties[0].byLevel[1]).toBeNull()
  })

  it('reports checks without a readable difficulty and skips None', () => {
    const { unreadable, skills } = setOverview([card('x', 'monster', '1', 'Combat'), card('y', 'barrier', '1', 'None')], 1)
    expect(unreadable).toEqual(['x'])
    expect(skills.map((s) => s.name)).toEqual(['Combat'])
  })
})
