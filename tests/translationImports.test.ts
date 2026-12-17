import { beforeEach, describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { emptyProject, parseProjectJson, projectToJson } from '../src/io/project'
import { setFromZip, setToZip } from '../src/io/setFile'
import { sheetGroups } from '../src/characterLink'
import { sheetMarkup, sheetPages } from '../src/sheet/characterSheet'
import { app, duplicateCard, duplicateCharacterOf, importFromSet, replaceCards } from '../src/state.svelte'
import { emptyTranslation, inLanguage, setText } from '../src/translation'
import type { Project } from '../src/types'

const printed = (language = 'Deutsch') => inLanguage(app.project.cards, app.project.settings, app.project.translations[language]).cards.map((c) => c.name)

function translated(): Project {
  const cards = [
    blankCard({ id: 'beetle', name: 'Ember Beetle', type: 'monster', level: '1', traits: ['Fire'], powers: 'Draw 2 cards.', back: 'lamp' }),
    blankCard({ id: 'lamp', name: 'Lamp', type: 'item' }),
    blankCard({ id: 'front', name: 'Orsa', type: 'character-front', character: 'orsa', cohort: 'Gull' }),
    blankCard({ id: 'skills', name: 'Orsa', type: 'character-skills', character: 'orsa', skills: 'Strength d8', handSize: '5' }),
  ]
  const de = emptyTranslation()
  Object.assign(de.words, { fire: 'Feuer', cold: 'Kälte', strength: 'Stärke' })
  de.frame = { monster: 'Ungeheuer', 'hand size': 'Handgröße' }
  setText(de, cards, cards[0], 'name', 'Glutkäfer')
  setText(de, cards, cards[0], 'powers', 'Ziehe 2 Karten.')
  setText(de, cards, cards[1], 'name', 'Lampe')
  setText(de, cards, cards[2], 'name', 'Orsina')
  return { ...emptyProject('Ember'), cards, translations: { Deutsch: de } }
}

beforeEach(() => {
  app.project = translated()
  app.language = ''
})

describe('copies in the same set', () => {
  it('keep their translated texts, apart from the original', () => {
    duplicateCard('beetle')
    expect(printed()).toEqual(['Glutkäfer', 'Glutkäfer', 'Lampe', 'Orsina', 'Orsina'])
    const copy = app.project.cards[1]
    setText(app.project.translations.Deutsch, app.project.cards, copy, 'name', 'Anders')
    expect(printed().slice(0, 2)).toEqual(['Glutkäfer', 'Anders'])
  })

  it('works for a whole character', () => {
    duplicateCharacterOf('orsa')
    expect(app.project.cards).toHaveLength(6)
    expect(printed().slice(2)).toEqual(['Orsina', 'Orsina', 'Orsina', 'Orsina'])
  })
})

describe('copying from another set', () => {
  it('brings the language, the texts and only the words the cards use', () => {
    const source = translated()
    app.project = { ...emptyProject('Other'), cards: [blankCard({ id: 'beetle', name: 'Mine', type: 'ally' })] }
    importFromSet(source, ['beetle'])
    expect(printed()).toEqual(['Mine', 'Glutkäfer'])
    expect(app.project.translations.Deutsch.words).toEqual({ fire: 'Feuer' })
    expect(app.project.translations.Deutsch.frame.monster).toBe('Ungeheuer')
  })

  it('never overwrites a word this set already has, and matches the language in any case', () => {
    const source = translated()
    app.project = { ...emptyProject('Other'), translations: { deutsch: { words: { fire: 'Glut' }, frame: { monster: 'Monster' }, cards: {} } } }
    importFromSet(source, ['beetle'])
    expect(Object.keys(app.project.translations)).toEqual(['deutsch'])
    expect(app.project.translations.deutsch).toMatchObject({ words: { fire: 'Glut' }, frame: { monster: 'Monster' } })
    expect(printed('deutsch')).toEqual(['Glutkäfer'])
  })
})

describe('CSV', () => {
  const csv = (withIds: boolean) => parseCsv(cardsToCsv(app.project.cards, withIds)).cards

  it('has the id column only when asked for', () => {
    expect(cardsToCsv([]).split('\n')[0]).not.toMatch(/,id\s*$/)
    expect(cardsToCsv([], true).split('\n')[0]).toMatch(/,id\s*$/)
  })

  it('replacing all cards with an edited export keeps the translations, even for a renamed card', () => {
    const cards = csv(true)
    cards[0].name = 'Ember Wasp'
    replaceCards(cards, false)
    expect(printed()).toEqual(['Glutkäfer', 'Lampe', 'Orsina', 'Orsina'])
    expect(app.project.cards[0].back).toBe('lamp')
  })

  it('without ids, cards are matched by name and type', () => {
    const cards = csv(false).reverse()
    cards.push(blankCard({ name: 'Lamp', type: 'spell' }))
    replaceCards(cards, false)
    expect(printed()).toEqual(['Orsina', 'Orsina', 'Lampe', 'Glutkäfer', 'Lamp'])
  })

  it('adding an export to its own set gives the cards new ids and keeps their backs', () => {
    replaceCards(csv(true), true)
    expect(new Set(app.project.cards.map((c) => c.id)).size).toBe(8)
    expect(app.project.cards[4].back).toBe(app.project.cards[5].id)
  })
})

describe('JSON and set files', () => {
  it('adding cards from a JSON set brings their translations', () => {
    const { cards, translations } = parseProjectJson(projectToJson(translated(), false))
    replaceCards(cards, true, translations)
    expect(new Set(app.project.cards.map((c) => c.id)).size).toBe(8)
    expect(printed().slice(4)).toEqual(['Glutkäfer', 'Lampe', 'Orsina', 'Orsina'])
  })

  it('a set file comes back with everything', async () => {
    const back = await setFromZip(await setToZip(translated()))
    expect(back.translations).toEqual(translated().translations)
    expect(back.cards.map((c) => c.id)).toEqual(translated().cards.map((c) => c.id))
  })
})

it('character sheets print their labels in the language', () => {
  const here = inLanguage(app.project.cards, app.project.settings, app.project.translations.Deutsch)
  const [page] = sheetPages(sheetGroups(here.cards)[0])
  const html = sheetMarkup(page, { widthMm: 210, heightMm: 297, art: '', footer: '', credit: '', words: here.settings.frameWords })
  for (const text of ['Orsina', 'Stärke', 'Handgröße', 'Cohort']) expect(html).toContain(text)
  expect(html.toLowerCase()).not.toContain('hand size')
})
