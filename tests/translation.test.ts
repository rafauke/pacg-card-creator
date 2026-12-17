import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { FRAME_WORDS, frameWord, frameWordsOn, withFrameWord, wordKey } from '../src/frameWords'
import { emptyProject, normalizeStoredProject, parseProjectJson, projectToJson, stampVersion } from '../src/io/project'
import { checkTranslation, setWords } from '../src/translationCheck'
import { PACG2E } from '../src/templates/pacg2e'
import { DEFAULT_SETTINGS, type Card } from '../src/types'
import { cardIn, cardProgress, cardSlots, cardWords, emptyTranslation, inLanguage, languageSlug, numberMismatch, numberTokens, oldEnglish, parseTranslations, setText, setWord, setWordsBesideTraits } from '../src/translation'

const beetle = (over: Partial<Card> = {}) => blankCard({ id: 'beetle', name: 'Ember Beetle', type: 'monster', level: '1', traits: ['Vermin', 'Fire', 'Swarm', 'Elite'], specialTraits: [{ name: 'Loot', color: '' }], check: 'Combat 9\nOR: Arcane or Divine 7+#', powers: 'Suffer 1d4 Fire damage.', ...over })

describe('a card in another language', () => {
  it('swaps words and text but never the structure', () => {
    const de = emptyTranslation()
    const card = beetle()
    setText(de, [card], card, 'name', 'Glutkäfer')
    Object.assign(de.words, { fire: 'Feuer, Glut', combat: 'Kampf', divine: 'Göttlich', loot: 'Beute' })
    const here = cardIn(card, de)
    expect(here.name).toBe('Glutkäfer')
    expect(here.traits).toEqual(['Vermin', 'Feuer Glut', 'Swarm', 'Elite'])
    expect(here.specialTraits).toEqual([{ name: 'Beute', color: '#2a2e48' }])
    expect(here.check).toBe('Kampf 9\nOR: Arcane, Göttlich 7+#')
    expect(here.powers).toBe(card.powers)
    expect({ level: here.level, type: here.type, deck: here.deck, count: here.count }).toEqual({ level: card.level, type: card.type, deck: card.deck, count: card.count })
  })

  it('ignores text for anything the English card does not have', () => {
    const de = emptyTranslation()
    de.cards.beetle = { flavor: { text: 'Neu', english: '' }, level: { text: '4', english: '1' }, 'list.0': { text: 'Neu', english: '' } }
    const here = cardIn(beetle(), de)
    expect([here.flavor, here.level, here.list]).toEqual(['', '1', ''])
  })

  it('keeps attribute lines, translates skill lines and proficiencies', () => {
    const de = emptyTranslation()
    const card = blankCard({ id: 'c', type: 'character-skills', skills: 'Dexterity d10 +1 +2\nRanged: Dexterity +2', proficiencies: 'Light Armor, Weapon' })
    expect(cardSlots(card).filter((s) => s.key.startsWith('skills')).map((s) => s.english)).toEqual(['Ranged: Dexterity +2'])
    setText(de, [card], card, 'skills.1', 'Fernkampf: Geschick +2')
    de.words.weapon = 'Waffe'
    expect(cardIn(card, de).skills).toBe('Dexterity d10 +1 +2\nFernkampf: Geschick +2')
    expect(cardIn(card, de).proficiencies).toBe('Light Armor, Waffe')
  })

  it('translates the name of linked cards together', () => {
    const de = emptyTranslation()
    const cards = [blankCard({ id: 'a', type: 'character-front', name: 'Edda', character: 'x' }), blankCard({ id: 'b', type: 'character-skills', name: 'Edda', character: 'x' })]
    setText(de, cards, cards[0], 'name', 'Hedda')
    expect(cards.map((c) => cardIn(c, de).name)).toEqual(['Hedda', 'Hedda'])
  })

  it('leaves English alone', () => {
    const cards = [beetle()]
    expect(inLanguage(cards, DEFAULT_SETTINGS, undefined)).toEqual({ cards, settings: DEFAULT_SETTINGS })
  })
})

describe('translation progress', () => {
  it('counts texts and words, and notices changed English', () => {
    const de = emptyTranslation()
    const card = beetle()
    expect(cardWords(card)).toEqual(['Vermin', 'Fire', 'Swarm', 'Elite', 'Loot', 'Combat', 'Arcane', 'Divine'])
    expect(cardProgress(card, de)).toEqual({ total: 10, done: 0, missing: 2, changed: 0, numbers: 0 })
    setText(de, [card], card, 'powers', 'Erleide 1W6 Feuerschaden.')
    expect(cardProgress(card, de)).toEqual({ total: 10, done: 1, missing: 1, changed: 0, numbers: 1 })
    const edited = beetle({ powers: 'Suffer 1d6 Fire damage.' })
    const slot = cardSlots(edited).find((s) => s.key === 'powers')!
    expect(oldEnglish(de, edited, slot)).toBe('Suffer 1d4 Fire damage.')
    expect(cardProgress(edited, de)).toEqual({ total: 10, done: 1, missing: 1, changed: 1, numbers: 0 })
  })

  it('reads dice in other languages', () => {
    expect(numberTokens('1W8 und W4, [ ] 5 + #, [[Eintrag 12]]')).toEqual(numberTokens('Add 1d8 and d4, [ ] 5 + #'))
    expect(numberMismatch({ key: 'powers', label: '', english: 'Draw 2', rows: 1, numbers: true }, '')).toBeNull()
  })

  it('lists skills, proficiencies and special traits once, without the other traits', () => {
    const skills = blankCard({ type: 'character-skills', traits: ['Human'], proficiencies: 'Weapon, arcane' })
    expect(setWordsBesideTraits([beetle({ traits: ['Arcane', 'Fire'] }), beetle(), skills])).toEqual(['Arcane', 'Combat', 'Divine', 'Loot', 'Weapon'])
  })
})

