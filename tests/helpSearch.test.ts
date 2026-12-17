import { describe, expect, it } from 'vitest'
import { plainText, searchHelp } from '../src/help/search'
import { HELP_TOPICS, type HelpTopic } from '../src/help/topics'

const topic = (id: string, title: string, html: string): HelpTopic => ({ id, group: 'G', title, html })
const ids = (topics: HelpTopic[], query: string) => searchHelp(topics, query).map((r) => r.topic.id)

describe('help search', () => {
  it('reads page text without tags and with entities decoded', () => {
    expect(plainText('<p>Use <code>&lt;&lt;Card&gt;&gt;</code>.</p><p>Next</p>')).toBe('Use <<Card>>. Next')
  })

  it('finds nothing for a blank query', () => {
    expect(searchHelp(HELP_TOPICS, '  ')).toEqual([])
  })

  it('puts title matches before text matches', () => {
    const topics = [topic('text', 'Other', '<p>cover cover cover</p>'), topic('title', 'Covers', '<p>Front page</p>')]
    expect(ids(topics, 'cover')).toEqual(['title', 'text'])
  })

  it('needs every word, from the start of a word, and finds singulars from plurals', () => {
    const topics = [topic('a', 'A', '<p>start the party</p>'), topic('b', 'B', '<p>art on an image</p>')]
    expect(ids(topics, 'art')).toEqual(['b'])
    expect(ids(topics, 'art images')).toEqual(['b'])
    expect(ids(topics, 'art party')).toEqual([])
  })

  it('ranks words found together above the same words apart', () => {
    const topics = [topic('apart', 'A', '<p>back back back, then up up up</p>'), topic('together', 'B', '<p>back up first</p>')]
    expect(ids(topics, 'back up')).toEqual(['together', 'apart'])
  })

  it('marks the match in a snippet cut from a long text', () => {
    const [result] = searchHelp([topic('a', 'A', `<p>${'filler '.repeat(40)}needle ${'filler '.repeat(40)}</p>`)], 'needle')
    expect(result.snippet.filter((p) => p.match).map((p) => p.text)).toEqual(['needle'])
    expect(result.snippet.map((p) => p.text).join('').length).toBeLessThan(130)
  })

  it('finds real topics by title, text and tag', () => {
    expect(ids(HELP_TOPICS, 'reset')[0]).toBe('reset')
    expect(ids(HELP_TOPICS, 'csv')[0]).toBe('card-csv')
    expect(ids(HELP_TOPICS, 'backup')).toContain('card-csv')
    expect(ids(HELP_TOPICS, '[[').length).toBeGreaterThan(0)
    expect(ids(HELP_TOPICS, ':::cover').length).toBeGreaterThan(0)
  })
})
