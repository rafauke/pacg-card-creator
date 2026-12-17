import type { Card } from './types'
import { getTypeDef } from './cardTypes'

export function matchesFilter(card: Card, filter: string): boolean {
  const q = filter.trim().toLowerCase()
  return !q || [card.name, card.type, getTypeDef(card.type).label, ...card.traits].some((text) => text.toLowerCase().includes(q))
}
