import { describe, expect, it } from 'vitest'
import { findTrigger, matchSuggestions, refText, type Suggestion } from '../src/suggest/match'
import { cardSuggestions, entrySuggestions, keywordSuggestions } from '../src/suggest/sources'
import { cardIndex, cardMentions, findCards } from '../src/storybook/cardLinks'

const at = (marked: string) => findTrigger(marked.replace('^', ''), marked.indexOf('^'))
const item = (label: string): Suggestion => ({ insert: label, label, note: '' })
const labels = (names: string[], query: string) => matchSuggestions(names.map(item), query).map((s) => s.label)

describe('suggestion trigger', () => {
  it('opens after each kind of bracket with what was typed', () => {
    expect(at('Read [[mil^')).toEqual({ kind: 'entry', start: 5, end: 10, query: 'mil' })
    expect(at('{{^')).toMatchObject({ kind: 'keyword', query: '' })
    expect(at('x <<Ash Cul^ rest')).toMatchObject({ kind: 'card', query: 'Ash Cul', end: 11 })
  })

  it('covers the whole reference when it is already closed', () => {
    const text = 'Read [[mill-thanks]] now'
    expect(findTrigger(text, 9)).toEqual({ kind: 'entry', start: 5, end: 20, query: 'mi' })
    expect(at('<<Edda^ Thorn|Role>>')).toMatchObject({ start: 0, end: 19 })
    expect(at('[[a^ and {{b}}')).toMatchObject({ end: 3 })
  })

  it('stays closed outside brackets, after closing them and on another line', () => {
    for (const text of ['Read [mil^', '[[done]]^', '[[done]] more^', '[[open\nnext^', '[ ]^', `{{${'x'.repeat(61)}^`]) expect(at(text)).toBeNull()
  })
})

describe('suggestion matches', () => {
  it('puts exact and leading matches first and treats dashes as spaces', () => {
    expect(labels(['old-mill', 'mill-thanks', 'sawmill', 'mill', 'road'], 'mill')).toEqual(['mill', 'mill-thanks', 'old-mill', 'sawmill'])
    expect(labels(['mill-thanks'], 'Mill th')).toEqual(['mill-thanks'])
    expect(labels(['a', 'b'], '')).toEqual(['a', 'b'])
    expect(labels(['a'], 'zzz')).toEqual([])
  })
})

describe('suggestion sources', () => {
  it('lists entries by name with their numbers', () => {
    expect(entrySuggestions(['b', 'a'], { a: 7 })).toEqual([{ insert: 'a', label: 'a', note: 'entry 7' }, { insert: 'b', label: 'b', note: '' }])
    expect(keywordSuggestions(["Miller's Friend"])[0].insert).toBe("Miller's Friend")
  })

  it('names the type only when cards of different types share a name, and the result resolves', () => {
    const cards = [
      { id: '1', name: 'Edda Thorn', type: 'character-front' },
      { id: '2', name: 'Edda Thorn', type: 'character-role' },
      { id: '3', name: 'Bandit', type: 'monster' },
      { id: '4', name: 'Bandit', type: 'monster' },
      { id: '5', name: '', type: 'monster' },
    ]
    const found = cardSuggestions(cards)
    expect(found.map((s) => s.label)).toEqual(['Bandit', 'Edda Thorn', 'Edda Thorn'])
    expect(found[0].insert).toBe('Bandit')
    const index = cardIndex(cards)
    for (const s of found) {
      const [mention] = cardMentions(refText('card', s.insert))
      expect(findCards(index, mention.name, mention.type).status).toBe('ok')
    }
  })
})
