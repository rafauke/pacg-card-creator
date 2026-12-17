import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { characterGroups, duplicateCharacter, groupMembers, linkGroups, linkKind, joinCharacter, linkUnlinkedDemoCharacters, treeMarks, linkCharactersByName, linkedCards, setLinkedField, unlinkedNamesakes } from '../src/characterLink'
import { richHtml, sheetMarkup, sheetPages } from '../src/sheet/characterSheet'
import { sheetGroups } from '../src/characterLink'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { SAMPLE_CARDS } from '../src/samples'
import { EMBER_CROWN_CARDS, emberCrownCards } from '../src/demoSet'

let n = 0
const makeId = () => `id${++n}`

function kaelen() {
  return [
    blankCard({ name: 'Kaelen', type: 'character-front', level: '0' }),
    blankCard({ name: 'Kaelen', type: 'character-skills', level: '0', traits: ['Human', 'Monk'] }),
    blankCard({ name: 'Kaelen', type: 'character-role', level: '0', roleName: 'Dedicant' }),
    blankCard({ name: 'Kaelen', type: 'cohort' }),
    blankCard({ name: 'Sajan', type: 'character-front' }),
  ]
}

describe('character links', () => {
  it('links front, skills and roles that share a name, never other types or lone cards', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    const [group] = characterGroups(cards)
    expect(characterGroups(cards)).toHaveLength(1)
    expect(group.front?.type).toBe('character-front')
    expect(group.skills?.type).toBe('character-skills')
    expect(group.roles.map((r) => r.roleName)).toEqual(['Dedicant'])
    expect(cards[3].character).toBe('')
    expect(cards[4].character).toBe('')
  })

  it('edits name and level on every linked card', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    setLinkedField(cards, cards[2], 'name', 'Kaelan')
    setLinkedField(cards, cards[0], 'level', '1')
    expect(cards.slice(0, 3).map((c) => [c.name, c.level])).toEqual([['Kaelan', '1'], ['Kaelan', '1'], ['Kaelan', '1']])
    expect(cards[3].name).toBe('Kaelen')
  })

  it('takes name and level from the character it joins', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    const role = blankCard({ name: 'New Card', type: 'character-role', level: '1' })
    cards.push(role)
    joinCharacter(cards, role, cards[0].character)
    expect([role.name, role.level]).toEqual(['Kaelen', '0'])
    expect(linkedCards(cards, role)).toHaveLength(3)
  })

  it('offers unlinked cards with the same name', () => {
    const cards = kaelen()
    expect(unlinkedNamesakes(cards, cards[0]).map((c) => c.type)).toEqual(['character-skills', 'character-role'])
    expect(unlinkedNamesakes(cards, cards[3])).toEqual([])
  })

  it('draws a tree only over linked cards that sit next to each other', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    expect(treeMarks(cards)).toEqual(['root', 'branch', 'last', null, null])
    expect(treeMarks([cards[0], cards[3], cards[1], cards[2]])).toEqual([null, null, 'root', 'last'])
  })

  it('links demo characters in sets made before linking, once', () => {
    const cards = [...kaelen(), blankCard({ name: 'Sajan', type: 'character-skills' })]
    expect(linkUnlinkedDemoCharacters(cards, SAMPLE_CARDS, makeId)).toBe(1)
    expect(cards.filter((c) => c.character).map((c) => c.name)).toEqual(['Kaelen', 'Kaelen', 'Kaelen'])
    cards[2].character = ''
    expect(linkUnlinkedDemoCharacters(cards, SAMPLE_CARDS, makeId)).toBe(0)
    expect(cards[2].character).toBe('')
  })

  it('duplicates a whole character as a new linked character after the original', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    const { cards: out, copies } = duplicateCharacter(cards, cards[0].character, makeId)
    expect(out.map((c) => c.name)).toEqual(['Kaelen', 'Kaelen', 'Kaelen', 'Kaelen (copy)', 'Kaelen (copy)', 'Kaelen (copy)', 'Kaelen', 'Sajan'])
    expect(copies.map((c) => c.type)).toEqual(['character-front', 'character-skills', 'character-role'])
    expect(new Set(copies.map((c) => c.character)).size).toBe(1)
    expect(copies[0].character).not.toBe(cards[0].character)
    expect(copies.some((c) => cards.some((o) => o.id === c.id))).toBe(false)
    expect(characterGroups(out)).toHaveLength(2)
    expect(cards[0].name).toBe('Kaelen')
  })

  it('links an alt front with its alt role apart from characters, sharing only the name', () => {
    const cards = linkCharactersByName([
      blankCard({ name: 'Ember Pact', type: 'character-role-alt', level: '0', roleName: 'Keeper' }),
      blankCard({ name: 'Ember Pact', type: 'character-role-alt-front', level: '' }),
      blankCard({ name: 'Ember Pact', type: 'character-front', level: '0' }),
    ], makeId)
    expect(cards[0].character).toBe(cards[1].character)
    expect(cards[2].character).toBe('')
    expect(groupMembers(cards, cards[0].character).map((c) => c.type)).toEqual(['character-role-alt-front', 'character-role-alt'])
    expect(characterGroups(cards)).toEqual([])
    setLinkedField(cards, cards[0], 'name', 'Ash Pact')
    setLinkedField(cards, cards[0], 'level', '1')
    expect(cards.map((c) => [c.name, c.level])).toEqual([['Ash Pact', '1'], ['Ash Pact', ''], ['Ember Pact', '0']])
    expect(linkKind(cards[1])).toBe('alt-role')
  })

  it('links demo alt roles in sets whose characters are already linked', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    cards.push(blankCard({ name: 'Ghostlamp', type: 'character-role-alt-front' }), blankCard({ name: 'Ghostlamp', type: 'character-role-alt' }))
    expect(linkUnlinkedDemoCharacters(cards, SAMPLE_CARDS, makeId)).toBe(1)
    expect(cards[5].character).toBe(cards[6].character)
    expect(cards[5].character).not.toBe('')
  })

  it('round-trips the link through CSV', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    const back = parseCsv(cardsToCsv(cards)).cards
    expect(back.map((c) => c.character)).toEqual(cards.map((c) => c.character))
  })

  it('links the demo characters', () => {
    const names = (list: typeof SAMPLE_CARDS) => characterGroups(linkCharactersByName(list.map((c) => structuredClone(c)), makeId)).map((g) => [g.name, g.cards.length])
    expect(names(SAMPLE_CARDS)).toEqual([['Kaelen', 3], ['Corvin', 4]])
    expect(linkGroups(linkCharactersByName(SAMPLE_CARDS.map((c) => structuredClone(c)), makeId)).map((g) => [g.kind, g.name, g.cards.length])).toEqual([['character', 'Kaelen', 3], ['character', 'Corvin', 4], ['alt-role', 'Ghostlamp', 2]])
    expect(characterGroups(emberCrownCards(makeId)).map((g) => [g.name, g.cards.length])).toEqual([['Edda Thorn', 4]])
    expect(linkGroups(emberCrownCards(makeId)).map((g) => [g.kind, g.name])).toEqual([['character', 'Edda Thorn'], ['alt-role', 'Ember Pact']])
    expect(EMBER_CROWN_CARDS.every((c) => !c.character)).toBe(true)
  })
})

