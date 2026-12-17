import { describe, expect, it } from 'vitest'
import { blankCard, newId } from '../src/cards'
import { CARD_TYPES, cardKind, defaultCheckLabel, defaultLevel, importedType, isInEdition, isLandscape, levelForNewType, resolveTypeId, typeKinds } from '../src/cardTypes'
import { backPairs, resolveBackRefs } from '../src/cardBack'
import { backSideFor, backSideType, cardsForEdition, importedCard } from '../src/edition'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { formatDeckList, locationSections, parseDeckList } from '../src/location'
import { scenarioLocations, villainLine } from '../src/storyCard'
import { characterBalance } from '../src/characterBalance'
import { firstEditionDemoCards } from '../src/firstEditionDemo'
import { sheetGroups } from '../src/characterLink'
import { groupPairs } from '../src/export/duplex'
import { sheetMarkup, sheetPages } from '../src/sheet/characterSheet'
import { powerRows, proficiencyList } from '../src/templates/firstEditionCharacter'
import { setOverview } from '../src/overview'
import { templateFor, templateIdIn, templatesOf } from '../src/templates'
import { textSections } from '../src/templates/firstEditionParts'

const typesIn = (edition: '1e' | '2e') => CARD_TYPES.filter((t) => isInEdition(t.id, edition)).map((t) => t.id)

describe('first edition types', () => {
  it('offers only the types of the edition', () => {
    expect(typesIn('1e')).toEqual(['weapon', 'spell', 'armor', 'item', 'ally', 'blessing', 'loot', 'monster', 'barrier', 'henchman-1e', 'villain-1e', 'character-front', 'character-skills', 'character-role', 'token', 'token-back', 'location', 'location-back', 'scenario', 'scenario-back', 'adventure', 'adventure-back', 'adventure-path', 'adventure-path-back'])
    expect(typesIn('2e')).not.toContain('loot')
    expect(typesIn('2e')).toContain('villain-proxy')
    expect(isInEdition('wizard', '1e')).toBe(false)
  })

  it('keeps reading Henchman and Villain as proxies outside first edition sets', () => {
    expect([resolveTypeId('Henchman'), resolveTypeId('villain')]).toEqual(['henchman-proxy', 'villain-proxy'])
    expect(['henchman-proxy', 'villain-proxy', 'monster'].map((t) => importedType(t, '1e'))).toEqual(['henchman-1e', 'villain-1e', 'monster'])
    expect(importedType('henchman-proxy', '2e')).toBe('henchman-proxy')
  })

  it('survives a CSV export and import', () => {
    const cards = [blankCard({ type: 'villain-1e', subtype: 'Barrier' }), blankCard({ type: 'loot', subtype: 'Armor' })]
    const back = parseCsv(cardsToCsv(cards))
    expect(back.errors).toEqual([])
    expect(back.cards.map((c) => [c.type, c.subtype])).toEqual([['villain-1e', 'Barrier'], ['loot', 'Armor']])
  })

  it('fills the type box', () => {
    expect([cardKind('villain-1e', ''), cardKind('henchman-1e', 'barrier'), cardKind('loot', ''), cardKind('loot', 'spell')]).toEqual(['Monster', 'Barrier', 'Item', 'Spell'])
    expect(typeKinds('monster')).toEqual([])
    expect(cardKind('monster', '')).toBe('')
  })

  it('has no check on loot and starts cards at level B', () => {
    expect([defaultCheckLabel('loot'), defaultCheckLabel('villain-1e'), defaultCheckLabel('weapon')]).toEqual(['', 'Check to Defeat', 'Check to Acquire'])
    expect([defaultLevel('weapon', '1e'), defaultLevel('weapon')]).toEqual(['B', '0'])
  })
})

describe('importing a file of the other edition', () => {
  const importInto = (edition: '1e' | '2e', types: string[], fileEdition?: '1e' | '2e') => cardsForEdition(types.map((type) => blankCard({ type })), edition, fileEdition).map((c) => c.type)

  it('refuses the whole file when a type belongs to the other edition', () => {
    expect(() => importInto('2e', ['weapon', 'loot'])).toThrow('it has first edition cards, and this set is second edition')
    expect(() => importInto('1e', ['weapon', 'cohort'])).toThrow('it has second edition cards, and this set is first edition')
  })

  it('refuses a set file of the other edition even when every type is shared', () => {
    expect(() => importInto('2e', ['weapon'], '1e')).toThrow('first edition cards')
    expect(importInto('2e', ['weapon'], '2e')).toEqual(['weapon'])
  })

  it('takes henchmen and villains into a first edition set, and unknown types anywhere', () => {
    expect(importInto('1e', ['henchman-proxy', 'villain-proxy', 'wepon'])).toEqual(['henchman-1e', 'villain-1e', 'wepon'])
  })
})

