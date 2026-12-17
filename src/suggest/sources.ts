import type { Card } from '../types'
import { getTypeDef } from '../cardTypes'
import { cardIndex, findCards } from '../storybook/cardLinks'
import type { Suggestion } from './match'

const byLabel = (a: Suggestion, b: Suggestion) => a.label.localeCompare(b.label, undefined, { numeric: true })

export function entrySuggestions(names: string[], numbers: Record<string, number> = {}): Suggestion[] {
  return names.map((name) => ({ insert: name, label: name, note: numbers[name] === undefined ? '' : `entry ${numbers[name]}` })).sort(byLabel)
}

export function keywordSuggestions(keywords: string[]): Suggestion[] {
  return keywords.filter((k) => !/[{}]/.test(k)).map((k) => ({ insert: k, label: k, note: '' }))
}

export function cardSuggestions(cards: Pick<Card, 'id' | 'name' | 'type'>[]): Suggestion[] {
  const index = cardIndex(cards)
  const out = new Map<string, Suggestion>()
  for (const card of cards) {
    const name = card.name.trim()
    if (!name || /[<>|\n]/.test(name)) continue
    const type = getTypeDef(card.type).label
    const insert = findCards(index, name).status === 'ambiguous' ? `${name}|${type}` : name
    if (!out.has(insert.toLowerCase())) out.set(insert.toLowerCase(), { insert, label: name, note: type })
  }
  return [...out.values()].sort(byLabel)
}
