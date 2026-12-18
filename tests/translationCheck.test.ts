import { afterEach, describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { customTypeId, useCustomTypes } from '../src/cardTypes'
import { FIRST_EDITION_FRAME_WORDS, firstEditionFrameGroups } from '../src/firstEditionWords'
import { FRAME_WORDS, frameGroups } from '../src/frameWords'
import { checkSummary, checkTranslation, setWords } from '../src/translationCheck'
import { cardSlots, emptyTranslation, setText } from '../src/translation'

const cards = () => [
  blankCard({ id: 'beetle', name: 'Ember Beetle', type: 'monster', traits: ['Fire', 'Combat'], specialTraits: [{ name: 'Loot', color: '' }], check: 'Combat 9', powers: 'Draw 2 cards.' }),
  blankCard({ id: 'roster', name: 'Roster', type: 'bane-roster', roster: { columns: ['1'], cells: [['Orc (0)'], ['-']] } }),
]

function finished(list = cards()) {
  const de = emptyTranslation()
  const words = setWords(list, '2e')
  for (const w of [...words.traits, ...words.skills]) de.words[w.toLowerCase()] = `${w}-de`
  for (const w of words.frame) de.frame[w.toLowerCase()] = `${w}-de`
  for (const c of list) for (const s of cardSlots(c)) if (/[a-z]/i.test(s.english)) setText(de, list, c, s.key, s.english)
  return de
}

const check = (list: ReturnType<typeof cards>, de = emptyTranslation(), edition: '1e' | '2e' = '2e') => checkTranslation(list, setWords(list, edition), de)

describe('translation check', () => {
  it('lists everything for a language nobody started', () => {
    const result = check(cards())
    expect(result.missing).toEqual(['beetle', 'roster'])
    expect(result.words.traits).toEqual(['Combat', 'Fire'])
    expect(result.words.skills).toEqual(['Loot'])
    expect(result.words.frame).toContain('Check to Defeat')
    expect(result.ready).toBe(false)
  })

  it('is ready when all is translated, without asking for numbers and dashes', () => {
    const result = check(cards(), finished())
    expect(result).toEqual({ missing: [], changed: [], numbers: [], words: { traits: [], skills: [], frame: [] }, ready: true })
    expect(checkSummary(result)).toBe('')
  })

  it('finds a new trait and changed English', () => {
    const list = cards()
    list[0].traits.push('Swarm')
    list[0].powers = 'Draw 2 cards, then recharge one.'
    const result = check(list, finished())
    expect([result.words.traits, result.changed, result.ready]).toEqual([['Swarm'], ['beetle'], false])
    expect(checkSummary(result)).toBe('1 word without a translation, 1 card changed in English')
  })

  it('numbers that differ do not stop it from being ready', () => {
    const list = cards()
    const de = finished(list)
    setText(de, list, list[0], 'powers', 'Ziehe zwei Karten.')
    expect([check(list, de).numbers, check(list, de).ready]).toEqual([['beetle'], true])
  })

  it('asks for character sheet words only with linked characters, and takes attributes from skills', () => {
    const skills = blankCard({ id: 's', name: 'Orsa', type: 'character-skills', character: 'orsa', skills: 'Strength d8' })
    expect(check(cards()).words.frame).not.toContain('Strength')
    const de = emptyTranslation()
    de.words.strength = 'Stärke'
    const { frame } = check([skills], de).words
    expect(frame.map((w) => w.toLowerCase())).toContain('wisdom')
    expect(frame.map((w) => w.toLowerCase())).not.toContain('strength')
  })

  it('every frame word it asks for can be typed in', () => {
    const all = new Set(FRAME_WORDS.flatMap((g) => g.words.map((w) => w.toLowerCase())))
    const list = ['character-front', 'character-skills', 'character-role', 'character-role-alt-front', 'character-role-alt', 'location', 'story-bane'].map((type) => blankCard({ name: 'X', type, character: type.includes('character') ? (type.includes('alt') ? 'b' : 'a') : '' }))
    expect(setWords(list, '2e').frame.filter((w) => !all.has(w.toLowerCase()))).toEqual([])
  })

  it('asks for first edition frame words', () => {
    const item = blankCard({ id: 'lamp', name: 'Lamp', type: 'item', check: 'Craft 6', powers: 'Bury this card.' })
    expect(check([item], emptyTranslation(), '1e').words.frame).toEqual(['Item', 'Check to Acquire', 'Powers'])
  })

  it('every first edition frame word it asks for can be typed in', () => {
    const all = new Set(FIRST_EDITION_FRAME_WORDS.flatMap((g) => g.words.map((w) => w.toLowerCase())))
    const types = ['weapon', 'loot', 'henchman-1e', 'villain-1e', 'location', 'location-back', 'scenario', 'scenario-back', 'adventure', 'adventure-back', 'adventure-path', 'adventure-path-back', 'character-front', 'character-skills', 'character-role', 'token', 'token-back']
    const list = types.map((type) => blankCard({ name: 'X', type, check: 'Combat 9\nOr: None', powers: 'Text', handSize: '4', proficiencies: 'Light Armors', favoredCard: 'Weapon' }))
    expect(setWords(list, '1e').frame.filter((w) => !all.has(w.toLowerCase()))).toEqual([])
  })

  describe('custom types', () => {
    afterEach(() => useCustomTypes(() => []))
    const trader = () => blankCard({ id: 'trader', name: 'Mira', type: customTypeId('Trader'), powers: 'Buy a card.' })
    const ship = () => blankCard({ id: 'ship', name: 'Cog', type: customTypeId('Ship'), check: 'Craft 7', powers: 'Sail.' })
    const typesFor = () => useCustomTypes(() => [
      { id: customTypeId('Trader'), label: 'Trader', color: '#7a4fa0', layout: 'support' },
      { id: customTypeId('Ship'), label: 'Ship', color: '#2f6f8f', layout: 'bane' },
    ])

    it('asks for their names and frame words in first edition', () => {
      typesFor()
      expect(check([trader()], emptyTranslation(), '1e').words.frame).toEqual(['Trader', 'Powers'])
      expect(check([ship()], emptyTranslation(), '1e').words.frame).toEqual(['Ship', 'Check to Defeat', 'Powers'])
      expect(firstEditionFrameGroups([trader(), ship()]).find((g) => g.group === 'Card types')?.words.slice(-2)).toEqual(['Ship', 'Trader'])
    })

    it('asks for their names and frame words in second edition', () => {
      typesFor()
      expect(check([trader()], emptyTranslation(), '2e').words.frame).toEqual(['Trader', 'Powers'])
      expect(check([ship()], emptyTranslation(), '2e').words.frame).toEqual(['Ship', 'Check to Defeat', 'Powers'])
      expect(frameGroups([trader(), ship()]).find((g) => g.group === 'Card types')?.words.slice(-2)).toEqual(['Ship', 'Trader'])
    })
  })
})
