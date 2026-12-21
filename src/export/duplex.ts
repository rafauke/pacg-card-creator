import type { Card } from '../types'
import { getTypeDef, isLandscape, type Edition } from '../cardTypes'
import { groupMembers, linkKind } from '../characterLink'
import { backPairs } from '../cardBack'

export const DEFAULT_BACK = 'default'

export type CardBack = Card | typeof DEFAULT_BACK | null

export interface PrintItem {
  front: Card
  back: CardBack
}

type Pair = [Card, Card | typeof DEFAULT_BACK]

function pairUp(cards: Card[]): Pair[] {
  const pairs: Pair[] = []
  for (let i = 0; i < cards.length; i += 2) pairs.push([cards[i], cards[i + 1] ?? DEFAULT_BACK])
  return pairs
}

function typeId(card: Card): string {
  return getTypeDef(card.type).id
}

export function groupPairs(members: Card[]): Pair[] {
  const of = (type: string) => members.filter((c) => typeId(c) === type)
  const [front] = of('character-front')
  const [skills] = of('character-skills')
  const [altFront] = of('character-role-alt-front')
  const altRoles = of('character-role-alt')
  const pairs: Pair[] = []
  if (front || skills) pairs.push(front && skills ? [front, skills] : [(front ?? skills)!, DEFAULT_BACK])
  pairs.push(...pairUp(of('character-role')))
  const [token] = of('token')
  const [tokenBack] = of('token-back')
  if (token && tokenBack) pairs.push([token, tokenBack])
  if (altFront) pairs.push([altFront, altRoles.shift() ?? DEFAULT_BACK])
  pairs.push(...pairUp(altRoles))
  const used = new Set(pairs.flat())
  for (const extra of members.filter((c) => !used.has(c))) pairs.push([extra, DEFAULT_BACK])
  return pairs
}

export function printItems(cards: Card[], opts: { doubleSided: boolean; cardBacks: boolean }): PrintItem[] {
  const plain = (front: Card): PrintItem => ({ front, back: opts.cardBacks ? DEFAULT_BACK : null })
  const ownBacks = backPairs(cards)
  const usedAsBack = new Set([...ownBacks.values()].map((c) => c.id))
  const pairOf = new Map<string, Pair>()
  for (const card of opts.doubleSided ? cards : []) {
    if (!card.character || !linkKind(card) || pairOf.has(card.id)) continue
    for (const pair of groupPairs(groupMembers(cards, card.character))) {
      for (const side of pair) if (side !== DEFAULT_BACK) pairOf.set(side.id, pair)
    }
  }
  const emitted = new Set<Pair>()
  const items: PrintItem[] = []
  for (const card of cards) {
    if (usedAsBack.has(card.id)) continue
    const ownBack = ownBacks.get(card.id)
    if (ownBack) {
      items.push({ front: card, back: ownBack })
      continue
    }
    const pair = pairOf.get(card.id)
    if (!pair) {
      items.push(plain(card))
      continue
    }
    if (emitted.has(pair)) continue
    emitted.add(pair)
    items.push({ front: pair[0], back: pair[1] })
  }
  return items
}

export function expandItems(items: PrintItem[], useCount: boolean): PrintItem[] {
  return useCount ? items.flatMap((item) => Array.from({ length: Math.max(1, item.front.count) }, () => item)) : items
}

export function hasBacks(items: PrintItem[]): boolean {
  return items.some((item) => item.back !== null)
}

export interface PrintOptions {
  useCount: boolean
  doubleSided: boolean
}

function backsFirst(items: PrintItem[]): PrintItem[] {
  return [...items.filter((i) => i.back !== null), ...items.filter((i) => i.back === null)]
}

export function sheetItems(cards: Card[], cardBacks: boolean, opts: PrintOptions): PrintItem[] {
  return backsFirst(expandItems(printItems(cards, { doubleSided: opts.doubleSided, cardBacks }), opts.useCount))
}

export function singleCardItems(cards: Card[], cardBacks: boolean, opts: PrintOptions): PrintItem[] {
  const anyPairs = opts.doubleSided || backPairs(cards).size > 0
  return sheetItems(cards, anyPairs && cardBacks, opts)
}

const pageRange = (from: number, to: number) => (from === to ? `Page ${from}` : `Pages ${from}-${to}`)

export function printHint(items: PrintItem[], perPage: number): string {
  const doubleSided = Math.ceil(items.filter((i) => i.back !== null).length / perPage) * 2
  if (!doubleSided) return ''
  const total = Math.ceil(items.length / perPage) + doubleSided / 2
  if (doubleSided === total) return 'Print double-sided, flip on the long edge.'
  return `Print in two goes: ${pageRange(1, doubleSided).toLowerCase()} double-sided (flip on the long edge), ${pageRange(doubleSided + 1, total).toLowerCase()} one-sided.`
}

export function mirroredColumn(col: number, cols: number): number {
  return cols - 1 - col
}

export function turnsBackOver(back: Card, edition: Edition): boolean {
  return isLandscape(back.type, edition)
}