describe('language names', () => {
  it('makes a file name part from any name', () => {
    expect(['Deutsch', 'Português (BR)', 'Русский'].map(languageSlug)).toEqual(['deutsch', 'português-br', 'русский'])
  })
})

describe('saving', () => {
  it('keeps translations in storage and set files', () => {
    const translations = { de: { words: { fire: 'Feuer' }, frame: { monster: 'Monster' }, cards: { beetle: { name: { text: 'Glutkäfer', english: 'Ember Beetle' } } } } }
    const project = { ...emptyProject('Ember'), cards: [beetle()], translations }
    expect(normalizeStoredProject(JSON.parse(JSON.stringify(project)), '')?.translations).toEqual(translations)
    const parsed = parseProjectJson(projectToJson(project, false))
    expect(parsed.translations).toEqual(translations)
    expect(parsed.cards[0].id).toBe('beetle')
    expect(normalizeStoredProject({ cards: [] }, '')?.translations).toEqual({})
  })
})

describe('format version', () => {
  it('is 2 only while a set has a language, so older apps refuse it instead of dropping the translations', () => {
    const project = { ...emptyProject('Ember'), cards: [beetle()] }
    const translated = { ...project, translations: { Deutsch: emptyTranslation() } }
    expect([stampVersion(project).version, stampVersion(translated).version]).toEqual([1, 2])
    expect([project, translated].map((p) => JSON.parse(projectToJson(p, false)).version)).toEqual([1, 2])
    expect(normalizeStoredProject({ ...translated, translations: {} }, '')?.version).toBe(1)
  })
})

describe('odd words', () => {
  it('draws and counts a trait named like something built into JavaScript', () => {
    const de = emptyTranslation()
    const card = beetle({ traits: ['Constructor', '__proto__'] })
    expect(cardIn(card, de).traits).toEqual(['Constructor', '__proto__'])
    expect(cardProgress(card, de).done).toBe(0)
    expect(checkTranslation([card], setWords([card], '2e'), de).words.traits).toHaveLength(2)
    setWord(de, 'Constructor', 'Konstrukteur')
    setWord(de, '__proto__', 'Proto')
    expect(cardIn(card, de).traits).toEqual(['Konstrukteur', 'Proto'])
  })

  it('treats the same letters as one word however the accents are stored', () => {
    const [one, split] = ['Żółw'.normalize('NFC'), 'Żółw'.normalize('NFD')]
    expect(one).not.toBe(split)
    const { Deutsch } = parseTranslations({ Deutsch: { words: { [split.toLowerCase()]: 'Schildkröte', [one.toLowerCase()]: '' } } })
    expect([one, split].map((t) => cardIn(beetle({ traits: [t] }), Deutsch).traits[0])).toEqual(['Schildkröte', 'Schildkröte'])
    expect(setWords([beetle({ traits: [one] }), beetle({ traits: [split] })], '2e').traits).toHaveLength(1)
  })

  it('keeps any alphabet and punctuation through a save', () => {
    for (const word of ['Check to Defeat', 'Größe', 'Огонь', '火', '🔥 Fire', 'Dragon\'s "Breath"', 'a\\b', '12']) {
      const translations = { [word]: { ...emptyTranslation(), words: { [word.toLowerCase()]: 'x' } } }
      expect(parseProjectJson(projectToJson({ ...emptyProject('Ember'), translations }, false)).translations).toEqual(translations)
    }
  })
})

describe('frame words', () => {
  it('falls back to English', () => {
    const words = withFrameWord({}, 'Monster', 'Potwór')
    expect(frameWord(words, 'MONSTER')).toBe('Potwór')
    expect(frameWord(words, 'Ally')).toBe('Ally')
    expect(withFrameWord(words, 'Monster', ' ')).toEqual({})
  })

  it('lists the words a card prints', () => {
    expect(frameWordsOn(beetle())).toEqual(['Monster', 'Check to Defeat', 'Or', 'Powers'])
  })

  it('covers every type and powers label of the frames', () => {
    const known = FRAME_WORDS.flatMap((g) => g.words.map(wordKey))
    for (const def of Object.values(PACG2E.frames)) for (const label of [def.typeLabel, def.powersLabel]) if (label) expect(known).toContain(wordKey(label))
  })
})