describe('character sheet', () => {
  const opts = { widthMm: 210, heightMm: 297, art: '', footer: 'Made for fun', credit: 'Made with editor.pacg.fans' }

  it('puts 2 roles on the first page and the rest on extra pages', () => {
    const cards = linkCharactersByName(kaelen(), makeId)
    for (const name of ['B', 'C', 'D', 'E']) cards.push(blankCard({ name: 'Kaelen', type: 'character-role', roleName: name, character: cards[0].character }))
    const pages = sheetPages(characterGroups(cards)[0])
    expect(pages.map((p) => [p.first, p.roles.map((r) => r.roleName)])).toEqual([
      [true, ['Dedicant', 'B']],
      [false, ['C', 'D']],
      [false, ['E']],
    ])
  })

  it('draws skills, deck list, hand size and traits from the linked cards', () => {
    const [group] = characterGroups(linkCharactersByName(SAMPLE_CARDS.map((c) => structuredClone(c)), makeId))
    const html = sheetMarkup(sheetPages(group)[0], opts)
    expect(html).toContain('<h1>Kaelen</h1>')
    expect(html).toContain('<span>Human</span><span>Monk</span>')
    expect(html).toContain('Favored card: Blessing')
    expect(html).toMatch(/blessing<\/span><span class="cs-count">7<\/span><span class="cs-feat"><span class="cs-box"><\/span>8/)
    expect(html).toMatch(/strength<\/span><span class="cs-die">d8<\/span><span class="cs-feat"><span class="cs-box"><\/span>\+1/)
    expect(html).toContain('Melee: Strength +1')
    expect(html).toContain('<h3>Dedicant of the Still Mind</h3>')
    expect(html).toContain('width:210mm;height:297mm')
    expect(html).toContain('<div>Made for fun</div><div>Made with editor.pacg.fans</div>')
    const sameLine = sheetMarkup(sheetPages(group)[0], { ...opts, footer: opts.credit })
    expect(sameLine.split(opts.credit)).toHaveLength(2)
    expect(html).not.toContain('cs-art')
  })

  it('prints an alt role with its front text and the alt roles below', () => {
    const groups = sheetGroups(emberCrownCards(makeId))
    expect(groups.map((g) => [g.kind, g.name])).toEqual([['character', 'Edda Thorn'], ['alt-role', 'Ember Pact']])
    const html = sheetMarkup(sheetPages(groups[1])[0], opts)
    expect(html).toContain('<h1>Ember Pact</h1>')
    expect(html).toContain('<span>Alt role</span>')
    expect(html).toContain('<h2>Alt roles</h2>')
    expect(html).toContain('<h3>Keeper of the Coals</h3>')
    expect(html).toContain('This role card adds to your existing')
  })

  it('formats powers like the cards', () => {
    expect(richHtml('On your check, add 1d4 ([ ] 1d6).\n\n[ ] When you **win**, *cheer* <loudly>.')).toBe(
      '<p>On your check, add 1d4 (<span class="cs-box"></span> 1d6).</p><p class="cs-hang"><span class="cs-box"></span> When you <b>win</b>, <i>cheer</i> &lt;loudly&gt;.</p>',
    )
  })
})
