import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { emptyProject, normalizeStoredProject, parseProjectJson, projectToJson } from '../src/io/project'
import { setFromZip, setToZip } from '../src/io/setFile'
import { addTraits, listTraits, mergeTraitNotes, parseTraitNotes, renameInDictionary, renameOnCard, suggestTraits } from '../src/traits'

describe('trait dictionary', () => {
  it('lists dictionary and card traits together, sorted, counting each card once', () => {
    const cards = [blankCard({ traits: ['Human', 'fire'] }), blankCard({ traits: ['Fire', 'FIRE'] })]
    expect(listTraits([{ name: 'Fire', note: 'ash cult' }, { name: 'Cold', note: '' }], cards)).toEqual([
      { name: 'Cold', note: '', cards: 0 },
      { name: 'Fire', note: 'ash cult', cards: 2 },
      { name: 'Human', note: '', cards: 1 },
    ])
  })

  it('suggests exact, then prefix, then other matches, without traits on the card', () => {
    const entries = listTraits([], [blankCard({ traits: ['Half-Elf', 'Elf', 'Elfkin', 'Orc'] })])
    expect(suggestTraits(entries, 'elf', []).map((t) => t.name)).toEqual(['Elf', 'Elfkin', 'Half-Elf'])
    expect(suggestTraits(entries, '', ['elf', 'Orc']).map((t) => t.name)).toEqual(['Elfkin', 'Half-Elf'])
  })

  it('adds split text in the known spelling and skips repeats', () => {
    expect(addTraits(['Human'], 'human, fire; Light  Armor,fire', [{ name: 'Fire', note: '' }])).toEqual(['Human', 'Fire', 'Light Armor'])
  })

  it('renames in place and merges repeats', () => {
    expect(renameOnCard(['Human', 'Fier', 'Magic'], 'fier', 'Fire')).toEqual(['Human', 'Fire', 'Magic'])
    expect(renameOnCard(['Fire', 'Human', 'Fier'], 'Fier', 'Fire')).toEqual(['Fire', 'Human'])
    expect(renameOnCard(['fire'], 'fire', 'Fire')).toEqual(['Fire'])
  })

  it('keeps both notes when merging, and one note on a case change', () => {
    const dictionary = [{ name: 'Fier', note: 'typo' }, { name: 'Fire', note: 'ash cult' }]
    expect(renameInDictionary(dictionary, 'Fier', 'Fire')).toEqual([{ name: 'Fire', note: 'ash cult\ntypo' }])
    expect(renameInDictionary([{ name: 'fire', note: 'ash cult' }], 'fire', 'Fire')).toEqual([{ name: 'Fire', note: 'ash cult' }])
  })

  it('keeps existing notes when merging dictionaries and fills empty ones', () => {
    const merged = mergeTraitNotes([{ name: 'Fire', note: 'mine' }, { name: 'Cold', note: '' }], [{ name: 'fire', note: 'theirs' }, { name: 'cold', note: 'theirs' }, { name: 'Acid', note: 'new' }])
    expect(merged).toEqual([{ name: 'Fire', note: 'mine' }, { name: 'Cold', note: 'theirs' }, { name: 'Acid', note: 'new' }])
  })

  it('survives storage, JSON and set files, and bad data', async () => {
    const project = { ...emptyProject('A'), traits: [{ name: 'Fire', note: 'ash cult' }] }
    expect(normalizeStoredProject(project, 'A')!.traits).toEqual(project.traits)
    expect(parseProjectJson(projectToJson(project, true)).traits).toEqual(project.traits)
    expect((await setFromZip(await setToZip(project))).traits).toEqual(project.traits)
    expect(normalizeStoredProject({ cards: [] }, 'A')!.traits).toEqual([])
    expect(parseTraitNotes([null, 'x', { name: ' ' }, { name: 'Fire', note: 3 }, { name: 'fire', note: 'x' }])).toEqual([{ name: 'Fire', note: 'x' }])
  })
})
