import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { markMissing, parseBlocks } from '../src/render/richText'
import { cardRefNames, missingCardKeywords, missingCardRefs, resolveCardRefs } from '../src/journalRefs'

describe('journal refs on cards', () => {
  const card = blankCard({
    name: 'Corvin [[x]]',
    powers: 'When you defeat this villain, read journal entry [[corvin-falls]].',
    flavor: 'He smells of ash. [[gone]]',
    traits: ['Human'],
  })

  it('prints the entry number in bold in card text', () => {
    const out = resolveCardRefs(card, { numbers: { 'corvin-falls': 17, x: 2 } })
    expect(out.powers).toBe('When you defeat this villain, read journal entry **17**.')
    expect(out.name).toBe('Corvin 2')
    expect(out.flavor).toBe(`He smells of ash. ${markMissing('gone?')}`)
    expect(out.traits).toEqual(['Human'])
    expect(card.powers).toContain('[[corvin-falls]]')
  })

  it('lists names and the missing ones', () => {
    expect(cardRefNames(card).sort()).toEqual(['corvin-falls', 'gone', 'x'])
    expect(missingCardRefs(card, { 'corvin-falls': 17, x: 2 })).toEqual(['gone'])
    expect(missingCardRefs(card, undefined).sort()).toEqual(['corvin-falls', 'gone', 'x'])
  })

  it('marks unknown names as mistakes in card text, also inside bold text and headings', () => {
    const runs = (powers: string) => parseBlocks(resolveCardRefs(blankCard({ powers }), {}).powers).flatMap((b) => (b.kind === 'para' ? b.runs.map((r) => [r.text, !!r.missing, r.bold]) : []))
    expect(runs('Read [[word]].')).toEqual([['Read ', false, false], ['word?', true, true], ['.', false, false]])
    expect(runs('**Read {{My Word}}**')).toEqual([['Read ', false, true], ['My Word?', true, true]])
    expect(runs('# Read [[word]]')).toEqual([['READ ', false, true], ['WORD?', true, true]])
    expect(resolveCardRefs(blankCard({ name: 'Read [[word]]' }), {}).name).toBe('Read word?')
  })

  it('leaves cards without refs alone', () => {
    const plain = blankCard({ powers: 'Add 1d4.' })
    expect(resolveCardRefs(plain, {})).toEqual(plain)
  })

  it('prints keywords in bold capitals and lists unknown ones', () => {
    const k = blankCard({ powers: 'If you have {{ledger found}}, read [[a]]. {{Nope}}' })
    expect(resolveCardRefs(k, { numbers: { a: 3 }, keywords: ['Ledger Found'] }).powers).toBe(`If you have **LEDGER FOUND**, read **3**. ${markMissing('Nope?')}`)
    expect(missingCardKeywords(k, ['Ledger Found'])).toEqual(['Nope'])
  })
})
