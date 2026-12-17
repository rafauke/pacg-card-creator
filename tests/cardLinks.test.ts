import { describe, expect, it } from 'vitest'
import { cardIndex, cardMentions, findCards } from '../src/storybook/cardLinks'
import { parseJournalFull, parseStorybookFull } from '../src/storybook/markdown'
import { highlightStorybook } from '../src/storybook/highlight'
import { SAMPLE_JOURNAL, SAMPLE_STORYBOOK } from '../src/storybook/sample'
import { SAMPLE_CARDS } from '../src/samples'
import { EMBER_CROWN_CARDS, STORY_TRAIT, needsStoryTrait, usesStory } from '../src/demoSet'
import template from '../src/templates/pacg2e.json'

const index = cardIndex([
  { id: 'c1', name: 'Corvin Ashe', type: 'story-bane' },
  { id: 'c2', name: 'Watchtower', type: 'location' },
  { id: 'c3', name: 'Watchtower', type: 'barrier' },
  { id: 'c4', name: 'Bandit', type: 'monster' },
  { id: 'c5', name: 'Bandit', type: 'monster' },
])

describe('card links', () => {
  it('finds cards by name, any case, and by type when asked', () => {
    expect(findCards(index, 'corvin  ashe').status).toBe('ok')
    expect(findCards(index, 'Watchtower').status).toBe('ambiguous')
    expect(findCards(index, 'Watchtower', 'Location').matches.map((c) => c.id)).toEqual(['c2'])
    expect(findCards(index, 'Bandit').status).toBe('ok')
    expect(findCards(index, 'Mill').status).toBe('missing')
  })

  it('links found cards, marks missing ones, warns on ambiguous ones', () => {
    const p = parseStorybookFull('<<Corvin Ashe>> at the <<Mill>>, <<Watchtower>> and <<Watchtower|location>>.', () => undefined, undefined, undefined, index)
    const html = p.pages[0].html
    expect(html).toContain('<span class="sb-card" data-card="c1">Corvin Ashe</span>')
    expect(html).toContain('<span class="sb-card missing">Mill</span>')
    expect(html).toContain('<span class="sb-card" data-card="c2">Watchtower</span>')
    expect(p.cards.map((m) => [m.name, m.type, m.status])).toEqual([
      ['Corvin Ashe', '', 'ok'],
      ['Mill', '', 'missing'],
      ['Watchtower', '', 'ambiguous'],
      ['Watchtower', 'location', 'ok'],
    ])
    expect(p.warnings).toEqual(['<<Watchtower>> matches 2 cards (location, barrier); write <<Watchtower|type>> to pick one'])
  })

  it('keeps a typed link whole inside a table cell', () => {
    const p = parseStorybookFull(':::table Locations\n1 | <<Watchtower|location>>\n:::', () => undefined, undefined, undefined, index)
    expect(p.pages[0].html).toContain('<td><span class="sb-card" data-card="c2">Watchtower</span></td>')
  })

  it('prints the plain name without a card set, and works in journal entries', () => {
    const p = parseStorybookFull('Meet <<Corvin Ashe>>.')
    expect(p.pages[0].html).toContain('<span class="sb-card missing">Corvin Ashe</span>')
    expect(p.warnings).toEqual([])
    const j = parseJournalFull(':::entry a\n<<Bandit>> waits.\n:::', () => undefined, { a: 1 }, index)
    expect(j.entries[0].html).toContain('<span class="sb-card" data-card="c4">Bandit</span>')
    expect(j.cards.map((m) => m.status)).toEqual(['ok'])
  })

  it('lists mentions once and highlights them', () => {
    expect(cardMentions('<<A>> <<a>> <<A|monster>>')).toEqual([{ name: 'A', type: '' }, { name: 'A', type: 'monster' }])
    expect(highlightStorybook('see <<Corvin Ashe>>')).toContain('<span class="hl-card">&lt;&lt;Corvin Ashe&gt;&gt;</span>')
  })

  it('demo names only cards the demo set has', () => {
    const demo = cardIndex(EMBER_CROWN_CARDS)
    const named = cardMentions(SAMPLE_STORYBOOK + SAMPLE_JOURNAL)
    expect(named.length).toBeGreaterThan(10)
    expect(named.filter((m) => findCards(demo, m.name, m.type).status !== 'ok')).toEqual([])
  })

  it('demo marks story-bound vault cards and locations, and only on cards with a traits box', () => {
    const marked = (c: (typeof EMBER_CROWN_CARDS)[number]) => c.specialTraits.some((t) => t.name === STORY_TRAIT.name)
    expect(EMBER_CROWN_CARDS.filter((c) => marked(c) !== needsStoryTrait(c)).map((c) => c.name)).toEqual([])
    const frames = template.frames as Record<string, { traits?: unknown }>
    const types = template.types as Record<string, string[]>
    expect(EMBER_CROWN_CARDS.filter((c) => needsStoryTrait(c) && !frames[types[c.type][0]].traits).map((c) => c.name)).toEqual([])
    expect(EMBER_CROWN_CARDS.filter((c) => !usesStory(c)).length).toBeGreaterThan(15)
  })

  it('demo names every story card of the demo set', () => {
    const named = new Set(cardMentions(SAMPLE_STORYBOOK + SAMPLE_JOURNAL).map((m) => m.name.toLowerCase()))
    const generic = new Set(SAMPLE_CARDS.map((c) => c.name))
    expect(EMBER_CROWN_CARDS.map((c) => c.name).filter((n) => !generic.has(n) && !named.has(n.toLowerCase()))).toEqual([])
  })
})
