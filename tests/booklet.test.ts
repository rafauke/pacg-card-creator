import { describe, expect, it } from 'vitest'
import { bookletSpreads } from '../src/storybook/booklet'

const short = (n: number) => bookletSpreads(n).map((s) => s.map((c) => (c.kind === 'page' ? String(c.index + 1) : '-')).join('|'))

describe('booklet spreads', () => {
  it('puts page 1 alone on the right and pairs the rest', () => {
    expect(short(4)).toEqual(['-|1', '2|3', '4|-'])
  })

  it('adds no blank pages', () => {
    expect(short(5)).toEqual(['-|1', '2|3', '4|5'])
    expect(short(6)).toEqual(['-|1', '2|3', '4|5', '6|-'])
  })
})
