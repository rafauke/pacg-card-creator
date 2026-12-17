import { describe, expect, it } from 'vitest'
import { parseCheckLine, parseChecks, splitDifficulty } from '../src/render/checks'

describe('parseCheckLine', () => {
  it('splits skills and difficulty', () => {
    expect(parseCheckLine('Intelligence or Wisdom or Arcane or Divine 5')).toEqual({
      connector: '',
      skills: ['Intelligence', 'Wisdom', 'Arcane', 'Divine'],
      difficulty: '5',
    })
  })

  it('reads a connector and a scaled difficulty', () => {
    expect(parseCheckLine('THEN Wisdom 8 + #')).toEqual({ connector: 'THEN', skills: ['Wisdom'], difficulty: '8 + #' })
  })

  it('keeps lines without a number as skills only', () => {
    expect(parseCheckLine('None')).toEqual({ connector: '', skills: ['None'], difficulty: '' })
  })

  it('parses multiple lines', () => {
    expect(parseChecks('Combat 9\n\nOr Dexterity 7').map((c) => c.connector)).toEqual(['', 'OR'])
  })
})

describe('splitDifficulty', () => {
  it('separates the scaling modifier', () => {
    expect(splitDifficulty('10 + ##')).toEqual({ base: '10', modifier: '+##' })
    expect(splitDifficulty('8')).toEqual({ base: '8', modifier: '' })
  })
})
