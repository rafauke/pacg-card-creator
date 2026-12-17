import { describe, expect, it } from 'vitest'
import { formatRoute, isBigMove, parseRoute, slugify } from '../src/route'
import { newId } from '../src/cards'

describe('routes', () => {
  it('round-trips each view', () => {
    for (const hash of ['#/cards', '#/cards/abc', '#/cards/abc-demo-deck/x1-sage', '#/storybook/s1-the-ember-crown', '#/journal/j1', '#/journal']) {
      expect(formatRoute(parseRoute(hash)!)).toBe(hash)
    }
  })

  it('finds by id and reads the name only as a label', () => {
    expect(parseRoute('#/cards/abc-old-name/x1-miller-ostrand')).toEqual({ mode: 'cards', set: { id: 'abc', name: 'old-name' }, card: { id: 'x1', name: 'miller-ostrand' } })
    expect(parseRoute('#/journal/j1')).toEqual({ mode: 'journal', book: { id: 'j1' } })
  })

  it('writes names as slugs after the id', () => {
    expect(formatRoute({ mode: 'cards', set: { id: 's', name: 'Demo: The Ember Crown cards' }, card: { id: 'c', name: "Corvin Ashe's Blade (copy)" } })).toBe('#/cards/s-demo-the-ember-crown-cards/c-corvin-ashe-s-blade-copy')
    expect(formatRoute({ mode: 'storybook', book: { id: 'b', name: '!!!' } })).toBe('#/storybook/b')
  })

  it('slugs accents and long names', () => {
    expect(slugify('Élan Vitäl')).toBe('elan-vital')
    expect(slugify('a'.repeat(59) + ' b c').length).toBeLessThanOrEqual(60)
  })

  it('ignores unknown or empty hashes', () => {
    expect(parseRoute('')).toBeNull()
    expect(parseRoute('#/nope/1')).toBeNull()
  })

  it('drops a card without a set', () => {
    expect(formatRoute({ mode: 'cards', card: { id: 'x' } })).toBe('#/cards')
  })

  it('pushes for tab, set or book changes, replaces for a card pick or rename', () => {
    expect(isBigMove(null, { mode: 'cards' })).toBe(true)
    expect(isBigMove({ mode: 'journal', book: { id: 'j' } }, { mode: 'cards', set: { id: 's' } })).toBe(true)
    expect(isBigMove({ mode: 'cards', set: { id: 's' }, card: { id: 'a' } }, { mode: 'cards', set: { id: 's' }, card: { id: 'b' } })).toBe(false)
    expect(isBigMove({ mode: 'cards', set: { id: 's', name: 'old' } }, { mode: 'cards', set: { id: 's', name: 'new' } })).toBe(false)
    expect(isBigMove({ mode: 'cards', set: { id: 's' } }, { mode: 'cards', set: { id: 't' } })).toBe(true)
    expect(isBigMove({ mode: 'storybook', book: { id: 'a' } }, { mode: 'storybook', book: { id: 'b' } })).toBe(true)
  })

  it('makes ids that are always 12 url-safe characters without a dash', () => {
    const ids = Array.from({ length: 10000 }, newId)
    expect(ids.every((id) => /^[a-z2-9]{12}$/.test(id))).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
    const id = newId()
    expect(parseRoute(formatRoute({ mode: 'cards', set: { id, name: 'Set' } }))).toEqual({ mode: 'cards', set: { id, name: 'set' }, card: undefined })
  })
})