describe('first edition templates', () => {
  it('lists templates per edition and keeps the picked one when it fits', () => {
    expect(templatesOf('1e').every((t) => t.edition === '1e')).toBe(true)
    expect(templateIdIn('2e', 'open2e')).toBe('open2e')
    expect(templateFor(templateIdIn('1e', 'open2e')).edition).toBe('1e')
    expect(templateFor(templateIdIn('2e', 'open1e')).edition).toBe('2e')
  })
})

describe('first edition text box', () => {
  const titles = (powers: string, flavor = '') => textSections({ powers, flavor }).map((s) => [s.title, s.blocks.length])

  it('starts with Powers and turns every heading into a section', () => {
    expect(titles('Draw a card.')).toEqual([['POWERS', 1]])
    expect(titles('Draw a card.\n\n# Recharge\nSucceed at an Arcane 4 check.')).toEqual([['POWERS', 1], ['RECHARGE', 1]])
  })

  it('leaves Powers out when the text starts with its own heading', () => {
    expect(titles('# While displayed\nAdd 1d4.')).toEqual([['WHILE DISPLAYED', 1]])
  })

  it('puts flavor at the end of the first section', () => {
    expect(titles('Draw a card.\n# Recharge\nNone.', 'Ashes.')).toEqual([['POWERS', 3], ['RECHARGE', 1]])
    expect(titles('', 'Ashes.')).toEqual([['POWERS', 1]])
  })
})

describe('first edition overview', () => {
  it('gives letter levels their own columns before the numbers', () => {
    const cards = [blankCard({ level: '1' }), blankCard({ level: 'b' }), blankCard({ level: 'C' }), blankCard({ level: 'A1' })]
    expect(setOverview(cards, 1, '1e').levels).toEqual(['B', 'C', '1', 'Other'])
  })

  it('lists villains instead of story banes', () => {
    const banes = setOverview([blankCard()], 1, '1e').groups[0].rows.map((r) => r.id)
    expect(banes).toEqual(['monster', 'barrier', 'henchman-1e', 'villain-1e'])
  })
})

describe('first edition locations', () => {
  const front = blankCard({ type: 'location', name: 'Old Mill', level: '2', deck: parseDeckList('Monster 3; Ally 1'), toClose: 'Banish a card.', whenClosed: 'Draw a card when you end your turn here.', flavor: 'It creaks.', image: 'mill.webp', imageScale: 120 })

  it('names the sections like the real cards', () => {
    expect(locationSections('location', '1e').map((s) => s.heading)).toEqual(['At This Location', 'When Closing', 'When Permanently Closed'])
    expect(locationSections('location-back', '1e').map((s) => s.key)).toEqual(['atLocation', 'whenClosed'])
    expect(locationSections('location', '2e').map((s) => s.heading)).toEqual(['At This Location', 'To Close or To Guard', 'When Closed'])
  })

  it('starts the closed side from the front', () => {
    const back = backSideFor(front)
    expect(back).toMatchObject({ type: 'location-back', name: 'Old Mill', level: '2', flavor: 'It creaks.', whenClosed: front.whenClosed, image: 'mill.webp', imageScale: 120, toClose: '' })
    expect(back.id).not.toBe(front.id)
  })

  it('leaves out effects that are over once the location is closed', () => {
    for (const whenClosed of ['No effect.', 'On closing, draw a card.', '**On closing**, draw a card.']) expect(backSideFor({ ...front, whenClosed }).whenClosed).toBe('')
  })

  it('keeps one deck count and the closed side through CSV', () => {
    const back = backSideFor(front)
    const { cards, errors } = parseCsv(cardsToCsv([{ ...front, back: back.id }, back]))
    resolveBackRefs(cards)
    expect(errors).toEqual([])
    expect(formatDeckList(cards[0].deck)).toBe('Monster 3; Ally 1')
    expect(backPairs(cards).get(cards[0].id)?.type).toBe('location-back')
  })

  it('reads the 1e column names', () => {
    const { cards } = parseCsv('name,type,when_closing,when_permanently_closed\nMill,Location,Banish a card.,No effect.\n')
    expect([cards[0].toClose, cards[0].whenClosed]).toEqual(['Banish a card.', 'No effect.'])
  })

  it('takes the medium deck from a second edition location', () => {
    const card = blankCard({ type: 'location', deck: parseDeckList('Monster 1/2/3; Ally 0/1/1') })
    expect(formatDeckList(importedCard(card, '1e').deck)).toBe('Monster 2; Ally 1')
    expect(importedCard(card, '2e').deck).toEqual(card.deck)
    expect(importedCard(front, '1e').deck).toEqual(front.deck)
  })
})

