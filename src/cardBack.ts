import type { Card } from './types'
import { getTypeDef, resolveTypeId } from './cardTypes'
import { isLinkable } from './characterLink'

export function canHaveBack(card: Card): boolean {
  return !isLinkable(card)
}

export function isShuffled(card: Card): boolean {
  return ['boon', 'bane'].includes(getTypeDef(card.type).category)
}

export function backPairs(cards: Card[]): Map<string, Card> {
  const byId = new Map(cards.map((c) => [c.id, c]))
  const pairs = new Map<string, Card>()
  const backs = new Set<string>()
  for (const card of cards) {
    const back = card.back ? byId.get(card.back) : undefined
    if (!back || back.id === card.id || !canHaveBack(card) || !canHaveBack(back)) continue
    if (backs.has(card.id) || pairs.has(back.id)) continue
    pairs.set(card.id, back)
    backs.add(back.id)
  }
  return pairs
}

export function frontsOf(cards: Card[], card: Card): Card[] {
  const pairs = backPairs(cards)
  return cards.filter((c) => pairs.get(c.id)?.id === card.id)
}

export function backCandidates(cards: Card[], card: Card): Card[] {
  const pairs = backPairs(cards)
  return cards.filter((c) => c.id !== card.id && canHaveBack(c) && !pairs.has(c.id))
}

export function clearBack(cards: Card[], backId: string) {
  for (const card of cards) if (card.back === backId) card.back = ''
}

const nameKey = (name: string) => name.trim().toLowerCase()

export function backRef(cards: Card[], card: Card): string {
  const back = backPairs(cards).get(card.id)
  if (!back) return ''
  const namesakes = cards.filter((c) => nameKey(c.name) === nameKey(back.name))
  return namesakes.length > 1 ? `${back.name}|${getTypeDef(back.type).id}` : back.name
}

function findByRef(cards: Card[], ref: string, from: Card): Card | undefined {
  const others = cards.filter((c) => c.id !== from.id)
  const byName = others.find((c) => nameKey(c.name) === nameKey(ref))
  const bar = ref.lastIndexOf('|')
  if (byName || bar < 0) return byName
  const type = resolveTypeId(ref.slice(bar + 1))
  return others.find((c) => nameKey(c.name) === nameKey(ref.slice(0, bar)) && resolveTypeId(c.type) === type)
}

export function resolveBackRefs(cards: Card[]): { card: Card; ref: string }[] {
  const ids = new Set(cards.map((c) => c.id))
  const missing: { card: Card; ref: string }[] = []
  for (const card of cards) {
    const ref = card.back.trim()
    card.back = ref
    if (!ref || ids.has(ref)) continue
    const back = findByRef(cards, ref, card)
    card.back = back?.id ?? ''
    if (!back) missing.push({ card, ref })
  }
  return missing
}
