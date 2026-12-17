import { describe, expect, it } from 'vitest'
import { backCandidates, backPairs, clearBack, frontsOf, isShuffled } from '../src/cardBack'
import { blankCard } from '../src/cards'
import { emberCrownCards } from '../src/demoSet'
import { DEFAULT_BACK, expandItems, hasBacks, printItems, type PrintItem } from '../src/export/duplex'
import { cardsToCsv, parseCsv } from '../src/io/csv'
import { importCards } from '../src/io/importCards'
import { emptyProject, parseProjectJson, projectToJson } from '../src/io/project'
import type { Card } from '../src/types'

function set() {
  const rat = blankCard({ name: 'Rat', type: 'monster' })
  const roster = blankCard({ name: 'Roster', type: 'bane-roster' })
  const wildcard = blankCard({ name: 'Signs', type: 'wildcard', back: roster.id })
  return { rat, roster, wildcard, cards: [rat, roster, wildcard] }
}

const side = (s: Card | typeof DEFAULT_BACK | null) => (s === null ? '-' : s === DEFAULT_BACK ? 'BACK' : s.name)
const show = (items: PrintItem[]) => items.map((i) => `${side(i.front)} / ${side(i.back)}`)
const pairNames = (cards: Card[]) => cards.filter((c) => backPairs(cards).has(c.id)).map((c) => `${c.name} / ${backPairs(cards).get(c.id)!.name}`)

describe('a card as the back of another', () => {
  it('prints both as one item, without the character option', () => {
    const { cards } = set()
    expect(show(printItems(cards, { doubleSided: false, cardBacks: false }))).toEqual(['Rat / -', 'Signs / Roster'])
    expect(show(printItems(cards, { doubleSided: true, cardBacks: true }))).toEqual(['Rat / BACK', 'Signs / Roster'])
    expect(hasBacks(printItems(cards, { doubleSided: false, cardBacks: false }))).toBe(true)
  })

  it('repeats by the copies of the front', () => {
    const { cards, wildcard, roster } = set()
    wildcard.count = 2
    roster.count = 5
    expect(show(expandItems(printItems(cards, { doubleSided: false, cardBacks: false }), true))).toEqual(['Rat / -', 'Signs / Roster', 'Signs / Roster'])
  })

  it('lets several cards share a back', () => {
    const { cards, rat, roster, wildcard } = set()
    rat.back = roster.id
    expect(show(printItems(cards, { doubleSided: false, cardBacks: false }))).toEqual(['Rat / Roster', 'Signs / Roster'])
    expect(frontsOf(cards, roster)).toEqual([rat, wildcard])
  })

  it('ignores loops, chains, missing cards and character cards', () => {
    const a = blankCard({ name: 'A' })
    const b = blankCard({ name: 'B', back: a.id })
    a.back = b.id
    expect(pairNames([a, b])).toEqual(['A / B'])
    const c = blankCard({ name: 'C', back: a.id })
    expect(pairNames([a, b, c])).toEqual(['A / B'])
    expect(pairNames([blankCard({ name: 'X', back: 'gone' })])).toEqual([])
    const self = blankCard({ name: 'S' })
    self.back = self.id
    expect(pairNames([self])).toEqual([])
    const front = blankCard({ name: 'Edda', type: 'character-front' })
    expect(pairNames([front, blankCard({ name: 'Y', back: front.id })])).toEqual([])
  })

  it('offers only cards that can be a back', () => {
    const { cards, rat, roster } = set()
    const edda = blankCard({ name: 'Edda', type: 'character-front' })
    expect(backCandidates([...cards, edda], rat)).toEqual([roster])
  })

  it('knows which types get shuffled into decks', () => {
    const shuffled = (type: string) => isShuffled(blankCard({ type }))
    expect(['weapon', 'blessing', 'monster', 'barrier', 'story-bane', 'villain-proxy'].every(shuffled)).toBe(true)
    expect(['location', 'wildcard', 'scourge', 'cohort', 'supporter', 'bane-roster'].some(shuffled)).toBe(false)
  })

  it('demo Watchtower flips into its cellar', () => {
    let n = 0
    expect(pairNames(emberCrownCards(() => `id${++n}`))).toEqual(['Watchtower / Watchtower Cellar', 'Signs of the Ash / Ember Crown Roster'])
  })

  it('forgets a deleted back', () => {
    const { cards, roster, wildcard } = set()
    clearBack(cards, roster.id)
    expect(wildcard.back).toBe('')
  })

  it('survives CSV by name, with the type when names clash', () => {
    const { cards } = set()
    expect(pairNames(parseCsv(cardsToCsv(cards)).cards)).toEqual(['Signs / Roster'])
    const clash = [blankCard({ name: 'Roster', type: 'item' }), ...cards]
    const back = parseCsv(cardsToCsv(clash)).cards
    expect(backPairs(back).get(back[3].id)?.type).toBe('bane-roster')
    expect(parseCsv('name,type,back\nA,item,Nope\n').errors).toEqual(['row 2: no card named "Nope" for its back'])
  })

  it('survives set files and importing into another set', () => {
    const { cards, wildcard } = set()
    expect(pairNames(parseProjectJson(projectToJson({ ...emptyProject('S'), cards }, true)).cards)).toEqual(['Signs / Roster'])
    expect(pairNames(parseProjectJson('[{"name":"A","back":"B"},{"name":"B"}]').cards)).toEqual(['A / B'])
    let n = 0
    const makeId = () => `new${++n}`
    expect(pairNames(importCards(cards, {}, {}, makeId).cards)).toEqual(['Signs / Roster'])
    expect(importCards([wildcard], {}, {}, makeId).cards[0].back).toBe('')
  })
})
