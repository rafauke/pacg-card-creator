import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseCsv } from '../src/io/csv'
import { parseProjectJson } from '../src/io/project'
import { SAMPLE_CARDS } from '../src/samples'
import type { Card } from '../src/types'

const content = (cards: Card[]) => cards.map(({ id, number, ...rest }) => rest)

describe('examples (run pnpm demo after changing the samples)', () => {
  it('examples/cards.csv holds the current samples', () => {
    const { cards, errors } = parseCsv(readFileSync('examples/cards.csv', 'utf8'))
    expect(errors).toEqual([])
    expect(content(cards)).toEqual(content(SAMPLE_CARDS))
  })

  it('examples/cards.json holds the current samples', () => {
    const { cards } = parseProjectJson(readFileSync('examples/cards.json', 'utf8'))
    expect(content(cards)).toEqual(content(SAMPLE_CARDS))
  })
})
