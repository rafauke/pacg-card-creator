import { describe, expect, it } from 'vitest'
import { FEAT_BOX, NO_BREAK_SPACE, layoutBlocks, parseBlocks, parseInline } from '../src/render/richText'

describe('parseBlocks', () => {
  it('reads bullets, headings, rules and gaps', () => {
    const blocks = parseBlocks('Display. While displayed:\n- First\n• Second\n\n# During recovery\n---\n*Flavor*')
    expect(blocks.map((b) => (b.kind === 'para' ? (b.bullet ? 'bullet' : b.heading ? 'heading' : 'para') : b.kind))).toEqual([
      'para',
      'bullet',
      'bullet',
      'gap',
      'heading',
      'rule',
      'para',
    ])
  })

  it('does not treat *italic* or --- as bullets', () => {
    const blocks = parseBlocks('*Recharge*\n---')
    expect(blocks).toHaveLength(1)
    expect(blocks[0].kind === 'para' && blocks[0].bullet).toBeFalsy()
  })

  it('turns each blank line into space, also at the end', () => {
    const gaps = (text: string) => parseBlocks(text).flatMap((b) => (b.kind === 'gap' ? [b.lines] : []))
    expect(gaps('One\n\nTwo')).toEqual([0.5])
    expect(gaps('One\n\n\n\nTwo')).toEqual([2.5])
    expect(gaps('One\n\n\n')).toEqual([2.5])
    expect(parseBlocks('One\n\n\n').at(-1)?.kind).toBe('gap')
  })

  it('returns nothing for empty text', () => {
    expect(parseBlocks('')).toEqual([])
    expect(parseBlocks('\n\n')).toEqual([])
  })

  it('turns [ ] into a feat box', () => {
    expect(parseInline('[ ] On your check, [] add 1d6.').map((r) => r.text).join('')).toBe(`${FEAT_BOX} On your check, ${FEAT_BOX} add 1d6.`)
    const [bullet] = parseBlocks('- [ ] On your check')
    expect(bullet.kind === 'para' && bullet.bullet).toBe(true)
  })
})

describe('layoutBlocks', () => {
  const ctx = { font: '', measureText: (t: string) => ({ width: t.length * 10 }) } as unknown as CanvasRenderingContext2D
  const font = { family: 'x', sizePx: 10 }
  const words = (runs: string[], max?: number) =>
    layoutBlocks(ctx, [{ kind: 'para', runs: runs.map((text) => ({ text, bold: false, italic: false })), maxWordsPerLine: max }], font, 1000, 1000).lines.map((l) => l.segments.map((s) => s.text).join(''))

  it('keeps no-break spaces together and caps words per line', () => {
    expect(words([`Light${NO_BREAK_SPACE}Armor Heavy${NO_BREAK_SPACE}Armor Weapons Shields`], 3)).toEqual([`Light${NO_BREAK_SPACE}Armor Heavy${NO_BREAK_SPACE}Armor Weapons`, 'Shields'])
  })
})
