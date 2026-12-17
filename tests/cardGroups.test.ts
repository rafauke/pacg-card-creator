import { describe, expect, it } from 'vitest'
import { cardIndex } from '../src/storybook/cardLinks'
import { groupMentions, mentionType } from '../src/storybook/cardGroups'
import { parseJournalFull, parseStorybookFull } from '../src/storybook/markdown'
import { SAMPLE_JOURNAL, SAMPLE_STORYBOOK } from '../src/storybook/sample'

const index = cardIndex([
  { id: 'c1', name: 'Corvin Ashe', type: 'story-bane' },
  { id: 'c2', name: 'Watchtower', type: 'location' },
])

describe('card groups', () => {
  it('groups by the nearest # or ## heading, every place a card is named', () => {
    const md = ['Intro <<Corvin Ashe>>', '# Adventure 1', '<<Mill>>', '## Scenario 1A', '<<Corvin Ashe>> <<Watchtower>>', ':::box Setup', '<<Corvin Ashe>>', ':::', '# Adventure 2', '<<Watchtower>>', '# Adventure 1', '<<Mill>>'].join('\n')
    const p = parseStorybookFull(md, () => undefined, undefined, undefined, index)
    const groups = groupMentions(md, p.cards)
    expect(groups.map((g) => [g.label, g.line, g.mentions.map((m) => m.name)])).toEqual([
      ['Front', 0, ['Corvin Ashe']],
      ['Adventure 1', 2, ['Mill']],
      ['Scenario 1A', 4, ['Corvin Ashe', 'Watchtower']],
      ['Adventure 2', 9, ['Watchtower']],
    ])
    expect(groups[1].mentions.map(mentionType)).toEqual(['no type'])
    expect(groups[2].mentions.map(mentionType)).toEqual(['story-bane', 'location'])
  })

  it('groups journal cards by entry, and front matter by heading', () => {
    const md = ['# Journal', '<<Watchtower>>', ':::entry door', ':::box', '<<Corvin Ashe>>', ':::', ':::', '<<Mill>>', ':::entry top', '<<Corvin Ashe>>', ':::'].join('\n')
    const p = parseJournalFull(md, () => undefined, { door: 1, top: 2 }, index)
    expect(groupMentions(md, p.cards).map((g) => [g.label, g.mentions.map((m) => m.name)])).toEqual([
      ['Journal', ['Watchtower', 'Mill']],
      ['Entry door', ['Corvin Ashe']],
      ['Entry top', ['Corvin Ashe']],
    ])
  })

  it('ignores spacing around and on headings', () => {
    const md = [':::spacing letters=-2', '## Scenario 1A: Mill {words=-2}', '<<Watchtower>>', ':::'].join('\n')
    const p = parseStorybookFull(md, () => undefined, undefined, undefined, index)
    expect(groupMentions(md, p.cards).map((g) => g.label)).toEqual(['Scenario 1A: Mill'])
  })

  it('puts every demo storybook card in a scenario or the Adventure Path', () => {
    const p = parseStorybookFull(SAMPLE_STORYBOOK, () => undefined, undefined, undefined, index)
    const labels = groupMentions(SAMPLE_STORYBOOK, p.cards).map((g) => g.label)
    expect(labels).toContain('Adventure Path: The Ember Crown')
    expect(labels).toContain('Scenario 3B: The Cinder Gate')
    expect(new Set(labels).size).toBe(labels.length)
    const j = parseJournalFull(SAMPLE_JOURNAL, () => undefined, {}, index)
    expect(groupMentions(SAMPLE_JOURNAL, j.cards).some((g) => g.label === 'Entry miller-thanks')).toBe(true)
  })
})
