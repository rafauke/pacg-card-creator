import { describe, expect, it } from 'vitest'
import { entryNames, numberEntries, paginate, parseKeywords } from '../src/storybook/journal'
import { parseJournalFull, parseStorybookFull } from '../src/storybook/markdown'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

const values = (m: Record<string, number>) => Object.values(m).sort((a, b) => a - b)

describe('journal entry names', () => {
  it('reads entry and section names in order, once each', () => {
    expect(entryNames(':::entry a\nx\n:::\n:::section b\n:::\n:::entry a\n:::\n:::entry\n:::')).toEqual(['a', 'b'])
  })
})

describe('journal numbering', () => {
  const names = Array.from({ length: 20 }, (_, i) => `e${i}`)

  it('deals every entry a different number from 1 to the count', () => {
    const numbers = numberEntries(names, {}, seeded(1))
    expect(values(numbers)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
  })

  it('scrambles: writing order is not number order', () => {
    const numbers = numberEntries(names, {}, seeded(7))
    const inOrder = names.filter((n, i) => i > 0 && numbers[n] === numbers[names[i - 1]] + 1).length
    expect(inOrder).toBeLessThan(5)
  })

  it('keeps numbers when nothing changes', () => {
    const first = numberEntries(names, {}, seeded(3))
    expect(numberEntries(names, first, seeded(99))).toEqual(first)
  })

  it('a new entry moves at most one other entry', () => {
    const first = numberEntries(names, {}, seeded(3))
    const next = numberEntries([...names, 'new'], first, seeded(5))
    expect(values(next)).toEqual(Array.from({ length: 21 }, (_, i) => i + 1))
    expect(names.filter((n) => next[n] !== first[n]).length).toBeLessThanOrEqual(1)
  })

  it('a removed entry leaves no hole and moves at most one other', () => {
    const first = numberEntries(names, {}, seeded(3))
    const rest = names.filter((n) => n !== 'e4')
    const next = numberEntries(rest, first, seeded(5))
    expect(values(next)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1))
    expect(rest.filter((n) => next[n] !== first[n]).length).toBeLessThanOrEqual(1)
  })

  it('names made of digits keep that number', () => {
    const numbers = numberEntries(['a', '2', 'b', 'c'], {}, seeded(11))
    expect(numbers['2']).toBe(2)
    expect(values(numbers)).toEqual([1, 2, 3, 4])
  })
})

describe('locked journal numbers', () => {
  it('never moves existing numbers and gives new entries the next number', () => {
    const previous = { a: 3, b: 1, c: 2 }
    expect(numberEntries(['a', 'b', 'c', 'new', 'newer'], previous, Math.random, true)).toEqual({ a: 3, b: 1, c: 2, new: 4, newer: 5 })
  })

  it('leaves a hole when an entry is removed', () => {
    expect(numberEntries(['a', 'c'], { a: 3, b: 1, c: 2 }, Math.random, true)).toEqual({ a: 3, c: 2 })
  })
})

describe('journal pages', () => {
  it('fills pages greedily and puts a too-big item on its own page', () => {
    const heights = [3, 4, 2, 9, 1, 1]
    const fits = (page: number[]) => page.reduce((a, b) => a + b, 0) <= 8
    expect(paginate(heights, fits)).toEqual([[3, 4], [2], [9], [1, 1]])
  })
})

describe('journal parsing', () => {
  const md = [':::cover', 'The Ember Journal', ':::', '\\page', '# Journal', 'Read only the entry you are sent to.', '', ':::entry ledger', 'You find the ledger. Go to [[tower]].', ':::', '', ':::entry tower', 'The tower is dark.', ':::choices', 'Climb -> ledger', ':::', ':::', '\\page', ':::backcover', ':::']
    .join('\n')

  it('prints entries in number order, front pages first, back cover last', () => {
    const j = parseJournalFull(md, () => undefined, { ledger: 2, tower: 1 })
    expect(j.front.map((p) => p.kind)).toEqual(['cover', 'page'])
    expect(j.front[1].html).toBe('<p>Read only the entry you are sent to.</p>')
    expect(j.entries.map((e) => [e.id, e.number])).toEqual([['tower', 1], ['ledger', 2]])
    expect(j.entries[1].html).toContain('data-section="2"')
    expect(j.entries[1].html).toContain('<strong class="ref" data-ref="1">1</strong>')
    expect(j.entries[0].html).toContain('sb-choices')
    expect(j.back?.kind).toBe('backcover')
    expect(j.header).toBe('Journal')
    expect(j.warnings).toEqual([])
  })

  it('warns about unknown refs and duplicate entries', () => {
    const j = parseJournalFull(':::entry a\n[[nope]]\n:::\n:::entry a\n:::', () => undefined, { a: 1 })
    expect(j.warnings).toEqual(['Entry "a" is defined twice', 'No entry named "nope"'])
  })
})

describe('storybook refs to a linked journal', () => {
  it('prints journal numbers and names missing entries', () => {
    const parsed = parseStorybookFull('Read [[ledger]] or [[gone]].', () => undefined, new Map([['ledger', 17]]))
    expect(parsed.pages[0].html).toBe('<p>Read <strong class="ref" data-ref="17">17</strong> or <strong class="ref bad">gone?</strong>.</p>')
    expect(parsed.warnings).toEqual(['No journal entry named "gone"'])
  })

  it('warns when a storybook section hides a journal entry with the same name', () => {
    const parsed = parseStorybookFull(':::section ledger\nHere.\n:::\nRead [[ledger]].', () => undefined, new Map([['ledger', 17]]))
    expect(parsed.warnings).toEqual(['Section "ledger" has the same name as a journal entry; [[ledger]] points to the section here, not the journal'])
    expect(parsed.pages[0].html).toContain('data-ref="1"')
  })
})

describe('keywords', () => {
  const md = ['# Journal', ':::keywords', 'Ledger Found', '- ashmarked', 'Ashmarked', ':::', ':::entry a', ':::gain Ashmarked', 'If you have {{ledger found}}, go to [[a]]. {{Nope}}', ':::'].join('\n')

  it('reads the list once each, sorted, any case', () => {
    expect(parseKeywords(md)).toEqual(['ashmarked', 'Ledger Found'])
  })

  it('prints keywords, the gain bar and a sheet page', () => {
    const j = parseJournalFull(md, () => undefined, { a: 1 })
    expect(j.front).toEqual([])
    expect(j.entries[0].html).toContain('<div class="sb-gain"><span class="label">Gain the keyword</span><span class="sb-keyword" data-keyword="ashmarked">ashmarked</span></div>')
    expect(j.entries[0].html).toContain('<span class="sb-keyword" data-keyword="ledger found">Ledger Found</span>')
    expect(j.entries[0].html).toContain('<span class="sb-keyword bad">Nope?</span>')
    expect(j.keywordPage?.html).toContain('<li data-keyword="ledger found"><span class="box"></span><span class="sb-keyword">Ledger Found</span></li>')
    expect(j.keywordLines).toEqual([1, 5])
    expect(j.warnings).toEqual(['No keyword "Nope" in the journal\'s :::keywords list'])
  })

  it('checks storybook keywords against the linked journal', () => {
    expect(parseStorybookFull('{{Ashmarked}} {{X}}', () => undefined, new Map(), ['Ashmarked']).warnings).toEqual(['No keyword "X" in the journal\'s :::keywords list'])
    expect(parseStorybookFull('{{Ashmarked}}').warnings).toEqual(['Keyword "Ashmarked" needs a linked journal with a :::keywords list'])
  })
})
