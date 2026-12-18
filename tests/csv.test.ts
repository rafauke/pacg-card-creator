import { describe, expect, it } from 'vitest'
import { cardsToCsv, parseCsv } from '../src/io/csv'

describe('csv', () => {
  it('parses traits, escaped newlines, aliases and counts', () => {
    const csv = 'Name,Type,Level,Traits,Check_Label,Check,Powers,Copies\nSword,Weapon,1,Melee; Sword,,Strength 8,Line one\\nLine two,3\n'
    const { cards, errors } = parseCsv(csv)
    expect(errors).toEqual([])
    expect(cards).toHaveLength(1)
    expect(cards[0].traits).toEqual(['Melee', 'Sword'])
    expect(cards[0].powers).toBe('Line one\nLine two')
    expect(cards[0].count).toBe(3)
  })

  it('round-trips through export', () => {
    const { cards } = parseCsv('name,type,powers\n"Orc","monster","a, b\n---\nc"\n')
    const again = parseCsv(cardsToCsv(cards)).cards
    expect(again[0].name).toBe('Orc')
    expect(again[0].powers).toBe('a, b\n---\nc')
  })

  it('round-trips several special traits with colors', () => {
    const { cards } = parseCsv('name,type,special_traits\nBurglar,ally,Trigger; Haunt #445566\n')
    expect(cards[0].specialTraits).toEqual([{ name: 'Trigger', color: '' }, { name: 'Haunt', color: '#445566' }])
    expect(parseCsv(cardsToCsv(cards)).cards[0].specialTraits).toEqual(cards[0].specialTraits)
  })

  it('reads the old single special trait columns', () => {
    const { cards } = parseCsv('name,type,special_trait,special_trait_color\nRuan,ally,Loot,#112233\n')
    expect(cards[0].specialTraits).toEqual([{ name: 'Loot', color: '#112233' }])
  })

  it('round-trips the set icon', () => {
    const { cards } = parseCsv('name,type,set,set_icon\nOrc,monster,Core,core.png\n')
    expect(cards[0].setIcon).toBe('core.png')
    expect(parseCsv(cardsToCsv(cards)).cards[0].setIcon).toBe('core.png')
  })

  it('round-trips art rotation, 0 by default', () => {
    const { cards } = parseCsv('name,type,image_rotation\nRing,item,-12.5\nSword,weapon,\n')
    expect(cards.map((c) => c.imageRotation)).toEqual([-12.5, 0])
    expect(parseCsv(cardsToCsv(cards)).cards[0].imageRotation).toBe(-12.5)
  })

  it('round-trips art mirror, off by default', () => {
    const { cards } = parseCsv('name,type,image_mirror\nRing,item,yes\nSword,weapon,\nAxe,weapon,TRUE\n')
    expect(cards.map((c) => c.imageMirror)).toEqual([true, false, true])
    expect(parseCsv(cardsToCsv(cards)).cards.map((c) => c.imageMirror)).toEqual([true, false, true])
  })

  it('round-trips the per-card bottom line, empty by default', () => {
    const { cards } = parseCsv('name,type,license_line\nOrc,monster,Art by Someone\nImp,monster,\n')
    expect(cards.map((c) => c.licenseLine)).toEqual(['Art by Someone', ''])
    expect(parseCsv(cardsToCsv(cards)).cards.map((c) => c.licenseLine)).toEqual(['Art by Someone', ''])
  })

  it('ignores the old art_on_paper and image_transparent columns', () => {
    const { cards, errors } = parseCsv('name,type,art_on_paper,image_transparent\nSword,weapon,no,yes\n')
    expect(errors).toEqual([])
    expect(cards[0]).not.toHaveProperty('artOnPaper')
    expect(cardsToCsv(cards)).not.toContain('art_on_paper')
  })

  it('round-trips art scale and offset', () => {
    const { cards } = parseCsv('name,type,image_scale,image_x,image_y\nRing,item,80,-5.5,10\nSword,weapon,,,\n')
    expect(cards.map((c) => [c.imageScale, c.imageX, c.imageY])).toEqual([[80, -5.5, 10], [100, 0, 0]])
    expect(parseCsv(cardsToCsv(cards)).cards[0].imageScale).toBe(80)
  })
})