describe('first edition story cards', () => {
  it('reads locations with their player counts', () => {
    expect(scenarioLocations('Woods\nMill\n\nFarm\nBridge\nAcademy').map((l) => `${l.players} ${l.name}`)).toEqual(['1 Woods', '1 Mill', '1 Farm', '2 Bridge', '3 Academy'])
    expect(scenarioLocations('1-6 Death Zone')).toEqual([{ players: '1–6', name: 'Death Zone' }])
  })

  it('names the villains', () => {
    expect([villainLine(''), villainLine('Gravel King'), villainLine('Gravel King, Rust Baron')]).toEqual(['Villain: None', 'Villain: Gravel King', 'Villains: Gravel King, Rust Baron'])
  })

  it('makes the matching back side', () => {
    const front = blankCard({ type: 'scenario', name: 'Smoke', flavor: 'It burns.', villain: 'Gravel King', list: 'Mudling', reward: 'A weapon.' })
    expect(backSideFor(front)).toMatchObject({ type: 'scenario-back', name: 'Smoke', flavor: 'It burns.', villain: '', list: '', reward: '' })
    expect(['scenario', 'adventure', 'adventure-path', 'location', 'scenario-back', 'monster'].map((t) => backSideType(t, '1e'))).toEqual(['scenario-back', 'adventure-back', 'adventure-path-back', 'location-back', null, null])
    expect(backSideType('location', '2e')).toBe(null)
  })

  it('keeps the new fields through CSV', () => {
    const card = blankCard({ type: 'scenario', villain: 'Gravel King', list: 'Mudling\nRat', reward: 'A weapon.' })
    expect(parseCsv(cardsToCsv([card])).cards[0]).toMatchObject({ type: 'scenario', villain: 'Gravel King', list: 'Mudling\nRat', reward: 'A weapon.' })
    expect(parseCsv('name,type\nOld,Monster\n').cards[0]).toMatchObject({ villain: '', list: '', reward: '' })
  })

  it('gives an Adventure Path no level', () => {
    expect(levelForNewType('B', 'weapon', 'adventure-path', '1e')).toBe('')
    expect(levelForNewType('', 'adventure-path', 'scenario', '1e')).toBe('B')
    expect(levelForNewType('3', 'weapon', 'adventure-path', '1e')).toBe('3')
  })
})

describe('first edition characters', () => {
  const member = (type: string, over = {}) => blankCard({ type, name: 'Wren', character: 'wren', ...over })

  it('prints characters and roles sideways, tokens upright', () => {
    expect(['character-front', 'character-skills', 'character-role', 'token', 'token-back', 'weapon'].map((t) => isLandscape(t, '1e'))).toEqual([true, true, true, false, false, false])
    expect(isLandscape('character-role', '2e')).toBe(false)
  })

  it('gives every power its own row and keeps bullets with their power', () => {
    const rows = powerRows('First.\n\nSecond.\n- one\n- two\n[ ] Third.')
    expect(rows.map((r) => r.length)).toEqual([1, 3, 1])
  })

  it('checks the proficiencies without a box', () => {
    expect(proficiencyList('Light Armors, [ ] Heavy Armors, , Weapons')).toEqual([
      { name: 'Light Armors', checked: true },
      { name: 'Heavy Armors', checked: false },
      { name: 'Weapons', checked: true },
    ])
  })

  it('links tokens with the character and prints both sides together', () => {
    const cards = [member('token-back', { flavor: 'Wren sells maps.' }), member('token'), member('character-front'), member('character-skills'), member('character-role')]
    expect(groupPairs(cards).map(([a, b]) => [a.type, b === 'default' ? b : b.type])).toEqual([
      ['character-front', 'character-skills'],
      ['character-role', 'default'],
      ['token', 'token-back'],
    ])
    const [group] = sheetGroups(cards)
    expect(group.roles).toHaveLength(1)
    expect(sheetMarkup(sheetPages(group)[0], { widthMm: 210, heightMm: 297, art: '', footer: '', credit: '' })).toContain('Wren sells maps.')
  })

  it('checks a homemade character against the first edition rulebook', () => {
    const skills = member('character-skills', { skills: 'Strength d4 +1\nDexterity d4' })
    const labels = (edition: '1e' | '2e') => characterBalance([skills], edition)[0].checks.map((c) => c.label)
    expect(characterBalance([skills], '1e')[0].checks[0]).toMatchObject({ label: 'd4 skills', value: 2, ok: false })
    expect(labels('1e')).not.toContain('Sum of skill dice')
    expect(labels('2e')).toContain('Sum of skill dice')
  })
})

describe('first edition demo', () => {
  const cards = firstEditionDemoCards(newId)

  it('has every first edition type and nothing else', () => {
    expect(new Set(cards.map((c) => c.type))).toEqual(new Set(typesIn('1e')))
  })

  it('links every back side to its front', () => {
    const backs = cards.filter((c) => c.type.endsWith('-back') && c.type !== 'token-back')
    expect([...backPairs(cards).values()]).toEqual(backs)
    expect(sheetGroups(cards).map((g) => [g.name, g.cards.length, g.roles.length])).toEqual([['Nessa Quill', 6, 2]])
  })

  it('has a character that follows the rulebook numbers', () => {
    const misses = characterBalance(cards, '1e').flatMap(({ card, checks }) => checks.filter((c) => !c.ok).map((c) => `${card.type} ${card.roleName} ${c.label}: ${c.value}/${c.target}`))
    expect(misses).toEqual([])
  })
})
