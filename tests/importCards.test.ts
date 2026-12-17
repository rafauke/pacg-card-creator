import { describe, expect, it } from 'vitest'
import { blankCard } from '../src/cards'
import { importCards } from '../src/io/importCards'

function ids() {
  let n = 0
  return () => `new${++n}`
}

describe('import cards from another set', () => {
  it('copies cards with new ids and leaves the source untouched', () => {
    const source = [blankCard({ name: 'Longsword', level: '1', traits: ['Sword'] })]
    const { cards, images } = importCards(source, {}, {}, ids())
    expect(cards).toHaveLength(1)
    expect(cards[0].id).toBe('new1')
    expect(cards[0].name).toBe('Longsword')
    expect(cards[0].traits).not.toBe(source[0].traits)
    expect(source[0].id).not.toBe('new1')
    expect(images).toEqual({})
  })

  it('brings referenced art and set icons along, once', () => {
    const source = [blankCard({ image: 'sword.png', setIcon: 'icon.png' }), blankCard({ image: 'sword.png' })]
    const lib = { 'sword.png': 'data:a', 'icon.png': 'data:i', 'unused.png': 'data:u' }
    const { cards, images } = importCards(source, lib, {}, ids())
    expect(images).toEqual({ 'sword.png': 'data:a', 'icon.png': 'data:i' })
    expect(cards.map((c) => c.image)).toEqual(['sword.png', 'sword.png'])
  })

  it('reuses an identical image already in the target, even under another name', () => {
    const source = [blankCard({ image: 'sword.png' })]
    const { cards, images } = importCards(source, { 'sword.png': 'data:a' }, { 'blade.png': 'data:a' }, ids())
    expect(images).toEqual({})
    expect(cards[0].image).toBe('blade.png')
  })

  it('renames an image whose name is taken by different art', () => {
    const source = [blankCard({ image: 'sword.png' })]
    const { cards, images } = importCards(source, { 'sword.png': 'data:a' }, { 'sword.png': 'data:b', 'sword-2.png': 'data:c' }, ids())
    expect(images).toEqual({ 'sword-3.png': 'data:a' })
    expect(cards[0].image).toBe('sword-3.png')
  })

  it('resolves path refs by file name and keeps urls as they are', () => {
    const source = [blankCard({ image: 'art/sword.png', setIcon: 'https://example.com/i.png' })]
    const { cards, images } = importCards(source, { 'sword.png': 'data:a' }, {}, ids())
    expect(images).toEqual({ 'sword.png': 'data:a' })
    expect(cards[0].image).toBe('sword.png')
    expect(cards[0].setIcon).toBe('https://example.com/i.png')
  })
})
